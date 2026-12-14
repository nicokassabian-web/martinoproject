import { RING, SOCIETY_R, PLAYER_R, distanceToSociety, keepInBounds } from './shared/arena-rules.js';

// Turns a click in the ring into running and swinging.

const REACH = 160;                       // run in this close before swinging, safely inside the bat's range
const CLEARANCE = SOCIETY_R + PLAYER_R + 8;

export const inReach = (me) => distanceToSociety(me) <= REACH;

// Society is drawn as a tall tower, so its hats are clickable as well as its feet.
export const isOnSociety = (x, y) => Math.hypot(x - RING.x, y - RING.y) < SOCIETY_R + 12
  || (Math.abs(x - RING.x) < 80 && y < RING.y && y > RING.y - 235);

export function goalAt(x, y) {
  if (isOnSociety(x, y)) return { x: RING.x, y: RING.y, society: true };
  const spot = { x, y, society: false };
  keepInBounds(spot); // a click outside the ring means "as far that way as I can go"
  return spot;
}

// Which way to run to get there, going around Society if it is in the way.
export function steerTo(me, goal) {
  const dx = goal.x - me.x;
  const dy = goal.y - me.y;
  const far = Math.hypot(dx, dy);
  if (far < 5) return { x: 0, y: 0 };
  const ux = dx / far;
  const uy = dy / far;
  const cx = RING.x - me.x;
  const cy = RING.y - me.y;
  const along = cx * ux + cy * uy;
  const side = cx * uy - cy * ux;
  if (far > 60 && along > 0 && along < far - 1 && Math.abs(side) < CLEARANCE) {
    const angle = Math.atan2(cy, cx) + (side < 0 ? -1 : 1) * Math.asin(Math.min(1, CLEARANCE / Math.hypot(cx, cy)));
    return { x: Math.cos(angle), y: Math.sin(angle) };
  }
  const speed = Math.min(1, far / 45); // ease off at the end instead of overshooting
  return { x: ux * speed, y: uy * speed };
}
