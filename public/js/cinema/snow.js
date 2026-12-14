// Scene 4 (he crawls out behind the tent) and scene 5 (the young clown).
import { addNight } from '../art.js';
import { addTentBack, addCrate, addLostShoe, addYoungClown, FLAP_X, Puppet } from '../art-cinema.js';
import { aim, between, clamp01, resize, steady, track } from './motion.js';

const GROUND = 598;
const SEAT_X = 520;

// 31 seconds. Scene 5 begins at 15.
export function snow(scene) {
  const night = addNight(scene);
  const tent = addTentBack(scene, GROUND - 4);
  const crate = resize(addCrate(scene).setPosition(SEAT_X - 74, GROUND + 4), 1.05);
  const shoe = resize(addLostShoe(scene).setPosition(FLAP_X - 70, GROUND + 14), 1.1);
  const tracks = scene.add.graphics();
  const young = addYoungClown(scene);
  const him = new Puppet(scene).tatter(true);
  const breath = Array.from({ length: 4 }, () => scene.add.circle(0, 0, 5, 0xe6e4ee));
  const root = scene.add.container(0, 0, [night, tent, tracks, shoe, young, crate, him.root, ...breath]);

  return {
    root,
    snow: [90, 1.7],
    sounds: [[31.4, 'bell']],
    update(t) {
      const out = t < 5 ? crawlOut(t) : SEAT_X;
      drawTracks(out);
      shoe.setVisible(t > 1.5);
      if (t >= 5) sitAndLaugh(t);
      youngClown(t);
      const k = track(t, [[0, 0], [6.5, 1]]);
      const wide = track(t, [[14.2, 0], [17.5, 1]]);
      const leave = track(t, [[27, 0], [30.5, 1]]);
      aim(root, 800 - k * 240 + wide * 60 + leave * 130, 500 + k * 30 - wide * 18, 1.4 + k * 0.3 - wide * 0.22 + leave * 0.08);
    },
  };

  function crawlOut(t) {
    const x = track(t, [[0.6, FLAP_X], [4.4, SEAT_X + 34], [5, SEAT_X + 10]], steady);
    him.laugh(false).at(x, GROUND + 8, 1.25, -1).crawl(t < 4.4 ? t * 5.5 : 24.2);
    him.root.setAlpha(clamp01((t - 0.4) / 0.6));
    return x;
  }

  function sitAndLaugh(t) {
    const down = track(t, [[5, 0], [6, 1]]);
    const laughing = t > 6.6 && t < 17.4;
    const shake = laughing ? Math.sin(t * 13) * (0.5 + 0.5 * Math.sin(t * 1.7)) : 0;
    // In scene 5 he reaches out to stop the young clown, then lets him go.
    const reach = track(t, [[17, 0], [17.8, 1], [26.6, 1], [27.6, 0]]);
    him.root.setAlpha(1);
    him.laugh(laughing).at(SEAT_X, GROUND + 8 - down * 14, 1.25).sit(shake * down, {
      lean: 0.25 - down * 0.45 + shake * 0.05 + reach * 0.12,
      head: track(t, [[5, 0.4], [6.4, -0.05], [17, -0.05], [17.8, -0.3], [27, -0.3], [29, 0.45]]) + shake * 0.08,
      armF: -0.5 - reach * 1.25,
    });
    breath.forEach((puff, i) => {
      const age = ((t + i * 0.55) % 2.2) / 2.2;
      puff.setVisible(t > 6.6).setPosition(SEAT_X + 46 + age * 34, GROUND - 92 - age * 26).setScale(0.5 + age * 1.6).setAlpha(1.1 * age * (1 - age));
    });
  }

  function youngClown(t) {
    const STOP = SEAT_X + 100;
    young.setVisible(t > 14.4);
    if (t <= 14.4) return;
    const x = track(t, [[14.4, 150], [17.6, STOP], [28, STOP], [30.6, FLAP_X - 6]], steady);
    const walking = t < 17.6 || t > 28;
    // He turns to listen, glances at the tent, looks back once, and goes.
    const facing = between(t, 18, 26.9) || between(t, 27.4, 28) ? -1 : 1;
    const listening = between(t, 18, 26.9);
    const into = clamp01((t - 29.8) / 0.8);
    young.setPosition(x, GROUND - 2 - (walking ? Math.abs(Math.sin(t * 8)) * 9 : 0)).setAlpha(1 - into)
      .setRotation(walking ? Math.sin(t * 8) * 0.05 : listening ? Math.sin(t * 0.9) * 0.02 : 0);
    resize(young, 1.12 - into * 0.1, facing);
  }

  // A furrow in the snow from the flap to wherever he has got to.
  function drawTracks(x) {
    tracks.clear().fillStyle(0x191422, 0.55);
    for (let px = FLAP_X - 8; px > x + 14; px -= 15) tracks.fillEllipse(px, GROUND + 9 + Math.sin(px) * 3, 17, 5);
  }
}
