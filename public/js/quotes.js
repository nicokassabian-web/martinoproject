// Loads every quote and citation from data/quotes.json. Nothing here contains
// quote text: an unfinished entry shows up as [MISSING QUOTE].

const isTodo = (v) => v == null || String(v).trim() === '' || String(v).trim().toUpperCase() === 'TODO';
const or = (v, fallback) => (isTodo(v) ? fallback : String(v).trim());

let data = { quotes: [], worksCited: {}, credits: {} };

let dinner = { intro: '', outro: '', rounds: [] };

async function load(file) {
  try {
    const answer = await fetch(file, { cache: 'no-cache' });
    return await answer.json();
  } catch (err) {
    console.error(`${file} could not be read:`, err);
    return {};
  }
}

let loading = null;
export function loadText() {
  loading ||= Promise.all([load('/data/quotes.json'), load('/data/dinner.json')]).then(([q, d]) => {
    data = { ...data, ...q };
    dinner = { ...dinner, ...d };
  });
  return loading;
}

export const getDinner = () => dinner;

export function getQuote(id) {
  const q = data.quotes.find((entry) => entry.id === id) || {};
  const missing = isTodo(q.text);
  return {
    id,
    missing,
    text: missing ? '[MISSING QUOTE]' : withQuoteMarks(String(q.text).trim()),
    plain: missing ? '[MISSING QUOTE]' : String(q.text).trim(),
    cite: `Part ${or(q.part, '__')}, ch. ${or(q.chapter, '__')}, p. ${or(q.page, '__')}`,
  };
}

// Adds curly quotation marks unless the entry already starts with some.
const withQuoteMarks = (text) => (/^["“'‘«]/.test(text) ? text : `“${text}”`);

// The MLA entry, as pieces so the title can be set in italics.
export function worksCited() {
  const w = data.worksCited || {};
  return [
    { text: `${or(w.author, '[MISSING AUTHOR]')}. ` },
    { text: or(w.title, '[MISSING TITLE]'), italic: true },
    { text: `. Translated by ${or(w.translators, '[MISSING TRANSLATORS]')}, ` },
    { text: `${or(w.publisher, '[MISSING PUBLISHER]')}, ${or(w.year, '[MISSING YEAR]')}.` },
  ];
}

// The line under the title on both home pages
export const madeBy = () => or(data.credits?.madeBy, '');
