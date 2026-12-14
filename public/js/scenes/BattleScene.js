import { W, FONT, addClown } from '../art.js';
import {
  addRing, addSociety, addBat, addBrick, addApplauseSign, addPow, addSpark, addPool,
} from '../art-battle.js';
import {
  RING, SOCIETY_R, PLAYER_R, SWING_MS, HIT_RANGE, SHOCKWAVE, BRICKS, SIGN,
  livePoint, warnProgress, shockwaveRadius, brickPosition, signAngle, movePlayer, distanceToSociety,
} from '../shared/arena-rules.js';
import { sound } from '../sound/index.js';
import { Controls, usesTouch } from '../controls.js';
import { clockText } from '../net.js';
import { caption, captionsOn } from '../caption.js';

const BEHIND_MS = 140;  // others are drawn this far in the past, so there are always two updates to blend
const SEND_EVERY_MS = 50;
const SERVER_TICK_MS = 67; // the server starts swings on its ticks, so on average half a tick late
const INTRO_MS = 3600;
const [STUNNED, SAFE, AWAY] = [1, 2, 3];
const DANGER = 0xd2493f;
const WORDS = ['POW', 'BAM', 'WHAP'];
const LANDING = { shockwave: 'boom', bricks: 'hurl', sign: 'spin' }; // the sound of each attack
const DEPTH = { danger: 1, society: 2, clowns: 3, attacks: 5, effects: 6, hud: 10 };

export class BattleScene extends Phaser.Scene {
  constructor() { super('battle'); }

  create() {
    this.net = this.registry.get('net');
    this.isHost = this.registry.get('role') === 'host';
    this.snaps = [];
    this.clowns = new Map(); // slot -> sprites
    this.me = null;          // where my own clown is, moved instantly on this screen
    this.trail = [];
    this.sent = { at: 0, text: '' };
    this.lastSwing = 0;
    this.wantSwing = false;
    this.early = [];         // hits already shown on this screen, before the server confirmed them
    this.lean = { x: 0, y: 0, vx: 0, vy: 0 }; // how far Society is knocked off balance
    this.hover = 0;
    this.bricks = new Map();
    this.shownHp = null;
    this.heard = new Map(); // attack id -> 'warned' or 'landed'
    this.lastThump = 0;

    addRing(this);
    this.floor = this.add.graphics().setDepth(DEPTH.danger);
    this.pool = addPool(this, 170).setDepth(DEPTH.danger).setVisible(false);
    this.society = addSociety(this, RING.x, RING.y);
    this.society.root.setDepth(DEPTH.society);
    this.pole = this.add.graphics().setDepth(DEPTH.attacks);
    this.sign = addApplauseSign(this).setDepth(DEPTH.attacks).setVisible(false);
    this.buildHud();

    this.controls = this.isHost ? null : new Controls(this.game.canvas, (goal, x, y) => this.showClick(goal, x, y));
    const stop = this.net.on('arena', (s) => this.receive(s));
    this.events.once('shutdown', () => { stop(); this.controls?.destroy(); caption(''); });
    this.cameras.main.fadeIn(300, 13, 11, 20);
  }

  buildHud() {
    const text = (x, y, value, size, color = '#e6d9bd') => this.add
      .text(x, y, value, { fontFamily: FONT, fontSize: size, color, stroke: '#0d0b14', strokeThickness: 5 })
      .setDepth(DEPTH.hud);
    this.bar = this.add.graphics().setDepth(DEPTH.hud);
    text(W / 2, 36, 'Society', 19).setOrigin(0.5).setDepth(DEPTH.hud + 1);
    this.clock = text(W - 36, 36, '', 34).setOrigin(1, 0.5);
    this.score = text(36, 36, '', 26).setOrigin(0, 0.5);
    const how = usesTouch() ? 'Tap Society to hit it. Tap the floor to run.' : 'Click Society to hit it. Click the floor to run.';
    this.intro = [
      this.add.rectangle(W / 2, 606, 760, 176, 0x0d0b14, 0.86).setStrokeStyle(2, 0x8a7a5c),
      text(W / 2, 566, 'Beat Society', 54).setOrigin(0.5),
      text(W / 2, 602, this.isHost ? 'Get out of the red before it lands.' : `${how}\nGet out of the red before it lands.`, 26)
        .setOrigin(0.5, 0).setAlign('center'),
    ].map((part) => part.setDepth(DEPTH.hud + 2));
    this.hint = this.isHost ? null : text(RING.x, 82, `${usesTouch() ? 'Tap' : 'Click'} Society to swing`, 24, '#f0c878').setOrigin(0.5).setVisible(false);
  }

  // ── Updates from the server ───────────────────────────────

  receive(snapshot) {
    const before = this.snaps.at(-1);
    if (before && snapshot.t <= before.t) return;
    snapshot.bySlot = new Map(snapshot.f.map((f) => [f[0], f]));
    this.snaps.push(snapshot);
    if (this.snaps.length > 12) this.snaps.shift();
    if (before && snapshot.hp < before.hp) {
      this.flinch = 1;
      // Sixteen bats at once would be a roar, so the projector thins them out.
      if (this.isHost && this.time.now - this.lastThump > 320) { this.lastThump = this.time.now; sound.play('pow', 0.45); }
    }
    this.correctMe(snapshot);
  }

  mySlot() {
    const id = this.registry.get('me');
    return this.net.room?.players.find((p) => p.id === id)?.slot;
  }

  // My clown moves the instant I press a key. Each server update then nudges it
  // toward where the server had it at that same moment.
  correctMe(snapshot) {
    const mine = snapshot.bySlot.get(this.mySlot());
    if (!mine) { this.me = null; return; }
    const [, x, y, state] = mine;
    if (!this.me) { this.me = { x, y }; return; }
    if (state === STUNNED) return; // handled in update(): follow the server
    const then = snapshot.t - this.net.lag();
    const past = this.trail.findLast((p) => p.t <= then) || this.trail[0] || this.me;
    const dx = x - past.x;
    const dy = y - past.y;
    const blend = Math.hypot(dx, dy) > 100 ? 1 : 0.15;
    for (const p of [this.me, ...this.trail]) { p.x += dx * blend; p.y += dy * blend; }
  }

  // Where a clown was at a given moment, blended between two updates.
  at(slot, time) {
    const i = this.snaps.findLastIndex((s) => s.t <= time && s.bySlot.has(slot));
    const a = this.snaps[i]?.bySlot.get(slot);
    const next = this.snaps[i + 1];
    const b = next?.bySlot.get(slot);
    if (!a) return b || this.snaps.at(-1)?.bySlot.get(slot);
    if (!b) return a;
    const k = (time - this.snaps[i].t) / (next.t - this.snaps[i].t);
    return [slot, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k, a[3], a[4], a[5]];
  }

  // ── Every frame ───────────────────────────────────────────

  update(time, delta) {
    const now = this.net.now();
    const latest = this.snaps.at(-1);
    this.drawIntro();
    const left = this.net.remaining();
    this.clock.setText(left === null ? '' : clockText(left));
    // The band hurries for the last fifteen seconds.
    sound.ambience({ music: { seconds: this.net.elapsed() / 1000, tempo: left < 15_000 ? 214 : 178, volume: 0.36, muffle: 0.15 }, murmur: 0.8 });
    if (!latest) return;

    if (this.controls) this.moveMe(now, Math.min(delta, 100), latest);
    this.drawClowns(time, now, latest);
    // Attacks are drawn slightly ahead by the trip time to the server, so what I
    // dodge on this screen is what the server sees me dodge.
    this.drawAttacks(latest, now + (this.isHost ? 0 : this.net.lag()));
    this.drawSociety(time, delta);
    this.drawHealth(latest, delta);
  }

  moveMe(now, delta, latest) {
    const mine = latest.bySlot.get(this.mySlot());
    const down = mine?.[3] === STUNNED;
    const input = this.controls.read(down ? null : this.me); // a click made while down waits until I'm up
    const text = `${input.x},${input.y},${input.swing}`;
    const since = now - this.sent.at;
    if ((text !== this.sent.text && (since > SEND_EVERY_MS || input.swing)) || since > 500) {
      this.net.send('input', input);
      this.sent = { at: now, text };
    }
    if (input.swing) this.wantSwing = true; // like the server, a tap waits out the cooldown

    if (!this.me || !mine) return;
    if (down) {
      this.wantSwing = false;
      const k = Math.min(1, delta / 90);
      this.me.x += (mine[1] - this.me.x) * k;
      this.me.y += (mine[2] - this.me.y) * k;
    } else {
      movePlayer(this.me, input, delta / 1000);
      if (this.wantSwing && now - this.lastSwing >= SWING_MS + SERVER_TICK_MS / 2) {
        this.lastSwing = now;
        this.wantSwing = false;
        const clown = this.clowns.get(mine[0]);
        if (clown) clown.swungAt = this.time.now;
        sound.play('swing', 0.7);
        // Show the hit now. The server still decides whether it counts.
        if (distanceToSociety(this.me) <= HIT_RANGE) {
          this.early.push(now);
          this.showHit(mine[0], this.me.x, this.me.y, mine[5] + this.early.length, true);
        }
      }
    }
    this.trail.push({ t: now, x: this.me.x, y: this.me.y });
    while (this.trail.length && now - this.trail[0].t > 1000) this.trail.shift();
  }

  // ── Clowns ────────────────────────────────────────────────

  makeClown(slot) {
    const mine = slot === this.mySlot();
    const shadow = this.add.ellipse(0, PLAYER_R - 3, 34, 12, 0x0d0b14, 0.45);
    const body = addClown(this, 0, 0, slot);
    const bat = addBat(this).setPosition(3, -36);
    const swoosh = this.add.graphics();
    const actor = this.add.container(0, 0, [swoosh, body, bat]);
    const name = this.add.text(0, PLAYER_R + 1, '', {
      fontFamily: FONT, fontSize: this.isHost ? 17 : 14, color: mine ? '#f0c878' : '#e6d9bd', stroke: '#0d0b14', strokeThickness: 4,
    }).setOrigin(0.5, 0);
    const stars = [0, 1, 2].map(() => addSpark(this).setScale(0.3).setVisible(false));
    const root = this.add.container(0, 0, [shadow, actor, name, ...stars]);
    if (mine) root.add(this.add.triangle(0, -62, 0, 0, 16, 0, 8, 11, 0xf0c878).setStrokeStyle(2, 0x0d0b14));
    const clown = { root, actor, bat, swoosh, name, stars, facing: 1, swungAt: -1e9, swings: null, hits: null, x: 0, y: 0 };
    this.clowns.set(slot, clown);
    return clown;
  }

  drawClowns(time, now, latest) {
    const names = new Map((this.net.room?.players || []).map((p) => [p.slot, p.name]));
    const mySlot = this.controls ? this.mySlot() : null;
    for (const [slot, clown] of this.clowns) {
      if (!latest.bySlot.has(slot)) { clown.root.destroy(); this.clowns.delete(slot); }
    }
    for (const slot of latest.bySlot.keys()) {
      const clown = this.clowns.get(slot) || this.makeClown(slot);
      const mine = slot === mySlot && this.me;
      const seen = mine ? latest.bySlot.get(slot) : this.at(slot, now - BEHIND_MS);
      const [, sx, sy, state, swings, hits] = seen;
      const x = mine ? this.me.x : sx;
      const y = mine ? this.me.y : sy;
      const moving = Math.hypot(x - clown.x, y - clown.y) > 0.4;
      if (moving && Math.abs(x - clown.x) > 0.3) clown.facing = x > clown.x ? 1 : -1;
      clown.x = x;
      clown.y = y;

      if (clown.swings !== null && swings > clown.swings && !mine) clown.swungAt = time;
      if (clown.hits !== null && hits > clown.hits) {
        if (mine) this.early = this.early.filter((at) => now - at < 1200);
        if (!mine || !this.early.shift()) this.showHit(slot, x, y, hits, mine);
      }
      if (mine && state === STUNNED && clown.state !== STUNNED) { this.cameras.main.shake(220, 0.007); sound.play('stun'); }
      clown.swings = swings;
      clown.hits = hits;
      clown.state = state;

      if (time - clown.swungAt < 260) clown.facing = x < RING.x ? 1 : -1; // face Society to hit it
      this.poseClown(clown, time, state, moving);
      clown.root.setPosition(x, y).setDepth(DEPTH.clowns + y / 1000);
      const name = names.get(slot) || '';
      if (clown.name.text !== name) clown.name.setText(name);
      if (mine) {
        this.pool.setVisible(true).setPosition(x, y + 12);
        this.score.setText(`Your hits: ${hits}`);
        this.hint?.setVisible(hits === 0 && !captionsOn() && this.net.elapsed() > INTRO_MS).setAlpha(0.75 + 0.25 * Math.sin(time / 220));
      }
    }
  }

  poseClown(clown, time, state, moving) {
    const { actor, bat, stars, root, swoosh } = clown;
    const down = state === STUNNED;
    const size = 0.66;
    const step = time / 85;
    actor.setScale(size * clown.facing, size);
    actor.y = PLAYER_R - 4 - (moving && !down ? Math.abs(Math.sin(step)) * 5 : 0);
    actor.rotation = down ? -1.35 * clown.facing : moving ? Math.sin(step) * 0.09 : 0;
    const t = (time - clown.swungAt) / 260;
    // Rest the bat on the shoulder; whip it forward and bring it back.
    if (t < 0.45) bat.rotation = -2.3 + (t / 0.45) * 3.1;
    else if (t < 1) bat.rotation = 0.8 - ((t - 0.45) / 0.55) * 3.1;
    else bat.rotation = -2.3;
    bat.setVisible(!down);
    // Lunge at Society, with a pale streak behind the bat.
    const lunge = t < 1 && !down ? Math.sin(Math.PI * Math.min(1, t * 1.2)) * 13 : 0;
    const d = distanceToSociety(clown) || 1;
    actor.x = ((RING.x - clown.x) / d) * lunge;
    actor.y += ((RING.y - clown.y) / d) * lunge;
    swoosh.clear();
    if (t < 0.8 && !down) {
      const tip = Math.min(0.8, -2.3 + (t / 0.45) * 3.1);
      swoosh.lineStyle(15, 0xfff0cd, 0.6 * (1 - t / 0.8)).beginPath().arc(3, -36, 47, Math.max(-2.3, tip - 1.9), tip).strokePath();
    }
    stars.forEach((star, i) => {
      const a = time / 260 + (i * Math.PI * 2) / 3;
      star.setVisible(down).setPosition(Math.cos(a) * 22, -34 + Math.sin(a) * 7);
    });
    const alpha = state === AWAY ? 0.3 : state === SAFE ? 0.65 + Math.sin(time / 60) * 0.25 : 1;
    root.setAlpha(alpha);
  }

  showHit(slot, x, y, hits, mine) {
    const d = distanceToSociety({ x, y }) || 1;
    const reach = SOCIETY_R * 0.72;
    const hx = RING.x + ((x - RING.x) / d) * reach + (Math.random() - 0.5) * 30;
    const hy = RING.y + ((y - RING.y) / d) * reach - 20 + (Math.random() - 0.5) * 30;
    // Big comic cards for my own hits; on the projector, for one hit in five.
    const big = mine || (this.isHost && (hits + slot) % 5 === 0);
    this.knock(x, y, mine ? 1 : 0.3);
    if (mine) {
      sound.play('pow', 0.8);
      this.cameras.main.shake(70, 0.0025);
      this.burst(hx, hy, Math.atan2(y - RING.y, x - RING.x));
    }
    const card = big ? addPow(this, WORDS[(hits + slot) % WORDS.length]) : addSpark(this);
    const full = card.scale * (big ? 0.95 : 1.3);
    card.setPosition(hx, hy).setDepth(DEPTH.effects).setScale(full * 0.4).setRotation((Math.random() - 0.5) * 0.5);
    this.tweens.add({ targets: card, scale: full, duration: 90, ease: 'Back.easeOut' });
    this.tweens.add({ targets: card, alpha: 0, y: hy - 18, delay: big ? 260 : 110, duration: 170, onComplete: () => card.destroy() });
  }

  // Stars fly off the spot that was hit, back toward the clown who hit it.
  burst(x, y, toward) {
    for (let i = 0; i < 7; i += 1) {
      const a = toward + (i - 3) * 0.42 + (Math.random() - 0.5) * 0.3;
      const far = 55 + Math.random() * 50;
      const star = addSpark(this).setPosition(x, y).setDepth(DEPTH.effects);
      const size = star.scale;
      star.setScale(size * 0.9);
      this.tweens.add({
        targets: star, x: x + Math.cos(a) * far, y: y + Math.sin(a) * far * 0.8, rotation: 3, scale: size * 0.2, alpha: 0.2,
        duration: 330 + Math.random() * 140, ease: 'Cubic.easeOut', onComplete: () => star.destroy(),
      });
    }
  }

  // Every click gets an answer on this screen straight away.
  showClick(goal, x, y) {
    const spot = goal.society ? { x, y } : goal;
    const ring = this.add.circle(spot.x, spot.y, 30).setStrokeStyle(5, 0xf0c878).setDepth(goal.society ? DEPTH.effects : DEPTH.danger).setScale(0.25);
    this.tweens.add({ targets: ring, scale: 1, alpha: 0, duration: 320, ease: 'Cubic.easeOut', onComplete: () => ring.destroy() });
  }

  // ── Society and its attacks ───────────────────────────────

  // A hit pushes the tower away from whoever swung. It springs back in drawSociety.
  knock(x, y, strength) {
    const d = distanceToSociety({ x, y }) || 1;
    this.lean.vx -= ((x - RING.x) / d) * 90 * strength;
    this.lean.vy -= ((y - RING.y) / d) * 45 * strength;
  }

  drawSociety(time, delta) {
    this.flinch = Math.max(0, (this.flinch || 0) - delta / 140);
    const t = time / 900;
    const { lean } = this;
    for (let left = Math.min(delta, 100) / 1000; left > 0; left -= 0.01) {
      const step = Math.min(left, 0.01);
      for (const [p, v] of [['x', 'vx'], ['y', 'vy']]) {
        lean[v] += (-260 * lean[p] - 13 * lean[v]) * step;
        lean[p] += lean[v] * step;
      }
    }
    const tilt = Math.max(-7, Math.min(7, lean.x));
    const hover = this.controls?.hovering ? 1 : 0;
    this.hover += (hover - this.hover) * Math.min(1, delta / 70);
    this.society.home.forEach((_, i) => {
      const shake = this.flinch * (i + 1) * 1.1;
      this.society.pose(i, Math.sin(t + i * 0.7) * i * 1.6 + Math.sin(time / 18 + i) * shake + tilt * i * 1.6, Math.max(-5, Math.min(5, lean.y)) * 0.6, Math.sin(t + i * 0.6) * 0.012 * i + tilt * i * 0.006);
    });
    const grow = 1 + this.hover * 0.035; // leans out to meet the mouse, so it looks clickable
    this.society.root.setScale((1 + this.crouch * 0.07) * grow, (1 - this.crouch * 0.13) * grow);
  }

  drawAttacks(latest, now) {
    const { floor, pole } = this;
    floor.clear();
    pole.clear();
    this.sign.setVisible(false);
    this.crouch = 0;
    const showing = new Set();

    for (const attack of latest.a) {
      const warn = warnProgress(attack, now);
      const live = livePoint(attack, now);
      const pulse = 0.5 + 0.5 * Math.sin(now / 70);
      this.announce(attack, live);

      if (attack.kind === 'shockwave') {
        if (live < 0) {
          this.crouch = warn;
          floor.fillStyle(DANGER, 0.3 + 0.2 * pulse * warn).fillCircle(RING.x, RING.y, SHOCKWAVE.radius + 10);
          floor.lineStyle(5, 0xff6a52, 1).strokeCircle(RING.x, RING.y, SHOCKWAVE.radius + 10);
          floor.lineStyle(3, 0xf4c38a, 0.8).strokeCircle(RING.x, RING.y, SOCIETY_R + (SHOCKWAVE.radius + 10 - SOCIETY_R) * warn);
        }
        const r = shockwaveRadius(attack, now);
        if (r !== null) {
          floor.lineStyle(SHOCKWAVE.band, 0xffe6b8, 0.75).strokeCircle(RING.x, RING.y, r);
          floor.lineStyle(5, DANGER, 0.9).strokeCircle(RING.x, RING.y, r + SHOCKWAVE.band / 2);
          if (!this.boomed || this.boomed !== attack.id) { this.boomed = attack.id; this.cameras.main.shake(180, 0.004); }
        }
      }

      if (attack.kind === 'bricks') {
        attack.angles.forEach((angle, i) => {
          const cx = Math.cos(angle);
          const cy = Math.sin(angle);
          if (live < 0) {
            const far = 1 / Math.hypot(cx / RING.rx, cy / RING.ry);
            floor.lineStyle(BRICKS.r * 2, DANGER, 0.2 + 0.32 * warn).lineBetween(RING.x + cx * SOCIETY_R * 0.8, RING.y + cy * SOCIETY_R * 0.8, RING.x + cx * far, RING.y + cy * far);
          }
          const spot = live < 0
            ? { x: RING.x + cx * SOCIETY_R * 0.7, y: RING.y + cy * SOCIETY_R * 0.7 - Math.sin(warn * Math.PI) * 16 }
            : brickPosition(attack, i, now);
          if (!spot) return;
          const key = `${attack.id}-${i}`;
          showing.add(key);
          if (!this.bricks.has(key)) this.bricks.set(key, addBrick(this, i).setDepth(DEPTH.attacks));
          const brick = this.bricks.get(key);
          brick.setPosition(spot.x, spot.y).setAlpha(live < 0 ? warn : 1);
          brick.rotation = live < 0 ? Math.sin(now / 40) * 0.12 : (i % 2 ? Math.sin(live / 130) * 0.3 : live / 260);
        });
      }

      if (attack.kind === 'sign') {
        const a = signAngle(attack, now);
        const sx = RING.x + Math.cos(a) * SIGN.orbit;
        const sy = RING.y + Math.sin(a) * SIGN.orbit;
        if (live < 0) {
          // An arc with an arrowhead shows which way it will spin
          const tip = a + attack.dir * 1.15 * warn;
          floor.lineStyle(SIGN.r * 1.6, DANGER, 0.34 + 0.16 * pulse).beginPath().arc(RING.x, RING.y, SIGN.orbit, a, tip, attack.dir < 0).strokePath();
          const px = RING.x + Math.cos(tip) * SIGN.orbit;
          const py = RING.y + Math.sin(tip) * SIGN.orbit;
          const ahead = tip + (attack.dir * Math.PI) / 2;
          const point = (turn, size) => [px + Math.cos(ahead + turn) * size, py + Math.sin(ahead + turn) * size];
          floor.fillStyle(DANGER, 0.85).fillTriangle(...point(0, 34), ...point(1.9, 30), ...point(-1.9, 30));
        }
        const from = { x: RING.x + Math.cos(a) * SOCIETY_R * 0.75, y: RING.y + Math.sin(a) * SOCIETY_R * 0.75 };
        pole.lineStyle(13, 0x0d0b14, warn).lineBetween(from.x, from.y, sx, sy);
        pole.lineStyle(8, 0xb98a52, warn).lineBetween(from.x, from.y, sx, sy);
        this.sign.setVisible(live <= SIGN.liveMs).setPosition(sx, sy).setAlpha(warn)
          .setScale(0.4 * (0.6 + 0.4 * warn)).setRotation(Math.sin(now / 90) * 0.12);
      }
    }
    // Where my clown is running to
    const goal = this.controls?.goal;
    if (goal && !goal.society) {
      const size = 13 + Math.sin(now / 90) * 2;
      floor.lineStyle(4, 0xf0c878, 0.9).strokeEllipse(goal.x, goal.y + 12, size * 2.4, size * 1.3);
      floor.fillStyle(0xf0c878, 0.9).fillEllipse(goal.x, goal.y + 12, 9, 5);
    }
    for (const [key, brick] of this.bricks) if (!showing.has(key)) { brick.destroy(); this.bricks.delete(key); }
  }

  // A warning when the red appears, and another sound when it lands.
  announce({ id, kind }, live) {
    const stage = live < 0 ? 'warned' : 'landed';
    if (this.heard.get(id) === stage) return;
    const late = live > 400; // joined partway through
    this.heard.set(id, stage);
    if (!late) sound.play(stage === 'warned' ? 'warn' : LANDING[kind], 0.8);
  }

  // ── Heads-up display ──────────────────────────────────────

  drawHealth({ hp, max }, delta) {
    const share = hp / max;
    // A pale strip trails behind, showing how much was just knocked off
    if (this.shownHp === null) this.shownHp = share;
    this.shownHp = Math.max(share, this.shownHp - delta / 2500);
    const w = 640;
    const x = (W - w) / 2;
    this.bar.clear();
    this.bar.fillStyle(0x0d0b14, 1).fillRoundedRect(x - 5, 17, w + 10, 38, 6);
    this.bar.fillStyle(0x3a2a35, 1).fillRect(x, 22, w, 28);
    this.bar.fillStyle(0xe6d9bd, 0.8).fillRect(x, 22, w * this.shownHp, 28);
    this.bar.fillStyle(0x9c2f3b, 1).fillRect(x, 22, w * share, 28);
  }

  drawIntro() {
    const t = this.net.elapsed();
    const alpha = t > INTRO_MS ? 0 : Math.min(1, (INTRO_MS - t) / 500);
    const below = captionsOn();
    this.intro.forEach((line) => line.setAlpha(below ? 0 : alpha));
    caption(below && alpha > 0 ? 'Beat Society\nTap Society to hit it. Tap the floor to run, or use the stick. Get out of the red before it lands.' : '');
  }
}
