// ─────────────────────────────────────────────────────────────
//  TUNE THE SHOW HERE
//  How long each phase lasts, in seconds. Total: 5:00.
// ─────────────────────────────────────────────────────────────
const PHASE_SECONDS = {
  cinematic: 120, // Phase 1: the cutscene
  dinner: 120,    // Phase 2: the dinner
  battle: 60,     // Phase 3: beat Society
};
const MAX_PLAYERS = 16;

// Society's health in Phase 3, per player in the room. Each hit does about 10.
// Raise it if the class wins too early, lower it if they never get close.
const SOCIETY_HP_PER_PLAYER = 500;
const TICKS_PER_SECOND = 15;

// Testing only: TIME_SCALE=0.1 npm start runs every phase ten times faster.
const TIME_SCALE = Number(process.env.TIME_SCALE) || 1;
const PORT = process.env.PORT || 3000;

import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { Server } from 'socket.io';
import { Lobby } from './lib/lobby.js';
import { checkQuotes } from './lib/quotes.js';
import { loadScript } from './lib/dinner.js';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC = path.join(ROOT, 'public');
const QUOTES = path.join(PUBLIC, 'data', 'quotes.json');

let dinnerScript;
try {
  dinnerScript = loadScript(path.join(PUBLIC, 'data', 'dinner.json'));
} catch (err) {
  console.error(`public/data/dinner.json can't be used: ${err.message}`);
  process.exit(1);
}

const app = express();
app.disable('x-powered-by');
app.get('/host', (_req, res) => res.sendFile('host.html', { root: PUBLIC }));
app.get('/healthz', (_req, res) => res.send('ok'));
app.get('/api/quotes-status', (_req, res) => res.json(checkQuotes(QUOTES)));
// Phaser is by far the largest file, and a whole class downloads it at once.
const PHASER = '/vendor/phaser.min.js';
const phaserZipped = zlib.gzipSync(fs.readFileSync(path.join(PUBLIC, PHASER)), { level: 9 });
app.get(PHASER, (req, res, next) => {
  res.vary('Accept-Encoding');
  if (!req.acceptsEncodings('gzip')) { next(); return; }
  res.set({ 'Content-Encoding': 'gzip', 'Cache-Control': 'public, max-age=604800' });
  res.type('js').send(phaserZipped);
});
app.use(express.static(PUBLIC, {
  setHeaders(res, file) {
    // Phaser never changes, so cache it. Everything else is always re-checked,
    // so an edited quotes.json shows up on the next refresh.
    const vendor = file.includes(`${path.sep}vendor${path.sep}`);
    res.setHeader('Cache-Control', vendor ? 'public, max-age=604800' : 'no-cache');
  },
}));

const server = http.createServer(app);
const io = new Server(server, { maxHttpBufferSize: 16 * 1024 });

const phaseMs = Object.fromEntries(
  Object.entries(PHASE_SECONDS).map(([name, s]) => [name, s * 1000 * TIME_SCALE]),
);
new Lobby(io, {
  phaseMs,
  maxPlayers: MAX_PLAYERS,
  hpPerPlayer: Number(process.env.SOCIETY_HP) || SOCIETY_HP_PER_PLAYER, // the override is for tests
  tickMs: 1000 / TICKS_PER_SECOND,
  dinnerScript,
});

// Render sends SIGTERM when it restarts the service.
process.on('SIGTERM', () => { io.close(); setTimeout(() => process.exit(0), 500); });

server.listen(PORT, () => {
  const { port } = server.address();
  console.log(`The Underground Circus is open on port ${port}`);
  console.log(`  Host (project this):  http://localhost:${port}/host`);
  console.log(`  Players:              http://localhost:${port}/`);
  const q = checkQuotes(QUOTES);
  if (q.error) console.warn(`  quotes.json could not be read: ${q.error}`);
  else console.log(`  Quotes filled in: ${q.filled}/${q.total}${q.missing.length ? ` (missing ${q.missing.join(', ')})` : ''}`);
});
