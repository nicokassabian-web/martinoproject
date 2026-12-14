import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { Dinner, loadScript } from '../lib/dinner.js';
import { COMPOSURE, dinnerMoment, hasNormalAnswer } from '../public/js/shared/dinner-rules.js';
import { startServer, wait } from './helpers.js';

const script = loadScript(new URL('../public/data/dinner.json', import.meta.url));
const quotes = JSON.parse(fs.readFileSync(new URL('../public/data/quotes.json', import.meta.url), 'utf8')).quotes;
const LENGTH = 120_000;
const ROUND = 18_000;
const startOf = (round) => 6000 + round * ROUND;

function makeDinner(n, extra = {}) {
  const players = new Map(Array.from({ length: n }, (_, i) => [`p${i}`, { id: `p${i}`, connected: true, bot: false, composure: null, ...extra }]));
  return { players, dinner: new Dinner({ players, script, now: 0, length: LENGTH }) };
}
const normalIn = (r) => script.rounds[r].options.findIndex((o) => o.normal);
const impulseIn = (r) => script.rounds[r].options.findIndex((o) => !o.normal);

test('the script has six rounds, one with no normal answer, and uses quotes 7 to 12', () => {
  assert.equal(script.rounds.length, 6);
  assert.equal(script.rounds.filter((r) => !hasNormalAnswer(r)).length, 1);
  assert.deepEqual(script.rounds.map((r) => r.quote).sort(), ['slot10', 'slot11', 'slot12', 'slot7', 'slot8', 'slot9']);
  for (const r of script.rounds) assert.ok(r.options.length >= 3 && r.options.length <= 4);
});

test('no quote text is typed into the dinner script', () => {
  const raw = JSON.stringify(script);
  for (const q of quotes) if (q.text !== 'TODO') assert.ok(!raw.includes(q.text), `${q.id} should only live in quotes.json`);
});

test('the timetable fills the two minutes with 18-second rounds', () => {
  assert.equal(dinnerMoment(5999, LENGTH, 6).part, 'intro');
  for (let r = 0; r < 6; r += 1) {
    assert.equal(dinnerMoment(startOf(r) + 1, LENGTH, 6).round, r);
    assert.equal(dinnerMoment(startOf(r) + 13_000, LENGTH, 6).open, true);
    assert.equal(dinnerMoment(startOf(r) + 14_000, LENGTH, 6).open, false);
  }
  assert.equal(dinnerMoment(114_001, LENGTH, 6).part, 'outro');
});

test('a perfect guest ends at 100, and the impossible round costs everyone', () => {
  const { players, dinner } = makeDinner(2);
  for (let r = 0; r < 6; r += 1) {
    const now = startOf(r) + 4000;
    const good = hasNormalAnswer(script.rounds[r]) ? normalIn(r) : 0;
    const before = players.get('p0').composure;
    assert.equal(dinner.answer('p0', { round: r, option: good }, now).ok, true);
    if (!hasNormalAnswer(script.rounds[r])) assert.equal(players.get('p0').composure, before + COMPOSURE.forced);
    dinner.answer('p1', { round: r, option: impulseIn(r) }, now);
  }
  assert.equal(players.get('p0').composure, 100);
  assert.equal(players.get('p1').composure, 0);
  assert.equal(dinner.stats().average, 50);
});

test('answers are counted once, on time, and only if they exist', () => {
  const { dinner } = makeDinner(1);
  const say = (body, now) => dinner.answer('p0', body, now);
  assert.equal(say({ round: 0, option: 0 }, 3000).error, 'late', 'not during the intro');
  assert.equal(say({ round: 1, option: 0 }, startOf(0) + 2000).error, 'late', 'not for another round');
  for (const option of [9, -1, 1.5, '0', null, undefined]) assert.equal(say({ round: 0, option }, startOf(0) + 2000).ok, false);
  assert.equal(say({ round: 0, option: 0 }, startOf(0) + 14_900).error, 'late');
  assert.equal(say({ round: 0, option: 0 }, startOf(0) + 14_100).ok, true, 'a slow connection gets a little grace');
  assert.equal(say({ round: 0, option: 1 }, startOf(0) + 14_200).error, 'already answered');
});

test('silence costs a little, but not for dropped players or rounds before you joined', () => {
  const { players, dinner } = makeDinner(2);
  players.get('p1').connected = false;
  dinner.step(startOf(0) + 17_000);
  assert.equal(players.get('p0').composure, COMPOSURE.start + COMPOSURE.wrong);
  assert.equal(players.get('p1').composure, COMPOSURE.start);
  players.set('late', { id: 'late', connected: true, composure: null });
  dinner.step(startOf(3) + 1000);
  assert.equal(players.get('late').composure, COMPOSURE.start);
  dinner.step(startOf(4) + 1000);
  assert.equal(players.get('late').composure, COMPOSURE.start + COMPOSURE.wrong);
});

test('a broken dinner.json explains itself', () => {
  const file = new URL(`file://${process.env.TMPDIR || '/tmp'}/dinner-test-${process.pid}.json`);
  const check = (data, message) => { fs.writeFileSync(file, data); assert.throws(() => loadScript(file), message); };
  check('{', /JSON/);
  check('{}', /rounds/);
  check(JSON.stringify({ rounds: [{ line: 'x', options: [{ normal: true, text: 'a' }, { normal: true, text: 'b' }] }] }), /round 1 has more than one/);
  fs.rmSync(file);
});

test('over the network: totals are live, refreshing keeps answers, Composure reaches the fight', async (t) => {
  const srv = await startServer(0.1); // 12-second dinner, 1.8-second rounds
  t.after(() => srv.stop());
  const host = await srv.connect();
  const stats = [];
  host.on('dinner', (s) => stats.push(s));
  const { room } = await host.ask('host:create', { bots: 14 });
  const p = await srv.connect();
  const { you } = await p.ask('player:join', { code: room.code, name: 'Me' });
  await host.ask('host:next', { from: 'lobby' });
  await host.ask('host:next', { from: 'cinematic' });
  await wait(700);
  assert.deepEqual(p.seen.phase.at(-1).data, host.seen.phase.at(-1).data, 'same answer order on every screen');
  const ans = await p.ask('dinner:answer', { round: 0, option: normalIn(0) });
  assert.deepEqual([ans.ok, ans.composure], [true, 46]);
  assert.equal((await host.ask('dinner:answer', { round: 0, option: 0 })).ok, false, 'the host has no seat at the table');

  p.disconnect();
  const p2 = await srv.connect();
  await p2.ask('player:join', { code: room.code, token: you.token });
  const back = await p2.ask('dinner:state');
  assert.equal(back.mine.composure, 46);
  assert.equal(back.mine.picks[0], normalIn(0));

  await wait(1600);
  assert.equal(stats.at(-1).total, 15);
  assert.equal(stats.at(-1).answered[0], 15);
  assert.equal(stats.at(-1).tally[0].reduce((a, b) => a + b), 15);
  assert.ok(!JSON.stringify(stats.at(-1)).includes(you.id), 'nobody can see who picked what');

  await host.ask('host:next', { from: 'dinner' });
  await host.ask('host:next', { from: 'battle' });
  const mine = host.seen.phase.at(-1).data.scores.find((s) => s.id === you.id);
  assert.ok(mine.composure > 30, `carried ${mine.composure} into the fight`);
  await host.ask('host:lobby');
  await host.ask('host:next', { from: 'lobby' });
  assert.equal((await p2.ask('dinner:state')).ok, false);
});
