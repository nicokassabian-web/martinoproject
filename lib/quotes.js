import fs from 'node:fs';

const isTodo = (v) => v == null || String(v).trim() === '' || String(v).trim().toUpperCase() === 'TODO';

// Reports on quotes.json without ever throwing, so a typo in that file
// shows a readable message instead of taking the game down.
export function checkQuotes(file) {
  try {
    const { quotes, worksCited = {} } = JSON.parse(fs.readFileSync(file, 'utf8'));
    if (!Array.isArray(quotes)) throw new Error('the "quotes" list is missing');
    const missing = quotes.filter((q) => isTodo(q.text)).map((q) => q.id);
    const noCitation = quotes
      .filter((q) => !isTodo(q.text) && [q.part, q.chapter, q.page].some(isTodo))
      .map((q) => q.id);
    const noSource = ['author', 'title', 'translators', 'publisher', 'year'].filter((k) => isTodo(worksCited[k]));
    return { total: quotes.length, filled: quotes.length - missing.length, missing, noCitation, noSource };
  } catch (err) {
    return { error: err.message, total: 0, filled: 0, missing: [], noCitation: [], noSource: [] };
  }
}
