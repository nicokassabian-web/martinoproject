// Scene 2 (through the tent flap) and scene 3 (in the ring).
import { addClown, addSpotlight, W } from '../art.js';
import { addJudge, addApplauseSign, addPool } from '../art-battle.js';
import {
  addBigTop, addBench, addFlapFrame, addThumb, addBatman, addOfficer, addBubble, addFolk, Puppet,
} from '../art-cinema.js';
import { aim, addHits, between, clamp01, juggled, lerp, resize, steady, track } from './motion.js';

const BENCH_Y = 322;
const BALLS = [0xc0453f, 0xe0b04c, 0x58a9c2];

// The judges: the same man, over and over, behind a velvet bench.
function addJudges(scene, { middle, spacing, size, count = 7 }) {
  const xs = Array.from({ length: count }, (_, i) => middle + (i - (count - 1) / 2) * spacing);
  const judges = xs.map((x) => addJudge(scene, x, BENCH_Y - 14 * size, size));
  const thumbs = xs.map((x) => addThumb(scene).setPosition(x + spacing * 0.36, 0));
  return {
    parts: [...judges, ...thumbs, addBench(scene).setY(BENCH_Y)],
    // verdicts: [time, seconds, up?]. The thumbs come up one after another.
    update(t, verdicts) {
      const now = verdicts.find(([at, seconds]) => between(t, at, at + seconds + 1));
      thumbs.forEach((thumb, i) => {
        thumb.setVisible(Boolean(now));
        if (!now) return;
        const [at, seconds, up] = now;
        const delay = i * 0.13;
        const k = track(t - at - delay, [[0, 0], [0.25, 1], [seconds - 1, 1], [seconds - 0.7, 0]]);
        resize(thumb, size * 1.75).setY(BENCH_Y + 60 * size - 102 * size * k).setFlipY(!up);
      });
    },
  };
}

// 20 seconds: what he sees through the flap.
export function peek(scene) {
  const FLOOR = 500;
  const judges = addJudges(scene, { middle: 690, spacing: 104, size: 0.56 });
  const sign = addApplauseSign(scene).setPosition(690, 152);
  const light = addSpotlight(scene, 690, FLOOR + 4, { width: 250 });
  const good = addClown(scene, 0, FLOOR, 1);
  const bad = addClown(scene, 0, FLOOR, 2);
  const balls = BALLS.map((c) => scene.add.circle(0, 0, 9, c).setStrokeStyle(2.5, 0x0d0b14));
  const men = [addBatman(scene), addBatman(scene)];
  const hits = addHits(scene, [
    { at: 13.4, x: 1010, y: 392, word: 'POW' }, { at: 14.3, x: 1060, y: 320, word: 'BAM' }, { at: 15.2, x: 1000, y: 350, word: 'POW' }, { at: 16.1, x: 1050, y: 400, word: 'BONK' },
  ]);
  const inside = scene.add.container(0, 0, [
    addBigTop(scene), ...judges.parts, sign, light, good, ...balls, bad, ...men.map((m) => m.root),
  ]);
  // In front of the view: the canvas, the line outside, and him.
  const crowd = [addClown(scene, 60, 700, 4), addFolk(scene, 1).setPosition(1180, 700), addClown(scene, 1090, 716, 9)];
  const roars = [['Hurrah!', 60, 408, 13.2], ['Bravo!', 1120, 420, 14.1], ['Hurrah!', 1150, 396, 16.4], ['Bravo!', 80, 420, 16]]
    .map(([words, x, y, at]) => ({ at, picture: addBubble(scene, words).setPosition(x, y) }));
  const him = new Puppet(scene).tint(0x9a92a6);
  const root = scene.add.container(0, 0, [
    inside, addFlapFrame(scene), ...hits.parts, ...crowd, him.root, ...roars.map((r) => r.picture),
  ]);

  return {
    root,
    sounds: [
      [3.6, 'clap', 0.8], [8.4, 'slip'], [8.8, 'thud'], [9.2, 'bounce'], [9.6, 'bounce', 0.6], [10, 'cold'],
      ...hits.sounds, [13.2, 'roar'], [15.2, 'clap', 0.7], [16, 'roar', 0.8],
    ],
    update(t) {
      // The first clown pleases them.
      const gx = track(t, [[0, 640], [4.2, 690], [5, 690], [6.8, 1180]], steady);
      const bow = track(t, [[3.2, 0], [3.6, 0.55], [4.4, 0.55], [4.8, 0]]);
      good.setPosition(gx, FLOOR - Math.abs(Math.sin(t * 8)) * (t > 5 ? 7 : 2)).setRotation(bow).setVisible(t < 7);
      resize(good, 1.45);
      balls.forEach((ball, i) => {
        if (t < 3.2) {
          const p = juggled(t, i);
          const caught = track(t, [[2.8, 0], [3.15, 1]]); // gathered in before the bow
          ball.setVisible(true).setPosition(lerp(gx + 26 + p.x, gx - 2, caught), lerp(FLOOR - 78 + p.y, FLOOR - 50, caught));
        } else if (t < 7) ball.setVisible(false);
        else if (t < 8.4) { // carried in by the second clown
          const p = juggled(t, i, 60);
          ball.setVisible(true).setPosition(bad.x + 26 + p.x, FLOOR - 78 + p.y);
        } else {
          const a = t - 8.4;
          const p = juggled(8.4, i, 60); // where the ball was when he tripped
          const height = 86 - p.y;
          ball.setVisible(true).setPosition(
            lerp(681 + p.x, 690 + [-150, 130, 60][i], 1 - Math.exp(-a * 1.6)),
            FLOOR + 8 - Math.abs(Math.cos(a * 6)) * height * Math.exp(-a * 2.2),
          );
        }
      });
      // The second one trips, and is dragged away.
      const fall = track(t, [[8.4, 0], [8.8, 1.5]]);
      const drag = track(t, [[11.6, 0], [14, 450]], steady);
      bad.setVisible(between(t, 7, 14))
        .setPosition(track(t, [[7, 210], [8.4, 655]], steady) + fall * 8 + drag, FLOOR - (fall ? Math.sin((fall / 1.5) * Math.PI) * 26 : Math.abs(Math.sin(t * 9)) * 6))
        .setRotation(t < 11.6 ? fall + (t > 9.3 ? Math.sin(t * 5) * 0.03 : 0) : 1.5 + Math.sin(t * 16) * 0.07);
      resize(bad, 1.45);
      judges.update(t, [[3.5, 2.6, true], [9.5, 3, false]]);
      const praise = between(t, 3.6, 6) || t > 13.2;
      sign.setTint(praise && Math.sin(t * 9) > -0.5 ? 0xffffff : 0x5d5560);
      light.setX(t < 5 ? gx : track(t, [[5, 690], [6.6, 540], [7.6, 540], [8.8, 690]])).setAlpha(track(t, [[11.8, 1], [13, 0.35]]));
      men.forEach((man, i) => {
        const x = track(t, [[10.4, 1240], [11.5, 720 + i * 150], [11.7, 720 + i * 150], [13.2, 846 + i * 86]], steady);
        man.root.setVisible(t > 10.4).setPosition(x, FLOOR + 4 + i * 14).setScale(t < 11.5 ? -1.2 : 1.2, 1.2);
        const swing = t < 13 ? -0.9 : -1.35 + Math.sin((t - 13.4 + i * 0.45) * 7) * 0.85;
        man.arm.setRotation(t > 17.4 ? -1 : swing);
      });
      const shake = hits.update(t);
      const closer = 1 + t * 0.004; // about the middle of the flap
      inside.setScale(closer).setPosition(690 * (1 - closer) + shake, 340 * (1 - closer) + shake * 0.6);
      crowd.forEach((c, i) => {
        resize(c, 2.5, i ? -1 : 1);
        c.setTint(0x6d6478).setY([700, 706, 722][i] - Math.abs(Math.sin(t * 5 + i * 2)) * (t > 13 ? 22 : 6));
      });
      for (const { at, picture } of roars) {
        picture.setVisible(between(t, at, at + 1.6));
        resize(picture, 1.3 * track(t - at, [[0, 0.3], [0.15, 1.1], [0.25, 1]]));
      }
      const flinch = track(t, [[13.3, 0], [13.6, 1], [17, 0.6]]);
      him.at(226 - flinch * 16, 716, 3).pose({ lean: 0.24 - flinch * 0.24, head: 0.12 - flinch * 0.05, armF: -0.1 - flinch * 0.9, armB: -flinch * 0.8, y: Math.sin(t * 1.5) * 0.6 });
    },
  };
}

// 35 seconds of quick cuts. Times below count from the start of the scene.
const CUT = { officer: 5, collide: 14, crowd: 19, chase: 23, crawl: 31 };
const HEALTH = [[18.2, 100], [24.6, 80], [25.9, 58], [27.2, 38], [28.5, 20], [29.8, 7]];

export function ring(scene) {
  const FLOOR = 508;
  const judges = addJudges(scene, { middle: 640, spacing: 196, size: 0.86 });
  const light = addSpotlight(scene, 640, FLOOR + 6, { width: 250 });
  const him = new Puppet(scene);
  const officer = addOfficer(scene);
  const balls = BALLS.map((c) => scene.add.circle(0, 0, 11, c).setStrokeStyle(3, 0x0d0b14));
  const men = Array.from({ length: 6 }, () => addBatman(scene));
  const boos = [['Boo!', 250, 250, 19.5], ['Boo!', 980, 235, 20.3], ['Boo!', 610, 225, 21.2]]
    .map(([words, x, y, at]) => ({ at, picture: addBubble(scene, words).setPosition(x, y) }));
  // Where he runs while the bats come down; each turn is a near miss or a hit.
  const RUN = [[23, 552], [24.4, 400], [25.7, 850], [27, 470], [28.3, 800], [29.6, 560], [31, 640]];
  const hits = addHits(scene, [
    { at: 16.5, x: 662, y: 432, word: 'THUD', size: 1.4 },
    { at: 24.6, x: 360, y: 350, word: 'POW', size: 1.6 }, { at: 25.9, x: 900, y: 360, word: 'BAM', size: 1.6 },
    { at: 27.2, x: 420, y: 340, word: 'BONK', size: 1.6 }, { at: 28.5, x: 850, y: 350, word: 'POW', size: 1.6 },
    { at: 29.8, x: 520, y: 345, word: 'BAM', size: 1.6 }, { at: 32.2, x: 330, y: 400, word: 'POW', size: 1.1 },
  ]);
  const root = scene.add.container(0, 0, [
    addBigTop(scene), ...judges.parts, light, ...men.slice(4).map((m) => m.root), him.root, ...balls, officer.root, ...men.slice(0, 4).map((m) => m.root), ...boos.map((b) => b.picture), ...hits.parts,
  ]);
  const bar = scene.add.graphics();

  return {
    root,
    extra: [bar],
    sounds: [
      [2.9, 'bounce'], [3.35, 'bounce', 0.6], [3.7, 'bounce'], [4.3, 'bounce'], [4.75, 'bounce', 0.6],
      [7.4, 'lift'], [8.7, 'thud', 0.5], [16.5, 'cold'], [19.4, 'boo'], [20.8, 'boo'], [22.2, 'roar'],
      ...hits.sounds, ...hits.sounds.map(([at]) => [at - 0.3, 'swing', 0.8]),
    ],
    update(t) {
      juggling(t);
      passes(t);
      mob(t);
      const shake = hits.update(t);
      judges.update(t, [[19.2, 5, false]]);
      boos.forEach(({ at, picture }) => {
        picture.setVisible(between(t, at, at + 1.7));
        resize(picture, 1.5 * track(t - at, [[0, 0.3], [0.15, 1.1], [0.25, 1]]));
      });
      drawHealth(t);
      if (t < CUT.officer) aim(root, 640, 400, 1.12 + t * 0.012);
      else if (t < CUT.collide) aim(root, 700, 400, 1.06 + (t - CUT.officer) * 0.01);
      else if (t < CUT.crowd) aim(root, 640, 420, 1.25 + track(t, [[16.4, 0], [16.6, 0.12], [19, 0.16]]), shake);
      else if (t < CUT.chase) aim(root, 640, 400, 1.3 - (t - CUT.crowd) * 0.07);
      else if (t < CUT.crawl) aim(root, 640, 400, 1.02, shake);
      else aim(root, him.root.x + 40, 440, 1.3, shake * 0.5);
    },
  };

  // He drops one ball, then the others find him.
  function juggling(t) {
    const DROPS = [2.3, 3.1, 3.7];
    const HANDS = { x: 736, y: 336 };
    balls.forEach((ball, i) => {
      ball.setVisible(t < CUT.officer);
      const a = t - DROPS[i];
      if (a < 0) {
        const p = juggled(t * 0.8, i, 105, 34);
        ball.setPosition(HANDS.x + p.x + Math.sin(t * 5 + i) * 8, HANDS.y + p.y);
        return;
      }
      const p = juggled(DROPS[i] * 0.8, i, 105, 34);
      const y0 = HANDS.y + p.y;
      const landing = Math.sqrt((FLOOR + 4 - y0) / 620);
      const b = a - landing;
      const bounce = b > 0 ? Math.abs(Math.sin(b * 6.5)) * 70 * Math.exp(-b * 1.8) : 0;
      ball.setPosition(HANDS.x + p.x + [110, -60, 45][i] * a, b > 0 ? FLOOR + 4 - bounce : y0 + 620 * a * a);
    });
    if (t >= CUT.officer) return;
    const lost = track(t, [[2.3, 0], [2.6, 1]]);
    const toss = Math.sin(t * 9) * 0.3 * (1 - lost);
    him.at(640 + Math.sin(t * 1.7) * 10, FLOOR, 2.05).pose({
      lean: 0.08 + lost * 0.14, head: 0.1 - 0.35 * (1 - lost) + lost * 0.35, armF: -1.75 + toss + lost * 0.9, armB: -1.5 - toss + lost * 0.6, legF: -0.1, legB: 0.16,
    });
  }

  // The officer moves him like furniture. On the next pass he does not step aside.
  function passes(t) {
    const first = between(t, CUT.officer, CUT.collide);
    const second = between(t, CUT.collide, CUT.chase);
    officer.root.setVisible(first || second);
    if (first) {
      const s = t - CUT.officer;
      const x = track(s, [[0, 120], [1.9, 530], [2.4, 530], [3.6, 760], [4.1, 760], [7.4, 1420]], steady);
      const carrying = track(s, [[1.9, 0], [2.4, 1], [3.6, 1], [4, 0]]);
      const walking = between(s, 0, 1.9) || between(s, 2.4, 3.6) || s > 4.1;
      officer.root.setPosition(x, FLOOR + 4 - (walking ? Math.abs(Math.sin(s * 7)) * 5 : 0)).setScale(1.55);
      officer.arm.setRotation(walking && carrying < 0.1 ? Math.sin(s * 7) * 0.4 : -1.5 * carrying);
      // Set down further along and nearer the edge, facing the wrong way
      const hx = s < 2.4 ? 640 : track(s, [[2.4, 640], [3.6, 870], [4, 890]], steady);
      const lifted = carrying * 34;
      him.at(hx, FLOOR + track(s, [[3.6, 0], [4, 14]]) - lifted, 2, s > 3.1 ? -1 : 1).pose(
        carrying > 0.1
          ? { lean: 0.02, head: 0.05, armF: 0.1, armB: -0.1, legF: -0.16, legB: -0.1 }
          : { lean: 0.16 + (s > 4 ? 0.06 : 0), head: s > 4 ? track(s, [[4.2, 0.1], [5.4, 0.1], [6.6, 0.6]]) : 0.2 },
      );
    }
    if (second) {
      const s = t - CUT.collide;
      const HIT = 2.5;
      const beat = s * 6;
      const back = track(s, [[HIT, 0], [HIT + 0.35, 1]]);
      const x = track(s, [[0, 1150], [HIT, 728]], steady) + back * 74;
      officer.root.setPosition(x, FLOOR + 4 - (s < HIT ? Math.abs(Math.sin(beat)) * 5 : 0)).setScale(-1.55, 1.55).setRotation(back * 0.13 * (1 - clamp01((s - 3.2) / 0.6)));
      officer.arm.setRotation(s < HIT ? Math.sin(beat) * 0.4 : -0.9 * back);
      const hx = track(s, [[0, 300], [HIT, 598]], steady) - back * 46;
      him.at(hx, FLOOR, 2);
      if (s < HIT) him.walk(s * 7, 0.4, { lean: 0.02, head: 0.02 });
      else if (t < CUT.crowd) him.pose({ lean: -0.16 * back, head: 0, armF: -0.7 * back, armB: 0.5 * back, legF: -0.35, legB: 0.3 });
      else { // it dawns on him
        const k = track(t, [[19, 0], [20.6, 1]]);
        him.at(552, FLOOR, 2, Math.sin((t - 19) * 2.4) > 0 ? 1 : -1).pose({ lean: 0.1 + k * 0.12, head: -0.1, armF: -0.3 - k * 0.7, armB: -0.2 - k * 0.6, x: Math.sin(t * 38) * k * 0.8 });
        officer.root.setX(802 + track(t, [[19.4, 0], [22.4, 620]], steady)).setScale(1.55);
      }
    }
  }

  // Silhouettes close in. The bats rise, then come down wherever he just was.
  function mob(t) {
    const SPOTS = [[80, 1], [222, 1], [1200, -1], [1058, -1], [360, 1], [920, -1]];
    men.forEach((man, i) => {
      const [x, side] = SPOTS[i];
      const here = t > CUT.crowd + 0.8;
      man.root.setVisible(here);
      if (!here) return;
      const arrive = track(t, [[19.8 + (i % 4) * 0.25, -side * 520], [21.6 + (i % 4) * 0.2, 0]]);
      const raised = track(t, [[21, 0.9], [22.4, -1.5]]);
      let arm = raised + Math.sin(t * 3 + i * 1.4) * 0.12;
      let lunge = 0;
      if (t > CUT.chase) {
        const swings = [[24.6, [1, 4]], [25.9, [3, 5]], [27.2, [1, 4]], [28.5, [3, 5]], [29.8, [4, 0]]];
        for (const [at, who] of swings) {
          if (!who.includes(i)) continue;
          arm += track(t, [[at - 0.35, 0], [at, 1.9], [at + 0.2, 1.9], [at + 0.7, 0]]);
          lunge += track(t, [[at - 0.5, 0], [at, 46], [at + 0.8, 0]]);
        }
      }
      if (t > CUT.crawl) arm = -1.1 + Math.sin(t * 6 + i) * 0.6;
      const backRow = i > 3;
      const size = backRow ? 1.5 : 2.1;
      const y = backRow ? 470 : 590;
      man.root.setPosition(x + arrive + lunge * side, y).setScale(size * side, size);
      man.arm.setRotation(arm);
    });
    if (t < CUT.chase) { light.setX(t < CUT.officer ? 640 : track(t, [[5, 640], [8, 640], [9.4, 860], [13, 860], [14, 560]])); return; }
    if (t < CUT.crawl) {
      const x = track(t, RUN);
      const facing = track(t + 0.06, RUN) >= track(t - 0.06, RUN) ? 1 : -1;
      const duck = Math.max(...HEALTH.slice(1).map(([at]) => 1 - clamp01(Math.abs(t - at) / 0.38)));
      him.at(x, FLOOR + 6, 2, facing).walk(t * 17, 0.85, { lean: 0.35 + duck * 0.75, head: 0.1 + duck * 0.5, armF: -1.2 * duck + Math.sin(t * 17) * 0.8, armB: -1.3 * duck - Math.sin(t * 17) * 0.8 });
      light.setX(x);
    } else {
      const s = t - CUT.crawl;
      him.tatter(true).at(640 + s * 118, FLOOR + 10, 2).crawl(s * 7.5);
      light.setX(640 + s * 80).setAlpha(track(t, [[31, 1], [33.5, 0.25]]));
    }
  }

  function drawHealth(t) {
    bar.clear();
    if (t < 22.2) return;
    const value = track(t, HEALTH.flatMap(([at, v], i) => (i ? [[at, HEALTH[i - 1][1]], [at + 0.3, v]] : [[at, v]])));
    const low = value < 10;
    const w = 420;
    const x = W / 2 - w / 2;
    bar.setAlpha(clamp01((t - 22.2) / 0.4));
    bar.fillStyle(0x0d0b14, 0.95).fillRoundedRect(x - 6, 78, w + 12, 32, 6);
    bar.fillStyle(0x3a1c24, 1).fillRect(x, 84, w, 20);
    bar.fillStyle(0xc0352f, low ? 0.75 + Math.sin(t * 5) * 0.25 : 1).fillRect(x, 84, (w * value) / 100, 20);
  }
}
