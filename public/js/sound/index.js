// Plays sounds and music, and looks after the sound button.
// The projector starts with sound on. Players start with it off, because
// sixteen laptops playing at once would be a mess.
import { EFFECTS, noise } from './effects.js';
import { playWaltz } from './waltz.js';

const AHEAD = 0.25; // seconds of music scheduled in advance, so slow frames don't break it

const store = {
  get(key) { try { return localStorage.getItem(key); } catch { return null; } },
  set(key, value) { try { localStorage.setItem(key, value); } catch { /* private mode */ } },
};

class Sound {
  on = false;
  ctx = null;

  setup(button, role) {
    this.button = button;
    this.key = `circus.sound.${role}`;
    this.on = (store.get(this.key) ?? (role === 'host' ? 'on' : 'off')) === 'on';
    this.label();
    button.addEventListener('click', () => { this.toggle(); button.blur(); });
    window.addEventListener('keydown', (e) => { if (e.code === 'KeyM' && !e.repeat && !e.target.closest?.('input')) this.toggle(); });
    // Browsers keep a page silent until someone clicks or types on it.
    for (const type of ['pointerdown', 'keydown']) window.addEventListener(type, () => this.wake(), { capture: true });
  }

  label() {
    this.button.textContent = this.on ? 'Sound on' : 'Sound off';
    this.button.setAttribute('aria-pressed', `${this.on}`);
  }

  toggle() {
    this.on = !this.on;
    store.set(this.key, this.on ? 'on' : 'off');
    this.label();
    if (this.on) this.wake(); else this.ctx?.suspend();
  }

  wake() {
    if (!this.on) return;
    if (!this.ctx) this.build();
    if (this.ctx.state !== 'running') this.ctx.resume();
  }

  get ready() { return this.on && this.ctx?.state === 'running'; }

  build() {
    const ctx = new AudioContext();
    this.ctx = ctx;
    const limit = ctx.createDynamicsCompressor();
    const all = ctx.createGain();
    all.gain.value = 0.8;
    all.connect(limit).connect(ctx.destination);
    this.effects = ctx.createGain();
    this.effects.connect(all);

    // Music goes through a filter, so it can sound as if it's behind canvas.
    this.musicLevel = ctx.createGain();
    this.musicLevel.gain.value = 0;
    this.canvas = ctx.createBiquadFilter();
    this.canvas.type = 'lowpass';
    this.musicLevel.connect(this.canvas).connect(all);

    const bed = (filter, frequency, q) => {
      const source = ctx.createBufferSource();
      source.buffer = noise(ctx);
      source.loop = true;
      const band = ctx.createBiquadFilter();
      band.type = filter;
      band.frequency.value = frequency;
      band.Q.value = q;
      const level = ctx.createGain();
      level.gain.value = 0;
      source.connect(band).connect(level).connect(all);
      source.start();
      return { level, band };
    };
    this.wind = bed('bandpass', 420, 1.6);
    this.murmur = bed('bandpass', 360, 0.7);
    // The wind rises and falls on its own.
    const gust = ctx.createOscillator();
    const depth = ctx.createGain();
    gust.frequency.value = 0.13;
    depth.gain.value = 190;
    gust.connect(depth).connect(this.wind.band.frequency);
    gust.start();
  }

  // A single effect, such as play('pow').
  play(name, volume = 1) {
    if (!this.ready) return;
    const level = this.ctx.createGain();
    level.gain.value = volume;
    level.connect(this.effects);
    EFFECTS[name](this.ctx, level, this.ctx.currentTime + 0.01);
    setTimeout(() => level.disconnect(), 5000);
  }

  // What should be heard right now. Scenes call this every frame.
  // music: { seconds, tempo, volume, muffle } or nothing for silence
  ambience({ music = null, wind = 0, murmur = 0 }) {
    if (!this.ready) { this.tempo = null; return; }
    this.slide(this.wind.level.gain, wind * 0.3, 0.4);
    this.slide(this.murmur.level.gain, murmur * 0.09, 0.15);
    this.slide(this.musicLevel.gain, music ? music.volume : 0, music ? 0.12 : 0.03);
    if (!music) { this.tempo = null; return; }
    this.slide(this.canvas.frequency, 9000 * 0.045 ** (music.muffle || 0), 0.1);

    const { seconds, tempo } = music;
    const beat = (seconds * tempo) / 60;
    const until = beat + (AHEAD * tempo) / 60;
    // Start from here after a change of tempo, a jump in the clock, or a pause.
    if (this.tempo !== tempo || this.nextBeat < beat - 0.5 || this.nextBeat > until + 1) this.nextBeat = beat;
    this.tempo = tempo;
    if (until <= this.nextBeat) return;
    const startAt = this.ctx.currentTime + Math.max(0, ((this.nextBeat - beat) * 60) / tempo);
    playWaltz(this.ctx, this.musicLevel, { from: this.nextBeat, to: until, startAt, tempo });
    this.nextBeat = until;
  }

  slide(param, value, time) {
    if (param.goal !== undefined && Math.abs(param.goal - value) < 0.004 * Math.max(1, value)) return;
    param.goal = value;
    param.setTargetAtTime(value, this.ctx.currentTime, time);
  }
}

export const sound = new Sound();

// Plays each [time, name, volume] as the clock passes it. A jump in time (a late
// arrival, a hidden tab) stays quiet instead of playing everything it skipped.
export class Cues {
  constructor(list) { this.list = list; this.last = null; }

  update(t) {
    if (this.last !== null && t > this.last && t - this.last < 0.5) {
      for (const [at, name, volume] of this.list) if (at > this.last && at <= t) sound.play(name, volume);
    }
    this.last = t;
  }
}
