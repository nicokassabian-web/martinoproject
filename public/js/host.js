import { Net, clockText, seat } from './net.js';
import { createStage } from './stage.js';
import { PHASE_TITLES } from './titles.js';
import { loadText, madeBy } from './quotes.js';
import { sound } from './sound/index.js';
import { $, renderPlayers, showBanner } from './ui.js';

const SEAT = 'circus.host';
const bots = Number(new URLSearchParams(location.search).get('bots')) || 0;

const net = new Net();
let unlock;
createStage(net, 'host');
loadText().then(() => { $('made-by').textContent = madeBy(); });
sound.setup($('sound'), 'host');
$('join-url').textContent = location.host;

async function openRoom() {
  const saved = seat.load(SEAT);
  let answer = null;
  // A refresh returns to the same room, unless ?bots= was changed.
  if (saved && saved.bots === bots) answer = await net.ask('host:resume', saved);
  if (answer?.offline) return; // try again on the next reconnect
  if (!answer?.ok) answer = await net.ask('host:create', { bots });
  if (!answer.ok) { showBanner(answer.error); return; }
  showBanner('');
  seat.save(SEAT, { code: answer.room.code, token: answer.token, bots });
  net.setRoom(answer.room);
  net.setPhase(answer.phase);
}

net.on('online', openRoom);
net.on('offline', () => showBanner('Connection lost. Reconnecting…'));
net.on('removed', ({ reason }) => {
  net.socket.disconnect();
  showBanner(`${reason} Refresh this page to take over again.`);
});

net.on('room', (room) => {
  $('code').textContent = room.code;
  $('count').textContent = room.players.length;
  $('max').textContent = room.maxPlayers;
  $('start').disabled = room.players.length === 0;
  renderPlayers($('players'), room.players, { onRemove: (id) => net.ask('host:kick', { id }) });
});

net.on('phase', ({ name }) => {
  $('lobby').hidden = name !== 'lobby';
  $('controls').hidden = name === 'lobby';
  $('phase-name').textContent = PHASE_TITLES[name];
  $('next').textContent = name === 'finale' ? 'Back to lobby' : 'Skip';
  // Ignore extra clicks for a moment, so a fast double click can't skip twice.
  $('next').disabled = true;
  clearTimeout(unlock);
  unlock = setTimeout(() => { $('next').disabled = false; }, 1200);
});

$('start').addEventListener('click', () => net.ask('host:next', { from: 'lobby' }));
$('next').addEventListener('click', () => {
  if (net.phase.name === 'finale') net.ask('host:lobby');
  else net.ask('host:next', { from: net.phase.name });
});

setInterval(() => {
  const left = net.remaining();
  $('phase-clock').textContent = left === null ? '' : clockText(left);
}, 200);

// A reminder for the author, shown only while quotes are unfinished.
fetch('/api/quotes-status').then((r) => r.json()).then((q) => {
  let text = '';
  if (q.error) text = `quotes.json has a typo: ${q.error}`;
  else if (q.missing.length) text = `${q.missing.length} of ${q.total} quotes still to fill in`;
  else if (q.noCitation.length) text = `Page or chapter missing for ${q.noCitation.join(', ')}`;
  else if (q.noSource.length) text = `Works Cited still needs: ${q.noSource.join(', ')}`;
  $('quotes-note').textContent = text;
  $('quotes-note').hidden = !text;
}).catch(() => {});
