import {
  RING, SOCIETY_R, SHOCKWAVE, SIGN, BRICKS, HIT_RANGE, livePoint, signAngle, distanceToSociety, cleanDirection,
} from '../public/js/shared/arena-rules.js';

// Fake players for testing alone: open /host?bots=15
export const BOT_NAMES = [
  'Wobbles', 'Pratfall', 'Custard', 'Moppet', 'Grumbles', 'Squeaky', 'Tumbles', 'Patches',
  'Zanni', 'Pockets', 'Bumbles', 'Drizzle', 'Flopsy', 'Teacup', 'Mumbles', 'Sawdust',
];

const around = (angle, distance) => ({ x: RING.x + Math.cos(angle) * distance, y: RING.y + Math.sin(angle) * distance });
const turn = (a) => Math.atan2(Math.sin(a), Math.cos(a)); // any angle to -PI..PI

// Plays like a distracted student: charges in, swings, wanders off, and
// notices only some of the warnings.
export function steerBot(f, arena, now) {
  const rnd = arena.random;
  f.bot ||= { alert: 0.45 + rnd() * 0.45, delay: 250 + rnd() * 500, thinkAt: 0, goal: null, noticed: new Map() };
  const { bot } = f;
  const angle = Math.atan2(f.y - RING.y, f.x - RING.x);

  if (now >= bot.thinkAt || !bot.goal) {
    bot.thinkAt = now + 700 + rnd() * 1300;
    bot.goal = rnd() < 0.72
      ? around(angle + (rnd() - 0.5) * 0.8, SOCIETY_R + 25 + rnd() * 30)
      : around(rnd() * Math.PI * 2, 200 + rnd() * 70);
  }

  let goal = bot.goal;
  for (const attack of arena.attacks) {
    if (!bot.noticed.has(attack.id)) bot.noticed.set(attack.id, rnd() < bot.alert);
    if (!bot.noticed.get(attack.id) || now - attack.at < bot.delay) continue;
    if (attack.kind === 'shockwave' && livePoint(attack, now) < SHOCKWAVE.liveMs) goal = around(angle, 255);
    if (attack.kind === 'sign') {
      const ahead = turn((angle - signAngle(attack, now)) * attack.dir);
      if (ahead > -0.2 && ahead < 1.1) goal = around(angle, SIGN.orbit + 65);
    }
    if (attack.kind === 'bricks' && livePoint(attack, now) < BRICKS.liveMs / 2) {
      const lane = attack.angles.find((a) => Math.abs(turn(a - angle)) < 0.22);
      if (lane !== undefined) goal = around(angle + (turn(angle - lane) < 0 ? -0.5 : 0.5), distanceToSociety(f));
    }
  }

  const dx = goal.x - f.x;
  const dy = goal.y - f.y;
  f.input = Math.hypot(dx, dy) < 10 ? { x: 0, y: 0 } : cleanDirection(dx, dy);
  f.holding = distanceToSociety(f) < HIT_RANGE && rnd() < 0.5;
}
