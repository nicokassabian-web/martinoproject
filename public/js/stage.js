import { W, H } from './art.js';
import { LobbyScene } from './scenes/LobbyScene.js';
import { CinematicScene } from './scenes/CinematicScene.js';
import { BattleScene } from './scenes/BattleScene.js';
import { DinnerScene } from './scenes/DinnerScene.js';
import { FinaleScene } from './scenes/FinaleScene.js';
import { loadText } from './quotes.js';

// Starts Phaser and keeps its scene matched to the server's current phase.
export function createStage(net, role) {
  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'stage',
    width: W,
    height: H,
    backgroundColor: '#0d0b14',
    banner: false,
    audio: { noAudio: true },
    fps: { smoothStep: false }, // slow laptops drop frames but keep real time
    scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
    scene: [],
  });
  game.registry.set('net', net);
  game.registry.set('role', role);
  window.circus = { game, net }; // handy for debugging in the browser console

  let ready = false;
  let current = null;
  const show = () => {
    if (!ready) return;
    const phase = net.phase?.name || 'lobby';
    if (current) game.scene.stop(current);
    game.scene.start(phase); // each scene has the name of its phase
    current = phase;
  };

  const textLoaded = loadText();
  game.events.once('ready', async () => {
    await textLoaded;
    game.scene.add('lobby', LobbyScene);
    game.scene.add('cinematic', CinematicScene);
    game.scene.add('dinner', DinnerScene);
    game.scene.add('battle', BattleScene);
    game.scene.add('finale', FinaleScene);
    ready = true;
    show();
  });
  net.on('phase', show);
  net.on('room', () => game.events.emit('room'));
  return { game, setMe: (id) => { game.registry.set('me', id); game.events.emit('room'); } };
}
