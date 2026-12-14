// An original tired little circus waltz in D minor: 16 bars of three beats.
import { tone } from './effects.js';

const CHORDS = {
  Dm: { bass: [38, 45], notes: [57, 62, 65] },
  Gm: { bass: [43, 38], notes: [58, 62, 67] },
  A7: { bass: [45, 40], notes: [55, 61, 64] },
  D7: { bass: [38, 45], notes: [57, 60, 66] },
};
const HARMONY = ['Dm', 'Dm', 'Gm', 'Dm', 'A7', 'A7', 'Dm', 'A7', 'Dm', 'D7', 'Gm', 'Gm', 'Dm', 'A7', 'Dm', 'Dm'];

// Each bar of melody: [beat, note, how many beats it lasts]
const MELODY = [
  [[0, 69, 1.5], [1.5, 70, 0.5], [2, 69, 1]], [[0, 65, 2], [2, 62, 1]], [[0, 67, 1], [1, 70, 1], [2, 74, 1]], [[0, 69, 2.6]],
  [[0, 67, 1.5], [1.5, 69, 0.5], [2, 67, 1]], [[0, 64, 2], [2, 61, 1]], [[0, 62, 1], [1, 65, 1], [2, 69, 1]], [[0, 64, 2], [2, 68, 1]],
  [[0, 69, 1.5], [1.5, 70, 0.5], [2, 69, 1]], [[0, 72, 2], [2, 69, 1]], [[0, 70, 1], [1, 74, 1], [2, 79, 1]], [[0, 77, 2], [2, 74, 1]],
  [[0, 69, 1], [1, 74, 1], [2, 77, 1]], [[0, 76, 1], [1, 73, 1], [2, 67, 1]], [[0, 65, 1.5], [1.5, 64, 0.5], [2, 62, 1]], [[0, 62, 2]],
];

export const LOOP_BEATS = HARMONY.length * 3;

const NOTES = HARMONY.flatMap((name, bar) => {
  const { bass, notes } = CHORDS[name];
  return [
    { beat: bar * 3, note: bass[bar % 2], length: 0.9, part: 'bass' },
    ...[1, 2].flatMap((b) => notes.map((note) => ({ beat: bar * 3 + b, note, length: 0.45, part: 'chord' }))),
    ...MELODY[bar].map(([beat, note, length]) => ({ beat: bar * 3 + beat, note, length, part: 'melody' })),
  ];
});

const pitch = (note) => 440 * 2 ** ((note - 69) / 12);

const PLAY = {
  bass(ctx, out, t, hz, length) { tone(ctx, out, t, { type: 'triangle', from: hz, length, volume: 0.34, attack: 0.012 }); },
  chord(ctx, out, t, hz, length) { tone(ctx, out, t, { type: 'triangle', from: hz, length, volume: 0.07, attack: 0.012 }); },
  // Two reeds slightly out of tune with each other, like an old accordion
  melody(ctx, out, t, hz, length) {
    for (const drift of [0.9965, 1.0045]) {
      const reed = ctx.createOscillator();
      const gain = ctx.createGain();
      reed.type = 'sawtooth';
      reed.frequency.value = hz * drift;
      gain.gain.setValueAtTime(0, t);
      gain.gain.linearRampToValueAtTime(0.07, t + 0.04);
      gain.gain.setValueAtTime(0.06, t + Math.max(0.05, length * 0.8));
      gain.gain.linearRampToValueAtTime(0, t + length);
      reed.connect(gain).connect(out);
      reed.start(t);
      reed.stop(t + length + 0.02);
    }
  },
};

// Schedules every note between two beats. `startAt` is the audio time of beat `from`.
export function playWaltz(ctx, out, { from, to, startAt, tempo }) {
  const second = 60 / tempo;
  for (let loop = Math.floor(from / LOOP_BEATS); loop * LOOP_BEATS < to; loop += 1) {
    for (const n of NOTES) {
      const beat = loop * LOOP_BEATS + n.beat;
      if (beat >= from && beat < to) PLAY[n.part](ctx, out, startAt + (beat - from) * second, pitch(n.note), n.length * second);
    }
  }
}
