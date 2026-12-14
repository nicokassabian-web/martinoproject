import { $ } from './ui.js';

const LETTERS_PER_SECOND = 48;

// The words under the picture: who is speaking, the answers, and what came of it.
// Players get buttons; the host sees the same answers with a live count.
export class DinnerPanel {
  constructor({ onPick = null }) {
    this.onPick = onPick;
    this.root = $('dinner');
    [this.speaker, this.words, this.unsaid] = $('speech').children;
    this.bar = $('timer').firstElementChild;
    this.list = $('choices');
    this.hisWords = $('his-words');
    this.items = [];
    this.keys = (e) => {
      const i = ['1', '2', '3', '4'].indexOf(e.key);
      if (i >= 0 && !e.repeat) this.items[i]?.box.click();
    };
    if (onPick) window.addEventListener('keydown', this.keys);
    this.root.hidden = false;
  }

  destroy() {
    window.removeEventListener('keydown', this.keys);
    this.root.hidden = true;
    this.list.replaceChildren();
  }

  // A line with no answers, for the beginning and the end.
  message(text) {
    this.root.classList.add('message');
    this.speaker.textContent = '';
    this.text = text;
    this.items = [];
  }

  // choices: [{ text }] in the order they appear on screen
  ask({ speaker, line, choices }) {
    this.root.classList.remove('message');
    this.speaker.textContent = speaker;
    this.text = line;
    this.hisWords.classList.remove('on');
    this.list.classList.remove('closed');
    this.items = choices.map(({ text }, i) => {
      const box = document.createElement(this.onPick ? 'button' : 'div');
      box.className = 'choice';
      const key = document.createElement('kbd');
      key.textContent = `${i + 1}`;
      const words = document.createElement('span');
      words.textContent = text;
      const tag = document.createElement('small');
      box.append(key, words, tag);
      if (this.onPick) { box.type = 'button'; box.addEventListener('click', () => this.onPick(i)); }
      return { box, words, tag };
    });
    this.list.replaceChildren(...this.items.map(({ box }) => {
      const li = document.createElement('li');
      li.append(box);
      return li;
    }));
  }

  type(seconds) {
    const shown = this.text.slice(0, Math.ceil(Math.max(0, seconds) * LETTERS_PER_SECOND));
    if (this.words.textContent === shown && this.unsaid.textContent.length === this.text.length - shown.length) return;
    this.words.textContent = shown;
    // The rest is there but invisible, so the answers below never move under a finger.
    this.unsaid.textContent = this.text.slice(shown.length);
  }

  time(share) { this.bar.style.transform = `scaleX(${Math.max(0, Math.min(1, share))})`; }

  lock() {
    this.list.classList.add('closed');
    if (this.onPick) this.items.forEach(({ box }) => { box.disabled = true; });
  }

  mark(i, ...names) { this.items[i]?.box.classList.add(...names); }

  tag(i, text) { if (this.items[i]) this.items[i].tag.textContent = text; }

  setText(i, text) { if (this.items[i]) this.items[i].words.textContent = text; }

  // His real words for this round, once an answer is in.
  quote({ text, cite }) {
    const source = document.createElement('cite');
    source.textContent = cite;
    this.hisWords.replaceChildren(`${text} `, source);
    this.hisWords.classList.add('on');
  }
}
