import {
  RING, SOCIETY_R, PLAYER_R, HIT_RANGE, SWING_MS, STUN_MS, SAFE_MS, COMPOSURE_BONUS, SHOCKWAVE, BRICKS, SIGN,
  livePoint, isOver, shockwaveRadius, brickPosition, signAngle,
  keepInBounds, movePlayer, cleanDirection, distanceToSociety,
} from '../public/js/shared/arena-rules.js';
import { steerBot } from './bots.js';

const DAMAGE = 10;
const FIRST_ATTACK_MS = 3500;
const ATTACK_GAP_MS = [3400, 2300]; // gap between attacks, at the start and after 45 seconds
const FORGIVENESS = 5; // pixels shaved off each player, so near misses really miss
const OPENING = ['shockwave', 'bricks', 'sign']; // introduce each attack once, then mix them

const round = (n) => Math.round(n * 10) / 10;

// One fight. Holds every position and all the damage; clients only send inputs.
// `players` is the room's own player list, so joins and drops show up by themselves.
export class Arena {
  constructor({ players, hpPerPlayer, now, random = Math.random }) {
    this.players = players;
    this.random = random;
    this.startedAt = now;
    this.lastStep = now;
    this.nextAttackAt = now + FIRST_ATTACK_MS;
    this.attackCount = 0;
    this.attacks = [];
    this.fighters = new Map(); // player id -> fighter
    const here = [...players.values()].filter((p) => p.connected).length;
    this.maxHp = Math.max(1, here) * hpPerPlayer;
    this.hp = this.maxHp;
    this.syncFighters();
  }

  get fell() { return this.hp <= 0; }

  active() { return [...this.fighters.values()].filter((f) => f.player.connected); }

  syncFighters() {
    for (const [id, player] of this.players) if (!this.fighters.has(id)) this.fighters.set(id, this.spawn(player));
    for (const id of this.fighters.keys()) if (!this.players.has(id)) this.fighters.delete(id);
  }

  spawn(player) {
    // Spread neighbours around the ring, so a small group isn't bunched together.
    const angle = (((player.slot * 7) % 16) / 16) * Math.PI * 2 + 0.2;
    return {
      player,
      x: RING.x + Math.cos(angle) * (RING.rx - 45),
      y: RING.y + Math.sin(angle) * (RING.ry - 45),
      input: { x: 0, y: 0 },
      holding: false, // the swing button is down
      queued: false,  // a quick tap waiting for the next tick
      nextSwingAt: 0,
      stunnedUntil: 0,
      safeUntil: 0,
      pushX: 0,
      pushY: 0,
      swings: 0,
      hits: 0,
      stuns: 0,
    };
  }

  input(playerId, { x, y, swing }) {
    const f = this.fighters.get(playerId);
    if (!f) return;
    f.input = cleanDirection(x, y);
    f.holding = swing === true;
    if (f.holding) f.queued = true;
  }

  step(now) {
    const seconds = Math.min(0.2, Math.max(0, (now - this.lastStep) / 1000));
    this.lastStep = now;
    this.syncFighters();
    if (this.fell) return;

    const active = this.active();
    for (const f of active) {
      if (f.player.bot) steerBot(f, this, now);
      if (now >= f.stunnedUntil) {
        movePlayer(f, f.input, seconds);
        this.trySwing(f, now);
      }
      this.push(f, seconds);
    }
    this.separate(active);

    if (now >= this.nextAttackAt && active.length) this.launchAttack(active, now);
    for (const attack of this.attacks) for (const f of active) this.checkHit(attack, f, now);
    this.attacks = this.attacks.filter((a) => !isOver(a, now));
  }

  trySwing(f, now) {
    if (!(f.holding || f.queued) || now < f.nextSwingAt) return;
    f.queued = false;
    f.nextSwingAt = now + SWING_MS;
    f.swings += 1;
    if (distanceToSociety(f) > HIT_RANGE) return;
    f.hits += 1;
    const composure = Math.min(100, Math.max(0, f.player.composure || 0));
    this.hp = Math.max(0, this.hp - DAMAGE * (1 + (composure / 100) * COMPOSURE_BONUS));
  }

  push(f, seconds) {
    if (!f.pushX && !f.pushY) return;
    f.x += f.pushX * seconds;
    f.y += f.pushY * seconds;
    const keep = Math.max(0, 1 - seconds * 6);
    f.pushX = Math.abs(f.pushX) < 8 ? 0 : f.pushX * keep;
    f.pushY = Math.abs(f.pushY) < 8 ? 0 : f.pushY * keep;
    keepInBounds(f);
  }

  // Clowns nudge each other apart, so a crowd around Society stays readable.
  separate(active) {
    const min = PLAYER_R * 1.5;
    for (let i = 0; i < active.length; i += 1) {
      for (let j = i + 1; j < active.length; j += 1) {
        const a = active[i];
        const b = active[j];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const d = Math.hypot(dx, dy);
        if (d >= min) continue;
        const nx = d ? dx / d : 1;
        const ny = d ? dy / d : 0;
        const move = (min - d) / 4;
        a.x -= nx * move; a.y -= ny * move;
        b.x += nx * move; b.y += ny * move;
        keepInBounds(a);
        keepInBounds(b);
      }
    }
  }

  // ── Society's attacks ─────────────────────────────────────

  launchAttack(active, now) {
    const kind = OPENING[this.attackCount] || this.pickAttack();
    const attack = { id: this.attackCount, kind, at: now };
    if (kind === 'bricks') {
      attack.angles = this.aimBricks(active);
      attack.gone = [];
    } else if (kind === 'sign') {
      attack.from = round(this.random() * Math.PI * 2);
      attack.dir = this.random() < 0.5 ? -1 : 1;
    }
    this.attacks.push(attack);
    this.attackCount += 1;
    this.lastKind = kind;
    const pace = Math.min(1, (now - this.startedAt) / 45_000);
    this.nextAttackAt = now + ATTACK_GAP_MS[0] + (ATTACK_GAP_MS[1] - ATTACK_GAP_MS[0]) * pace;
  }

  pickAttack() {
    const running = new Set(this.attacks.map((a) => a.kind));
    const options = OPENING.filter((k) => !running.has(k) && k !== this.lastKind);
    const pool = options.length ? options : ['bricks'];
    return pool[Math.floor(this.random() * pool.length)];
  }

  // Aimed at where people are standing when the warning starts, so moving works.
  aimBricks(active) {
    const count = Math.min(8, 3 + Math.floor(active.length / 3));
    const targets = [...active].sort(() => this.random() - 0.5);
    return Array.from({ length: count }, (_, i) => {
      const f = targets[i];
      const angle = f ? Math.atan2(f.y - RING.y, f.x - RING.x) : this.random() * Math.PI * 2;
      return Math.round(angle * 1000) / 1000;
    });
  }

  checkHit(attack, f, now) {
    if (now < f.stunnedUntil || now < f.safeUntil || livePoint(attack, now) < 0) return;
    const size = PLAYER_R - FORGIVENESS;
    const touches = (x, y, r) => Math.hypot(f.x - x, f.y - y) < r + size;

    if (attack.kind === 'shockwave') {
      const r = shockwaveRadius(attack, now);
      if (r !== null && Math.abs(distanceToSociety(f) - r) < SHOCKWAVE.band / 2 + size) this.stun(f, now);
    } else if (attack.kind === 'bricks') {
      attack.angles.forEach((_, i) => {
        const b = brickPosition(attack, i, now);
        if (!b || now < f.safeUntil || !touches(b.x, b.y, BRICKS.r)) return;
        attack.gone.push(i);
        this.stun(f, now);
      });
    } else if (attack.kind === 'sign' && !isOver(attack, now)) {
      const a = signAngle(attack, now);
      const at = (d, r) => touches(RING.x + Math.cos(a) * d, RING.y + Math.sin(a) * d, r);
      if (at(SIGN.orbit, SIGN.r) || at(SOCIETY_R + 25, 9) || at(SOCIETY_R + 50, 9)) this.stun(f, now);
    }
  }

  stun(f, now) {
    f.stunnedUntil = now + STUN_MS;
    f.safeUntil = f.stunnedUntil + SAFE_MS;
    f.queued = false;
    f.stuns += 1;
    const d = distanceToSociety(f) || 1;
    f.pushX = ((f.x - RING.x) / d) * 260;
    f.pushY = ((f.y - RING.y) / d) * 260;
  }

  // ── What clients see ──────────────────────────────────────

  // Each fighter is a short list to keep messages small:
  // [slot, x, y, state, swings, hits]; state: 0 fine, 1 stunned, 2 safe, 3 away
  snapshot(now) {
    return {
      t: now,
      hp: Math.ceil(this.hp),
      max: this.maxHp,
      f: [...this.fighters.values()].map((f) => {
        let state = 0;
        if (!f.player.connected) state = 3;
        else if (now < f.stunnedUntil) state = 1;
        else if (now < f.safeUntil) state = 2;
        return [f.player.slot, round(f.x), round(f.y), state, f.swings, f.hits];
      }),
      a: this.attacks,
    };
  }

  results() {
    const scores = [...this.fighters.values()]
      .map(({ player, hits }) => ({
        id: player.id, name: player.name, slot: player.slot, hits, composure: player.composure ?? null,
      }))
      .sort((a, b) => b.hits - a.hits || a.slot - b.slot);
    return { fell: this.fell, hpLeft: this.hp / this.maxHp, scores };
  }
}
