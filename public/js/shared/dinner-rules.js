// The timetable of the dinner, used by the server and every browser.
// All of it stretches or shrinks with the length of the phase.
const INTRO = 0.05;  // share of the phase before the first question
const OUTRO = 0.05;  // and after the last one
const ANSWER = 0.76; // share of each round in which you can still answer

export const COMPOSURE = { start: 30, right: 16, wrong: -6, forced: -10 };

// Where are we, `elapsed` milliseconds into a dinner that lasts `length`?
export function dinnerMoment(elapsed, length, rounds) {
  const intro = length * INTRO;
  const roundMs = (length * (1 - INTRO - OUTRO)) / rounds;
  const answerMs = roundMs * ANSWER;
  if (elapsed < intro) return { part: 'intro', round: -1, t: elapsed, open: false };
  const round = Math.floor((elapsed - intro) / roundMs);
  if (round >= rounds) return { part: 'outro', round: rounds, t: elapsed - intro - rounds * roundMs, open: false };
  const t = elapsed - intro - round * roundMs;
  return { part: 'round', round, t, answerMs, roundMs, open: t < answerMs };
}

export const hasNormalAnswer = (round) => round.options.some((o) => o.normal);
