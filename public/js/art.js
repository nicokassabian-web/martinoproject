// All the artwork is drawn here in code. Each picture is painted once onto a
// canvas at double size, then reused as a normal Phaser texture.

export const W = 1280;
export const H = 720;

export const INK = '#0d0b14';
export const CREAM = '#e6d9bd';
export const GOLD = '#c79a4b';
export const OXBLOOD = '#6f1f2b';

// One muted colour for each of the 16 places.
export const SLOT_COLORS = [
  '#b8433d', '#4a9a94', '#cf9a3f', '#6b5aa6', '#8fa653', '#b3629e', '#5a8fbf', '#c46f3c',
  '#4f8f63', '#d98aa0', '#8a8f98', '#d6c069', '#8c3b55', '#4f63a8', '#a8714a', '#c9c0a8',
];
export const slotColor = (slot) => SLOT_COLORS[slot % SLOT_COLORS.length];

export const FONT = 'Georgia, Gelasio, "Times New Roman", serif';

export const SCALE = 2;

export function texture(scene, key, w, h, draw) {
  if (!scene.textures.exists(key)) {
    const tex = scene.textures.createCanvas(key, w * SCALE, h * SCALE);
    const ctx = tex.getContext();
    ctx.scale(SCALE, SCALE);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    draw(ctx);
    tex.refresh();
  }
  return key;
}

export const place = (scene, x, y, key) => scene.add.image(x, y, key).setScale(1 / SCALE);

// Small repeatable random numbers, so every screen draws the same night.
export function seeded(seed) {
  let s = seed;
  return () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
}

export function shape(ctx, fill, path, stroke = INK, width = 2) {
  ctx.beginPath();
  path(ctx);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = width; ctx.stroke(); }
}

// ── Night sky and snowy ground ───────────────────────────────

export function addNight(scene) {
  texture(scene, 'night', W, H, (ctx) => {
    const sky = ctx.createLinearGradient(0, 0, 0, 580);
    sky.addColorStop(0, '#0a0811');
    sky.addColorStop(0.6, '#1a1324');
    sky.addColorStop(1, '#3a2130');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H);

    const rnd = seeded(1864);
    for (let i = 0; i < 90; i += 1) {
      ctx.globalAlpha = 0.12 + rnd() * 0.4;
      ctx.fillStyle = CREAM;
      ctx.beginPath();
      ctx.arc(rnd() * W, rnd() * 400, 0.5 + rnd(), 0, 7);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Rooftops of the city behind the fairground
    ctx.fillStyle = '#120d19';
    ctx.beginPath();
    ctx.moveTo(0, 600);
    let x = 0;
    while (x < W) {
      const w = 34 + rnd() * 60;
      const top = 480 + rnd() * 60;
      ctx.lineTo(x, top);
      if (rnd() > 0.55) { ctx.lineTo(x + w / 2, top - 22); }
      ctx.lineTo(x + w, top);
      x += w;
    }
    ctx.lineTo(W, 600);
    ctx.fill();
    for (let i = 0; i < 26; i += 1) {
      ctx.globalAlpha = 0.25 + rnd() * 0.3;
      ctx.fillStyle = GOLD;
      ctx.fillRect(rnd() * W, 545 + rnd() * 18, 3, 5);
    }
    ctx.globalAlpha = 1;

    const snow = ctx.createLinearGradient(0, 570, 0, H);
    snow.addColorStop(0, '#4b4257');
    snow.addColorStop(0.35, '#2a2334');
    snow.addColorStop(1, '#0f0c16');
    ctx.fillStyle = snow;
    ctx.beginPath();
    ctx.moveTo(0, 588);
    ctx.bezierCurveTo(300, 566, 620, 596, 900, 576);
    ctx.bezierCurveTo(1080, 564, 1200, 582, W, 572);
    ctx.lineTo(W, H);
    ctx.lineTo(0, H);
    ctx.fill();
  });
  return place(scene, W / 2, H / 2, 'night');
}

// ── The striped tent ─────────────────────────────────────────

export function addTent(scene, x, groundY) {
  const w = 520;
  const h = 420;
  texture(scene, 'tent', w, h, (ctx) => {
    ctx.translate(w / 2, h - 6);
    const half = 225;
    const eave = -170;
    const peak = -370;
    const stripes = 14;

    // Walls
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(-half + 14, eave);
    ctx.lineTo(half - 14, eave);
    ctx.lineTo(half - 26, 0);
    ctx.lineTo(-half + 26, 0);
    ctx.closePath();
    ctx.clip();
    for (let i = 0; i < stripes; i += 1) {
      ctx.fillStyle = i % 2 ? '#b59f7c' : OXBLOOD;
      ctx.fillRect(-half + (i * 2 * half) / stripes, eave, (2 * half) / stripes + 1, -eave);
    }
    const wall = ctx.createLinearGradient(0, eave, 0, 0);
    wall.addColorStop(0, 'rgba(13,11,20,0.72)');
    wall.addColorStop(1, 'rgba(13,11,20,0.35)');
    ctx.fillStyle = wall;
    ctx.fillRect(-half, eave, half * 2, -eave);
    const warm = ctx.createRadialGradient(0, -40, 10, 0, -40, 190);
    warm.addColorStop(0, 'rgba(255,176,84,0.6)');
    warm.addColorStop(1, 'rgba(255,176,84,0)');
    ctx.fillStyle = warm;
    ctx.fillRect(-half, eave, half * 2, -eave);
    ctx.restore();

    // Roof: stripes fan out from the peak
    const roof = () => {
      ctx.beginPath();
      ctx.moveTo(0, peak);
      ctx.quadraticCurveTo(-60, eave - 70, -half, eave);
      ctx.lineTo(half, eave);
      ctx.quadraticCurveTo(60, eave - 70, 0, peak);
      ctx.closePath();
    };
    ctx.save();
    roof();
    ctx.clip();
    for (let i = 0; i < stripes; i += 1) {
      const x0 = -half + (i * 2 * half) / stripes;
      const x1 = x0 + (2 * half) / stripes;
      ctx.fillStyle = i % 2 ? '#c4ae88' : '#7d2431';
      ctx.beginPath();
      ctx.moveTo(0, peak);
      ctx.quadraticCurveTo((x0 * 60) / half, eave - 70, x0, eave + 1);
      ctx.lineTo(x1, eave + 1);
      ctx.quadraticCurveTo((x1 * 60) / half, eave - 70, 0, peak);
      ctx.fill();
    }
    const shade = ctx.createLinearGradient(-half, 0, half, 0);
    shade.addColorStop(0, 'rgba(13,11,20,0.75)');
    shade.addColorStop(0.45, 'rgba(13,11,20,0.12)');
    shade.addColorStop(1, 'rgba(13,11,20,0.7)');
    ctx.fillStyle = shade;
    ctx.fillRect(-half, peak, half * 2, eave - peak + 2);
    ctx.restore();

    // Scalloped edge and bulbs
    const n = stripes;
    for (let i = 0; i < n; i += 1) {
      const sw = (2 * half) / n;
      const sx = -half + i * sw;
      ctx.fillStyle = i % 2 ? '#7d2431' : '#b59f7c';
      ctx.beginPath();
      ctx.moveTo(sx, eave - 1);
      ctx.lineTo(sx + sw, eave - 1);
      ctx.arc(sx + sw / 2, eave + 4, sw / 2, 0, Math.PI);
      ctx.fill();
    }
    for (let i = 0; i <= n; i += 1) {
      const bx = -half + (i * 2 * half) / n;
      const glow = ctx.createRadialGradient(bx, eave, 0, bx, eave, 11);
      glow.addColorStop(0, 'rgba(255,214,140,0.95)');
      glow.addColorStop(0.25, 'rgba(255,190,100,0.5)');
      glow.addColorStop(1, 'rgba(255,190,100,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(bx - 11, eave - 11, 22, 22);
    }

    // Doorway with the flaps tied back
    const glow = ctx.createLinearGradient(0, -120, 0, 0);
    glow.addColorStop(0, '#8a4a26');
    glow.addColorStop(1, '#f0b45e');
    shape(ctx, glow, (c) => { c.moveTo(-38, 0); c.quadraticCurveTo(-36, -92, 0, -126); c.quadraticCurveTo(36, -92, 38, 0); }, null);
    for (const side of [-1, 1]) {
      shape(ctx, '#541824', (c) => {
        c.moveTo(0, -128);
        c.quadraticCurveTo(side * 22, -80, side * 30, -44);
        c.quadraticCurveTo(side * 28, -18, side * 40, 0);
        c.lineTo(side * 56, 0);
        c.quadraticCurveTo(side * 50, -80, 0, -134);
      }, null);
    }

    // Pole and pennant
    ctx.strokeStyle = '#2a2030';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, peak + 4);
    ctx.lineTo(0, peak - 34);
    ctx.stroke();
    shape(ctx, '#8f2a38', (c) => { c.moveTo(1, peak - 34); c.quadraticCurveTo(22, peak - 34, 44, peak - 22); c.quadraticCurveTo(20, peak - 20, 1, peak - 14); }, null);
  });
  return place(scene, x, groundY, 'tent').setOrigin(0.5, (h - 6) / h);
}

// ── A clown, side on, facing right ───────────────────────────

export function addClown(scene, x, groundY, slot) {
  const w = 72;
  const h = 112;
  const key = `clown-${slot}`;
  texture(scene, key, w, h, (ctx) => {
    const color = slotColor(slot);
    ctx.translate(w / 2, h - 4);
    // Shoes
    for (const dx of [-11, 7]) {
      shape(ctx, '#3a2a2e', (c) => { c.moveTo(dx - 6, 0); c.quadraticCurveTo(dx - 7, -9, dx + 2, -9); c.quadraticCurveTo(dx + 18, -8, dx + 18, 0); c.closePath(); });
    }
    // Baggy trousers
    shape(ctx, '#4a4152', (c) => { c.moveTo(-17, -36); c.quadraticCurveTo(-24, -14, -15, -7); c.lineTo(-2, -7); c.lineTo(1, -18); c.lineTo(4, -7); c.lineTo(16, -7); c.quadraticCurveTo(24, -16, 16, -36); c.closePath(); });
    // Coat
    shape(ctx, color, (c) => { c.moveTo(-13, -64); c.quadraticCurveTo(-23, -44, -20, -30); c.lineTo(19, -30); c.quadraticCurveTo(22, -46, 12, -64); c.closePath(); });
    // Arm
    shape(ctx, color, (c) => { c.moveTo(-8, -60); c.quadraticCurveTo(-15, -44, -6, -34); c.lineTo(2, -37); c.quadraticCurveTo(-2, -48, 3, -58); c.closePath(); });
    shape(ctx, CREAM, (c) => { c.arc(-2, -33, 4.5, 0, 7); });
    for (const by of [-54, -44]) shape(ctx, CREAM, (c) => { c.arc(11, by, 2.6, 0, 7); }, INK, 1.2);
    // Ruff
    shape(ctx, CREAM, (c) => { for (let i = 0; i < 5; i += 1) { c.moveTo(-12 + i * 6 + 5, -65); c.arc(-12 + i * 6, -65, 5, 0, 7); } }, INK, 1.4);
    // Hair, head, face
    shape(ctx, '#a5532f', (c) => { c.arc(-11, -80, 6.5, 0, 7); });
    shape(ctx, '#e9dcc6', (c) => { c.arc(1, -80, 12.5, 0, 7); });
    shape(ctx, INK, (c) => { c.arc(5, -83, 1.8, 0, 7); }, null);
    shape(ctx, null, (c) => { c.arc(5, -77, 5.5, 0.35, 1.9); }, '#8d2b35', 2);
    shape(ctx, '#b8323a', (c) => { c.arc(13.5, -80, 4, 0, 7); }, INK, 1.4);
    // Hat
    shape(ctx, color, (c) => { c.moveTo(-9, -89); c.lineTo(-4, -107); c.lineTo(10, -89.5); c.closePath(); });
    shape(ctx, CREAM, (c) => { c.arc(-4, -106, 3.4, 0, 7); }, INK, 1.2);
  });
  return place(scene, x, groundY, key).setOrigin(0.5, (h - 4) / h);
}

// ── Light and weather ────────────────────────────────────────

export function addSpotlight(scene, x, groundY, { width = 150, alpha = 1 } = {}) {
  const key = `spot-${width}`;
  const h = 700;
  texture(scene, key, width + 40, h, (ctx) => {
    const cx = (width + 40) / 2;
    const floor = h - 24;
    const beam = ctx.createLinearGradient(0, 0, 0, floor);
    beam.addColorStop(0, 'rgba(255,236,190,0.03)');
    beam.addColorStop(1, 'rgba(255,236,190,0.24)');
    ctx.fillStyle = beam;
    ctx.filter = 'blur(3px)';
    ctx.beginPath();
    ctx.moveTo(cx - 7, 0);
    ctx.lineTo(cx + 7, 0);
    ctx.lineTo(cx + width / 2, floor);
    ctx.ellipse(cx, floor, width / 2, 14, 0, 0, Math.PI);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,236,190,0.22)';
    ctx.beginPath();
    ctx.ellipse(cx, floor, width / 2, 14, 0, 0, 7);
    ctx.fill();
    ctx.filter = 'none';
  });
  return place(scene, x, groundY, key).setOrigin(0.5, (h - 24) / h).setAlpha(alpha).setBlendMode('ADD');
}

// Falling snow whose position depends only on the time, so it never drifts.
export function addSnow(scene, count = 90) {
  const rnd = seeded(49);
  const flakes = Array.from({ length: count }, () => ({
    x: rnd() * W, y: rnd() * H, speed: 24 + rnd() * 46, sway: 6 + rnd() * 18, phase: rnd() * 6,
    dot: scene.add.circle(0, 0, 0.8 + rnd() * 1.9, 0xe6d9bd, 0.16 + rnd() * 0.4),
  }));
  return {
    dots: flakes.map((f) => f.dot),
    show(number, size = 1) { flakes.forEach((f, i) => f.dot.setVisible(i < number).setScale(size)); },
    update(timeMs) {
      const t = timeMs / 1000;
      for (const f of flakes) {
        f.dot.setPosition(f.x + Math.sin(t * 0.7 + f.phase) * f.sway, (f.y + t * f.speed) % H);
      }
    },
  };
}
