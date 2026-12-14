// The cast and sets of the opening cinematic.
import { W, H, INK, CREAM, GOLD, FONT, texture, place, seeded, shape } from './art.js';

const WHITE = '#efe6d6'; // clown make-up
const SKIN = '#cdb79c';
const line = (ctx, width, path, color = INK) => shape(ctx, null, path, color, width);

// ── The Underground Man, as a jointed puppet facing right ────
// Every part turns around a joint. A limb at 0 hangs straight down; negative
// angles swing it forward, positive angles swing it back.

function drawLeg(ctx, bare) {
  shape(ctx, '#3d3742', (c) => { c.moveTo(9, 1); c.lineTo(21, 1); c.lineTo(19, bare ? 34 : 42); c.lineTo(10, bare ? 36 : 42); c.closePath(); }, INK, 2);
  if (bare) shape(ctx, SKIN, (c) => { c.moveTo(11, 34); c.lineTo(18, 34); c.lineTo(18, 41); c.quadraticCurveTo(29, 42, 28, 48); c.lineTo(10, 48); c.closePath(); }, INK, 2);
  else shape(ctx, '#33272a', (c) => { c.moveTo(8, 48); c.quadraticCurveTo(6, 38, 15, 38); c.quadraticCurveTo(34, 38, 34, 48); c.closePath(); }, INK, 2);
}

function drawCoat(ctx, torn) {
  shape(ctx, torn ? '#4d4738' : '#5d5643', (c) => {
    c.moveTo(47, 9);
    c.quadraticCurveTo(55, 28, 52, 46);
    c.lineTo(57, 78);
    if (torn) { for (const [x, y] of [[50, 70], [45, 82], [38, 66], [31, 80], [24, 69], [17, 81]]) c.lineTo(x, y); } else c.lineTo(14, 82);
    c.quadraticCurveTo(14, 60, 14, 48);
    c.quadraticCurveTo(11, 20, 30, 6);
    c.closePath();
  }, INK, 2.4);
  shape(ctx, '#736a53', (c) => { c.moveTo(47, 8); c.lineTo(53, 24); c.lineTo(45, 32); c.lineTo(36, 14); c.closePath(); }, INK, 1.8);
  shape(ctx, '#8a5f4a', (c) => { c.rect(20, 50, 13, 12); }, INK, 1.5);
  for (const [x, y] of [[20, 50], [33, 50], [20, 62], [33, 62]]) line(ctx, 1.4, (c) => { c.moveTo(x - 2.5, y - 2); c.lineTo(x + 2.5, y + 2); }, CREAM);
  shape(ctx, GOLD, (c) => { c.arc(49, 42, 2.2, 0, 7); }, INK, 1.2);
  if (torn) {
    shape(ctx, '#cdb79c', (c) => { c.moveTo(38, 36); c.lineTo(47, 40); c.lineTo(43, 52); c.lineTo(36, 46); c.closePath(); }, INK, 1.6);
    line(ctx, 1.6, (c) => { c.moveTo(16, 30); c.lineTo(25, 35); c.lineTo(21, 41); });
  }
}

function drawArm(ctx) {
  shape(ctx, SKIN, (c) => { c.arc(11, 40, 4.6, 0, 7); }, INK, 1.8);
  shape(ctx, '#675f4a', (c) => { c.moveTo(5, 4); c.quadraticCurveTo(11, -1, 17, 4); c.lineTo(16, 37); c.lineTo(6, 37); c.closePath(); }, INK, 2);
}

function drawHead(ctx, laughing) {
  shape(ctx, SKIN, (c) => { c.rect(17, 38, 10, 14); }, INK, 2);
  shape(ctx, SKIN, (c) => { c.ellipse(25, 26, 15.5, 18, 0.08, 0, 7); }, INK, 2.4);
  // Clown white, half wiped off
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(25, 26, 14.4, 16.9, 0.08, 0, 7);
  ctx.clip();
  shape(ctx, WHITE, (c) => { c.moveTo(22, 6); c.quadraticCurveTo(27, 15, 22, 21); c.quadraticCurveTo(28, 27, 21, 33); c.quadraticCurveTo(27, 38, 25, 48); c.lineTo(46, 48); c.lineTo(46, 4); c.closePath(); }, null);
  ctx.globalAlpha = 0.5;
  line(ctx, 3, (c) => { c.moveTo(13, 20); c.lineTo(22, 23); c.moveTo(12, 31); c.lineTo(21, 33); }, WHITE);
  line(ctx, 4, (c) => { c.moveTo(22, 35); c.lineTo(34, 31); }, '#b8323a');
  ctx.restore();
  shape(ctx, SKIN, (c) => { c.ellipse(14, 27, 3.4, 5, 0, 0, 7); }, INK, 1.8);
  shape(ctx, '#4a3d37', (c) => { c.moveTo(34, 12); c.quadraticCurveTo(24, 3, 13, 11); c.quadraticCurveTo(5, 20, 10, 32); c.quadraticCurveTo(15, 18, 24, 15); c.closePath(); }, INK, 1.8);
  for (const [x, y] of [[14, 2], [21, -1], [28, 1]]) line(ctx, 1.6, (c) => { c.moveTo(x + 2, 10); c.quadraticCurveTo(x + 1, 5, x - 2, y + 2); }, '#4a3d37');
  if (laughing) {
    line(ctx, 2, (c) => { c.arc(32, 24, 4, Math.PI, 0); });
    shape(ctx, '#571a24', (c) => { c.moveTo(26, 35); c.quadraticCurveTo(33, 36, 38, 33); c.quadraticCurveTo(36, 43, 30, 42); c.closePath(); }, INK, 1.6);
  } else {
    shape(ctx, '#f6f0e2', (c) => { c.arc(32, 23, 4.2, 0, 7); }, INK, 1.6);
    shape(ctx, INK, (c) => { c.arc(33.3, 24.8, 1.8, 0, 7); }, null);
    line(ctx, 1.2, (c) => { c.arc(32, 24.5, 5.6, 0.6, 2.3); }, '#7d6a63');
    line(ctx, 2.2, (c) => { c.moveTo(27, 38); c.quadraticCurveTo(32, 34, 37, 37); }, '#7d2431');
  }
  line(ctx, 2, (c) => { c.moveTo(27, 18); c.lineTo(35, 14.5); });
  shape(ctx, '#b8323a', (c) => { c.arc(41, 29, 4.2, 0, 7); }, INK, 1.6);
}

const STAND = { x: 0, y: 0, turn: 0, lean: 0.16, head: 0.42, armF: 0.02, armB: 0.16, legF: -0.04, legB: 0.08 };

export class Puppet {
  constructor(scene) {
    const part = (key, w, h, jx, jy, draw) => { texture(scene, key, w, h, draw); return place(scene, 0, 0, key).setOrigin(jx / w, jy / h); };
    this.legB = part('ug-leg', 38, 52, 15, 4, (c) => drawLeg(c, false)).setPosition(-4, -44);
    this.legF = part('ug-leg', 38, 52, 15, 4, (c) => drawLeg(c, false)).setPosition(3, -44);
    const armB = part('ug-arm', 22, 48, 11, 5, drawArm).setPosition(6, -42).setTint(0xb8b0b8);
    const coat = part('ug-coat', 66, 86, 32, 54, (c) => drawCoat(c, false));
    const head = part('ug-head', 52, 56, 22, 48, (c) => drawHead(c, false)).setPosition(9, -46);
    const armF = part('ug-arm', 22, 48, 11, 5, drawArm).setPosition(-2, -41);
    // Prepare the battered version too
    part('ug-leg-bare', 38, 52, 15, 4, (c) => drawLeg(c, true)).destroy();
    part('ug-coat-torn', 66, 86, 32, 54, (c) => drawCoat(c, true)).destroy();
    part('ug-head-laugh', 52, 56, 22, 48, (c) => drawHead(c, true)).destroy();
    Object.assign(this, { armB, coat, head, armF });
    this.torso = scene.add.container(0, -44, [armB, coat, head, armF]);
    this.body = scene.add.container(0, 0, [this.legB, this.legF, this.torso]);
    this.root = scene.add.container(0, 0, [this.body]);
  }

  at(x, y, scale = 1, facing = 1) { this.root.setPosition(x, y).setScale(scale * facing, scale); return this; }

  pose(changes = {}) {
    const p = { ...STAND, ...changes };
    this.body.setPosition(p.x, p.y).setRotation(p.turn);
    this.torso.setRotation(p.lean);
    this.head.setRotation(p.head - p.lean * 0.5);
    this.armF.setRotation(p.armF);
    this.armB.setRotation(p.armB);
    this.legF.setRotation(p.legF);
    this.legB.setRotation(p.legB);
    return this;
  }

  // A trudging or running step; `beat` moves it along.
  walk(beat, size = 0.4, changes = {}) {
    const s = Math.sin(beat);
    return this.pose({ legF: -s * size, legB: s * size, armF: s * size * 0.7, armB: -s * size * 0.7, y: -Math.abs(Math.cos(beat)) * 3, ...changes });
  }

  // On hands and knees
  crawl(beat) {
    const s = Math.sin(beat);
    return this.pose({ y: 17, lean: 1.22, head: 0.75, armF: -1.2 + s * 0.35, armB: -1.2 - s * 0.35, legF: 1.05 + s * 0.28, legB: 1.05 - s * 0.28 });
  }

  // On the ground, leaning back; `shake` is the weak laughter
  sit(shake = 0, changes = {}) {
    return this.pose({ y: 35, lean: -0.2 + shake * 0.05, head: -0.05 + shake * 0.1, armF: -0.5, armB: -0.65, legF: -1.42, legB: -1.2, ...changes });
  }

  tatter(on) {
    this.coat.setTexture(on ? 'ug-coat-torn' : 'ug-coat');
    this.legF.setTexture(on ? 'ug-leg-bare' : 'ug-leg');
    return this;
  }

  laugh(on) { this.head.setTexture(on ? 'ug-head-laugh' : 'ug-head'); return this; }

  tint(color) { for (const p of [this.legB, this.legF, this.armB, this.coat, this.head, this.armF]) p.setTint(color); return this; }
}

// ── People in the line ───────────────────────────────────────

const smile = (ctx, x, y) => line(ctx, 1.8, (c) => { c.arc(x, y, 5, 0.3, 2.2); }, '#8d2b35');

const FOLK = [
  // A woman in a shawl and bonnet
  (ctx) => {
    shape(ctx, '#6a4563', (c) => { c.moveTo(-12, -62); c.quadraticCurveTo(-20, -30, -26, 0); c.lineTo(24, 0); c.quadraticCurveTo(18, -34, 10, -62); c.closePath(); });
    shape(ctx, '#b08a4a', (c) => { c.moveTo(-14, -66); c.quadraticCurveTo(-27, -46, -18, -32); c.lineTo(0, -40); c.lineTo(17, -34); c.quadraticCurveTo(20, -52, 10, -66); c.closePath(); });
    shape(ctx, '#e3d0b8', (c) => { c.arc(1, -78, 12, 0, 7); });
    shape(ctx, '#6a4563', (c) => { c.moveTo(6, -92); c.quadraticCurveTo(-18, -98, -15, -72); c.quadraticCurveTo(-12, -66, -3, -67); c.quadraticCurveTo(-5, -84, 10, -88); c.closePath(); });
    shape(ctx, INK, (c) => { c.arc(6, -80, 1.7, 0, 7); }, null);
    smile(ctx, 6, -75);
  },
  // A stout man in a cap and scarf
  (ctx) => {
    for (const dx of [-10, 6]) shape(ctx, '#2b2226', (c) => { c.moveTo(dx - 6, 0); c.lineTo(dx - 6, -8); c.lineTo(dx + 4, -8); c.quadraticCurveTo(dx + 13, -6, dx + 13, 0); c.closePath(); });
    shape(ctx, '#3c4a5e', (c) => { c.moveTo(-12, -64); c.quadraticCurveTo(-29, -38, -20, -7); c.lineTo(19, -7); c.quadraticCurveTo(28, -38, 12, -64); c.closePath(); });
    shape(ctx, '#a8473d', (c) => { c.moveTo(-13, -68); c.lineTo(14, -68); c.lineTo(14, -59); c.lineTo(-4, -58); c.lineTo(-8, -38); c.lineTo(-16, -40); c.closePath(); });
    shape(ctx, '#e3d0b8', (c) => { c.arc(1, -80, 13, 0, 7); });
    shape(ctx, '#4a3a30', (c) => { c.moveTo(-13, -84); c.quadraticCurveTo(-8, -99, 6, -95); c.quadraticCurveTo(13, -92, 22, -85); c.lineTo(-13, -83); c.closePath(); });
    shape(ctx, '#7a5a3c', (c) => { c.moveTo(3, -76); c.quadraticCurveTo(11, -79, 17, -74); c.quadraticCurveTo(10, -72, 3, -76); c.closePath(); }, INK, 1.4);
    shape(ctx, INK, (c) => { c.arc(7, -82, 1.7, 0, 7); }, null);
  },
  // A child with a paper windmill
  (ctx) => {
    for (const dx of [-7, 4]) shape(ctx, '#2b2226', (c) => { c.rect(dx - 3, -9, 8, 9); });
    shape(ctx, '#5f7d6a', (c) => { c.moveTo(-8, -42); c.quadraticCurveTo(-18, -22, -14, -8); c.lineTo(14, -8); c.quadraticCurveTo(17, -24, 8, -42); c.closePath(); });
    line(ctx, 2, (c) => { c.moveTo(12, -26); c.lineTo(20, -60); }, '#8a6a46');
    for (let i = 0; i < 4; i += 1) shape(ctx, i % 2 ? CREAM : '#c0453f', (c) => { const a = (i * Math.PI) / 2 + 0.3; c.moveTo(20, -60); c.lineTo(20 + Math.cos(a) * 12, -60 + Math.sin(a) * 12); c.lineTo(20 + Math.cos(a + 0.8) * 9, -60 + Math.sin(a + 0.8) * 9); c.closePath(); }, INK, 1.2);
    shape(ctx, '#e3d0b8', (c) => { c.arc(1, -54, 12, 0, 7); });
    shape(ctx, '#c0453f', (c) => { c.arc(0, -58, 12.5, Math.PI, 0); c.closePath(); });
    shape(ctx, CREAM, (c) => { c.arc(0, -71, 3.6, 0, 7); }, INK, 1.4);
    shape(ctx, INK, (c) => { c.arc(6, -55, 1.6, 0, 7); }, null);
    smile(ctx, 6, -50);
  },
];

export function addFolk(scene, kind) {
  texture(scene, `folk-${kind}`, 80, 116, (ctx) => { ctx.translate(40, 112); FOLK[kind](ctx); });
  return place(scene, 0, 0, `folk-${kind}`).setOrigin(0.5, 112 / 116);
}

export function addBubble(scene, words) {
  texture(scene, `bubble-${words}`, 130, 64, (ctx) => {
    shape(ctx, '#f5ecd6', (c) => { c.moveTo(48, 46); c.lineTo(40, 61); c.lineTo(62, 48); c.ellipse(65, 26, 59, 22, 0, 1.75, 1.75 + Math.PI * 2); }, INK, 2.2);
    ctx.fillStyle = INK;
    ctx.font = `bold 21px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(words, 65, 27, 104);
  });
  return place(scene, 0, 0, `bubble-${words}`).setOrigin(0.32, 0.95);
}

// ── The officer-clown ────────────────────────────────────────

export function addOfficer(scene) {
  texture(scene, 'officer', 130, 190, (ctx) => {
    ctx.translate(62, 186);
    for (const dx of [-19, 9]) shape(ctx, '#241c22', (c) => { c.moveTo(dx - 9, 0); c.lineTo(dx - 8, -36); c.lineTo(dx + 12, -36); c.lineTo(dx + 12, -10); c.quadraticCurveTo(dx + 27, -8, dx + 27, 0); c.closePath(); }, INK, 2.5);
    shape(ctx, '#d9cfbc', (c) => { c.moveTo(-28, -66); c.lineTo(-29, -32); c.lineTo(-5, -32); c.lineTo(0, -50); c.lineTo(4, -32); c.lineTo(24, -32); c.lineTo(26, -66); c.closePath(); }, INK, 2.5);
    shape(ctx, '#2c4a68', (c) => { c.moveTo(-21, -122); c.quadraticCurveTo(-42, -90, -32, -52); c.lineTo(30, -56); c.quadraticCurveTo(42, -92, 21, -122); c.closePath(); }, INK, 3);
    shape(ctx, '#b8433d', (c) => { c.moveTo(-19, -120); c.lineTo(-7, -122); c.lineTo(32, -66); c.lineTo(29, -57); c.closePath(); }, INK, 2);
    for (const y of [-104, -88, -72]) shape(ctx, GOLD, (c) => { c.arc(17, y, 3.4, 0, 7); }, INK, 1.5);
    shape(ctx, GOLD, (c) => { c.ellipse(-20, -118, 17, 8, -0.2, 0, 7); }, INK, 2);
    for (let i = 0; i < 5; i += 1) line(ctx, 2.6, (c) => { c.moveTo(-34 + i * 7, -113); c.lineTo(-35 + i * 7, -102); }, '#e2bd6d');
    shape(ctx, WHITE, (c) => { for (let i = 0; i < 5; i += 1) { c.moveTo(-14 + i * 8 + 6, -125); c.arc(-14 + i * 8, -125, 6, 0, 7); } }, INK, 1.5);
    shape(ctx, WHITE, (c) => { c.ellipse(4, -144, 19, 20, 0, 0, 7); }, INK, 2.8);
    shape(ctx, '#30222a', (c) => { c.moveTo(10, -138); c.quadraticCurveTo(20, -143, 28, -134); c.quadraticCurveTo(34, -137, 32, -144); c.quadraticCurveTo(38, -130, 25, -129); c.quadraticCurveTo(14, -129, 10, -138); c.closePath(); }, INK, 1.5);
    line(ctx, 3, (c) => { c.moveTo(7, -155); c.lineTo(18, -154); });
    line(ctx, 2.4, (c) => { c.moveTo(8, -149); c.lineTo(16, -149); }); // eyes closed: he never looks
    shape(ctx, '#b8323a', (c) => { c.arc(24, -145, 5.5, 0, 7); }, INK, 1.8);
    shape(ctx, '#1c2c40', (c) => { c.moveTo(-24, -154); c.quadraticCurveTo(-18, -186, 10, -180); c.quadraticCurveTo(36, -178, 38, -158); c.quadraticCurveTo(8, -168, -24, -154); c.closePath(); }, INK, 2.5);
    line(ctx, 3, (c) => { c.moveTo(-22, -157); c.quadraticCurveTo(8, -171, 36, -160); }, GOLD);
    shape(ctx, '#b8433d', (c) => { c.ellipse(-8, -180, 5, 9, -0.4, 0, 7); }, INK, 1.6);
  });
  texture(scene, 'officer-arm', 30, 74, (ctx) => {
    shape(ctx, WHITE, (c) => { c.arc(15, 62, 9, 0, 7); }, INK, 2.2);
    shape(ctx, '#2c4a68', (c) => { c.moveTo(4, 8); c.quadraticCurveTo(15, -3, 26, 8); c.lineTo(24, 54); c.lineTo(6, 54); c.closePath(); }, INK, 2.5);
    shape(ctx, GOLD, (c) => { c.rect(5, 46, 20, 8); }, INK, 1.8);
  });
  const body = place(scene, 0, 0, 'officer').setOrigin(62 / 130, 186 / 190);
  const arm = place(scene, -4, -110, 'officer-arm').setOrigin(0.5, 10 / 74);
  return { root: scene.add.container(0, 0, [body, arm]), arm };
}

// ── The young clown ──────────────────────────────────────────

export function addYoungClown(scene) {
  texture(scene, 'young', 84, 126, (ctx) => {
    ctx.translate(42, 122);
    for (const dx of [-12, 7]) shape(ctx, '#d8574a', (c) => { c.moveTo(dx - 6, 0); c.quadraticCurveTo(dx - 7, -10, dx + 2, -10); c.quadraticCurveTo(dx + 20, -9, dx + 20, 0); c.closePath(); });
    shape(ctx, '#f0cf6a', (c) => { c.moveTo(-16, -40); c.quadraticCurveTo(-25, -16, -16, -8); c.lineTo(-2, -8); c.lineTo(1, -20); c.lineTo(5, -8); c.lineTo(17, -8); c.quadraticCurveTo(25, -18, 16, -40); c.closePath(); });
    shape(ctx, '#58a9c2', (c) => { c.moveTo(-12, -68); c.quadraticCurveTo(-23, -48, -19, -33); c.lineTo(19, -33); c.quadraticCurveTo(22, -50, 12, -68); c.closePath(); });
    for (const [x, y] of [[-10, -44], [3, -54], [12, -41]]) shape(ctx, '#fff3d0', (c) => { c.arc(x, y, 2.8, 0, 7); }, null);
    shape(ctx, '#58a9c2', (c) => { c.moveTo(4, -62); c.quadraticCurveTo(20, -58, 27, -70); c.lineTo(33, -64); c.quadraticCurveTo(22, -47, 4, -50); c.closePath(); });
    shape(ctx, '#fff3d0', (c) => { c.arc(31, -69, 4.8, 0, 7); });
    shape(ctx, '#fff3d0', (c) => { for (let i = 0; i < 5; i += 1) { c.moveTo(-12 + i * 6 + 5.5, -69); c.arc(-12 + i * 6, -69, 5.5, 0, 7); } }, INK, 1.4);
    shape(ctx, '#e07b3c', (c) => { c.arc(-12, -87, 7.5, 0, 7); });
    shape(ctx, '#fbf2e0', (c) => { c.arc(2, -86, 14, 0, 7); });
    shape(ctx, '#ffffff', (c) => { c.arc(7, -89, 5.4, 0, 7); }, INK, 1.8);
    shape(ctx, INK, (c) => { c.arc(8.4, -88.5, 3, 0, 7); }, null);
    shape(ctx, '#ffffff', (c) => { c.arc(9.6, -90, 1.2, 0, 7); }, null);
    shape(ctx, 'rgba(224,90,80,0.45)', (c) => { c.arc(3, -80, 3.6, 0, 7); }, null);
    shape(ctx, '#8d2b35', (c) => { c.moveTo(4, -80); c.quadraticCurveTo(9, -78, 14, -81); c.quadraticCurveTo(11, -73, 5, -75); c.closePath(); }, INK, 1.4);
    shape(ctx, '#e0463e', (c) => { c.arc(16.5, -86, 4.4, 0, 7); }, INK, 1.4);
    shape(ctx, '#f0cf6a', (c) => { c.moveTo(-10, -96); c.lineTo(-5, -117); c.lineTo(11, -97); c.closePath(); });
    shape(ctx, '#d8574a', (c) => { c.arc(-5, -116, 4, 0, 7); }, INK, 1.4);
  });
  return place(scene, 0, 0, 'young').setOrigin(0.5, 122 / 126);
}

// ── Judges' thumbs and the men with bats ─────────────────────

export function addThumb(scene) {
  texture(scene, 'thumb', 60, 70, (ctx) => {
    ctx.translate(30, 40);
    shape(ctx, '#1c1824', (c) => { c.rect(-11, 10, 22, 18); }, INK, 2.2);
    shape(ctx, '#f2ead8', (c) => { c.roundRect(-15, -12, 30, 25, 8); }, INK, 2.6);
    shape(ctx, '#f2ead8', (c) => { c.moveTo(-13, -8); c.quadraticCurveTo(-14, -34, -6, -35); c.quadraticCurveTo(2, -35, 0, -10); c.closePath(); }, INK, 2.6);
    for (const y of [-4, 3]) line(ctx, 1.8, (c) => { c.moveTo(1, y); c.lineTo(14, y); });
  });
  return place(scene, 0, 0, 'thumb').setOrigin(0.5, 40 / 70);
}

// Only ever seen as a silhouette.
export function addBatman(scene) {
  texture(scene, 'batman', 90, 190, (ctx) => {
    ctx.translate(45, 188);
    shape(ctx, '#08060d', (c) => {
      c.moveTo(-20, 0); c.lineTo(-17, -66); c.quadraticCurveTo(-27, -112, -12, -122); c.quadraticCurveTo(-17, -138, -12, -145);
      c.lineTo(-24, -145); c.lineTo(-24, -150); c.lineTo(-13, -150); c.lineTo(-15, -184); c.lineTo(15, -184); c.lineTo(13, -150); c.lineTo(24, -150); c.lineTo(24, -145); c.lineTo(12, -145);
      c.quadraticCurveTo(17, -138, 12, -122); c.quadraticCurveTo(27, -112, 17, -66); c.lineTo(20, 0); c.lineTo(5, 0); c.lineTo(0, -56); c.lineTo(-5, 0); c.closePath();
    }, '#4a3350', 2);
  });
  texture(scene, 'batman-arm', 130, 30, (ctx) => {
    ctx.translate(10, 15);
    shape(ctx, '#08060d', (c) => { c.moveTo(0, -7); c.lineTo(38, -6); c.lineTo(44, -4); c.quadraticCurveTo(80, -12, 108, -10); c.quadraticCurveTo(117, 0, 108, 10); c.quadraticCurveTo(80, 12, 44, 4); c.lineTo(38, 6); c.lineTo(0, 7); c.closePath(); }, '#4a3350', 2);
  });
  const body = place(scene, 0, 0, 'batman').setOrigin(0.5, 188 / 190);
  const arm = place(scene, 4, -108, 'batman-arm').setOrigin(10 / 130, 0.5);
  return { root: scene.add.container(0, 0, [arm, body]), arm };
}

// ── Sets ─────────────────────────────────────────────────────

// Inside the tent: striped canvas walls, the judges' bench, and a lit floor.
export function addBigTop(scene) {
  texture(scene, 'bigtop', W, H, (ctx) => {
    ctx.fillStyle = '#120d19';
    ctx.fillRect(0, 0, W, H);
    const n = 26;
    for (let i = 0; i < n; i += 1) {
      ctx.fillStyle = i % 2 ? '#4c4236' : '#471620';
      const x0 = (i / n) * W;
      const x1 = ((i + 1) / n) * W;
      const lean = (x) => W / 2 + (x - W / 2) * 0.42;
      ctx.beginPath();
      ctx.moveTo(lean(x0), 0); ctx.lineTo(lean(x1) + 1, 0); ctx.lineTo(x1 + 1, 420); ctx.lineTo(x0, 420);
      ctx.fill();
    }
    const dusk = ctx.createLinearGradient(0, 0, 0, 420);
    dusk.addColorStop(0, 'rgba(13,11,20,0.94)');
    dusk.addColorStop(0.7, 'rgba(13,11,20,0.55)');
    dusk.addColorStop(1, 'rgba(13,11,20,0.75)');
    ctx.fillStyle = dusk;
    ctx.fillRect(0, 0, W, 420);
    const floor = ctx.createRadialGradient(W / 2, 480, 40, W / 2, 480, 700);
    floor.addColorStop(0, '#a98257');
    floor.addColorStop(0.4, '#6f5239');
    floor.addColorStop(1, '#1e1620');
    ctx.fillStyle = floor;
    ctx.fillRect(0, 372, W, H);
    const rnd = seeded(12);
    for (let i = 0; i < 420; i += 1) {
      ctx.globalAlpha = 0.05 + rnd() * 0.1;
      ctx.fillStyle = rnd() > 0.5 ? '#e0bd88' : '#1d1418';
      ctx.fillRect(rnd() * W, 376 + rnd() * 340, 4 + rnd() * 9, 1.4);
    }
    ctx.globalAlpha = 1;
  });
  return place(scene, W / 2, H / 2, 'bigtop');
}

export function addBench(scene) {
  texture(scene, 'bench', W, 80, (ctx) => {
    const velvet = ctx.createLinearGradient(0, 0, 0, 78);
    velvet.addColorStop(0, '#7d2431');
    velvet.addColorStop(1, '#35101a');
    shape(ctx, velvet, (c) => { c.rect(-4, 8, W + 8, 70); }, INK, 3);
    shape(ctx, '#8a6a36', (c) => { c.rect(-4, 2, W + 8, 11); }, INK, 2.5);
    for (let x = 40; x < W; x += 80) {
      line(ctx, 3, (c) => { c.moveTo(x - 40, 18); c.quadraticCurveTo(x, 52, x + 40, 18); }, GOLD);
      shape(ctx, GOLD, (c) => { c.arc(x + 40, 20, 4.5, 0, 7); }, INK, 1.6);
    }
  });
  return place(scene, W / 2, 0, 'bench').setOrigin(0.5, 0);
}

// Dark canvas in front of the camera, with a gap to look through.
export function addFlapFrame(scene) {
  texture(scene, 'flapframe', W, H, (ctx) => {
    const gap = (c) => {
      c.moveTo(690, -20);
      c.bezierCurveTo(590, 170, 330, 380, 236, H + 20);
      c.lineTo(1130, H + 20);
      c.bezierCurveTo(1070, 420, 790, 220, 690, -20);
      c.closePath();
    };
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, W, H);
    gap(ctx);
    ctx.clip('evenodd');
    for (let i = 0; i < 18; i += 1) {
      ctx.fillStyle = i % 2 ? '#1d1a20' : '#2a0f18';
      ctx.fillRect((i * W) / 18, 0, W / 18 + 1, H);
    }
    const shade = ctx.createRadialGradient(690, 420, 260, 690, 420, 800);
    shade.addColorStop(0, 'rgba(13,11,20,0)');
    shade.addColorStop(1, 'rgba(13,11,20,0.9)');
    ctx.fillStyle = shade;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
    shape(ctx, null, gap, '#0d0b14', 12);
    shape(ctx, null, gap, 'rgba(240,180,94,0.6)', 3.5);
  });
  return place(scene, W / 2, H / 2, 'flapframe');
}

// The back of the tent, close up, with a torn flap at x = FLAP_X.
export const FLAP_X = 905;
export function addTentBack(scene, groundY) {
  texture(scene, 'tentback', 620, 470, (ctx) => {
    const left = 90;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(left + 60, 0); ctx.lineTo(620, 0); ctx.lineTo(620, 462); ctx.lineTo(left, 462); ctx.closePath();
    ctx.clip();
    for (let i = 0; i < 9; i += 1) {
      ctx.fillStyle = i % 2 ? '#6d604c' : '#51161f';
      ctx.beginPath();
      ctx.moveTo(left + 50 + i * 56, 0); ctx.lineTo(left + 107 + i * 56, 0); ctx.lineTo(left + 62 + i * 62, 462); ctx.lineTo(left + i * 62, 462);
      ctx.fill();
    }
    const night = ctx.createLinearGradient(left, 0, 620, 0);
    night.addColorStop(0, 'rgba(13,11,20,0.25)');
    night.addColorStop(1, 'rgba(13,11,20,0.75)');
    ctx.fillStyle = night;
    ctx.fillRect(0, 0, 620, 470);
    ctx.restore();
    line(ctx, 3, (c) => { c.moveTo(left + 60, 0); c.lineTo(left, 462); });
    // Guy rope and peg
    line(ctx, 3, (c) => { c.moveTo(left + 40, 130); c.lineTo(14, 458); }, '#8a7a5c');
    shape(ctx, '#5a4432', (c) => { c.moveTo(8, 444); c.lineTo(19, 444); c.lineTo(15, 466); c.closePath(); }, INK, 1.8);
    // The flap: warm light through a ragged gap
    const fx = 245;
    const glow = ctx.createRadialGradient(fx, 400, 10, fx, 400, 190);
    glow.addColorStop(0, 'rgba(255,176,84,0.5)');
    glow.addColorStop(1, 'rgba(255,176,84,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(left, 210, 360, 252);
    const light = ctx.createLinearGradient(0, 300, 0, 462);
    light.addColorStop(0, '#8a4a26');
    light.addColorStop(1, '#f3bd6a');
    shape(ctx, light, (c) => { c.moveTo(fx - 48, 462); c.lineTo(fx - 36, 396); c.lineTo(fx - 41, 372); c.lineTo(fx - 12, 296); c.lineTo(fx + 12, 322); c.lineTo(fx + 30, 384); c.lineTo(fx + 25, 410); c.lineTo(fx + 46, 462); c.closePath(); }, INK, 3);
    shape(ctx, '#3d1019', (c) => { c.moveTo(fx - 12, 292); c.quadraticCurveTo(fx + 52, 350, fx + 78, 462); c.lineTo(fx + 44, 462); c.lineTo(fx + 25, 410); c.lineTo(fx + 30, 384); c.closePath(); }, INK, 2.5);
  });
  return place(scene, FLAP_X - 245, groundY, 'tentback').setOrigin(0, 462 / 470);
}

export function addCrate(scene) {
  texture(scene, 'crate', 120, 104, (ctx) => {
    shape(ctx, '#5c452f', (c) => { c.rect(6, 8, 108, 92); }, INK, 3);
    for (const y of [8, 31, 54, 77]) shape(ctx, y % 2 ? '#6b5138' : '#644b33', (c) => { c.rect(6, y, 108, 23); }, INK, 2);
    line(ctx, 11, (c) => { c.moveTo(14, 92); c.lineTo(106, 16); }, '#4a3725');
    for (const x of [6, 100]) shape(ctx, '#4a3725', (c) => { c.rect(x, 8, 14, 92); }, INK, 2);
    shape(ctx, '#d6d3dc', (c) => { c.moveTo(0, 10); c.quadraticCurveTo(14, -2, 40, 3); c.quadraticCurveTo(70, -3, 118, 5); c.quadraticCurveTo(122, 14, 104, 12); c.quadraticCurveTo(84, 21, 66, 12); c.quadraticCurveTo(34, 20, 0, 10); c.closePath(); }, INK, 2);
  });
  return place(scene, 0, 0, 'crate').setOrigin(0.5, 100 / 104);
}

export function addLostShoe(scene) {
  texture(scene, 'lost-shoe', 40, 22, (ctx) => {
    shape(ctx, '#33272a', (c) => { c.moveTo(4, 19); c.quadraticCurveTo(2, 5, 13, 6); c.quadraticCurveTo(36, 6, 36, 19); c.closePath(); }, INK, 2);
    line(ctx, 1.6, (c) => { c.moveTo(14, 8); c.lineTo(19, 13); c.moveTo(19, 8); c.lineTo(14, 13); }, CREAM);
  });
  return place(scene, 0, 0, 'lost-shoe').setOrigin(0.5, 0.86);
}
