import { $ } from './ui.js';
import { W, H } from './art.js';
import { goalAt, inReach, isOnSociety, steerTo } from './steer.js';

const MOVES = {
  KeyW: [0, -1], ArrowUp: [0, -1], KeyS: [0, 1], ArrowDown: [0, 1],
  KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0],
};
const STICK_REACH = 46; // how far the thumb moves for full speed

export const usesTouch = () => matchMedia('(hover: none) and (pointer: coarse)').matches;

// Reads clicks in the ring, the keyboard and the on-screen stick, and reports
// one simple state: which way to go, and whether to swing.
export class Controls {
  // `onPoint` hears about every click in the ring, so it can be drawn at once.
  constructor(canvas, onPoint) {
    this.canvas = canvas;
    this.goal = null;     // where the last click wants me to go
    this.pointer = null;  // the mouse button or finger being held down
    this.hovering = false;
    this.keys = new Set();
    this.stick = { x: 0, y: 0 };
    this.held = false;
    this.tapped = false; // remembers a tap that began and ended between frames
    this.off = new AbortController();
    const on = (target, type, fn) => target.addEventListener(type, fn, { signal: this.off.signal, passive: false });

    on(window, 'keydown', (e) => {
      if (e.code === 'Space') { if (!e.repeat) this.press(); } else if (MOVES[e.code]) this.keys.add(e.code); else return;
      e.preventDefault();
    });
    on(window, 'keyup', (e) => { if (e.code === 'Space') this.held = false; else this.keys.delete(e.code); });
    // Leaving the window hides key releases, so let go of everything.
    on(window, 'blur', () => this.release());
    on(window, 'touchstart', () => { $('touch').hidden = false; });
    $('touch').hidden = !usesTouch();

    const place = (e) => {
      const box = canvas.getBoundingClientRect();
      return [((e.clientX - box.left) / box.width) * W, ((e.clientY - box.top) / box.height) * H];
    };
    on(canvas, 'pointerdown', (e) => {
      if (e.button !== 0) return;
      this.pointer = e.pointerId;
      canvas.setPointerCapture(e.pointerId);
      const [x, y] = place(e);
      this.goal = goalAt(x, y);
      onPoint(this.goal, x, y);
      e.preventDefault();
    });
    on(canvas, 'pointermove', (e) => {
      const [x, y] = place(e);
      this.hovering = e.pointerType === 'mouse' && isOnSociety(x, y);
      canvas.style.cursor = this.hovering ? 'pointer' : 'crosshair';
      // Holding the button down on the floor keeps running toward the pointer.
      if (e.pointerId === this.pointer && this.goal && !this.goal.society) this.goal = goalAt(x, y);
    });
    on(canvas, 'pointerleave', () => { this.hovering = false; });
    for (const type of ['pointerup', 'pointercancel']) on(canvas, type, (e) => { if (e.pointerId === this.pointer) this.pointer = null; });

    const pad = $('stick');
    const knob = pad.firstElementChild;
    let finger = null;
    const steer = (e) => {
      const box = pad.getBoundingClientRect();
      const dx = e.clientX - box.left - box.width / 2;
      const dy = e.clientY - box.top - box.height / 2;
      const far = Math.max(1, Math.hypot(dx, dy) / STICK_REACH);
      this.stick = { x: dx / far / STICK_REACH, y: dy / far / STICK_REACH };
      if (Math.hypot(this.stick.x, this.stick.y) < 0.18) this.stick = { x: 0, y: 0 };
      knob.style.transform = `translate(${dx / far}px, ${dy / far}px)`;
    };
    const drop = (e) => {
      if (e.pointerId !== finger) return;
      finger = null;
      this.stick = { x: 0, y: 0 };
      knob.style.transform = '';
    };
    on(pad, 'pointerdown', (e) => { finger = e.pointerId; pad.setPointerCapture(finger); steer(e); e.preventDefault(); });
    on(pad, 'pointermove', (e) => { if (e.pointerId === finger) steer(e); });
    on(pad, 'pointerup', drop);
    on(pad, 'pointercancel', drop);

    const button = $('swing');
    on(button, 'pointerdown', (e) => { button.setPointerCapture(e.pointerId); button.classList.add('down'); this.press(); e.preventDefault(); });
    for (const type of ['pointerup', 'pointercancel']) on(button, type, () => { button.classList.remove('down'); this.held = false; });
  }

  press() { this.held = true; this.tapped = true; }

  release() {
    this.keys.clear();
    this.held = false;
    this.goal = null;
    this.pointer = null;
  }

  // `me` is where my clown is, or null while it is knocked over.
  read(me) {
    let { x, y } = this.stick;
    for (const code of this.keys) { x += MOVES[code][0]; y += MOVES[code][1]; }
    x = Math.max(-1, Math.min(1, x));
    y = Math.max(-1, Math.min(1, y));
    let swing = this.held || this.tapped;
    this.tapped = false;
    if (this.goal && me) {
      const steering = x !== 0 || y !== 0; // keys and the stick win over a click
      if (this.goal.society && (steering || inReach(me))) {
        swing = true;
        if (this.pointer === null) this.goal = null; // one click, one swing; holding keeps swinging
      } else if (steering) this.goal = null;
      else {
        ({ x, y } = steerTo(me, this.goal));
        if (!x && !y && this.pointer === null) this.goal = null; // arrived
      }
    }
    const length = Math.max(1, Math.hypot(x, y));
    return { x: Math.round((x / length) * 100) / 100, y: Math.round((y / length) * 100) / 100, swing };
  }

  destroy() {
    this.off.abort();
    this.canvas.style.cursor = '';
    $('touch').hidden = true;
    $('stick').firstElementChild.style.transform = '';
  }
}
