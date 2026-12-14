// The rules of the Phase 3 fight. The server uses this file to decide what
// happens and every browser uses it to draw, so the two can't disagree.
// Distances are in pixels on the 1280x720 stage; times are in milliseconds.

export const RING = { x: 640, y: 405, rx: 585, ry: 280 };
export const SOCIETY_R = 100;
export const PLAYER_R = 18;
export const PLAYER_SPEED = 235; // pixels per second
export const HIT_RANGE = 180;    // how close to Society's centre a bat can reach
export const SWING_MS = 450;     // wait between swings
export const STUN_MS = 2000;
export const SAFE_MS = 1200;     // can't be hit again right after a stun

// A perfect dinner adds 25% damage: noticeable, never decisive.
export const COMPOSURE_BONUS = 0.25;

// Each attack gives a warning first (warnMs), then happens (liveMs).
export const SHOCKWAVE = { warnMs: 1300, liveMs: 650, radius: 215, band: 22 };
export const BRICKS = { warnMs: 1000, liveMs: 2300, speed: 270, r: 17 };
export const SIGN = { warnMs: 1200, liveMs: 5200, orbit: 190, r: 36, turns: 1.25 };
const TIMING = { shockwave: SHOCKWAVE, bricks: BRICKS, sign: SIGN };

export const livePoint = (attack, now) => now - attack.at - TIMING[attack.kind].warnMs; // < 0 while warning
export const warnProgress = (attack, now) => Math.min(1, Math.max(0, (now - attack.at) / TIMING[attack.kind].warnMs));
export const isOver = (attack, now) => livePoint(attack, now) > TIMING[attack.kind].liveMs;

// Radius of the expanding ring, or null when there isn't one.
export function shockwaveRadius(attack, now) {
  const t = livePoint(attack, now) / SHOCKWAVE.liveMs;
  return t < 0 || t > 1 ? null : SOCIETY_R + (SHOCKWAVE.radius - SOCIETY_R) * t;
}

export function brickPosition(attack, index, now) {
  const t = livePoint(attack, now);
  if (t < 0 || t > BRICKS.liveMs || attack.gone.includes(index)) return null;
  const d = SOCIETY_R * 0.7 + (BRICKS.speed * t) / 1000;
  const a = attack.angles[index];
  const x = RING.x + Math.cos(a) * d;
  const y = RING.y + Math.sin(a) * d;
  return insideRing(x, y, -BRICKS.r) ? { x, y } : null;
}

export function signAngle(attack, now) {
  const t = Math.min(1, Math.max(0, livePoint(attack, now) / SIGN.liveMs));
  return attack.from + attack.dir * t * SIGN.turns * Math.PI * 2;
}

export function insideRing(x, y, margin = 0) {
  return Math.hypot((x - RING.x) / (RING.rx - margin), (y - RING.y) / (RING.ry - margin)) <= 1;
}

// Keeps a player inside the ring and outside Society.
export function keepInBounds(p) {
  const rx = RING.rx - PLAYER_R;
  const ry = RING.ry - PLAYER_R;
  const edge = Math.hypot((p.x - RING.x) / rx, (p.y - RING.y) / ry);
  if (edge > 1) {
    p.x = RING.x + (p.x - RING.x) / edge;
    p.y = RING.y + (p.y - RING.y) / edge;
  }
  const dx = p.x - RING.x;
  const dy = p.y - RING.y;
  const d = Math.hypot(dx, dy);
  const min = SOCIETY_R + PLAYER_R;
  if (d < min) {
    p.x = RING.x + (d ? dx / d : 0) * min;
    p.y = RING.y + (d ? dy / d : 1) * min;
  }
}

// `input` is a direction: x and y between -1 and 1.
export function movePlayer(p, input, seconds) {
  p.x += input.x * PLAYER_SPEED * seconds;
  p.y += input.y * PLAYER_SPEED * seconds;
  keepInBounds(p);
}

// Turns whatever a client sent into a safe direction no longer than 1.
export function cleanDirection(x, y) {
  const cx = Number.isFinite(x) ? x : 0;
  const cy = Number.isFinite(y) ? y : 0;
  const length = Math.hypot(cx, cy);
  return length > 1 ? { x: cx / length, y: cy / length } : { x: cx, y: cy };
}

export const distanceToSociety = (p) => Math.hypot(p.x - RING.x, p.y - RING.y);
