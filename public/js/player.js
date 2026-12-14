import { Net, seat } from './net.js';
import { createStage } from './stage.js';
import { loadText, madeBy } from './quotes.js';
import { sound } from './sound/index.js';
import { $, renderPlayers, showBanner } from './ui.js';

const SEAT = 'circus.player';
const net = new Net();
const stage = createStage(net, 'player');
sound.setup($('sound'), 'player');
loadText().then(() => { $('made-by').textContent = madeBy(); });
let me = null;

const fromLink = new URLSearchParams(location.search).get('code');
if (fromLink) $('code').value = fromLink.slice(0, 4).toUpperCase();
(fromLink ? $('name') : $('code')).focus();

function refresh() {
  const inLobby = !me || net.phase?.name === 'lobby';
  $('lobby').hidden = !inLobby;
  $('join').hidden = !!me;
  $('waiting').hidden = !me;
  if (!me || !net.room) return;
  $('my-code').textContent = net.room.code;
  $('my-name').textContent = me.name;
  $('count').textContent = net.room.players.length;
  renderPlayers($('players'), net.room.players, { me: me.id });
}

async function join(details) {
  const answer = await net.ask('player:join', details);
  if (!answer.ok) return answer;
  me = answer.you;
  seat.save(SEAT, { code: answer.room.code, token: me.token, name: me.name });
  net.setRoom(answer.room);
  net.setPhase(answer.phase);
  stage.setMe(me.id);
  showBanner('');
  refresh();
  return answer;
}

function backToForm(message) {
  me = null;
  seat.clear(SEAT);
  net.room = null;
  net.setPhase({ name: 'lobby', startedAt: 0, endsAt: null, now: Date.now() });
  stage.setMe(null);
  refresh();
  showBanner('');
  $('error').textContent = message || '';
}

// Runs on every connect, so a refresh or a Wi-Fi drop returns to the same seat.
net.on('online', async () => {
  showBanner('');
  const saved = seat.load(SEAT);
  if (!saved) return;
  const answer = await join(saved);
  if (!answer.ok && !answer.offline) backToForm(answer.gone ? 'That room has closed. Ask for a new code.' : answer.error);
});
net.on('offline', () => showBanner('Connection lost. Reconnecting…'));
net.on('removed', ({ reason }) => backToForm(reason));
net.on('room', refresh);
net.on('phase', refresh);

$('join').addEventListener('submit', async (event) => {
  event.preventDefault();
  const button = event.target.querySelector('button');
  $('error').textContent = '';
  button.disabled = true;
  const answer = await join({ code: $('code').value, name: $('name').value });
  button.disabled = false;
  if (!answer.ok) $('error').textContent = answer.error;
});

$('leave').addEventListener('click', async () => {
  await net.ask('player:leave');
  backToForm('');
});
