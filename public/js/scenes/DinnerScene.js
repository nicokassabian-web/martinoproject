import { W, H, FONT, addSpotlight } from '../art.js';
import { addRestaurant, addTable, addGuest, addUndergroundManSeated, placeCards, SEATS, HIS_SEAT, TABLE_Y } from '../art-dinner.js';
import { COMPOSURE, dinnerMoment } from '../shared/dinner-rules.js';
import { COMPOSURE_BONUS } from '../shared/arena-rules.js';
import { sound } from '../sound/index.js';
import { DinnerPanel } from '../dinner-panel.js';
import { getDinner, getQuote } from '../quotes.js';

const SILENT = -1;
const LIT = 0xffffff;
const DIM = 0x8d8396;
const COLD = 0x6f6780;

const ease = (t) => { const k = Math.min(1, Math.max(0, t)); return k * k * (3 - 2 * k); };

export class DinnerScene extends Phaser.Scene {
  constructor() { super('dinner'); }

  create() {
    this.net = this.registry.get('net');
    this.isHost = this.registry.get('role') === 'host';
    this.script = getDinner();
    const { phase } = this.net;
    this.length = phase.endsAt - phase.startedAt;
    this.orders = phase.data.orders;
    this.round = null;
    this.closed = false;
    this.mood = null;
    this.stats = null;
    this.mine = { composure: COMPOSURE.start, picks: [] };
    this.shownComposure = COMPOSURE.start;

    this.buildRoom();
    this.buildHud();
    this.panel = new DinnerPanel({ onPick: this.isHost ? null : (i) => this.pick(i) });
    const offs = [
      this.net.on('dinner', (stats) => { this.stats = stats; this.drawCounts(); }),
      this.net.on('room', () => this.catchUp()), // also fires after a reconnect
    ];
    this.events.once('shutdown', () => { offs.forEach((off) => off()); this.panel.destroy(); });
    this.catchUp();
    this.cameras.main.fadeIn(500, 13, 11, 20);
  }

  // Asks the server what this player has already answered, for refreshes and late arrivals.
  async catchUp() {
    const state = await this.net.ask('dinner:state');
    if (!state.ok || !this.scene.isActive()) return;
    this.stats = state.stats;
    this.drawCounts();
    if (this.isHost) return;
    this.mine = state.mine;
    if (this.round >= 0 && this.mine.picks[this.round] != null) this.showAnswer(false);
  }

  buildRoom() {
    const back = addRestaurant(this);
    this.guests = new Map(SEATS.map(([name, x]) => [name, addGuest(this, name.toLowerCase(), x)]));
    this.him = addUndergroundManSeated(this, HIS_SEAT);
    this.light = addSpotlight(this, W / 2, TABLE_Y + 40, { width: 250 });
    this.gloom = this.add.rectangle(W / 2, H / 2, W * 1.4, H * 1.4, 0x0d0b14, 1).setAlpha(0);
    this.world = this.add.container(0, 0, [
      back, ...[...this.guests.values()].map((g) => g.root), this.him, ...addTable(this, placeCards(this.isHost)), this.gloom, this.light,
    ]);
    // The lower part fades out behind the words.
    const fade = this.add.graphics();
    for (let i = 0; i < 12; i += 1) fade.fillStyle(0x0d0b14, 0.16).fillRect(0, 398 + i * 4, W, H);
    fade.fillStyle(0x0d0b14, 0.9).fillRect(0, 446, W, H);
  }

  buildHud() {
    const text = (x, value, size, origin) => this.add
      .text(x, 34, value, { fontFamily: FONT, fontSize: size, color: '#e6d9bd', stroke: '#0d0b14', strokeThickness: 5 }).setOrigin(origin, 0.5);
    this.label = text(36, this.isHost ? 'Class Composure' : 'Composure', 22, 0);
    this.meterX = 36 + this.label.width + 14;
    this.meter = this.add.graphics();
    this.number = text(this.meterX + 250, '', 24, 0);
    this.change = text(this.meterX + 306, '', 24, 0);
    this.right = text(W - 36, '', 22, 1);
  }

  // ── The rounds ────────────────────────────────────────────

  info() { return this.script.rounds[this.round]; }

  optionText(option) { return option.quote ? getQuote(option.quote).plain : option.text; }

  enter(m) {
    this.part = m.part;
    this.round = m.round;
    this.closed = false;
    this.answered = false;
    this.mood = null;
    this.change.setText('');
    if (m.part !== 'outro') sound.play('glass', 0.8);
    if (m.part === 'intro') { this.panel.message(this.script.intro); return; }
    if (m.part === 'outro') { this.panel.message(this.outroText()); return; }
    const info = this.info();
    this.order = this.orders[m.round];
    this.panel.ask({
      speaker: info.speaker,
      line: info.line,
      choices: this.order.map((i) => ({ text: this.optionText(info.options[i]) })),
    });
    this.drawCounts();
    if (!this.isHost && this.mine.picks[m.round] != null) this.showAnswer(false);
  }

  async pick(place) {
    if (this.answered || this.closed || this.part !== 'round') return;
    const { round } = this;
    this.answered = true;
    this.panel.mark(place, 'picked');
    this.panel.lock();
    const before = this.mine.composure;
    const answer = await this.net.ask('dinner:answer', { round, option: this.order[place] });
    if (round !== this.round) { if (answer.ok) this.mine = answer; return; }
    if (!answer.ok) return; // too late, or the connection dropped: closing time sorts it out
    this.mine = answer;
    const change = answer.composure - before;
    this.change.setText(change > 0 ? `+${change}` : `${change || ''}`.replace('-', '−')).setColor(change > 0 ? '#b3c97a' : '#f0a08e');
    this.showAnswer(true);
  }

  // What a player sees once their answer is in.
  showAnswer(fresh) {
    const info = this.info();
    const option = this.mine.picks[this.round];
    this.answered = true;
    this.panel.lock();
    this.panel.quote(getQuote(info.quote));
    if (option === SILENT) {
      this.react('silence', fresh);
      return;
    }
    const chosen = info.options[option];
    const place = this.order.indexOf(option);
    this.panel.mark(place, 'picked');
    if (chosen.normal) {
      this.react('nod', fresh);
      return;
    }
    this.panel.mark(place, 'impulse');
    this.panel.tag(place, chosen.impulse);
    if (chosen.quote) this.panel.setText(place, getQuote(chosen.quote).text);
    this.react('silence', fresh);
  }

  // Time is up for this round: show everyone the normal answer.
  close() {
    this.closed = true;
    this.panel.lock();
    const info = this.info();
    const normal = info.options.findIndex((o) => o.normal);
    if (normal >= 0) {
      const place = this.order.indexOf(normal);
      this.panel.mark(place, 'normal');
      if (!this.isHost) this.panel.tag(place, 'Normal');
    }
    if (this.isHost) this.closeForHost(info, normal);
    else if (!this.mine.picks[this.round] && this.mine.picks[this.round] !== 0) setTimeout(() => this.catchUp(), 900);
  }

  // ── The projector ─────────────────────────────────────────

  drawCounts() {
    if (!this.isHost || !this.stats || this.part !== 'round') return;
    const { answered, total, tally } = this.stats;
    this.right.setText(`${answered[this.round]} of ${total} answered`);
    if (!this.closed) return; // no hints while people are still choosing
    const info = this.info();
    const favorite = favoriteWrong(info, tally[this.round]);
    this.order.forEach((option, place) => {
      const count = tally[this.round][option];
      const people = count ? `${count} ${count === 1 ? 'person' : 'people'}` : 'nobody';
      const isFavorite = option === favorite;
      this.panel.items[place]?.box.classList.toggle('favorite', isFavorite);
      this.panel.tag(place, isFavorite ? `Class favorite: ${people}` : people);
      if (info.options[option].quote) this.panel.setText(place, getQuote(info.options[option].quote).text);
    });
  }

  closeForHost(info, normal) {
    this.drawCounts();
    const counts = this.stats?.tally[this.round] || [];
    const all = counts.reduce((a, b) => a + b, 0);
    const good = normal >= 0 ? counts[normal] || 0 : 0;
    const nods = all > 0 && good * 2 > all;
    this.react(nods ? 'nod' : 'silence', true);
    this.panel.quote(getQuote(info.quote));
  }

  outroText() {
    if (this.isHost) return this.script.outro;
    const bonus = Math.round(this.mine.composure * COMPOSURE_BONUS);
    return `${this.script.outro} Your Composure is ${this.mine.composure}.\nIt adds ${bonus}% to every swing of your bat.`;
  }

  // ── Every frame ───────────────────────────────────────────

  react(kind, fresh) {
    this.mood = { kind, at: fresh ? this.net.now() : -Infinity };
    if (fresh) sound.play(kind === 'nod' ? 'nod' : 'cold');
  }

  update(time, delta) {
    const m = dinnerMoment(this.net.elapsed(), this.length, this.script.rounds.length);
    if (m.part !== this.part || m.round !== this.round) this.enter(m);
    this.panel.type(m.t / 1000);
    if (m.part === 'round') {
      this.panel.time(m.open ? 1 - m.t / m.answerMs : 0);
      if (!m.open && !this.closed) this.close();
      this.tick(m);
    } else this.right.setText('');
    this.drawTable(time);
    this.drawMeter(delta);
  }

  // The last three seconds to answer tick on the projector.
  tick(m) {
    const left = Math.ceil((m.answerMs - m.t) / 1000);
    if (this.isHost && m.open && left <= 3 && left !== this.ticked) sound.play('tick');
    this.ticked = left;
  }

  drawTable(time) {
    const speaker = this.part === 'round' ? this.info().speaker : null;
    const since = this.mood ? (this.net.now() - this.mood.at) / 1000 : Infinity;
    const nod = this.mood?.kind === 'nod' && since < 1.7;
    // Silence: the room darkens, everyone stares, and the view creeps in on him.
    const cold = this.mood?.kind === 'silence' ? ease(since / 0.8) * (1 - ease((since - 3.1) / 0.9)) : 0;

    // When the table goes silent, so does the restaurant.
    const hush = cold > 0.05;
    sound.ambience({ music: hush ? null : { seconds: time / 1000, tempo: 78, volume: 0.22, muffle: 0.55 }, murmur: hush ? 0 : 0.7 });

    let i = 0;
    for (const [name, guest] of this.guests) {
      const lit = name === speaker || !speaker;
      guest.shade(cold > 0.5 ? COLD : lit ? LIT : DIM);
      const breathing = Math.sin(time / 1100 + i * 1.7) * 1.2;
      const nodding = nod ? Math.abs(Math.sin(since * 7 + i * 0.5)) * 9 : 0;
      guest.root.y = TABLE_Y + 12 + (cold > 0.1 ? 0 : breathing) + nodding;
      const x = this.guests.get(speaker)?.root.x;
      guest.look(cold > 0.1 || lit || x === undefined ? 1 : Math.sign(x - guest.root.x) * 0.9);
      i += 1;
    }
    this.him.y = TABLE_Y + 14 + cold * 7 + Math.sin(time / 900) * 1.2;
    this.gloom.setAlpha(0.12 + cold * 0.36);
    const target = cold > 0.2 || !speaker ? HIS_SEAT : this.guests.get(speaker).root.x;
    this.light.x += (target - this.light.x) * 0.12;

    const zoom = 1 + cold * 0.13;
    const tilt = cold * -0.014;
    const [fx, fy] = [1010, 235];
    this.world.setScale(zoom).setRotation(tilt).setPosition(
      fx - zoom * (fx * Math.cos(tilt) - fy * Math.sin(tilt)),
      fy - zoom * (fx * Math.sin(tilt) + fy * Math.cos(tilt)),
    );
  }

  drawMeter(delta) {
    const value = this.isHost ? this.stats?.average ?? COMPOSURE.start : this.mine.composure;
    this.shownComposure += (value - this.shownComposure) * Math.min(1, delta / 220);
    const w = 236;
    this.meter.clear();
    this.meter.fillStyle(0x0d0b14, 1).fillRoundedRect(this.meterX - 4, 21, w + 8, 27, 5);
    this.meter.fillStyle(0x3a2a35, 1).fillRect(this.meterX, 25, w, 19);
    this.meter.fillStyle(0xc79a4b, 1).fillRect(this.meterX, 25, (w * this.shownComposure) / 100, 19);
    this.number.setText(`${Math.round(this.shownComposure)}`);
  }
}

// The wrong answer most people chose, or null if nobody got it wrong.
function favoriteWrong(info, counts) {
  let best = null;
  info.options.forEach((o, i) => { if (!o.normal && counts[i] > 0 && (best === null || counts[i] > counts[best])) best = i; });
  return best;
}
