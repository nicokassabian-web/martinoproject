// When everything happens in the opening cinematic, in seconds.
// The times are for a 120-second phase; a longer or shorter phase stretches them.

export const FULL_LENGTH = 120;

// Each view is built by the function of the same name (see CinematicScene).
export const VIEWS = [
  { name: 'line', from: 0, to: 25 }, //     1. The line
  { name: 'peek', from: 25, to: 45 }, //    2. The bad clowns, through the tent flap
  { name: 'nudge', from: 45, to: 50 }, //      the line behind him moves forward
  { name: 'ring', from: 50, to: 85 }, //    3. Into the ring
  { name: 'snow', from: 85, to: 116 }, //   4. Barely out alive, 5. The young clown
];

export const QUOTES = [
  { id: 'slot1', from: 9, to: 19 },
  { id: 'slot2', from: 37, to: 44.4 },
  { id: 'slot3', from: 56.6, to: 63.8 },
  { id: 'slot4', from: 74, to: 81.6 },
  { id: 'slot5', from: 91.8, to: 99.8 },
  { id: 'slot6', from: 103, to: 112 },
];

// How black the screen is: [time, darkness] with a smooth change in between.
export const FADES = [
  [0, 1], [1.6, 0], [24.3, 0], [25, 1], [26, 0], [44.6, 0], [45, 1], [45.5, 0],
  [49.5, 0], [50, 1], [50.6, 0], [84, 0], [85, 1], [86.2, 0], [114.8, 0], [116, 1],
];

// The circus music: beats a minute, how loud, and how muffled by canvas (0 to 1).
// It stops dead when a clown trips, when he collides, and once he is outside.
export const MUSIC = [
  { from: 0.5, to: 24.6, tempo: 92, volume: 0.5, muffle: 0.75 },
  { from: 25.2, to: 33.4, tempo: 126, volume: 0.55, muffle: 0.4 },
  { from: 38, to: 44.8, tempo: 144, volume: 0.6, muffle: 0.4 },
  { from: 45, to: 49.8, tempo: 144, volume: 0.6, muffle: 0.6 },
  { from: 50.2, to: 66.5, tempo: 112, volume: 0.55, muffle: 0.1 },
  { from: 71.6, to: 84.4, tempo: 186, volume: 0.6, muffle: 0.1 },
];
export const WIND = [[0, 0], [1.5, 0.6], [24.3, 0.6], [25.2, 0], [84.4, 0], [86, 1], [115, 1], [118, 0.2]];
export const CROWD = [[24.5, 0], [26, 0.8], [33.4, 0.8], [33.6, 0.2], [38, 1], [50, 0.6], [66.4, 0.6], [66.6, 0], [69, 0.8], [84, 0.8], [85, 0]];

export const TITLE = { from: 116.3, text: 'Part II: The Dinner' };
