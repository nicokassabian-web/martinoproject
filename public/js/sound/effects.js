// Every sound effect, built from simple waves and noise. No recordings.
// Each takes an audio context, where to send the sound, and when to start.

const noises = new WeakMap();
export function noise(ctx) {
  if (!noises.has(ctx)) {
    const buffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
    noises.set(ctx, buffer);
  }
  return noises.get(ctx);
}

// Rises to `volume` over `attack` seconds, then dies away by `length`.
function swell(ctx, out, t, { length, volume, attack = 0.005 }) {
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(volume, t + attack);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
  gain.connect(out);
  return gain;
}

// A pitched sound that slides from one frequency to another.
export function tone(ctx, out, t, { type = 'sine', from, to = from, length, ...shape }) {
  const osc = ctx.createOscillator();
  osc.type = type;
  osc.frequency.setValueAtTime(from, t);
  osc.frequency.exponentialRampToValueAtTime(to, t + length);
  osc.connect(swell(ctx, out, t, { length, ...shape }));
  osc.start(t);
  osc.stop(t + length + 0.02);
}

// Filtered noise: thumps, whooshes, crowds.
function hiss(ctx, out, t, { filter = 'bandpass', from, to = from, q = 0.8, length, ...shape }) {
  const source = ctx.createBufferSource();
  source.buffer = noise(ctx);
  source.loop = true;
  const band = ctx.createBiquadFilter();
  band.type = filter;
  band.Q.value = q;
  band.frequency.setValueAtTime(from, t);
  band.frequency.exponentialRampToValueAtTime(to, t + length);
  source.connect(band).connect(swell(ctx, out, t, { length, ...shape }));
  source.start(t, Math.random());
  source.stop(t + length + 0.02);
}

export const EFFECTS = {
  pow(ctx, out, t) {
    tone(ctx, out, t, { from: 175, to: 52, length: 0.18, volume: 0.6 });
    hiss(ctx, out, t, { filter: 'lowpass', from: 2600, to: 500, length: 0.1, volume: 0.45 });
  },
  thud(ctx, out, t) {
    tone(ctx, out, t, { from: 115, to: 36, length: 0.42, volume: 0.8 });
    hiss(ctx, out, t, { filter: 'lowpass', from: 600, to: 200, length: 0.16, volume: 0.4 });
  },
  slip(ctx, out, t) { tone(ctx, out, t, { from: 950, to: 210, length: 0.42, volume: 0.2, attack: 0.02 }); },
  bounce(ctx, out, t) { tone(ctx, out, t, { from: 430, to: 290, length: 0.1, volume: 0.22 }); },
  lift(ctx, out, t) { tone(ctx, out, t, { type: 'triangle', from: 170, to: 410, length: 0.6, volume: 0.16, attack: 0.1 }); },
  join(ctx, out, t) { tone(ctx, out, t, { from: 330, to: 495, length: 0.16, volume: 0.16 }); },

  // Crowds
  clap(ctx, out, t) {
    for (let i = 0; i < 60; i += 1) {
      const at = Math.random() * 1.9;
      hiss(ctx, out, t + at, { from: 900 + Math.random() * 1100, q: 1.4, length: 0.045, volume: 1.3 * (1 - at / 2.4), attack: 0.002 });
    }
  },
  roar(ctx, out, t) {
    hiss(ctx, out, t, { from: 520, to: 780, q: 0.6, length: 2.4, volume: 1.1, attack: 0.5 });
    hiss(ctx, out, t, { from: 1300, to: 1700, q: 0.9, length: 2, volume: 0.45, attack: 0.4 });
  },
  cheer(ctx, out, t) {
    hiss(ctx, out, t, { from: 900, to: 1500, q: 0.8, length: 1.4, volume: 0.7, attack: 0.2 });
    for (const pitch of [260, 330, 392]) tone(ctx, out, t + Math.random() * 0.08, { type: 'triangle', from: pitch, to: pitch * 1.35, length: 0.7, volume: 0.045, attack: 0.1 });
  },
  boo(ctx, out, t) {
    const mouth = ctx.createBiquadFilter();
    mouth.type = 'lowpass';
    mouth.frequency.value = 430;
    mouth.connect(out);
    for (const pitch of [132, 147, 161, 178, 196]) tone(ctx, mouth, t + Math.random() * 0.12, { type: 'sawtooth', from: pitch, to: pitch * 0.8, length: 1.4, volume: 0.1, attack: 0.18 });
  },

  // The dinner
  glass(ctx, out, t) {
    for (const [pitch, volume, length] of [[2093, 0.12, 0.9], [5777, 0.04, 0.5], [9400, 0.015, 0.25]]) tone(ctx, out, t, { from: pitch, length, volume, attack: 0.002 });
  },
  nod(ctx, out, t) {
    tone(ctx, out, t, { type: 'triangle', from: 392, length: 0.28, volume: 0.18 });
    tone(ctx, out, t + 0.13, { type: 'triangle', from: 494, length: 0.42, volume: 0.18 });
  },
  cold(ctx, out, t) {
    tone(ctx, out, t, { from: 110, length: 2.2, volume: 0.24, attack: 0.02 });
    tone(ctx, out, t, { from: 116.5, length: 2.2, volume: 0.2, attack: 0.02 });
    tone(ctx, out, t, { type: 'triangle', from: 233, to: 226, length: 1.4, volume: 0.07, attack: 0.02 });
  },
  tick(ctx, out, t) {
    hiss(ctx, out, t, { filter: 'highpass', from: 3200, length: 0.03, volume: 0.3, attack: 0.001 });
    tone(ctx, out, t, { from: 1500, length: 0.03, volume: 0.08, attack: 0.001 });
  },
  bell(ctx, out, t) {
    for (const [ratio, volume] of [[1, 0.26], [2, 0.14], [2.41, 0.08], [3.02, 0.05], [4.2, 0.03]]) tone(ctx, out, t, { from: 196 * ratio, length: 3.4 / Math.sqrt(ratio), volume, attack: 0.004 });
  },

  // The fight
  swing(ctx, out, t) { hiss(ctx, out, t, { from: 600, to: 2300, q: 1.2, length: 0.2, volume: 1, attack: 0.08 }); },
  warn(ctx, out, t) {
    for (const i of [0, 1]) tone(ctx, out, t + i * 0.2, { type: 'triangle', from: 247, to: 330, length: 0.2, volume: 0.24, attack: 0.02 });
  },
  boom(ctx, out, t) {
    tone(ctx, out, t, { from: 96, to: 28, length: 0.75, volume: 0.85 });
    hiss(ctx, out, t, { filter: 'lowpass', from: 420, to: 120, length: 0.5, volume: 0.45 });
  },
  hurl(ctx, out, t) { hiss(ctx, out, t, { from: 1500, to: 320, q: 1, length: 0.45, volume: 1, attack: 0.05 }); },
  spin(ctx, out, t) { for (const i of [0, 1, 2, 3]) hiss(ctx, out, t + i * 0.24, { from: 420, to: 1300, q: 1.5, length: 0.24, volume: 1.1, attack: 0.1 }); },
  stun(ctx, out, t) {
    tone(ctx, out, t, { type: 'triangle', from: 520, to: 110, length: 0.5, volume: 0.26 });
    for (const i of [0, 1, 2]) tone(ctx, out, t + 0.45 + i * 0.16, { from: 1250, to: 1500, length: 0.08, volume: 0.06 });
  },
  crash(ctx, out, t) {
    for (const at of [0, 0.13, 0.3, 0.46]) EFFECTS.thud(ctx, out, t + at);
    hiss(ctx, out, t, { filter: 'lowpass', from: 2200, to: 260, length: 1, volume: 0.4 });
  },
  clonk(ctx, out, t) {
    tone(ctx, out, t, { type: 'square', from: 260, to: 205, length: 0.08, volume: 0.1 });
    tone(ctx, out, t, { from: 135, to: 88, length: 0.18, volume: 0.45 });
  },
};
