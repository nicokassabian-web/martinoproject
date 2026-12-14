import crypto from 'node:crypto';
import { Room, cleanName } from './room.js';

// No vowels and no F, G, H, K or N, so a projected code can't spell anything.
const CODE_LETTERS = 'BCDJLMPQRSTVWXYZ';
const MAX_ROOMS = 60;
const DESERTED_MS = 10 * 60_000; // an abandoned room is kept this long

const cleanCode = (raw) => (typeof raw === 'string' ? raw.trim().toUpperCase().slice(0, 8) : '');

// Owns every room, and turns socket messages into calls on them.
export class Lobby {
  constructor(io, options) {
    this.io = io;
    this.options = options;
    this.rooms = new Map();
    io.on('connection', (socket) => this.wire(socket));
    setInterval(() => this.sweep(), 30_000).unref();
  }

  wire(socket) {
    socket.data = { room: null, role: null, playerId: null };
    // A malformed message must never take the server down mid-class.
    const on = (event, handler) => socket.on(event, (...args) => {
      const ack = typeof args.at(-1) === 'function' ? args.pop() : () => {};
      const body = args[0] && typeof args[0] === 'object' ? args[0] : {};
      try { ack(handler(body)); } catch (err) {
        console.error(`[${event}]`, err);
        ack({ ok: false, error: 'Something went wrong on the server.' });
      }
    });

    on('sync', () => Date.now());
    on('host:create', (body) => this.hostCreate(socket, body));
    on('host:resume', (body) => this.hostResume(socket, body));
    on('host:next', (body) => this.asHost(socket, (room) => room.advance(body.from)));
    on('host:lobby', () => this.asHost(socket, (room) => { room.setPhase('lobby'); }));
    on('host:kick', (body) => this.asHost(socket, (room) => this.kick(room, body.id)));
    on('player:join', (body) => this.playerJoin(socket, body));
    on('player:leave', () => { this.leave(socket, { forGood: true }); return { ok: true }; });
    on('dinner:answer', (body) => this.dinnerAnswer(socket, body));
    on('dinner:state', () => this.dinnerState(socket));
    on('input', (body) => socket.data.room?.arena?.input(socket.data.playerId, body));
    socket.on('disconnect', () => this.leave(socket));
  }

  // ── Host ──────────────────────────────────────────────────

  hostCreate(socket, { bots }) {
    this.sweep();
    if (this.rooms.size >= MAX_ROOMS) return { ok: false, error: 'Too many games are running right now.' };
    this.leave(socket, { forGood: true });
    const room = new Room(this.newCode(), this.io, this.options);
    this.rooms.set(room.code, room);
    const count = Math.floor(Number(bots));
    if (count > 0) room.addBots(count);
    return this.seatHost(socket, room);
  }

  hostResume(socket, { code, token }) {
    const room = this.rooms.get(cleanCode(code));
    if (!room || room.hostToken !== token) return { ok: false, error: 'That room has closed.' };
    if (room.hostSocketId && room.hostSocketId !== socket.id) this.replace(room.hostSocketId);
    return this.seatHost(socket, room);
  }

  seatHost(socket, room) {
    room.hostSocketId = socket.id;
    socket.data = { room, role: 'host', playerId: null };
    socket.join(room.code);
    room.broadcastState();
    return { ok: true, token: room.hostToken, room: room.stateView(), phase: room.phaseView() };
  }

  asHost(socket, action) {
    const { room, role } = socket.data;
    if (role !== 'host' || !room) return { ok: false, error: 'Only the host can do that.' };
    return { ok: action(room) !== false };
  }

  kick(room, id) {
    const player = room.removePlayer(id);
    if (!player) return false;
    const target = player.socketId && this.io.sockets.sockets.get(player.socketId);
    if (target) {
      target.leave(room.code);
      target.data = { room: null, role: null, playerId: null };
      target.emit('removed', { reason: 'The host removed you from the room.' });
    }
    room.broadcastState();
    return true;
  }

  // ── Players ───────────────────────────────────────────────

  playerJoin(socket, { code, name, token }) {
    const room = this.rooms.get(cleanCode(code));
    if (!room) return { ok: false, gone: true, error: 'No room with that code. Check the projector.' };

    let player = room.findByToken(token);
    if (player) {
      if (player.socketId && player.socketId !== socket.id) this.replace(player.socketId);
      if (socket.data.playerId !== player.id) this.leave(socket, { forGood: true });
      room.reconnect(player, socket.id);
    } else {
      const clean = cleanName(name);
      if (!clean) return { ok: false, error: 'Enter a nickname.' };
      this.leave(socket, { forGood: true });
      player = room.addPlayer({ name: clean, socketId: socket.id });
      if (!player) return { ok: false, error: `This room is full (${room.maxPlayers} players).` };
    }

    socket.data = { room, role: 'player', playerId: player.id };
    socket.join(room.code);
    room.broadcastState();
    return {
      ok: true,
      you: { id: player.id, token: player.token, name: player.name, slot: player.slot },
      room: room.stateView(),
      phase: room.phaseView(),
    };
  }

  // ── The dinner ────────────────────────────────────────────

  dinnerAnswer(socket, body) {
    const { room, playerId } = socket.data;
    return room?.dinner?.answer(playerId, body, Date.now()) ?? { ok: false, error: 'late' };
  }

  // For a screen that has just opened or reconnected partway through.
  dinnerState(socket) {
    const { room, playerId } = socket.data;
    if (!room?.dinner) return { ok: false };
    return { ok: true, stats: room.dinner.stats(), mine: room.dinner.mine(playerId) };
  }

  // ── Leaving ───────────────────────────────────────────────

  leave(socket, { forGood = false } = {}) {
    const { room, role, playerId } = socket.data;
    socket.data = { room: null, role: null, playerId: null };
    if (!room) return;
    socket.leave(room.code);
    if (role === 'host') {
      if (room.hostSocketId === socket.id) room.hostSocketId = null;
    } else {
      const player = room.players.get(playerId);
      if (player && player.socketId === socket.id) {
        if (forGood) room.removePlayer(playerId);
        else room.disconnect(player);
      }
    }
    room.broadcastState();
  }

  // The same seat was opened in a second tab: the newest tab wins.
  replace(socketId) {
    const old = this.io.sockets.sockets.get(socketId);
    if (!old) return;
    if (old.data.room) old.leave(old.data.room.code);
    old.data = { room: null, role: null, playerId: null };
    old.emit('removed', { reason: 'This seat was opened in another tab.' });
  }

  // ── Housekeeping ──────────────────────────────────────────

  newCode() {
    for (;;) {
      const code = Array.from({ length: 4 }, () => CODE_LETTERS[crypto.randomInt(CODE_LETTERS.length)]).join('');
      if (!this.rooms.has(code)) return code;
    }
  }

  sweep() {
    const now = Date.now();
    for (const room of this.rooms.values()) {
      if (!room.isDeserted()) room.emptySince = now;
      else if (now - room.emptySince > DESERTED_MS) {
        room.destroy();
        this.rooms.delete(room.code);
      }
    }
  }
}
