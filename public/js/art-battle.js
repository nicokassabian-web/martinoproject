// Artwork for the circus ring: the floor, Society, and everything it throws.
import { W, H, INK, CREAM, GOLD, OXBLOOD, SCALE, texture, place, seeded, shape } from './art.js';
import { RING } from './shared/arena-rules.js';

const PALE = '#d8cfbf'; // Society's identical faces
const COAT = '#1c1824';

// ── The ring ─────────────────────────────────────────────────

function topHatPerson(ctx, x, y, s, tone) {
  // One outline: shoulders running down out of sight, head, brim and crown
  shape(ctx, tone, (c) => {
    c.moveTo(x - 18 * s, y + 90);
    c.lineTo(x - 18 * s, y + 26 * s);
    c.quadraticCurveTo(x - 17 * s, y + 10 * s, x - 6 * s, y + 8 * s);
    c.quadraticCurveTo(x - 11 * s, y, x - 8 * s, y - 6 * s);
    c.lineTo(x - 14 * s, y - 6 * s); c.lineTo(x - 14 * s, y - 9 * s); c.lineTo(x - 8 * s, y - 9 * s);
    c.lineTo(x - 9 * s, y - 25 * s); c.lineTo(x + 9 * s, y - 25 * s); c.lineTo(x + 8 * s, y - 9 * s);
    c.lineTo(x + 14 * s, y - 9 * s); c.lineTo(x + 14 * s, y - 6 * s); c.lineTo(x + 8 * s, y - 6 * s);
    c.quadraticCurveTo(x + 11 * s, y, x + 6 * s, y + 8 * s);
    c.quadraticCurveTo(x + 17 * s, y + 10 * s, x + 18 * s, y + 26 * s);
    c.lineTo(x + 18 * s, y + 90);
  }, '#0a0810', 2);
}

export function addRing(scene) {
  texture(scene, 'ring', W, H, (ctx) => {
    ctx.fillStyle = '#0d0b14';
    ctx.fillRect(0, 0, W, H);

    // Rows of identical spectators in the dark
    const rnd = seeded(2);
    for (let row = 0; row < 3; row += 1) {
      const tone = ['#17131f', '#1f192b', '#282036'][row];
      for (let x = row % 2 ? -8 : 12; x < W + 20; x += 42) topHatPerson(ctx, x, 70 + row * 40 + rnd() * 3, 1.05 + row * 0.1, tone);
    }
    const haze = ctx.createLinearGradient(0, 110, 0, 250);
    haze.addColorStop(0, 'rgba(13,11,20,0)');
    haze.addColorStop(1, 'rgba(13,11,20,1)');
    ctx.fillStyle = haze;
    ctx.fillRect(0, 110, W, 150);

    const ellipse = (grow) => { ctx.beginPath(); ctx.ellipse(RING.x, RING.y, RING.rx + grow, RING.ry + grow, 0, 0, 7); };
    // Ring kerb: striped blocks
    ellipse(22);
    ctx.fillStyle = '#0a0810';
    ctx.fill();
    const blocks = 48;
    for (let i = 0; i < blocks; i += 1) {
      const a0 = (i / blocks) * Math.PI * 2;
      const a1 = ((i + 1) / blocks) * Math.PI * 2;
      ctx.beginPath();
      ctx.ellipse(RING.x, RING.y, RING.rx + 17, RING.ry + 17, 0, a0, a1);
      ctx.ellipse(RING.x, RING.y, RING.rx + 3, RING.ry + 3, 0, a1, a0, true);
      ctx.closePath();
      ctx.fillStyle = i % 2 ? '#6d5f4e' : OXBLOOD;
      ctx.fill();
    }
    // Sawdust, brightest under the spotlight
    ellipse(2);
    const floor = ctx.createRadialGradient(RING.x, RING.y, 40, RING.x, RING.y, RING.rx);
    floor.addColorStop(0, '#9a7a52');
    floor.addColorStop(0.45, '#6b5139');
    floor.addColorStop(1, '#2b2029');
    ctx.fillStyle = floor;
    ctx.fill();
    ctx.save();
    ellipse(0);
    ctx.clip();
    for (let i = 0; i < 700; i += 1) {
      ctx.globalAlpha = 0.05 + rnd() * 0.12;
      ctx.fillStyle = rnd() > 0.5 ? '#e0bd88' : '#1d1418';
      ctx.fillRect(RING.x + (rnd() * 2 - 1) * RING.rx, RING.y + (rnd() * 2 - 1) * RING.ry, 2 + rnd() * 5, 1.2);
    }
    ctx.restore();
    ctx.globalAlpha = 1;
  });
  return place(scene, W / 2, H / 2, 'ring');
}

// ── Society: a stack of identical faces in one tailcoat ──────

function drawFace(ctx, s) {
  // Centred on 0,0; about 92 wide and 78 tall at s = 1
  shape(ctx, PALE, (c) => { c.ellipse(0, 0, 45 * s, 39 * s, 0, 0, 7); }, INK, 3);
  for (const side of [-1, 1]) shape(ctx, PALE, (c) => { c.ellipse(side * 45 * s, 2 * s, 6 * s, 10 * s, 0, 0, 7); }, INK, 2.5);
  // Half-closed, unimpressed eyes
  for (const side of [-1, 1]) {
    const ex = side * 17 * s;
    shape(ctx, '#f2ebdd', (c) => { c.arc(ex, -5 * s, 8 * s, 0, 7); }, INK, 2);
    shape(ctx, INK, (c) => { c.arc(ex, -2 * s, 3.2 * s, 0, 7); }, null);
    shape(ctx, '#b9ad9b', (c) => { c.arc(ex, -5 * s, 8 * s, Math.PI, 0); c.closePath(); }, INK, 2);
    shape(ctx, null, (c) => { c.moveTo(ex - 10 * s, -18 * s); c.quadraticCurveTo(ex, -(side < 0 ? 22 : 25) * s, ex + 10 * s, -17 * s); }, INK, 3);
  }
  // Monocle and chain
  shape(ctx, 'rgba(199,154,75,0.16)', (c) => { c.arc(17 * s, -5 * s, 12.5 * s, 0, 7); }, GOLD, 3);
  shape(ctx, null, (c) => { c.moveTo(29 * s, -2 * s); c.quadraticCurveTo(39 * s, 14 * s, 30 * s, 33 * s); }, GOLD, 1.6);
  // Moustache and a flat mouth
  shape(ctx, '#3d3037', (c) => {
    c.moveTo(0, 9 * s);
    c.quadraticCurveTo(-13 * s, 3 * s, -27 * s, 13 * s);
    c.quadraticCurveTo(-13 * s, 19 * s, 0, 13 * s);
    c.quadraticCurveTo(13 * s, 19 * s, 27 * s, 13 * s);
    c.quadraticCurveTo(13 * s, 3 * s, 0, 9 * s);
  }, INK, 1.5);
  shape(ctx, null, (c) => { c.moveTo(-9 * s, 25 * s); c.lineTo(9 * s, 25 * s); }, INK, 2.5);
}

// Parts are listed bottom to top. x and y are offsets from Society's centre.
const PARTS = [
  { key: 'soc-body', x: 0, y: 64 },
  { key: 'soc-face-0', x: 0, y: -6 },
  { key: 'soc-face-1', x: 2, y: -74 },
  { key: 'soc-face-2', x: -1, y: -134 },
  { key: 'soc-hat', x: -1, y: -196 },
];

function societyTextures(scene) {
  texture(scene, 'soc-body', 250, 120, (ctx) => {
    ctx.translate(125, 60);
    shape(ctx, COAT, (c) => {
      c.moveTo(-52, -52);
      c.quadraticCurveTo(-104, -44, -112, 8);
      c.quadraticCurveTo(-114, 44, -92, 52);
      c.lineTo(92, 52);
      c.quadraticCurveTo(114, 44, 112, 8);
      c.quadraticCurveTo(104, -44, 52, -52);
      c.closePath();
    }, INK, 3);
    shape(ctx, '#e4dccb', (c) => { c.moveTo(-30, -52); c.lineTo(30, -52); c.lineTo(14, 50); c.lineTo(-14, 50); c.closePath(); }, INK, 2);
    for (const side of [-1, 1]) {
      shape(ctx, '#2b2535', (c) => { c.moveTo(side * 34, -52); c.lineTo(side * 62, -30); c.lineTo(side * 40, -12); c.lineTo(side * 12, 48); c.lineTo(side * 16, 10); c.closePath(); }, INK, 2);
      shape(ctx, OXBLOOD, (c) => { c.moveTo(0, -38); c.lineTo(side * 22, -49); c.lineTo(side * 22, -27); c.closePath(); }, INK, 2);
    }
    shape(ctx, OXBLOOD, (c) => { c.arc(0, -38, 5, 0, 7); }, INK, 2);
    for (const by of [-12, 8, 28]) shape(ctx, GOLD, (c) => { c.arc(0, by, 3.4, 0, 7); }, INK, 1.5);
    shape(ctx, GOLD, (c) => { c.arc(-64, 2, 8, 0, 7); }, INK, 2);
  });
  [1.12, 0.98, 0.86].forEach((s, i) => texture(scene, `soc-face-${i}`, 128, 100, (ctx) => {
    ctx.translate(64, 50);
    drawFace(ctx, s);
  }));
  texture(scene, 'soc-hat', 150, 104, (ctx) => {
    ctx.translate(75, 52);
    shape(ctx, COAT, (c) => { c.moveTo(-36, 34); c.quadraticCurveTo(-42, -10, -40, -44); c.quadraticCurveTo(0, -52, 40, -44); c.quadraticCurveTo(42, -10, 36, 34); c.closePath(); }, INK, 3);
    shape(ctx, OXBLOOD, (c) => { c.moveTo(-38, 16); c.quadraticCurveTo(0, 24, 38, 16); c.lineTo(36, 33); c.quadraticCurveTo(0, 41, -36, 33); c.closePath(); }, INK, 2);
    shape(ctx, COAT, (c) => { c.ellipse(0, 37, 64, 11, 0, 0, 7); }, INK, 3);
    shape(ctx, null, (c) => { c.moveTo(-28, -36); c.quadraticCurveTo(-31, -12, -28, 10); }, '#4a4159', 4);
  });
}

export function addSociety(scene, x, y) {
  societyTextures(scene);
  texture(scene, 'soc-shadow', 300, 90, (ctx) => {
    const g = ctx.createRadialGradient(150, 45, 10, 150, 45, 145);
    g.addColorStop(0, 'rgba(10,8,16,0.75)');
    g.addColorStop(1, 'rgba(10,8,16,0)');
    ctx.setTransform(SCALE, 0, 0, SCALE * 0.3, 0, SCALE * 31);
    ctx.fillStyle = g;
    ctx.fillRect(0, -100, 300, 300);
  });

  const shadow = place(scene, 0, 112, 'soc-shadow');
  const parts = PARTS.map((p) => place(scene, p.x, p.y, p.key));
  const root = scene.add.container(x, y, [shadow, ...parts]);
  return {
    root,
    shadow,
    parts,
    // Moves part i away from where it belongs. All zeroes means standing tall.
    pose(i, dx, dy, rotation = 0) { parts[i].setPosition(PARTS[i].x + dx, PARTS[i].y + dy).setRotation(rotation); },
    home: PARTS,
  };
}

// One member of Society on his own, for the judges' bench in the cinematic.
export function addJudge(scene, x, y, scale) {
  societyTextures(scene);
  return scene.add.container(x, y, [
    place(scene, 0, 0, 'soc-body'), place(scene, 0, -72, 'soc-face-1'), place(scene, 0, -134, 'soc-hat'),
  ]).setScale(scale);
}

// ── Bat, bricks, sign, and comic bits ────────────────────────

export function addBat(scene) {
  texture(scene, 'bat', 66, 18, (ctx) => {
    ctx.translate(6, 9);
    shape(ctx, '#b98a52', (c) => { c.moveTo(0, -2.4); c.lineTo(18, -3); c.quadraticCurveTo(38, -8, 53, -6.5); c.quadraticCurveTo(58, 0, 53, 6.5); c.quadraticCurveTo(38, 8, 18, 3); c.lineTo(0, 2.4); c.closePath(); }, INK, 2);
    shape(ctx, '#6b4a2c', (c) => { c.arc(0, 0, 4, 0, 7); }, INK, 1.6);
  });
  return place(scene, 0, 0, 'bat').setOrigin(6 / 66, 0.5);
}

// Two kinds of "rules": a Crystal Palace glass brick, and 2×2=4.
export function brickKey(scene, index) {
  if (index % 2) {
    return texture(scene, 'rule-sum', 86, 40, (ctx) => {
      shape(ctx, CREAM, (c) => { c.roundRect(3, 4, 80, 32, 4); }, INK, 3);
      ctx.fillStyle = '#7a1f2c';
      ctx.font = 'bold 19px Georgia, Gelasio, serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('2×2=4', 43, 21, 70);
    });
  }
  return texture(scene, 'rule-palace', 54, 44, (ctx) => {
    shape(ctx, '#7fa8b8', (c) => { c.roundRect(4, 4, 46, 36, 4); }, INK, 3);
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.fillRect(9, 9, 36, 6);
    // A tiny glass palace: one arch between two wings
    shape(ctx, null, (c) => {
      c.moveTo(10, 34); c.lineTo(10, 25); c.lineTo(19, 25); c.lineTo(19, 34);
      c.moveTo(19, 25); c.arc(27, 24, 8, Math.PI, 0); c.lineTo(35, 34);
      c.moveTo(35, 25); c.lineTo(44, 25); c.lineTo(44, 34); c.lineTo(10, 34);
    }, '#e9f3f5', 2.2);
  });
}

export const addBrick = (scene, index) => place(scene, 0, 0, brickKey(scene, index));

export function addApplauseSign(scene) {
  texture(scene, 'applause', 132, 64, (ctx) => {
    shape(ctx, '#e9c46f', (c) => { c.roundRect(4, 4, 124, 56, 7); }, INK, 3.5);
    shape(ctx, '#7d2431', (c) => { c.roundRect(11, 11, 110, 42, 4); }, INK, 2);
    ctx.fillStyle = '#fff0cd';
    ctx.font = 'bold 17px Georgia, Gelasio, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('APPLAUSE', 66, 33, 100);
  });
  return place(scene, 0, 0, 'applause');
}

export function addPow(scene, word = 'POW') {
  texture(scene, `pow-${word}`, 120, 92, (ctx) => {
    ctx.translate(60, 46);
    const burst = (r0, r1, fill) => shape(ctx, fill, (c) => {
      for (let i = 0; i < 24; i += 1) {
        const a = (i / 24) * Math.PI * 2;
        const r = i % 2 ? r0 : r1 * (i % 4 ? 0.88 : 1);
        c[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r * 1.28, Math.sin(a) * r);
      }
      c.closePath();
    }, INK, 3);
    burst(30, 42, '#b8433d');
    burst(23, 33, '#f0cf84');
    ctx.rotate(-0.12);
    ctx.font = 'bold 25px Georgia, Gelasio, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 5;
    ctx.strokeStyle = INK;
    ctx.strokeText(word, 0, 1);
    ctx.fillStyle = '#fff6e0';
    ctx.fillText(word, 0, 1);
  });
  return place(scene, 0, 0, `pow-${word}`);
}

export function addSpark(scene) {
  texture(scene, 'spark', 30, 30, (ctx) => {
    ctx.translate(15, 15);
    shape(ctx, '#ffe3a3', (c) => {
      for (let i = 0; i < 10; i += 1) {
        const a = (i / 10) * Math.PI * 2;
        const r = i % 2 ? 4.5 : 13;
        c[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r);
      }
      c.closePath();
    }, INK, 1.4);
  });
  return place(scene, 0, 0, 'spark');
}

// A soft pool of light on the floor
export function addPool(scene, width = 170) {
  texture(scene, `pool-${width}`, width, width / 2, (ctx) => {
    const r = width / 2;
    const g = ctx.createRadialGradient(r, r, 4, r, r, r);
    g.addColorStop(0, 'rgba(255,236,190,0.6)');
    g.addColorStop(0.55, 'rgba(255,236,190,0.28)');
    g.addColorStop(1, 'rgba(255,236,190,0)');
    ctx.scale(1, 0.5);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, width, width);
  });
  return place(scene, 0, 0, `pool-${width}`).setBlendMode('ADD');
}
