import { warmUp } from '../warmup.js';
import { sound } from '../sound/index.js';
import { addNight, addTent, addClown, addSpotlight, addSnow } from '../art.js';

const LINE_Y = 682;
const FRONT_X = 862;
const GAP = 54;

// The waiting line outside the tent. Everyone who joins walks into it.
export class LobbyScene extends Phaser.Scene {
  constructor() { super('lobby'); }

  create() {
    this.net = this.registry.get('net');
    addNight(this);
    addTent(this, 985, 628);
    this.snow = addSnow(this);
    this.light = addSpotlight(this, 985, 634, { width: 190, alpha: 0.9 });
    this.clowns = new Map();
    this.opened = false;
    this.showRoom();
    this.opened = true;
    const redraw = () => this.showRoom();
    this.game.events.on('room', redraw);
    this.events.once('shutdown', () => this.game.events.off('room', redraw));
  }

  showRoom() {
    const players = this.net.room?.players || [];
    const me = this.registry.get('me');
    const ids = new Set(players.map((p) => p.id));
    for (const [id, clown] of this.clowns) {
      if (ids.has(id)) continue;
      this.clowns.delete(id);
      this.tweens.add({ targets: clown, alpha: 0, duration: 300, onComplete: () => clown.destroy() });
    }
    players.forEach((p, i) => {
      const x = FRONT_X - i * GAP;
      let clown = this.clowns.get(p.id);
      if (!clown) {
        clown = addClown(this, -60, LINE_Y, p.slot);
        clown.beat = i * 0.9;
        this.clowns.set(p.id, clown);
        if (this.opened) sound.play('join');
      }
      clown.setAlpha(p.connected ? 1 : 0.35);
      if (clown.goal !== x) {
        clown.goal = x;
        this.tweens.add({ targets: clown, x, duration: 500 + Math.abs(x - clown.x) * 0.9, ease: 'Sine.easeOut' });
      }
      if (p.id === me) this.mine = clown;
    });
    if (!this.mine?.active) this.mine = null;
  }

  update(time) {
    warmUp(this, time, this.registry.get('role') === 'host');
    sound.ambience({ music: { seconds: time / 1000, tempo: 92, volume: 0.4, muffle: 0.6 }, wind: 0.3 });
    this.snow.update(time);
    for (const clown of this.clowns.values()) {
      clown.y = LINE_Y - Math.abs(Math.sin(time / 420 + clown.beat)) * 4;
      clown.rotation = Math.sin(time / 420 + clown.beat) * 0.03;
    }
    // On a player's own screen the single spotlight finds them in the line.
    if (this.mine) this.light.setPosition(this.mine.x, LINE_Y + 2).setScale(0.36, 0.5);
    else this.light.setPosition(985, 634).setScale(0.5);
  }
}
