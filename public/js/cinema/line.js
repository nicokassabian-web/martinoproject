// Scene 1, and the end of scene 2: the line of cheerful clowns outside the tent.
import { addNight, addTent, addClown } from '../art.js';
import { addPool } from '../art-battle.js';
import { addFolk, addBubble, Puppet } from '../art-cinema.js';
import { aim, between, clamp01, ease, resize, track } from './motion.js';

const DOOR = { x: 1010, y: 585 };
const PEOPLE = 29;
const AT_DOOR = 0.3; // how small people are when they reach the door

// Places are counted from the near end. People shrink as they near the door.
function spot(place) {
  const size = 1.55 * 0.922 ** place;
  return { x: DOOR.x - 808 * (size - AT_DOOR), y: DOOR.y + (size - AT_DOOR) * 33, size };
}

function addQueue(scene, hisIndex) {
  const people = [];
  for (let i = 0; i < PEOPLE; i += 1) {
    if (i === hisIndex) continue;
    const folk = i % 3 === 1;
    people.push({ i, picture: folk ? addFolk(scene, Math.floor(i / 3) % 3) : addClown(scene, 0, 0, (i * 5) % 16) });
  }
  return {
    parts: people.map((p) => p.picture).reverse(), // nearest drawn last
    // moved: how many places the line has gone forward. joy: how high they bounce.
    update(t, moved, joy) {
      for (const { i, picture } of people) {
        const place = i - 5 + moved;
        const { x, y, size } = spot(place);
        const stepping = moved % 1 > 0.02 && moved % 1 < 0.98;
        const hop = Math.abs(Math.sin(t * (stepping ? 9 : 4.2) + i * 1.9)) * (stepping ? 6 : 4) * joy;
        picture.setVisible(place > -1.6 && size > AT_DOOR).setAlpha(clamp01((size - AT_DOOR) / 0.02)).setPosition(x, y - hop * size).setRotation(Math.sin(t * 3 + i * 2.3) * 0.05 * joy);
        resize(picture, size);
      }
    },
  };
}

// The line moves one place at a time.
const steps = (t, times) => times.reduce((sum, at) => sum + ease((t - at) / 0.9), 0);

function addFairground(scene) {
  const night = addNight(scene);
  const glow = resize(addPool(scene, 620).setPosition(DOOR.x, DOOR.y + 4), 2);
  const halo = addPool(scene, 620).setPosition(DOOR.x, 470).setScale(1.2, 1.9);
  const tent = resize(addTent(scene, DOOR.x, DOOR.y), 0.66);
  return { parts: [night, halo, tent, glow], glow, halo };
}

function flicker({ glow, halo }, t) {
  const k = Math.sin(t * 2.1) * 0.04 + Math.sin(t * 5.3) * 0.02;
  glow.setAlpha(0.42 + k);
  halo.setAlpha(0.13 + k * 0.5);
}

// 25 seconds: far view of the tent, then slowly closer to the man out of step.
export function line(scene) {
  const ground = addFairground(scene);
  const HIS = 10; // his place in the line
  const queue = addQueue(scene, HIS);
  const him = new Puppet(scene);
  const root = scene.add.container(0, 0, [...ground.parts, ...queue.parts, him.root]);
  return {
    root,
    snow: [60],
    update(t) {
      flicker(ground, t);
      queue.update(t, steps(t, [2.6, 6.2, 20.6, 22.6]), 1);
      // He follows each step late, and a little out of line.
      const moved = steps(t, [4, 7.6, 22.2, 24.6]);
      const p = spot(HIS - 5 + moved - 0.15);
      const walking = Math.abs(moved % 1 - 0.5) < 0.48;
      him.at(p.x, p.y + 27, p.size * 1.14);
      if (walking) him.walk(t * 8, 0.3, { lean: 0.22, head: 0.6 });
      else him.pose({ lean: 0.2 + Math.sin(t * 1.3) * 0.015, head: track(t, [[10, 0.62], [12, 0.7], [17, 0.7], [19, 0.55]]) });
      const k = track(t, [[1.5, 0], [10.5, 1]]);
      aim(root, 640 - k * 130, 426 + k * 112, 1 + k * 0.85 + t * 0.004);
    },
  };
}

// 5 seconds: close to the door. The line surges and he is pushed forward with it.
export function nudge(scene) {
  const ground = addFairground(scene);
  const HIS = 15;
  const queue = addQueue(scene, HIS);
  const him = new Puppet(scene);
  const bubbles = [['Hurrah!', 11, 0.5], ['Bravo!', 13, 1.5], ['Hurrah!', 10, 2.9]].map(([words, place, at]) => ({ place, at, picture: addBubble(scene, words) }));
  const root = scene.add.container(0, 0, [...ground.parts, ...queue.parts, him.root, ...bubbles.map((b) => b.picture)]);
  return {
    root,
    snow: [60],
    sounds: bubbles.map((b) => [b.at, 'cheer']),
    update(t) {
      flicker(ground, t);
      const moved = steps(t, [1.3, 2.9]);
      queue.update(t, moved, 1.7);
      const pushed = steps(t, [1.75, 3.1]);
      const p = spot(HIS - 5 + pushed);
      him.at(p.x, p.y + 5, p.size * 1.06);
      const shove = track(t, [[1.7, 0], [1.9, 1], [2.6, 0], [3.05, 0], [3.25, 1], [4, 0]]);
      him.pose({ lean: 0.2 + shove * 0.35, head: 0.5 - shove * 0.5, armF: -shove * 1.1, armB: -shove * 0.7, legF: -shove * 0.5, legB: shove * 0.4 });
      for (const b of bubbles) {
        const s = spot(b.place - 5 + moved);
        const age = t - b.at;
        b.picture.setVisible(between(age, 0, 1.7)).setPosition(s.x + 12 * s.size, s.y - 112 * s.size);
        resize(b.picture, s.size * track(age, [[0, 0.3], [0.15, 1.1], [0.25, 1]]));
      }
      aim(root, 742 + t * 5, 530, 2.15);
    },
  };
}
