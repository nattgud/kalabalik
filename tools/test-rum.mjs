// Rummen när något ovanligt händer: avgöranden som hoppas över, fel i ett spel, knappar under nedräkningen och en avvald TV.
//   node tools/test-rum.mjs
import http from 'http';
import { Server } from 'socket.io';
import { io as connect } from 'socket.io-client';
import { Lobby } from '../server/rooms.js';
import { GAMES } from '../server/games/index.js';
import { ord } from '../server/games/base.js';
const wait = (ms) => new Promise((r) => setTimeout(r, ms)), ok = (c, m) => { if (!c) throw new Error(m); console.log('  ok  ' + m); };
const until = async (f, ms) => { const t = Date.now(); while (!f() && Date.now() - t < ms) await wait(15); return !!f(); };
const seats = (n) => Array.from({ length: n }, (_, i) => ({ name: 'B' + i, bot: true, skill: 0.6, rtt: () => 0 }));
const srv = http.createServer(), io = new Server(srv), lobby = new Lobby(io); await new Promise((r) => srv.listen(0, r));
const open = async (ev, d) => { const s = connect(`http://localhost:${srv.address().port}`, { transports: ['websocket'], forceNew: true }); s.pads = []; s.on('scene', (x) => { s.scene = x; }); s.on('pad', (p) => s.pads.push(p)); s.on('s', (x) => { s.T = x.T; if (x.me) s.me = x.me; }); s.on('paus', (x) => { s.paus = x; }); s.on('hb', (cb) => cb()); s.res = await s.timeout(4000).emitWithAck(ev, d); return s; };
const noise = console.error; // felen nedan är meningen
try {
  ok([1, 2, 3, 4, 11, 12, 21, 22, 23].map(ord).join(' ') === '1:a 2:a 3:e 4:e 11:e 12:e 21:a 22:a 23:e', 'ordningstalen är rätt');

  // Spelen
  let g = new GAMES.hopprep(seats(8)); while (g.count < 1) g.step(1 / 30); for (let k = 0; k < 20; k++) g.step(1 / 30); ok(g.p.some((p) => p.lives === 3), 'Hopprepet: bottarna kan klara första varvet');
  g = new GAMES.slem(seats(4)); g.hold = 0; g.b.forEach((b, i) => { b.on = i !== 0; b.r = 5000; }); g.back[0] = 0; g.step(1 / 30); ok(g.b.every((b) => Number.isFinite(b.x)), 'Stor äter liten: det går att komma tillbaka när planen är full');
  g = new GAMES.lianen([{ name: 'A', p: { watching: false }, rtt: () => 350, skill: 0.6 }, ...seats(1)]); let past = 0; g.seats[0].age = 0.59; for (let k = 10; k < 40; k++) { const p = g.p[0]; Object.assign(p, { md: 0, t: k / 30, ox: 0, oy: 0 }); g.btn(0, true); if (p.x >= 215) past++; } ok(!past, 'Lianen: sen ledning flyttar ingen förbi nästa lian');

  const host = await open('create', { cid: 'c0', name: 'A' }), code = host.res.code, P = [host]; for (let i = 1; i < 3; i++) P.push(await open('join', { code, cid: 'c' + i, name: 'M' + i }));
  const room = lobby.rooms.get(code), call = (e, d = {}) => host.timeout(4000).emitWithAck(e, d);
  const start = async (id) => { await call('lobby'); await call('start', { id }); await until(() => host.scene.ph === 'intro', 1000); P.forEach((s) => { s.me = null; s.emit('ready', {}); }); await until(() => host.scene.ph === 'play' && room.game, 4000); };

  // Knappen under nedräkningen
  await start('rodljus'); host.emit('b', { d: 1, q: 7 }); await until(() => host.me?.q === 7, 500); ok(host.me?.q === 7 && room.game.t === 0, 'tryck under nedräkningen kvitteras');
  const me = room.game.seats.findIndex((s) => s.p.name === 'A'); await until(() => room.game.t > 0.4, 6000); ok(room.game.p[me].x > 95, 'den som höll inne före start springer direkt');
  await start('hinderbana'); host.emit('b', { d: 1, q: 9 }); await until(() => host.me?.q === 9, 500); await until(() => room.game.t > 0.05, 6000); ok(room.game.p.every((p) => p.vh <= 0), 'andra spel hoppar inte av ett tryck före start');

  // Avgöranden
  const tied = (n) => ({ n, seats: room.players.map((p) => ({ p })), scores: Array(n).fill(5), tie: Array(n).fill(0), notes: Array(n).fill('x') });
  room.players.forEach((p) => { p.total = 0; }); room.round = 1; room.rounds = 3; room.result('sumo', tied(3)); await until(() => host.scene.id === 'duell', 500); await call('skip'); await until(() => host.scene.ph === 'result', 500);
  ok(host.scene.ph === 'result' && host.scene.rows.filter((r) => r.place === 1).length === 1 && room.players.every((p) => p.total > 0), 'hoppa över ett avgörande: poängen räknas ändå');
  room.players.forEach((p) => { p.total = 100; p.wins = 1; p.crown = 0; }); room.round = 3; room.final(true); await until(() => host.scene.id === 'duell', 500); await call('skip'); await until(() => host.scene.ph === 'final', 500);
  ok(host.scene.ph === 'final' && host.scene.done && host.scene.rows.filter((r) => r.place === 1).length === 1, 'hoppa över slutduellen: matchen får en vinnare');

  // Fel i ett minispel
  console.error = () => {}; const init = GAMES.sumo.prototype.init; GAMES.sumo.prototype.init = () => { throw new Error('test'); };
  await call('lobby'); await call('start', { id: 'sumo' }); P.forEach((s) => s.emit('ready', {})); ok(await until(() => host.scene.ph === 'final', 4000), 'ett spel som kraschar i starten stoppar inte servern'); GAMES.sumo.prototype.init = init; console.error = noise;

  // TV:n
  const tv = await open('tv', { code }), beat = setInterval(() => tv.emit('seen', { T: tv.frozen ?? tv.T ?? 0 }), 200);
  await start('siffror'); await until(() => room.game.t > 1, 6000); P.forEach((s) => { s.pads.length = 0; }); const old = JSON.stringify(room.game.pads[0]); tv.frozen = tv.T;
  ok(await until(() => host.paus?.on, 4000), 'TV:n fryser: paus'); await wait(200); const i = host.pads.findIndex((p) => p === null); ok(JSON.stringify(room.game.pads[0]) !== old && i >= 0 && host.pads[i + 1]?.type === 'choice', 'knapparna byts när omgången börjar om');
  await call('lobby'); tv.frozen = undefined; host.paus = null; await start('siffror'); await until(() => room.game.t > 0.5, 6000); host.emit('set', { tv: false }); await wait(300); tv.frozen = tv.T; await wait(2500); ok(!host.paus?.on && !room.halt, 'en TV som är avvald kan inte pausa spelet');
  clearInterval(beat); console.log('Rumstestet klart.'); process.exit(0);
} catch (e) { console.error = noise; console.error('FEL:', e.message, e.stack.split('\n')[2]); process.exit(1); }
