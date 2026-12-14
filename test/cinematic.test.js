import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { FULL_LENGTH, VIEWS, QUOTES, FADES, TITLE } from '../public/js/cinema/timetable.js';
import { TextBox } from '../public/js/textbox.js';

const { quotes } = JSON.parse(fs.readFileSync(new URL('../public/data/quotes.json', import.meta.url)));

test('the views run back to back and end at the title card', () => {
  let time = 0;
  for (const view of VIEWS) {
    assert.equal(view.from, time, `${view.name} starts late or early`);
    assert.ok(view.to > view.from);
    time = view.to;
  }
  assert.ok(TITLE.from >= time && FULL_LENGTH - TITLE.from >= 3, 'the title card needs 3 seconds');
});

test('slots 1 to 6 each appear once, in order, long enough to read', () => {
  assert.deepEqual(QUOTES.map((q) => q.id), ['slot1', 'slot2', 'slot3', 'slot4', 'slot5', 'slot6']);
  QUOTES.forEach((q, i) => {
    const { text } = quotes.find((entry) => entry.id === q.id);
    const need = TextBox.readingTime({ text });
    assert.ok(q.to - q.from >= need - 0.01, `${q.id} is up for ${q.to - q.from}s but needs ${need.toFixed(1)}s`);
    if (i) assert.ok(q.from >= QUOTES[i - 1].to, `${q.id} overlaps the quote before it`);
    assert.ok(VIEWS.some((v) => q.from >= v.from && q.to <= v.to), `${q.id} runs across a change of scene`);
  });
});

test('fades are in order, and the screen is black at each change of set', () => {
  FADES.forEach(([time], i) => { if (i) assert.ok(time > FADES[i - 1][0]); });
  for (const view of VIEWS) assert.ok(FADES.some(([time, dark]) => time === view.from && dark === 1), `no fade at ${view.from}`);
});
