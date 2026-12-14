import { W, H, FONT, addSnow } from '../art.js';
import { TextBox } from '../textbox.js';
import { getQuote } from '../quotes.js';
import { sound, Cues } from '../sound/index.js';
import { FULL_LENGTH, VIEWS, QUOTES, FADES, MUSIC, WIND, CROWD, TITLE } from '../cinema/timetable.js';
import { TOP, BOTTOM, between, clamp01, track } from '../cinema/motion.js';
import { line, nudge } from '../cinema/line.js';
import { peek, ring } from '../cinema/tent.js';
import { snow } from '../cinema/snow.js';

const BUILD = { line, peek, nudge, ring, snow };

// Phase 1. Nothing here is played back: every frame is worked out from the
// shared clock, so all screens match and latecomers land in the right moment.
export class CinematicScene extends Phaser.Scene {
  constructor() { super('cinematic'); }

  create() {
    this.net = this.registry.get('net');
    const { phase } = this.net;
    this.stretch = (phase.endsAt - phase.startedAt) / 1000 / FULL_LENGTH;
    this.cameras.main.setBackgroundColor('#0d0b14');

    this.views = VIEWS.map((view) => {
      const built = BUILD[view.name](this);
      return { ...view, ...built, pieces: [built.root, ...(built.extra || [])] };
    });
    this.cues = new Cues(this.views.flatMap((v) => (v.sounds || []).map(([at, ...rest]) => [v.from + at, ...rest])));
    this.flakes = addSnow(this);
    this.black = this.add.rectangle(W / 2, H / 2, W, H, 0x0d0b14);
    this.bars = [this.add.rectangle(W / 2, 0, W, TOP, 0x050408), this.add.rectangle(W / 2, 0, W, H - BOTTOM, 0x050408)];
    this.quotes = QUOTES.map((q) => ({ ...q, quote: getQuote(q.id) }));
    this.box = new TextBox(this, { x: W / 2, bottom: BOTTOM - 8, width: 900, minHeight: 108, size: 30 });
    this.title = this.add.text(W / 2, H / 2, TITLE.text, { fontFamily: FONT, fontSize: 68, color: '#e6d9bd' }).setOrigin(0.5);
    this.events.once('shutdown', () => this.box.hide());
    this.update();
  }

  update() {
    const t = this.net.elapsed() / 1000 / this.stretch;
    for (const view of this.views) {
      const on = between(t, view.from, view.to);
      view.pieces.forEach((piece) => piece.setVisible(on));
      if (on) { view.update(t - view.from); this.flakes.show(...(view.snow || [0])); }
    }
    if (t >= TITLE.from) this.flakes.show(0);
    this.flakes.update(this.net.elapsed());
    this.black.setAlpha(track(t, FADES));

    const open = track(t, [[0, 0], [1.4, 1]]);
    this.bars[0].setY(TOP * (open - 0.5));
    this.bars[1].setY(H - (H - BOTTOM) * (open - 0.5));

    const now = this.quotes.find((q) => between(t, q.from, q.to));
    if (now) {
      this.box.show(now.quote, t - now.from);
      this.box.root.setAlpha(Math.min(this.box.root.alpha, clamp01((now.to - t) / 0.35)));
    } else this.box.hide();

    this.title.setAlpha(clamp01((t - TITLE.from) / 0.8));

    this.cues.update(t);
    const tune = MUSIC.find((m) => between(t, m.from, m.to));
    sound.ambience({ music: tune && { ...tune, seconds: t - tune.from }, wind: track(t, WIND), murmur: track(t, CROWD) });
  }
}
