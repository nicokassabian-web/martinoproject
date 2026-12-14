import fs from 'node:fs';
import { COMPOSURE, dinnerMoment, hasNormalAnswer } from '../public/js/shared/dinner-rules.js';

const GRACE_MS = 600; // an answer sent at the last moment still counts after its trip here
const BOT_SENSE = 0.5; // how often a bot gives the normal answer
const SILENT = -1;

// Reads dinner.json and says plainly what is wrong if it can't be used.
export function loadScript(file) {
  const script = JSON.parse(fs.readFileSync(file, 'utf8'));
  if (!script.rounds?.length) throw new Error('it needs a list of "rounds"');
  script.rounds.forEach((r, i) => {
    const where = `round ${i + 1}`;
    if (!r.line) throw new Error(`${where} has no "line"`);
    if (!(r.options?.length >= 2 && r.options.length <= 4)) throw new Error(`${where} needs 2 to 4 options`);
    if (r.options.filter((o) => o.normal).length > 1) throw new Error(`${where} has more than one "normal" answer`);
    if (r.options.some((o) => !o.text && !o.quote)) throw new Error(`${where} has an option with no "text" or "quote"`);
  });
  return script;
}

function shuffled(count, random) {
  const list = Array.from({ length: count }, (_, i) => i);
  for (let i = count - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

// One dinner. Keeps everyone's answers and is the only place Composure changes.
export class Dinner {
  constructor({ players, script, now, length, random = Math.random }) {
    Object.assign(this, { players, script, startedAt: now, length, random });
    // Everyone sees the answers in the same shuffled order.
    this.orders = script.rounds.map((r) => shuffled(r.options.length, random));
    this.picks = script.rounds.map(() => new Map()); // player id -> option, or SILENT
    this.botPlans = new Map();
    this.settled = 0; // rounds in which silence has already been counted
    this.joinedAt = new Map();
    for (const p of players.values()) this.seat(p, 0);
  }

  seat(player, round) {
    player.composure = COMPOSURE.start;
    this.joinedAt.set(player.id, round);
  }

  moment(now) { return dinnerMoment(now - this.startedAt, this.length, this.script.rounds.length); }

  answer(playerId, { round, option }, now) {
    const player = this.players.get(playerId);
    const m = this.moment(now);
    if (!player || m.part !== 'round' || round !== m.round || m.t > m.answerMs + GRACE_MS) return { ok: false, error: 'late' };
    const choice = this.script.rounds[round].options[option];
    if (!Number.isInteger(option) || !choice) return { ok: false, error: 'unknown' };
    if (!this.joinedAt.has(playerId)) this.seat(player, round);
    if (this.picks[round].has(playerId)) return { ok: false, error: 'already answered' };
    this.record(player, round, option);
    return { ok: true, ...this.mine(playerId) };
  }

  record(player, round, option) {
    const info = this.script.rounds[round];
    this.picks[round].set(player.id, option);
    let change = COMPOSURE.wrong;
    if (!hasNormalAnswer(info)) change = COMPOSURE.forced;
    else if (info.options[option]?.normal) change = COMPOSURE.right;
    player.composure = Math.min(100, Math.max(0, player.composure + change));
    this.changed = true;
  }

  // Called a few times a second: bots answer, and silence is counted when a
  // round closes. Returns true if there is something new to show.
  step(now) {
    const m = this.moment(now);
    for (const p of this.players.values()) if (!this.joinedAt.has(p.id)) { this.seat(p, Math.max(0, m.round)); this.changed = true; }
    if (m.part === 'round') this.runBots(m);

    const closed = m.part === 'outro' ? this.script.rounds.length
      : m.part === 'round' && m.t > m.answerMs + GRACE_MS ? m.round + 1 : Math.max(0, m.round);
    for (; this.settled < closed; this.settled += 1) {
      for (const p of this.players.values()) {
        if (p.connected && this.joinedAt.get(p.id) <= this.settled && !this.picks[this.settled].has(p.id)) this.record(p, this.settled, SILENT);
      }
      this.changed = true;
    }
    const news = this.changed;
    this.changed = false;
    return news;
  }

  runBots({ round, t, answerMs }) {
    for (const p of this.players.values()) {
      if (!p.bot || this.picks[round].has(p.id)) continue;
      const key = `${p.id}:${round}`;
      if (!this.botPlans.has(key)) this.botPlans.set(key, answerMs * (0.15 + this.random() * 0.75));
      if (t < this.botPlans.get(key)) continue;
      const { options } = this.script.rounds[round];
      const normal = options.findIndex((o) => o.normal);
      const others = options.map((_, i) => i).filter((i) => i !== normal);
      const sensible = normal >= 0 && this.random() < BOT_SENSE;
      this.record(p, round, sensible ? normal : others[Math.floor(this.random() * others.length)]);
    }
  }

  // What the whole room may know: totals only, never who picked what.
  stats() {
    const here = [...this.players.values()].filter((p) => p.connected);
    const sum = here.reduce((total, p) => total + (p.composure ?? COMPOSURE.start), 0);
    return {
      average: here.length ? Math.round(sum / here.length) : COMPOSURE.start,
      total: here.length,
      answered: this.picks.map((picks) => [...picks.values()].filter((o) => o !== SILENT).length),
      tally: this.picks.map((picks, r) => {
        const counts = this.script.rounds[r].options.map(() => 0);
        for (const option of picks.values()) if (option !== SILENT) counts[option] += 1;
        return counts;
      }),
    };
  }

  mine(playerId) {
    const player = this.players.get(playerId);
    return {
      composure: player?.composure ?? null,
      picks: this.picks.map((picks) => picks.get(playerId) ?? null),
    };
  }
}
