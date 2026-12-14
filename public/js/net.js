// The connection to the server, plus a shared clock.
// Every screen works out "how far into this phase are we?" from the server's
// clock, so they agree even if a laptop's own clock is wrong or it joined late.

const SAMPLES_KEPT = 8;
const RESYNC_MS = 10_000;
const localNow = () => performance.timeOrigin + performance.now();

export class Net {
  constructor() {
    this.phase = null;
    this.room = null;
    this.samples = [];
    this.offset = 0;
    this.listeners = {};

    // WebSocket first; if the school network blocks it, fall back to polling.
    this.socket = window.io({ transports: ['websocket', 'polling'], tryAllTransports: true });

    this.socket.on('connect', async () => {
      this.samples = [];
      this.emit('online');
      for (let i = 0; i < 5; i += 1) await this.syncClock();
    });
    this.socket.on('disconnect', () => this.emit('offline'));
    this.socket.on('connect_error', () => this.emit('offline'));
    this.socket.on('phase', (phase) => this.setPhase(phase));
    this.socket.on('room', (room) => this.setRoom(room));
    this.socket.on('arena', (snapshot) => this.emit('arena', snapshot));
    this.socket.on('dinner', (stats) => this.emit('dinner', stats));
    this.socket.on('removed', (info) => this.emit('removed', info));

    setInterval(() => this.syncClock(), RESYNC_MS);
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) { this.samples = []; this.syncClock(); }
    });
  }

  // Returns a function that stops listening.
  on(event, fn) {
    (this.listeners[event] ||= []).push(fn);
    return () => { this.listeners[event] = this.listeners[event].filter((f) => f !== fn); };
  }

  emit(event, data) { (this.listeners[event] || []).forEach((fn) => fn(data)); }

  async ask(event, body = {}) {
    try { return await this.socket.timeout(6000).emitWithAck(event, body); } catch {
      return { ok: false, offline: true, error: 'The server did not answer. Try again.' };
    }
  }

  // The reply with the shortest round trip gives the most accurate clock reading.
  async syncClock() {
    if (!this.socket.connected) return;
    const sent = localNow();
    const server = await this.ask('sync');
    if (typeof server !== 'number') return;
    const trip = localNow() - sent;
    this.samples.push({ trip, offset: server + trip / 2 - localNow() });
    this.samples = this.samples.slice(-SAMPLES_KEPT);
    this.offset = this.samples.reduce((a, b) => (b.trip < a.trip ? b : a)).offset;
  }

  now() { return localNow() + this.offset; }

  // Roughly how long a message takes to reach the server.
  lag() { return this.samples.length ? Math.min(...this.samples.map((s) => s.trip)) / 2 : 50; }

  send(event, body) { if (this.socket.connected) this.socket.emit(event, body); }

  setRoom(room) { this.room = room; this.emit('room', room); }

  setPhase(phase) {
    if (!this.samples.length) this.offset = phase.now - localNow();
    const changed = !this.phase || this.phase.startedAt !== phase.startedAt || this.phase.name !== phase.name;
    this.phase = phase;
    if (changed) this.emit('phase', phase);
  }

  elapsed() { return this.phase ? Math.max(0, this.now() - this.phase.startedAt) : 0; }

  // Milliseconds left in this phase, or null if it has no time limit.
  remaining() { return this.phase?.endsAt ? Math.max(0, this.phase.endsAt - this.now()) : null; }
}

export const clockText = (ms) => {
  const s = Math.ceil(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

// Remembers this tab's seat so a refresh or a dropped connection returns to it.
export const seat = {
  load(key) { try { return JSON.parse(sessionStorage.getItem(key)); } catch { return null; } },
  save(key, value) { try { sessionStorage.setItem(key, JSON.stringify(value)); } catch { /* private mode */ } },
  clear(key) { try { sessionStorage.removeItem(key); } catch { /* private mode */ } },
};
