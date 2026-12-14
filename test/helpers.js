import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { io } from 'socket.io-client';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
export const wait = (ms) => new Promise((r) => { setTimeout(r, ms); });

// Starts the real server.js on a free port, with phases sped up.
export async function startServer(timeScale = 1, env = {}) {
  const child = spawn(process.execPath, ['server.js'], {
    cwd: ROOT, env: { ...process.env, PORT: '0', TIME_SCALE: String(timeScale), ...env },
  });
  let log = '';
  child.stderr.on('data', (d) => { log += d; });
  const port = await new Promise((resolve, reject) => {
    child.stdout.on('data', (d) => {
      log += d;
      const m = log.match(/open on port (\d+)/);
      if (m) resolve(Number(m[1]));
    });
    child.on('exit', () => reject(new Error(`server exited early:\n${log}`)));
  });
  const url = `http://localhost:${port}`;
  const sockets = [];
  return {
    url,
    log: () => log,
    async connect() {
      const s = io(url, { transports: ['websocket'], forceNew: true, reconnection: false });
      s.seen = { phase: [], room: [], removed: [] };
      for (const ev of Object.keys(s.seen)) s.on(ev, (d) => s.seen[ev].push({ ...d, at: Date.now() }));
      sockets.push(s);
      await new Promise((r) => { s.on('connect', r); });
      s.ask = (ev, body = {}) => s.timeout(3000).emitWithAck(ev, body);
      return s;
    },
    stop() { sockets.forEach((s) => s.disconnect()); child.kill(); },
  };
}
