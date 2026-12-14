import test from 'node:test';
import assert from 'node:assert/strict';
import { startServer, wait } from './helpers.js';

async function withServer(t, scale) {
  const srv = await startServer(scale);
  t.after(() => srv.stop());
  return srv;
}

test('host makes a room with 15 bots and one real player fills it', async (t) => {
  const srv = await withServer(t);
  const host = await srv.connect();
  const made = await host.ask('host:create', { bots: 15 });
  assert.match(made.room.code, /^[A-Z]{4}$/);
  assert.equal(made.room.players.length, 15);

  const p = await srv.connect();
  const joined = await p.ask('player:join', { code: made.room.code.toLowerCase(), name: '  Nadryv ' });
  assert.equal(joined.ok, true);
  assert.equal(joined.you.name, 'Nadryv');
  assert.equal(joined.room.players.length, 16);
  assert.equal(new Set(joined.room.players.map((x) => x.slot)).size, 16);
  assert.ok(!JSON.stringify(joined.room).includes(joined.you.token), 'tokens are never broadcast');
});

test('real players replace bots, then the 17th person is turned away', async (t) => {
  const srv = await withServer(t);
  const host = await srv.connect();
  const { room } = await host.ask('host:create', { bots: 16 });
  const people = await Promise.all(Array.from({ length: 17 }, () => srv.connect()));
  const answers = [];
  for (const p of people) answers.push(await p.ask('player:join', { code: room.code, name: 'Same' }));
  assert.equal(answers.filter((a) => a.ok).length, 16);
  assert.match(answers[16].error, /full/);
  const names = host.seen.room.at(-1).players.map((x) => x.name);
  assert.equal(new Set(names).size, 16, 'duplicate nicknames are made unique');
  assert.ok(host.seen.room.at(-1).players.every((x) => !x.bot));
});

test('the timer runs every phase in order and all screens hear it together', async (t) => {
  const srv = await withServer(t, 0.005); // 120s -> 600ms, 60s -> 300ms
  const host = await srv.connect();
  const { room } = await host.ask('host:create', { bots: 3 });
  const players = await Promise.all(Array.from({ length: 12 }, () => srv.connect()));
  await Promise.all(players.map((p, i) => p.ask('player:join', { code: room.code, name: `P${i}` })));
  await host.ask('host:next', { from: 'lobby' });
  await wait(1900);
  const order = ['cinematic', 'dinner', 'battle', 'finale'];
  for (const s of [host, ...players]) assert.deepEqual(s.seen.phase.map((x) => x.name), order);
  order.forEach((_, i) => {
    const times = [host, ...players].map((s) => s.seen.phase[i].at);
    assert.ok(Math.max(...times) - Math.min(...times) < 60, 'screens change phase together');
  });
  const [c, d, b, f] = host.seen.phase;
  assert.ok(Math.abs(d.startedAt - c.endsAt) < 40 && Math.abs(b.startedAt - d.endsAt) < 40);
  assert.equal(b.endsAt - b.startedAt, 300);
  assert.equal(f.endsAt, null);
});

test('a double click on Next moves on one phase only, and players cannot press it', async (t) => {
  const srv = await withServer(t);
  const host = await srv.connect();
  const { room } = await host.ask('host:create');
  const p = await srv.connect();
  await p.ask('player:join', { code: room.code, name: 'Sneak' });
  assert.equal((await p.ask('host:next', { from: 'lobby' })).ok, false);
  const [a, b] = await Promise.all([host.ask('host:next', { from: 'lobby' }), host.ask('host:next', { from: 'lobby' })]);
  assert.deepEqual([a.ok, b.ok], [true, false]);
  await wait(50);
  assert.deepEqual(host.seen.phase.map((x) => x.name), ['cinematic']);
});

test('late joiners and dropped players land in the current phase', async (t) => {
  const srv = await withServer(t);
  const host = await srv.connect();
  const { room, token } = await host.ask('host:create');
  const p = await srv.connect();
  const first = await p.ask('player:join', { code: room.code, name: 'Liza' });
  await host.ask('host:next', { from: 'lobby' });
  await host.ask('host:next', { from: 'cinematic' });

  const late = await srv.connect();
  const lateAns = await late.ask('player:join', { code: room.code, name: 'Late' });
  assert.equal(lateAns.phase.name, 'dinner');
  assert.ok(lateAns.phase.endsAt > lateAns.phase.now);

  p.disconnect();
  await wait(50);
  assert.equal(host.seen.room.at(-1).players.find((x) => x.name === 'Liza').connected, false);
  const p2 = await srv.connect();
  const back = await p2.ask('player:join', { code: room.code, token: first.you.token });
  assert.equal(back.you.id, first.you.id, 'same seat');
  assert.equal(back.phase.name, 'dinner');

  host.disconnect();
  const host2 = await srv.connect();
  assert.equal((await host2.ask('host:resume', { code: room.code, token: 'wrong' })).ok, false);
  const resumed = await host2.ask('host:resume', { code: room.code, token });
  assert.equal(resumed.phase.name, 'dinner');
  assert.equal(resumed.room.players.length, 2);
});

test('the newest tab wins a seat, and the host can remove a player', async (t) => {
  const srv = await withServer(t);
  const host = await srv.connect();
  const { room } = await host.ask('host:create');
  const a = await srv.connect();
  const ans = await a.ask('player:join', { code: room.code, name: 'Twin' });
  const b = await srv.connect();
  await b.ask('player:join', { code: room.code, token: ans.you.token });
  await wait(50);
  assert.match(a.seen.removed[0].reason, /another tab/);
  a.disconnect();
  await wait(50);
  assert.equal(host.seen.room.at(-1).players[0].connected, true, 'closing the old tab does not drop the seat');
  await host.ask('host:kick', { id: ans.you.id });
  await wait(50);
  assert.match(b.seen.removed[0].reason, /host removed/);
  assert.equal(host.seen.room.at(-1).players.length, 0);
});

test('nonsense messages are refused and do not crash the server', async (t) => {
  const srv = await withServer(t);
  const s = await srv.connect();
  for (const ev of ['host:create', 'host:resume', 'host:next', 'host:lobby', 'host:kick', 'player:join', 'player:leave', 'sync']) {
    s.emit(ev); s.emit(ev, null); s.emit(ev, 5, 'x'); s.emit(ev, { code: {}, name: [], token: 9, bots: 'NaN', from: {}, id: {} });
  }
  assert.equal((await s.ask('player:join', { code: 'ZZZZ', name: 'x' })).ok, false);
  const { room } = await s.ask('host:create', { bots: 1e9 });
  assert.equal(room.players.length, 16);
  const p = await srv.connect();
  assert.match((await p.ask('player:join', { code: room.code, name: '\u0000 ‮\n' })).error, /nickname/);
  assert.ok(!srv.log().includes('Error'), srv.log());
});
