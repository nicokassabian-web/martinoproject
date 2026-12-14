import { W, H, FONT, slotColor, texture, place } from '../art.js';
import { addRing, addSociety, addPool } from '../art-battle.js';
import { RING } from '../shared/arena-rules.js';
import { getQuote, worksCited } from '../quotes.js';
import { sound, Cues } from '../sound/index.js';
import { TextBox } from '../textbox.js';
import { caption, captionsOn } from '../caption.js';

// Seconds from the start of the finale. Everything is worked out from the shared
// clock, so every screen (and anyone who joins late) sees the same moment.
const WON = { title: [1.4, 5.4], rebuild: 5.6, quote: 8.6 };
const LOST = { title: [0.5, 4.6], quote: 5 };
const SCORES_FOR = 15;

// Where each part of Society lands when it falls: [dx, dy, rotation]
const FALLEN = [[0, 26, 0], [-196, 78, -1.9], [206, 150, 2.3], [-60, 236, 0.9], [118, 296, 2.75]];

const clamp = (t) => Math.min(1, Math.max(0, t));
const ease = (t) => { const k = clamp(t); return k * k * (3 - 2 * k); };
const fade = (t, from, to, time = 0.5) => clamp((t - from) / time) * clamp((to - t) / time);
function bounce(t) {
  const k = clamp(t);
  if (k < 0.6) return (k / 0.6) ** 2;
  const b = (k - 0.6) / 0.4;
  return 1 - 0.12 * Math.sin(b * Math.PI) * (1 - b);
}

const ordinal = (n) => `${n}${{ 1: 'st', 2: 'nd', 3: 'rd' }[n > 10 && n < 14 ? 0 : n % 10] || 'th'}`;

export class FinaleScene extends Phaser.Scene {
  constructor() { super('finale'); }

  create() {
    this.net = this.registry.get('net');
    this.result = this.net.phase.data || { fell: false, scores: [] };
    this.times = this.result.fell ? WON : LOST;
    this.quote = getQuote('slot13');
    this.scoresAt = this.times.quote + TextBox.readingTime(this.quote);
    this.creditsAt = this.scoresAt + (this.result.scores.length ? SCORES_FOR : 0);

    addRing(this);
    this.light = addPool(this, 620).setPosition(RING.x, RING.y + 100);
    this.society = addSociety(this, RING.x, RING.y - 30);
    this.title = this.text(W / 2, this.result.fell ? 190 : 620, this.result.fell ? 'Society Falls?' : 'Society keeps standing.', 84)
      .setStroke('#0d0b14', 12);
    this.box = new TextBox(this, { x: W / 2, bottom: 660, width: 1060 });
    this.dark = this.add.rectangle(W / 2, H / 2, W, H, 0x0d0b14, 1).setAlpha(0);
    this.scores = this.buildScores();
    this.credits = this.buildCredits();
    this.fallen = false;
    this.events.once('shutdown', () => caption(''));
    // Society crashes down, then clonks back together piece by piece.
    this.cues = new Cues(this.result.fell
      ? [[0.6, 'crash'], [1.3, 'cheer'], ...FALLEN.map((_, i) => [WON.rebuild + i * 1.05 + 1.2, 'clonk'])]
      : [[0.4, 'clap'], [2, 'clap', 0.6]]);
  }

  text(x, y, value, size, color = '#e6d9bd') {
    return this.add.text(x, y, value, { fontFamily: FONT, fontSize: size, color }).setOrigin(0.5);
  }

  // ── Scoreboard ────────────────────────────────────────────

  buildScores() {
    const { scores } = this.result;
    const me = this.registry.get('me');
    const root = this.add.container(0, 0, [this.text(W / 2, 74, 'The performers', 48)]);
    const columns = scores.length > 8 ? 2 : 1;
    const width = 540;
    for (let c = 0; c < columns; c += 1) {
      const left = W / 2 + (columns === 1 ? -width / 2 : c ? 30 : -30 - width);
      const label = (x, value) => root.add(this.text(x, 138, value, 18, '#a69bab').setOrigin(1, 0.5));
      label(left + 400, 'Hits');
      label(left + width, 'Composure');
      scores.slice(c * 8, c * 8 + 8).forEach((s, i) => {
        const y = 178 + i * 60;
        const color = s.id === me ? '#f0c878' : '#e6d9bd';
        root.add([
          this.add.rectangle(left + width / 2, y + 30, width, 1, 0x40344d),
          this.text(left + 30, y, `${c * 8 + i + 1}`, 24, '#a69bab').setOrigin(1, 0.5),
          this.add.circle(left + 54, y, 9, Phaser.Display.Color.HexStringToColor(slotColor(s.slot)).color),
          this.text(left + 76, y, s.name, 28, color).setOrigin(0, 0.5),
          this.text(left + 400, y, `${s.hits}`, 30, color).setOrigin(1, 0.5),
          this.text(left + width, y, s.composure === null ? '–' : `${Math.round(s.composure)}`, 30, color).setOrigin(1, 0.5),
        ]);
      });
    }
    return root.setVisible(false);
  }

  // ── Credits and Works Cited ───────────────────────────────

  buildCredits() {
    const lines = [
      this.text(W / 2, 150, 'The Underground Circus', 62, '#c79a4b'),
      this.text(W / 2, 218, 'A game based on Dostoevsky’s Notes from Underground', 26),
      this.text(W / 2, 372, 'Works Cited', 32),
    ];
    lines.push(this.text(W / 2, 590, 'Vibe coded with Claude', 20, '#a69bab'));
    this.drawCitation();
    lines.push(place(this, W / 2, 400, 'works-cited').setOrigin(0.5, 0));
    return this.add.container(0, 0, lines).setVisible(false);
  }

  // MLA wants an italic title and a hanging indent, which plain game text can't do.
  drawCitation() {
    const width = 860;
    const indent = 46;
    const lineHeight = 40;
    if (this.textures.exists('works-cited')) this.textures.remove('works-cited');
    texture(this, 'works-cited', width, lineHeight * 6, (ctx) => {
      ctx.fillStyle = '#e6d9bd';
      ctx.textBaseline = 'top';
      let x = 0;
      let y = 6;
      for (const { text, italic } of worksCited()) {
        ctx.font = `${italic ? 'italic ' : ''}26px ${FONT}`;
        for (const word of text.match(/\S+\s*|\s+/g) || []) {
          if (x + ctx.measureText(word.trimEnd()).width > width) { x = indent; y += lineHeight; }
          ctx.fillText(word, x, y);
          x += ctx.measureText(word).width;
        }
      }
    });
  }

  // For phones held upright, where the scoreboard is too small to read.
  ownResult() {
    const place = this.result.scores.findIndex((s) => s.id === this.registry.get('me'));
    if (place < 0) return '';
    const { hits, composure } = this.result.scores[place];
    const calm = composure === null ? '' : `\nComposure: ${Math.round(composure)}`;
    return `You came ${ordinal(place + 1)} of ${this.result.scores.length}.\nHits: ${hits}${calm}`;
  }

  // ── Every frame ───────────────────────────────────────────

  update() {
    const t = this.net.elapsed() / 1000;
    const { times } = this;
    this.title.setAlpha(fade(t, ...times.title));
    this.poseSociety(t);
    if (t < this.scoresAt) this.box.show(this.quote, t - times.quote);
    else { this.box.hide(); if (captionsOn()) caption(this.ownResult()); }

    this.cues.update(t);
    const quiet = this.result.fell && t < WON.rebuild + 5.6;
    sound.ambience({ music: quiet ? null : { seconds: t, tempo: 86, volume: 0.4, muffle: 0.3 } });

    const dark = clamp((t - this.scoresAt + 0.5) / 0.6);
    this.dark.setAlpha(dark * 0.93);
    this.scores.setVisible(t >= this.scoresAt && t < this.creditsAt).setAlpha(fade(t, this.scoresAt, this.creditsAt));
    this.credits.setVisible(t >= this.creditsAt).setAlpha(clamp((t - this.creditsAt) / 0.8));
  }

  poseSociety(t) {
    const sway = (i) => Math.sin(t * 1.1 + i * 0.7) * i * 1.6;
    this.society.home.forEach((_, i) => {
      if (!this.result.fell) {
        // A small, satisfied tip of the hat
        const tip = i === 4 ? Math.sin(clamp((t - 2) / 1.6) * Math.PI) : 0;
        this.society.pose(i, sway(i) + tip * 20, -tip * 26, tip * 0.3);
        return;
      }
      const [dx, dy, turn] = FALLEN[i];
      const down = bounce((t - 0.25 - (4 - i) * 0.1) / 0.9);
      // It comes back one piece at a time, from the bottom up, without hurry.
      const back = ease((t - this.times.rebuild - i * 1.05) / 1.3);
      const away = down * (1 - back);
      const hop = Math.sin(back * Math.PI) * -46;
      this.society.pose(i, dx * away + sway(i) * (1 - away), dy * away + hop, turn * away);
    });
    if (this.result.fell && t > 0.9 && t < 1.4 && !this.fallen) {
      this.fallen = true;
      this.cameras.main.shake(350, 0.009);
    }
  }
}
