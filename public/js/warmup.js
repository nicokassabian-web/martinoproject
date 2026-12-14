// Draws the pictures for the whole show while everyone waits in the lobby, one
// at a time, so no phase has to stop and paint when it opens.
import { addClown, addSpotlight } from './art.js';
import * as battle from './art-battle.js';
import * as cinema from './art-cinema.js';
import * as dinner from './art-dinner.js';

const EVERY_MS = 120;

const jobs = (isHost) => [
  ...['addBigTop', 'addBench', 'addFlapFrame', 'addCrate', 'addLostShoe', 'addThumb', 'addBatman', 'addOfficer', 'addYoungClown'].map((name) => (s) => cinema[name](s)),
  (s) => cinema.addTentBack(s, 600),
  (s) => { new cinema.Puppet(s).at(0, 0); },
  ...[0, 1, 2].map((kind) => (s) => cinema.addFolk(s, kind)),
  ...['Hurrah!', 'Bravo!', 'Boo!'].map((words) => (s) => cinema.addBubble(s, words)),
  ...Array.from({ length: 16 }, (_, slot) => (s) => addClown(s, 0, 0, slot)),
  (s) => battle.addSociety(s, 0, 0),
  (s) => battle.addRing(s),
  (s) => battle.addApplauseSign(s),
  ...['POW', 'BAM', 'BONK', 'WHAP', 'THUD'].map((word) => (s) => battle.addPow(s, word)),
  ...[0, 1].map((i) => (s) => battle.addBrick(s, i)),
  (s) => { battle.addBat(s); battle.addSpark(s); battle.addPool(s, 170); },
  (s) => { battle.addPool(s, 620); addSpotlight(s, 0, 0, { width: 250 }); },
  (s) => dinner.addRestaurant(s),
  (s) => dinner.addTable(s, dinner.placeCards(isHost)),
  ...dinner.SEATS.map(([name]) => (s) => dinner.addGuest(s, name.toLowerCase(), 0)),
  (s) => dinner.addUndergroundManSeated(s, 0),
];

let waiting = null;

// Called every frame by the lobby. Finished pictures are kept; the copies made
// here to paint them are thrown away before they can appear.
export function warmUp(scene, time, isHost) {
  waiting ||= { list: jobs(isHost), at: time + 800 };
  if (!waiting.list.length || time < waiting.at) return;
  waiting.at = time + EVERY_MS;
  const before = new Set(scene.children.list);
  waiting.list.shift()(scene);
  for (const extra of scene.children.list.filter((child) => !before.has(child))) extra.destroy();
}
