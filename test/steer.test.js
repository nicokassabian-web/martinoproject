import test from 'node:test';
import assert from 'node:assert/strict';
import { goalAt, inReach, steerTo } from '../public/js/steer.js';
import { RING, HIT_RANGE, movePlayer, distanceToSociety, insideRing } from '../public/js/shared/arena-rules.js';

const run = (me, goal, seconds, done = () => false) => {
  for (let t = 0; t < seconds; t += 1 / 60) { if (done()) return t; movePlayer(me, steerTo(me, goal), 1 / 60); }
  return null;
};

test('clicking Society runs into range from anywhere', () => {
  for (let a = 0; a < 6.28; a += 0.4) {
    const me = { x: RING.x + Math.cos(a) * 540, y: RING.y + Math.sin(a) * 240 };
    const goal = goalAt(RING.x, RING.y - 150);
    assert.equal(goal.society, true);
    assert.notEqual(run(me, goal, 3, () => inReach(me)), null, `reached from angle ${a.toFixed(1)}`);
    assert.ok(distanceToSociety(me) < HIT_RANGE);
  }
});

test('clicking the far side of the floor goes around Society and stops there', () => {
  for (let a = 0; a < 6.28; a += 0.3) {
    for (const turn of [Math.PI, 2.4, -2.9]) {
      const me = { x: RING.x + Math.cos(a) * 200, y: RING.y + Math.sin(a) * 200 };
      const goal = goalAt(RING.x + Math.cos(a + turn) * 190, RING.y + Math.sin(a + turn) * 190);
      if (goal.society) continue; // behind the tower
      run(me, goal, 4);
      assert.ok(Math.hypot(me.x - goal.x, me.y - goal.y) < 8, `angle ${a.toFixed(1)}, turn ${turn}`);
    }
  }
});

test('a click outside the ring stays inside it', () => {
  const goal = goalAt(0, 720);
  assert.equal(goal.society, false);
  assert.ok(insideRing(goal.x, goal.y, 10));
});
