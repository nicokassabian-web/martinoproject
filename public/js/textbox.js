import { FONT } from './art.js';
import { caption, captionsOn } from './caption.js';

const LETTERS_PER_SECOND = 38;
const READING_SPEED = 17; // letters per second, for deciding how long to stay up

// A typewriter text box with a citation line. What it shows depends only on how
// long ago it started, so every screen types in step.
export class TextBox {
  // The box sits on `bottom` and grows upward for longer quotes, up to maxHeight.
  constructor(scene, { x, bottom, width, minHeight = 150, maxHeight = 240, size = 28 }) {
    Object.assign(this, { size, width, minHeight, maxHeight, bottom });
    this.panel = scene.add.rectangle(0, 0, width, minHeight, 0x0d0b14, 0.9).setStrokeStyle(2, 0x8a7a5c);
    this.words = scene.add.text(-width / 2 + 28, 0, '', { fontFamily: FONT, fontSize: size, color: '#f0e6cf', lineSpacing: 6 });
    this.cite = scene.add.text(width / 2 - 26, 0, '', { fontFamily: FONT, fontSize: 18, color: '#c79a4b' }).setOrigin(1, 1);
    this.root = scene.add.container(x, 0, [this.panel, this.words, this.cite]).setVisible(false);
  }

  static typingTime(quote) { return Math.min(7, quote.text.length / LETTERS_PER_SECOND); }

  static readingTime(quote) { return Math.min(26, Math.max(7, 3 + quote.text.length / READING_SPEED)); }

  // Picks the largest type that fits, sizes the box around it, and fixes the line
  // breaks so words don't jump to the next line while they are being typed.
  setQuote(quote) {
    if (this.quote === quote) return;
    this.quote = quote;
    let height = 0;
    for (let size = this.size; size >= 13; size -= 1) {
      this.words.setFontSize(size).setWordWrapWidth(this.width - 56);
      this.lines = this.words.getWrappedText(quote.text).map((l) => l.trimEnd()).join('\n');
      this.words.setWordWrapWidth(null).setText(this.lines);
      height = Math.max(this.minHeight, this.words.height + 66);
      if (height <= this.maxHeight) break;
    }
    this.panel.setSize(this.width, height).setPosition(0, 0);
    this.words.setY(-height / 2 + 20).setText('').setColor(quote.missing ? '#f0a08e' : '#f0e6cf');
    this.cite.setY(height / 2 - 16).setText(quote.cite);
    this.root.setY(this.bottom - height / 2);
    this.height = height;
    this.shown = -1;
  }

  // seconds: time since this quote began. Negative hides the box.
  show(quote, seconds) {
    const typing = TextBox.typingTime(quote);
    if (captionsOn()) {
      const typed = quote.text.slice(0, Math.ceil(quote.text.length * Math.min(1, seconds / typing)));
      this.root.setVisible(false);
      caption(seconds < 0 ? '' : typed, seconds > typing ? quote.cite : '');
      return;
    }
    caption('');
    this.root.setVisible(seconds >= 0);
    if (seconds < 0) return;
    this.setQuote(quote);
    const count = Math.ceil(this.lines.length * Math.min(1, seconds / typing));
    if (count !== this.shown) { this.shown = count; this.words.setText(this.lines.slice(0, count)); }
    this.root.setAlpha(Math.min(1, seconds / 0.3));
    this.cite.setAlpha(Math.min(1, Math.max(0, seconds - typing) / 0.5));
  }

  hide() {
    this.root.setVisible(false);
    caption('');
  }
}
