import crypto from 'node:crypto';
import { Arena } from './arena.js';
import { Dinner } from './dinner.js';
import { BOT_NAMES } from './bots.js';

export const PHASES = ['lobby', 'cinematic', 'dinner', 'battle', 'finale'];

const LOBBY_GRACE_MS = 15_000; // how long a dropped player keeps a place in the lobby
const NAME_MAX = 14;
const DINNER_TICK_MS = 250;

const newId = () => crypto.randomBytes(4).toString('hex');
const newToken = () => crypto.randomBytes(16).toString('hex');

export function cleanName(raw) {
  if (typeof raw !== 'string') return '';
  const visible = raw.normalize('NFC').replace(/[\p{C}\p{Zl}\p{Zp}]/gu, '').replace(/\s+/g, ' ').trim();
  return [...visible].slice(0, NAME_MAX).join('').trim();
}

export class Room {
  constructor(code, io, { phaseMs, maxPlayers, hpPerPlayer, tickMs, dinnerScript }) {
    this.code = code;
    this.io = io;
    this.phaseMs = phaseMs;
    this.maxPlayers = maxPlayers;
    this.hpPerPlayer = hpPerPlayer;
    this.tickMs = tickMs;
    this.dinnerScript = dinnerScript;
    this.dinner = null; // the Phase 2 dinner, while it is running
    this.arena = null;  // the Phase 3 fight, while it is running
    this.ticker = null;
    this.hostToken = newToken();
    this.hostSocketId = null;
    this.players = new Map(); // id -> player
    this.emptySince = Date.now();
    this.timer = null;
    this.phase = { name: 'lobby', startedAt: Date.now(), endsAt: null };
  }

  // ── Phases ────────────────────────────────────────────────

  setPhase(name) {
    clearTimeout(this.timer);
    const startedAt = Date.now();
    const length = this.phaseMs[name]; // lobby and finale have no time limit
    // `data` travels with the phase, so late joiners get it too.
    let data = name === 'finale' ? this.arena?.results() ?? null : null;
    this.stopActivity();
    if (name === 'lobby' || name === 'cinematic') for (const p of this.players.values()) p.composure = null;
    if (name === 'dinner') {
      this.startDinner(startedAt, length);
      data = { orders: this.dinner.orders };
    }
    if (name === 'battle') this.startFight();
    this.phase = { name, startedAt, endsAt: length ? startedAt + length : null, data };
    if (length) this.timer = setTimeout(() => this.advance(name), length);
    this.io.to(this.code).emit('phase', this.phaseView());
    if (name === 'lobby') this.dropDisconnected();
  }

  // `from` is the phase the caller was looking at. If the room has already moved
  // on (a double click, or the timer firing at the same moment), nothing happens,
  // so a phase can never be skipped by accident.
  advance(from) {
    if (from !== this.phase.name) return false;
    const next = PHASES[PHASES.indexOf(from) + 1];
    if (!next) return false;
    this.setPhase(next);
    return true;
  }

  phaseView() {
    return { ...this.phase, index: PHASES.indexOf(this.phase.name), now: Date.now() };
  }

  // ── The dinner and the fight ──────────────────────────────

  startDinner(now, length) {
    this.dinner = new Dinner({ players: this.players, script: this.dinnerScript, now, length });
    this.ticker = setInterval(() => {
      if (this.dinner.step(Date.now())) this.io.to(this.code).emit('dinner', this.dinner.stats());
    }, DINNER_TICK_MS);
  }

  startFight() {
    this.arena = new Arena({ players: this.players, hpPerPlayer: this.hpPerPlayer, now: Date.now() });
    this.ticker = setInterval(() => this.tick(), this.tickMs);
  }

  stopActivity() {
    clearInterval(this.ticker);
    this.ticker = null;
    this.dinner = null;
    this.arena = null;
  }

  tick() {
    const now = Date.now();
    this.arena.step(now);
    // Volatile: a slow connection skips old frames instead of falling behind.
    this.io.to(this.code).volatile.emit('arena', this.arena.snapshot(now));
    if (this.arena.fell) this.advance('battle');
  }

  // ── Players ───────────────────────────────────────────────

  addPlayer({ name, bot = false, socketId = null }) {
    if (this.players.size >= this.maxPlayers && !this.makeSpace()) return null;
    const used = new Set([...this.players.values()].map((p) => p.slot));
    let slot = 0;
    while (used.has(slot)) slot += 1;
    const player = {
      id: newId(), token: newToken(), name: this.uniqueName(name), slot, bot,
      socketId, connected: true, dropTimer: null, composure: null,
    };
    this.players.set(player.id, player);
    return player;
  }

  // A full room gives up someone who has left, or else a bot, for a real person.
  makeSpace() {
    const all = [...this.players.values()];
    const victim = all.find((p) => !p.connected) || all.findLast((p) => p.bot);
    if (!victim) return false;
    this.removePlayer(victim.id);
    return true;
  }

  uniqueName(name) {
    const taken = new Set([...this.players.values()].map((p) => p.name.toLowerCase()));
    if (!taken.has(name.toLowerCase())) return name;
    for (let n = 2; ; n += 1) {
      const tail = ` ${n}`;
      const candidate = [...name].slice(0, NAME_MAX - tail.length).join('') + tail;
      if (!taken.has(candidate.toLowerCase())) return candidate;
    }
  }

  addBots(count) {
    for (let i = 0; i < Math.min(count, this.maxPlayers); i += 1) {
      this.addPlayer({ name: BOT_NAMES[i % BOT_NAMES.length], bot: true });
    }
  }

  findByToken(token) {
    if (typeof token !== 'string' || !token) return null;
    return [...this.players.values()].find((p) => p.token === token) || null;
  }

  reconnect(player, socketId) {
    clearTimeout(player.dropTimer);
    player.socketId = socketId;
    player.connected = true;
  }

  // Mid-game, a dropped player keeps their place so a Wi-Fi blip costs nothing.
  // In the lobby they are cleared after a short wait.
  disconnect(player) {
    player.connected = false;
    player.socketId = null;
    this.arena?.input(player.id, {}); // stop running
    clearTimeout(player.dropTimer);
    player.dropTimer = setTimeout(() => {
      if (!player.connected && this.phase.name === 'lobby') {
        this.removePlayer(player.id);
        this.broadcastState();
      }
    }, LOBBY_GRACE_MS);
  }

  dropDisconnected() {
    for (const p of [...this.players.values()]) if (!p.connected) this.removePlayer(p.id);
    this.broadcastState();
  }

  removePlayer(id) {
    const player = this.players.get(id);
    if (!player) return null;
    clearTimeout(player.dropTimer);
    this.players.delete(id);
    return player;
  }

  // ── Views ─────────────────────────────────────────────────

  stateView() {
    return {
      code: this.code,
      maxPlayers: this.maxPlayers,
      hostConnected: this.hostSocketId !== null,
      players: [...this.players.values()]
        .sort((a, b) => a.slot - b.slot)
        .map(({ id, name, slot, bot, connected }) => ({ id, name, slot, bot, connected })),
    };
  }

  broadcastState() {
    this.io.to(this.code).emit('room', this.stateView());
  }

  isDeserted() {
    return this.hostSocketId === null
      && ![...this.players.values()].some((p) => !p.bot && p.connected);
  }

  destroy() {
    clearTimeout(this.timer);
    this.stopActivity();
    for (const p of this.players.values()) clearTimeout(p.dropTimer);
    this.players.clear();
  }
}
