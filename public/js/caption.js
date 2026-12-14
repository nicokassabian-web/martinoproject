// On an upright phone the picture is small, so words that would be drawn inside
// it are shown underneath in normal-sized text. The host page has no caption.
const find = () => document.getElementById('caption');

export const captionsOn = () => Boolean(find()) && matchMedia('(orientation: portrait)').matches;

export function caption(words, cite = '') {
  const box = find();
  if (!box) return;
  box.hidden = !words;
  const [text, source] = box.children;
  if (text.textContent !== words) text.textContent = words;
  if (source.textContent !== cite) source.textContent = cite;
}
