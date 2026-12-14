// Small helpers for movement that depends only on the time.
import { W, H, SCALE } from '../art.js';
import { addPow } from '../art-battle.js';

// The letterbox bars leave this strip of the picture visible.
export const TOP = 60;
export const BOTTOM = 648;
const MID = (TOP + BOTTOM) / 2;

export const clamp01 = (v) => Math.min(1, Math.max(0, v));
export const lerp = (a, b, k) => a + (b - a) * k;
export const ease = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
export const between = (t, from, to) => t >= from && t < to;

// The value at time t, given [time, value] points. `curve` shapes the change between them.
export function track(t, points, curve = ease) {
  if (t <= points[0][0]) return points[0][1];
  for (let i = 1; i < points.length; i += 1) {
    const [t1, v1] = points[i];
    if (t < t1) {
      const [t0, v0] = points[i - 1];
      return lerp(v0, v1, curve((t - t0) / (t1 - t0)));
    }
  }
  return points[points.length - 1][1];
}
export const steady = (k) => k;

// Pictures are painted at double size, so their natural scale is 1 / SCALE.
export const resize = (picture, size, facing = 1) => picture.setScale((size * facing) / SCALE, size / SCALE);

// Points the view at (x, y) without ever showing past the edge of the set.
export function aim(world, x, y, zoom = 1, shake = 0) {
  const halfW = W / 2 / zoom;
  const halfH = (BOTTOM - TOP) / 2 / zoom;
  const cx = Math.min(W - halfW, Math.max(halfW, x));
  const cy = Math.min(H - halfH, Math.max(halfH, y));
  world.setScale(zoom).setPosition(W / 2 - cx * zoom + shake, MID - cy * zoom + shake * 0.6);
}

// Comic impact cards. Each hit is { at, x, y, word, size }.
export function addHits(scene, hits) {
  const cards = hits.map((hit) => ({ ...hit, card: addPow(scene, hit.word).setPosition(hit.x, hit.y) }));
  return {
    parts: cards.map((c) => c.card),
    sounds: hits.map((hit) => [hit.at, hit.word === 'THUD' ? 'thud' : 'pow', hit.size < 1.2 ? 0.6 : 1]),
    // Returns how hard the picture should shake.
    update(t) {
      let shake = 0;
      for (const { at, card, size = 1.3 } of cards) {
        const age = t - at;
        card.setVisible(between(age, 0, 0.85));
        if (!card.visible) continue;
        resize(card, size * track(age, [[0, 0.4], [0.1, 1.2], [0.2, 1]])).setAlpha(1 - clamp01((age - 0.6) / 0.25)).setRotation(Math.sin(at * 9) * 0.16);
        shake += Math.sin(age * 55) * 5 * (1 - clamp01(age / 0.35));
      }
      return shake;
    },
  };
}

// Three balls in the air. Returns the place of ball i relative to the hands.
export function juggled(t, i, height = 90, width = 26) {
  const beat = t / 0.9 + i / 3;
  const k = beat - Math.floor(beat);
  const side = Math.floor(beat) % 2 ? 1 : -1;
  return { x: lerp(-side, side, k) * width, y: -4 * height * k * (1 - k) };
}
