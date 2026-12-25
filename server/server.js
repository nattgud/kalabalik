// Kalabaliks server: Socket.IO för spelet. Lokalt serverar den också klientfilerna.
//   npm start  →  http://localhost:3100
import fs from 'fs';
import os from 'os';
import path from 'path';
import http from 'http';
import { fileURLToPath } from 'url';
import express from 'express';
import { Server } from 'socket.io';
import { Lobby } from './rooms.js';
import { bevaka, spara } from './fel.js';
bevaka();

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PORT = Number(process.env.PORT) || 3100;
const HOST = process.env.HOST || '0.0.0.0';

// Datorns adress på nätverket, så att TV:n kan visa en länk som mobilerna når även om den själv öppnat localhost
const lan = () => {
  const all = Object.entries(os.networkInterfaces()).flatMap(([name, a]) => (a || []).map((x) => ({ ...x, name })))
    .filter((a) => a.family === 'IPv4' && !a.internal && !a.address.startsWith('169.254.'));
  const real = all.filter((a) => !/virtual|vethernet|wsl|docker|vmware|vbox|tailscale|vpn/i.test(a.name));
  return (real[0] || all[0])?.address || null;
};

const app = express();
app.disable('x-powered-by');
app.get('/health', (req, res) => res.json({ ok: true, rooms: lobby.rooms.size, players: io.engine.clientsCount, load: Math.round(lobby.load * 100) / 100, busy: lobby.busy }));
app.post('/fel', express.text({ limit: '8kb', type: () => true }), (req, res) => { try { spara(JSON.parse(req.body)); } catch {} res.status(204).end(); }); // felrapporter (public/js/fel.js)
const pub = path.join(ROOT, 'public');
if (fs.existsSync(pub)) {
  app.get('/lan.json', (req, res) => res.json({ host: lan() ? `${lan()}:${PORT}` : null }));
  app.use(express.static(pub, { cacheControl: true, maxAge: 0 }));
  // Introskärmens demo kör samma spelkod i webbläsaren
  app.use('/sim', express.static(path.join(ROOT, 'server/games')));
  app.use('/data', express.static(path.join(ROOT, 'server/data')));
  app.get('/vendor/socket.io.esm.min.js', (req, res) => res.sendFile(path.join(ROOT, 'node_modules/socket.io-client/dist/socket.io.esm.min.js')));
}

const server = http.createServer(app);
const io = new Server(server, { cors: { origin: true }, serveClient: false, pingInterval: 10000, pingTimeout: 8000, maxHttpBufferSize: 100000 });
const lobby = new Lobby(io);

server.listen(PORT, HOST, () => {
  console.log(`Kalabalik körs på http://localhost:${PORT}`);
  if (lan()) console.log(`Mobiler på samma nätverk:  http://${lan()}:${PORT}`);
  console.log(`TV-skärm:  http://${lan() || 'localhost'}:${PORT}/?tv`);
});
