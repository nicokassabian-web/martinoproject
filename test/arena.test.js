import test from 'node:test';
import assert from 'node:assert/strict';
import { Arena } from '../lib/arena.js';
import * as R from '../public/js/shared/arena-rules.js';
import { startServer, wait } from './helpers.js';

const TICK = 1000 / 15;

function makeArena(n, extra = {}) {
  const players = new Map(Array.from({ length: n }, (_, i) => {
    const id = `p${i}`;
    return [id, { id, slot: i, name: id, bot: false, connected: true, composure: null, ...extra }];
  }));
  const arena = new Arena({ players, hpPerPlayer: 500, now: 0 });
  arena.nextAttackAt = Infinity; // attacks are switched on by the tests that need them
  return { arena, players, f: (i) => arena.fighters.get(`p${i}`) };
}

function run(arena, from, to) {
  let t = from;
  while (t < to) { t = Math.min(to, t + TICK); arena.step(t); }
  return t;
}

const standAt = (f, angle, distance) => {
  f.x = R.RING.x + Math.cos(angle) * distance;
  f.y = R.RING.y + Math.sin(angle) * distance;
};

test('players move at normal speed whatever a client sends, and stay in the ring', () => {
  const { arena, f } = makeArena(1);
  standAt(f(0), 0, 300);
  const x = f(0).x;
  arena.input('p0', { x: 1e9, y: 0 });
  run(arena, 0, 500);
  assert.ok(Math.abs(f(0).x - x - R.PLAYER_SPEED * 0.5) < 1);
  run(arena, 500, 8000);
  assert.ok(R.insideRing(f(0).x, f(0).y, R.PLAYER_R - 0.1));
  for (const bad of [{ x: NaN, y: 'a' }, { x: null }, {}, { x: Infinity, y: -Infinity }]) arena.input('p0', bad);
  arena.step(8100);
  assert.ok(Number.isFinite(f(0).x) && Number.isFinite(f(0).y));
  arena.input('p0', { x: -1, y: 0 });
  run(arena, 8100, 14000);
  assert.ok(R.distanceToSociety(f(0)) >= R.SOCIETY_R + R.PLAYER_R - 0.1, 'nobody walks through Society');
});

test('swings respect the cooldown, need range, and Composure adds a small bonus', () => {
  const damage = (composure) => {
    const { arena, f } = makeArena(1, { composure });
    standAt(f(0), 1, 130);
    arena.input('p0', { x: 0, y: 0, swing: true });
    run(arena, 0, 5000);
    assert.ok(f(0).hits >= 9 && f(0).hits <= 12, `${f(0).hits} hits in 5s`);
    return (arena.maxHp - arena.hp) / f(0).hits;
  };
  assert.equal(damage(null), 10);
  assert.equal(damage(100), 12.5);

  const far = makeArena(1);
  standAt(far.f(0), 0, 400);
  far.arena.input('p0', { swing: true });
  run(far.arena, 0, 1000);
  assert.equal(far.f(0).hits, 0);
  assert.ok(far.f(0).swings > 0);
});

test('a tap shorter than one tick still swings once', () => {
  const { arena, f } = makeArena(1);
  standAt(f(0), 0, 130);
  arena.input('p0', { swing: true });
  arena.input('p0', { swing: false });
  run(arena, 0, 2000);
  assert.equal(f(0).swings, 1);
});

test('each attack warns first, stuns for two seconds, then leaves a safe moment', () => {
  const cases = {
    shockwave: { attack: { id: 0, kind: 'shockwave', at: 0 }, distance: 150, warn: R.SHOCKWAVE.warnMs },
    bricks: { attack: { id: 0, kind: 'bricks', at: 0, angles: [0], gone: [] }, distance: 400, warn: R.BRICKS.warnMs },
    sign: { attack: { id: 0, kind: 'sign', at: 0, from: 0, dir: 1 }, distance: 190, warn: R.SIGN.warnMs },
  };
  for (const [name, { attack, distance, warn }] of Object.entries(cases)) {
    const { arena, f } = makeArena(1);
    standAt(f(0), 0, distance);
    arena.attacks.push(attack);
    let t = run(arena, 0, warn - 10);
    assert.equal(f(0).stuns, 0, `${name} never hits during its warning`);
    while (!f(0).stuns && t < 9000) { t += TICK; arena.step(t); }
    assert.equal(f(0).stuns, 1, `${name} hits someone who stays put`);
    assert.ok(Math.abs(f(0).stunnedUntil - t - 2000) < 0.01);
    const before = f(0).swings;
    arena.input('p0', { x: 0, y: 0, swing: true });
    run(arena, t, t + 1900);
    assert.equal(f(0).swings, before, 'no swinging while stunned');
    assert.equal(arena.snapshot(t + 2100).f[0][3], 2, 'safe for a moment afterwards');
  }
});

test('every attack can be dodged from anywhere around Society', () => {
  // Outside this distance neither the shockwave nor the sign can reach...
  const reach = Math.max(R.SHOCKWAVE.radius + R.SHOCKWAVE.band / 2, R.SIGN.orbit + R.SIGN.r) + R.PLAYER_R;
  // ...and it still fits inside the ring at its narrowest point.
  assert.ok(reach <= R.RING.ry - R.PLAYER_R + 1, `needs ${reach}, has ${R.RING.ry - R.PLAYER_R}`);
  const run = (R.SHOCKWAVE.radius + 30 - (R.SOCIETY_R + R.PLAYER_R)) / R.PLAYER_SPEED;
  assert.ok(run * 1000 < R.SHOCKWAVE.warnMs * 0.6, 'and the warning leaves time to get there');
});

test('dropped players are left alone, and late players join the fight', () => {
  const { arena, players, f } = makeArena(2);
  standAt(f(0), 0, 150);
  players.get('p0').connected = false;
  arena.attacks.push({ id: 0, kind: 'shockwave', at: 0 });
  run(arena, 0, 2500);
  assert.equal(f(0).stuns, 0);
  players.set('late', { id: 'late', slot: 9, name: 'Late', connected: true, composure: null });
  arena.step(2600);
  assert.equal(arena.snapshot(2600).f.length, 3);
});

test('the fight over the network: steady ticks, and no client can set a position', async (t) => {
  const srv = await startServer(0.1); // battle lasts 6 seconds
  t.after(() => srv.stop());
  const host = await srv.connect();
  const { room } = await host.ask('host:create', { bots: 14 });
  const p = await srv.connect();
  const me = (await p.ask('player:join', { code: room.code, name: 'Me' })).you;
  const snaps = [];
  p.on('arena', (s) => snaps.push({ ...s, at: Date.now() }));
  await host.ask('host:next', { from: 'lobby' });
  await host.ask('host:next', { from: 'cinematic' });
  await host.ask('host:next', { from: 'dinner' });
  await wait(300);
  const mine = () => snaps.at(-1).f.find((x) => x[0] === me.slot);
  const start = mine();
  p.emit('input', { x: 0, y: 0, px: 640, py: 405, hp: 0, hits: 99, stunnedUntil: 0 });
  p.emit('input', null);
  p.emit('input', [1, 2], 'junk');
  await wait(300);
  assert.deepEqual(mine().slice(1, 3), start.slice(1, 3));
  assert.equal(mine()[5], 0);
  p.emit('input', { x: 640 - start[1], y: 405 - start[2], swing: true });
  await wait(2400);
  assert.ok(mine()[5] > 0, 'walking up to Society and swinging lands hits');
  const span = snaps.at(-1).at - snaps[0].at;
  const rate = (snaps.length - 1) / (span / 1000);
  assert.ok(rate > 13 && rate < 16, `${rate.toFixed(1)} updates per second`);
  assert.ok(JSON.stringify(snaps.at(-1)).length < 1200, 'updates stay small');

  await wait(3600);
  const end = host.seen.phase.at(-1);
  assert.equal(end.name, 'finale');
  assert.equal(end.data.fell, false, 'time ran out');
  assert.equal(end.data.scores.length, 15);
  const late = await srv.connect();
  const joined = await late.ask('player:join', { code: room.code, name: 'Late' });
  assert.deepEqual(joined.phase.data, end.data, 'late joiners see the same result');
  const count = snaps.length;
  await wait(300);
  assert.equal(snaps.length, count, 'the fight stops when the phase ends');
});

test('Society falling ends the fight early', async (t) => {
  const srv = await startServer(1, { SOCIETY_HP: 40 });
  t.after(() => srv.stop());
  const host = await srv.connect();
  await host.ask('host:create', { bots: 16 });
  for (const from of ['lobby', 'cinematic', 'dinner']) await host.ask('host:next', { from });
  const began = Date.now();
  while (host.seen.phase.at(-1).name !== 'finale' && Date.now() - began < 59000) await wait(100);
  const end = host.seen.phase.at(-1);
  assert.equal(end.name, 'finale');
  assert.equal(end.data.fell, true);
  assert.equal(end.data.hpLeft, 0);
  assert.ok(end.data.scores[0].hits >= end.data.scores.at(-1).hits);
  assert.ok(Date.now() - began < 30000, 'well before the one-minute timer');
});
