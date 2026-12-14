import { slotColor } from './art.js';

export const $ = (id) => document.getElementById(id);

export function showBanner(text) {
  $('banner').textContent = text || '';
  $('banner').hidden = !text;
}

// Nicknames are always inserted as plain text, never as HTML.
export function renderPlayers(list, players, { me = null, onRemove = null } = {}) {
  list.replaceChildren(...players.map((p) => {
    const li = document.createElement('li');
    li.className = [p.connected ? '' : 'away', p.id === me ? 'me' : ''].join(' ').trim();
    const dot = document.createElement('i');
    dot.style.background = slotColor(p.slot);
    const name = document.createElement('span');
    name.textContent = p.name;
    li.append(dot, name);
    if (p.bot) {
      const tag = document.createElement('small');
      tag.textContent = 'bot';
      li.append(tag);
    }
    if (onRemove) {
      const x = document.createElement('button');
      x.type = 'button';
      x.textContent = '×';
      x.title = `Remove ${p.name}`;
      x.setAttribute('aria-label', `Remove ${p.name}`);
      x.addEventListener('click', () => onRemove(p.id));
      li.append(x);
    }
    return li;
  }));
}
