// Artwork for the dinner: the restaurant, the table, and five portraits.
import { W, H, INK, CREAM, GOLD, FONT, texture, place, seeded, shape } from './art.js';

const SKIN = '#e3d0b8';
export const TABLE_Y = 318; // where the far edge of the table meets the guests

// Who sits where, and the names on the cards in front of them
export const SEATS = [['Simonov', 214], ['Ferfichkin', 424], ['Zverkov', 640], ['Trudolyubov', 858]];
export const HIS_SEAT = 1078;
export const placeCards = (isHost) => [...SEATS.map(([name, x]) => ({ name, x })), { name: isHost ? 'Underground' : 'You', x: HIS_SEAT }];

// ── The room ─────────────────────────────────────────────────

export function addRestaurant(scene) {
  texture(scene, 'restaurant', W, H, (ctx) => {
    ctx.fillStyle = '#2a1a26';
    ctx.fillRect(0, 0, W, H);
    for (let x = 0; x < W; x += 64) {
      ctx.fillStyle = 'rgba(111,31,43,0.28)';
      ctx.fillRect(x, 0, 32, H);
      ctx.fillStyle = 'rgba(199,154,75,0.13)';
      for (let y = 30; y < 300; y += 58) {
        ctx.beginPath();
        ctx.ellipse(x + 16, y + ((x / 64) % 2) * 29, 5, 10, 0, 0, 7);
        ctx.fill();
      }
    }
    // Wainscot
    ctx.fillStyle = '#1d131c';
    ctx.fillRect(0, 286, W, H);
    ctx.fillStyle = '#4a2f2e';
    ctx.fillRect(0, 282, W, 6);

    // A window on the wet snow
    const frame = (x, y, w, h) => {
      ctx.fillStyle = '#4a2f2e';
      ctx.fillRect(x - 10, y - 10, w + 20, h + 20);
      const night = ctx.createLinearGradient(0, y, 0, y + h);
      night.addColorStop(0, '#141a2a');
      night.addColorStop(1, '#2d3347');
      ctx.fillStyle = night;
      ctx.fillRect(x, y, w, h);
    };
    frame(40, 64, 112, 176);
    const rnd = seeded(40);
    ctx.fillStyle = CREAM;
    for (let i = 0; i < 46; i += 1) {
      ctx.globalAlpha = 0.25 + rnd() * 0.5;
      ctx.beginPath();
      ctx.arc(42 + rnd() * 108, 66 + rnd() * 172, 0.8 + rnd() * 1.6, 0, 7);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#4a2f2e';
    ctx.fillRect(93, 64, 6, 176);
    ctx.fillRect(40, 148, 112, 6);

    // A gilt mirror and the sofa they will move to
    shape(ctx, '#8a6a36', (c) => { c.ellipse(1150, 130, 62, 78, 0, 0, 7); }, INK, 3);
    const glass = ctx.createLinearGradient(1100, 60, 1200, 200);
    glass.addColorStop(0, '#4b4557');
    glass.addColorStop(1, '#241f30');
    shape(ctx, glass, (c) => { c.ellipse(1150, 130, 50, 66, 0, 0, 7); }, INK, 2);

    const vignette = ctx.createRadialGradient(W / 2, 190, 160, W / 2, 190, 780);
    vignette.addColorStop(0, 'rgba(13,11,20,0)');
    vignette.addColorStop(1, 'rgba(13,11,20,0.92)');
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, W, H);
  });
  return place(scene, W / 2, H / 2, 'restaurant');
}

function bottle(ctx, x, y) {
  shape(ctx, '#2f4236', (c) => { c.moveTo(x - 10, y); c.lineTo(x - 10, y - 34); c.quadraticCurveTo(x - 9, y - 46, x - 4, y - 52); c.lineTo(x - 4, y - 70); c.lineTo(x + 4, y - 70); c.lineTo(x + 4, y - 52); c.quadraticCurveTo(x + 9, y - 46, x + 10, y - 34); c.lineTo(x + 10, y); c.closePath(); }, INK, 2);
  shape(ctx, GOLD, (c) => { c.rect(x - 4.5, y - 71, 9, 13); }, INK, 1.4);
  shape(ctx, CREAM, (c) => { c.rect(x - 9, y - 30, 18, 15); }, INK, 1.2);
}

function glass(ctx, x, y) {
  shape(ctx, 'rgba(240,207,132,0.75)', (c) => { c.moveTo(x - 6, y - 26); c.lineTo(x + 6, y - 26); c.lineTo(x + 1.5, y - 10); c.lineTo(x - 1.5, y - 10); c.closePath(); }, INK, 1.4);
  shape(ctx, null, (c) => { c.moveTo(x, y - 10); c.lineTo(x, y); c.moveTo(x - 5, y); c.lineTo(x + 5, y); }, '#e9e0cc', 2);
}

function plate(ctx, x, y) {
  shape(ctx, '#efe6d3', (c) => { c.ellipse(x, y, 38, 9, 0, 0, 7); }, INK, 1.8);
  shape(ctx, '#cfc2a8', (c) => { c.ellipse(x, y, 24, 5, 0, 0, 7); }, null);
}

function candle(ctx, x, y) {
  const glow = ctx.createRadialGradient(x, y - 42, 1, x, y - 42, 46);
  glow.addColorStop(0, 'rgba(255,205,120,0.65)');
  glow.addColorStop(1, 'rgba(255,205,120,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(x - 46, y - 88, 92, 92);
  shape(ctx, CREAM, (c) => { c.rect(x - 3.5, y - 32, 7, 32); }, INK, 1.4);
  shape(ctx, '#ffe0a0', (c) => { c.ellipse(x, y - 39, 3, 6.5, 0, 0, 7); }, null);
}

export function addTable(scene, names) {
  texture(scene, 'table', W, 400, (ctx) => {
    const cloth = ctx.createLinearGradient(0, 0, 0, 200);
    cloth.addColorStop(0, '#cbbca2');
    cloth.addColorStop(0.35, '#9c8d7c');
    cloth.addColorStop(1, '#2a222c');
    shape(ctx, cloth, (c) => { c.moveTo(96, 6); c.lineTo(1184, 6); c.lineTo(1300, 400); c.lineTo(-20, 400); c.closePath(); }, INK, 3);

    names.forEach(({ x }) => plate(ctx, x, 34));
    names.forEach(({ x }, i) => glass(ctx, x + (i === names.length - 1 ? -52 : 54), 34));
    names.forEach(({ x, name }) => {
      shape(ctx, '#f2ead8', (c) => { c.moveTo(x - 52, 52); c.lineTo(x + 52, 52); c.lineTo(x + 56, 74); c.lineTo(x - 56, 74); c.closePath(); }, INK, 1.6);
      ctx.fillStyle = '#2a1a26';
      ctx.font = `italic 16px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(name, x, 64, 100);
    });
  });
  const table = place(scene, W / 2, TABLE_Y, 'table').setOrigin(0.5, 0);
  // Bottles and candles stand taller than the cloth, so they get their own picture.
  texture(scene, 'tableware', W, 110, (ctx) => {
    candle(ctx, 318, 106);
    bottle(ctx, 538, 108);
    candle(ctx, 750, 106);
    bottle(ctx, 962, 108);
    bottle(ctx, 986, 109);
  });
  return [table, place(scene, W / 2, TABLE_Y + 22, 'tableware').setOrigin(0.5, 1)];
}

// ── Portraits ────────────────────────────────────────────────
// Each is drawn with the bottom centre at 0,0. Eyes are separate, so they can look around.

function shoulders(ctx, color, w, h) {
  shape(ctx, color, (c) => {
    c.moveTo(-w, 4);
    c.quadraticCurveTo(-w * 1.02, -h * 0.82, -w * 0.5, -h * 0.95);
    c.lineTo(-20, -h - 12);
    c.lineTo(20, -h - 12);
    c.lineTo(w * 0.5, -h * 0.95);
    c.quadraticCurveTo(w * 1.02, -h * 0.82, w, 4);
    c.closePath();
  }, INK, 3);
}

function head(ctx, y, rx, ry, skin = SKIN) {
  shape(ctx, skin, (c) => { c.rect(-13, y + ry - 14, 26, 30); }, INK, 2.5);
  for (const s of [-1, 1]) shape(ctx, skin, (c) => { c.ellipse(s * rx, y + 3, 6, 10, 0, 0, 7); }, INK, 2.2);
  shape(ctx, skin, (c) => { c.ellipse(0, y, rx, ry, 0, 0, 7); }, INK, 3);
}

const whites = (ctx, y, gap, r = 7.5) => { for (const s of [-1, 1]) shape(ctx, '#f6f0e2', (c) => { c.arc(s * gap, y, r, 0, 7); }, INK, 2); };
const line = (ctx, width, path, color = INK) => shape(ctx, null, path, color, width);

const GUESTS = {
  // Anxious and tidy: side parting, round spectacles, brown coat
  simonov(ctx) {
    shoulders(ctx, '#5c4636', 74, 62);
    shape(ctx, CREAM, (c) => { c.moveTo(-16, -72); c.lineTo(16, -72); c.lineTo(0, -22); c.closePath(); }, INK, 2);
    shape(ctx, '#39506b', (c) => { c.moveTo(0, -62); c.lineTo(7, -54); c.lineTo(3, -18); c.lineTo(-3, -18); c.lineTo(-7, -54); c.closePath(); }, INK, 1.8);
    head(ctx, -122, 35, 41);
    shape(ctx, '#5a3d2b', (c) => { c.moveTo(-36, -124); c.quadraticCurveTo(-42, -166, -8, -166); c.quadraticCurveTo(38, -170, 37, -122); c.quadraticCurveTo(30, -146, -14, -149); c.quadraticCurveTo(-30, -144, -36, -124); c.closePath(); }, INK, 2.5);
    whites(ctx, -124, 14);
    for (const s of [-1, 1]) line(ctx, 2.4, (c) => { c.arc(s * 14, -124, 11.5, 0, 7); }, GOLD);
    line(ctx, 2.4, (c) => { c.moveTo(-3, -125); c.lineTo(3, -125); }, GOLD);
    line(ctx, 3, (c) => { c.moveTo(-23, -138); c.lineTo(-8, -143); c.moveTo(23, -138); c.lineTo(8, -143); });
    line(ctx, 2.2, (c) => { c.moveTo(0, -117); c.lineTo(-3, -108); c.lineTo(2, -107); });
    line(ctx, 2.6, (c) => { c.moveTo(-9, -96); c.quadraticCurveTo(0, -99, 9, -95); });
  },
  // Small and sharp: ginger tufts, pointed beard, a permanent sneer
  ferfichkin(ctx) {
    shoulders(ctx, '#3d5148', 64, 50);
    shape(ctx, '#b88a3c', (c) => { c.moveTo(-18, -60); c.lineTo(18, -60); c.lineTo(22, 4); c.lineTo(-22, 4); c.closePath(); }, INK, 2);
    for (const y of [-44, -28, -12]) line(ctx, 1.4, (c) => { c.moveTo(-20, y); c.lineTo(20, y); }, '#6b4a1e');
    for (const s of [-1, 1]) shape(ctx, '#8f2a38', (c) => { c.moveTo(0, -59); c.lineTo(s * 17, -68); c.lineTo(s * 17, -50); c.closePath(); }, INK, 1.8);
    head(ctx, -102, 33, 36);
    shape(ctx, '#b4592c', (c) => { c.moveTo(-34, -104); c.lineTo(-42, -126); c.lineTo(-28, -126); c.lineTo(-30, -148); c.lineTo(-12, -136); c.lineTo(0, -154); c.lineTo(12, -136); c.lineTo(30, -147); c.lineTo(27, -126); c.lineTo(42, -125); c.lineTo(34, -104); c.quadraticCurveTo(26, -126, 0, -126); c.quadraticCurveTo(-26, -126, -34, -104); c.closePath(); }, INK, 2.5);
    shape(ctx, '#b4592c', (c) => { c.moveTo(-15, -81); c.quadraticCurveTo(0, -74, 15, -81); c.lineTo(1, -50); c.closePath(); }, INK, 2.2);
    whites(ctx, -105, 13, 7);
    line(ctx, 3.4, (c) => { c.moveTo(-23, -121); c.lineTo(-6, -113); c.moveTo(23, -117); c.lineTo(7, -114); });
    shape(ctx, SKIN, (c) => { c.moveTo(-3, -101); c.lineTo(-7, -90); c.lineTo(5, -90); c.closePath(); }, INK, 2);
    shape(ctx, '#f6f0e2', (c) => { c.moveTo(-9, -83); c.quadraticCurveTo(4, -80, 15, -90); c.quadraticCurveTo(9, -77, -9, -83); c.closePath(); }, INK, 2);
  },
  // The guest of honour: epaulettes, waxed hair, waxed moustache, very pleased
  zverkov(ctx) {
    shoulders(ctx, '#2f4a3c', 98, 78);
    shape(ctx, '#8f2a38', (c) => { c.moveTo(-24, -100); c.lineTo(24, -100); c.lineTo(27, -78); c.lineTo(-27, -78); c.closePath(); }, INK, 2.4);
    for (const s of [-1, 1]) {
      shape(ctx, GOLD, (c) => { c.ellipse(s * 77, -62, 27, 13, s * 0.35, 0, 7); }, INK, 2.4);
      for (let i = -2; i <= 2; i += 1) line(ctx, 3, (c) => { c.moveTo(s * 80 + i * 8, -52 + Math.abs(i) * 1.5); c.lineTo(s * 83 + i * 8, -38); }, '#e2bd6d');
      for (const y of [-58, -34, -10]) shape(ctx, GOLD, (c) => { c.arc(s * 17, y, 4.2, 0, 7); }, INK, 1.6);
    }
    shape(ctx, '#c9d4dc', (c) => { c.moveTo(-50, -44); c.lineTo(-44, -34); c.lineTo(-50, -24); c.lineTo(-56, -34); c.closePath(); }, INK, 1.8);
    head(ctx, -146, 43, 49);
    for (const s of [-1, 1]) shape(ctx, 'rgba(184,67,61,0.32)', (c) => { c.ellipse(s * 25, -130, 11, 8, 0, 0, 7); }, null);
    shape(ctx, '#30222a', (c) => { c.moveTo(-45, -146); c.quadraticCurveTo(-56, -204, 2, -206); c.quadraticCurveTo(58, -210, 45, -144); c.quadraticCurveTo(40, -176, 12, -178); c.quadraticCurveTo(-26, -186, -45, -146); c.closePath(); }, INK, 2.8);
    line(ctx, 3, (c) => { c.moveTo(-20, -196); c.quadraticCurveTo(4, -204, 26, -192); }, '#5a4450');
    whites(ctx, -150, 17, 8.5);
    for (const s of [-1, 1]) shape(ctx, SKIN, (c) => { c.arc(s * 17, -150, 8.8, Math.PI, 0); c.closePath(); }, INK, 2);
    line(ctx, 4, (c) => { c.moveTo(-28, -163); c.quadraticCurveTo(-17, -169, -7, -163); c.moveTo(8, -172); c.quadraticCurveTo(19, -181, 30, -171); });
    line(ctx, 2.4, (c) => { c.moveTo(1, -144); c.quadraticCurveTo(8, -131, -1, -129); });
    shape(ctx, '#30222a', (c) => { c.moveTo(0, -122); c.quadraticCurveTo(-17, -130, -29, -118); c.quadraticCurveTo(-41, -116, -38, -130); c.quadraticCurveTo(-48, -108, -25, -110); c.quadraticCurveTo(-9, -110, 0, -117); c.quadraticCurveTo(9, -110, 25, -110); c.quadraticCurveTo(48, -108, 38, -130); c.quadraticCurveTo(41, -116, 29, -118); c.quadraticCurveTo(17, -130, 0, -122); c.closePath(); }, INK, 1.6);
    line(ctx, 3, (c) => { c.moveTo(-11, -106); c.quadraticCurveTo(6, -99, 17, -109); });
  },
  // Tall, square and bored: bald, grey whiskers, blue uniform
  trudolyubov(ctx) {
    shoulders(ctx, '#34405e', 84, 76);
    shape(ctx, '#27304a', (c) => { c.moveTo(-21, -98); c.lineTo(21, -98); c.lineTo(23, -76); c.lineTo(-23, -76); c.closePath(); }, INK, 2.4);
    for (const y of [-60, -38, -16]) shape(ctx, '#c9d4dc', (c) => { c.arc(0, y, 4, 0, 7); }, INK, 1.6);
    for (const s of [-1, 1]) shape(ctx, '#c9d4dc', (c) => { c.rect(s * 62 - 15, -72, 30, 8); }, INK, 1.8);
    shape(ctx, SKIN, (c) => { c.rect(-14, -112, 28, 24); }, INK, 2.5);
    for (const s of [-1, 1]) shape(ctx, SKIN, (c) => { c.ellipse(s * 35, -148, 6, 10, 0, 0, 7); }, INK, 2.2);
    shape(ctx, SKIN, (c) => { c.moveTo(-33, -164); c.quadraticCurveTo(-32, -202, 0, -202); c.quadraticCurveTo(32, -202, 33, -164); c.lineTo(31, -118); c.quadraticCurveTo(28, -102, 14, -101); c.lineTo(-14, -101); c.quadraticCurveTo(-28, -102, -31, -118); c.closePath(); }, INK, 3);
    for (const s of [-1, 1]) shape(ctx, '#9a949b', (c) => { c.moveTo(s * 34, -168); c.quadraticCurveTo(s * 43, -136, s * 33, -108); c.quadraticCurveTo(s * 20, -104, s * 19, -119); c.quadraticCurveTo(s * 29, -130, s * 27, -154); c.closePath(); }, INK, 2.2);
    whites(ctx, -153, 14, 7);
    for (const s of [-1, 1]) shape(ctx, '#d4bfa6', (c) => { c.arc(s * 14, -154, 8, Math.PI, 0); c.closePath(); }, INK, 2);
    line(ctx, 4.5, (c) => { c.moveTo(-24, -168); c.lineTo(-6, -167); c.moveTo(24, -168); c.lineTo(6, -167); }, '#7c757e');
    line(ctx, 2.4, (c) => { c.moveTo(1, -150); c.lineTo(6, -132); c.lineTo(-3, -131); });
    line(ctx, 3, (c) => { c.moveTo(-11, -116); c.lineTo(11, -116); });
    line(ctx, 2, (c) => { c.moveTo(-10, -188); c.quadraticCurveTo(0, -191, 10, -188); }, '#b79f86');
  },
};

// Where the pupils sit in each portrait: height, half the gap, size
const EYES = {
  simonov: [-124, 14, 2.9], ferfichkin: [-105, 13, 2.8], zverkov: [-147, 17, 3.4], trudolyubov: [-150.5, 14, 2.9],
};

export function addGuest(scene, who, x) {
  const w = 250;
  const h = 225;
  texture(scene, `guest-${who}`, w, h, (ctx) => { ctx.translate(w / 2, h - 5); GUESTS[who](ctx); });
  const picture = place(scene, 0, 0, `guest-${who}`).setOrigin(0.5, (h - 5) / h);
  const [ey, gap, r] = EYES[who];
  const pupils = [-1, 1].map((s) => scene.add.circle(s * gap, ey, r, 0x0d0b14));
  const root = scene.add.container(x, TABLE_Y + 12, [picture, ...pupils]);
  return {
    root,
    picture,
    // look: -1 is left, 1 is right; away shows as 0
    look(side) { pupils.forEach((p, i) => p.setX((i ? gap : -gap) + side * 3.6)); },
    shade(tint) { picture.setTint(tint); },
  };
}

// The Underground Man, seated and hunched, facing left toward the others.
export function addUndergroundManSeated(scene, x) {
  const w = 240;
  const h = 215;
  texture(scene, 'ug-seated', w, h, (ctx) => {
    ctx.translate(w / 2 + 14, h - 5);
    // Greatcoat with a hump of a back and a raised collar
    shape(ctx, '#57503f', (c) => { c.moveTo(-72, 4); c.quadraticCurveTo(-74, -44, -40, -66); c.quadraticCurveTo(-14, -84, 22, -92); c.quadraticCurveTo(72, -88, 80, -30); c.lineTo(80, 4); c.closePath(); }, INK, 3);
    shape(ctx, '#6f6650', (c) => { c.moveTo(-42, -68); c.lineTo(-52, -38); c.lineTo(-24, -52); c.lineTo(18, -60); c.lineTo(34, -90); c.quadraticCurveTo(0, -92, -42, -68); c.closePath(); }, INK, 2.4);
    // Patch and loose threads
    shape(ctx, '#7a5a48', (c) => { c.rect(34, -46, 26, 22); }, INK, 1.8);
    for (const p of [[34, -46], [60, -46], [34, -24], [60, -24]]) line(ctx, 1.8, (c) => { c.moveTo(p[0] - 4, p[1] - 3); c.lineTo(p[0] + 4, p[1] + 3); }, CREAM);
    shape(ctx, '#8f2a38', (c) => { c.moveTo(-40, -64); c.lineTo(-60, -60); c.lineTo(-52, -46); c.closePath(); }, INK, 1.8);
    // Head pushed forward, below the shoulders' line
    const hy = -112;
    const hx = -32;
    shape(ctx, '#cdb79c', (c) => { c.ellipse(hx + 27, hy + 4, 6, 10, 0, 0, 7); }, INK, 2.2);
    shape(ctx, '#cdb79c', (c) => { c.ellipse(hx, hy, 30, 37, 0.12, 0, 7); }, INK, 3);
    // Clown white, half wiped off
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(hx, hy, 28.5, 35.5, 0.12, 0, 7);
    ctx.clip();
    shape(ctx, '#efe6d6', (c) => { c.moveTo(hx - 40, hy - 40); c.lineTo(hx + 2, hy - 40); c.quadraticCurveTo(hx + 14, hy - 18, hx - 2, hy - 8); c.quadraticCurveTo(hx + 10, hy + 6, hx - 4, hy + 14); c.quadraticCurveTo(hx + 6, hy + 28, hx - 12, hy + 40); c.lineTo(hx - 40, hy + 40); c.closePath(); }, null);
    ctx.globalAlpha = 0.5;
    for (const [sx, sy] of [[6, -20], [10, 4], [6, 22]]) line(ctx, 4, (c) => { c.moveTo(hx + sx, hy + sy); c.lineTo(hx + sx + 14, hy + sy + 5); }, '#efe6d6');
    ctx.globalAlpha = 1;
    ctx.restore();
    // Thin, uncombed hair
    shape(ctx, '#4a3d37', (c) => { c.moveTo(hx - 24, hy - 24); c.quadraticCurveTo(hx - 16, hy - 46, hx + 8, hy - 41); c.quadraticCurveTo(hx + 36, hy - 34, hx + 30, hy + 2); c.quadraticCurveTo(hx + 24, hy - 18, hx + 8, hy - 25); c.quadraticCurveTo(hx - 8, hy - 30, hx - 24, hy - 24); c.closePath(); }, INK, 2.2);
    for (const [a, b] of [[-10, -54], [4, -56], [20, -50]]) line(ctx, 2, (c) => { c.moveTo(hx + a + 3, hy - 38); c.quadraticCurveTo(hx + a, hy - 46, hx + a - 5, hy + b); }, '#4a3d37');
    // Tired eyes looking sideways, one smeared tear mark
    for (const [ex, r] of [[-15, 6.5], [7, 6.5]]) {
      shape(ctx, '#f6f0e2', (c) => { c.arc(hx + ex, hy - 5, r, 0, 7); }, INK, 2);
      shape(ctx, INK, (c) => { c.arc(hx + ex - 2.5, hy - 3.5, 2.7, 0, 7); }, null);
      line(ctx, 1.6, (c) => { c.arc(hx + ex, hy - 3, r + 3, 0.5, 2.5); }, '#7d6a63');
    }
    line(ctx, 3, (c) => { c.moveTo(hx - 23, hy - 14); c.lineTo(hx - 9, hy - 19); c.moveTo(hx + 1, hy - 19); c.lineTo(hx + 15, hy - 13); });
    line(ctx, 3, (c) => { c.moveTo(hx - 15, hy + 4); c.lineTo(hx - 16, hy + 14); }, '#4f6b86');
    // Red nose with the paint dragged across the cheek
    ctx.globalAlpha = 0.45;
    line(ctx, 6, (c) => { c.moveTo(hx - 4, hy + 8); c.lineTo(hx + 14, hy + 13); }, '#b8323a');
    ctx.globalAlpha = 1;
    shape(ctx, '#b8323a', (c) => { c.arc(hx - 6, hy + 6, 6, 0, 7); }, INK, 1.8);
    // A mouth that is trying
    line(ctx, 2.8, (c) => { c.moveTo(hx - 17, hy + 21); c.quadraticCurveTo(hx - 9, hy + 17, hx - 4, hy + 21); c.quadraticCurveTo(hx, hy + 24, hx + 5, hy + 20); }, '#7d2431');
  });
  return place(scene, x, TABLE_Y + 14, 'ug-seated').setOrigin(0.5, (h - 5) / h);
}
