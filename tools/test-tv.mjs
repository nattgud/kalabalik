// TV:n hänger sig, tappar nätet eller kommer tillbaka mitt i ett spel: mobilerna ska visa spelet och behålla styrspaken.
//   node tools/test-tv.mjs
import http from 'http';
import { Server } from 'socket.io';
import { io as connect } from 'socket.io-client';
import { Lobby } from '../server/rooms.js';
import { GAMES, CATALOG } from '../server/games/index.js';
import { between } from '../public/js/clock.js';
const wait = (ms) => new Promise((r) => setTimeout(r, ms)), ok = (c, m) => { if (!c) throw new Error(m); console.log('  ok  ' + m); };
const until = async (f, ms) => { const t = Date.now(); while (!f() && Date.now() - t < ms) await wait(20); return !!f(); };

// Bilden mellan två lägen ska gå att räkna ut i alla spel. Ett fel där fryser TV:n (så var det i Finn fem fel).
const mix = (p, q) => { const r = q.slice(); r[0] = p[0] + (q[0] - p[0]) / 2; return r; };
for (const { id } of CATALOG) {
  const g = new GAMES[id](Array.from({ length: 5 }, (_, i) => ({ name: 'B' + i, bot: true, skill: 0.6, rtt: () => 0 }))); let old = null;
  for (let k = 1; k < 1800 && !g.over; k++) { g.step(1 / 30); g.events.length = 0; g.padOut.clear(); const s = JSON.parse(JSON.stringify({ ...g.snap(), T: k * 33 })); if (old) try { between([old, s], k * 33 - 16, ['p'], mix); } catch (e) { console.error(`FEL: bilden fryser i ${id}:`, e.message); process.exit(1); } old = s; }
}
console.log('  ok  bilden går att räkna ut i alla spel');
// Börja om en omgång mitt i, i alla spel: poängen ska vara som när omgången började, och spelet ska gå att spela klart
const again = [];
for (const { id } of CATALOG) for (const at of [0.2, 7, 25, 48]) {
  const g = new GAMES[id](Array.from({ length: 5 }, (_, i) => ({ name: 'B' + i, bot: true, skill: 0.6, rtt: () => 0 }))); while (g.t < at && !g.over) { g.step(1 / 30); g.hold = 0; }
  const m = g.marks.findLast((x) => x.t <= g.t - 1.5) || g.marks[0], want = m && JSON.stringify([m.s.sum, m.s.pts, m.s.wins, m.s.scores, m.s.tie, m.t]), r = g.r, round = g.round;
  try {
    if (g.redo(1.5) !== !!m) throw new Error('redo'); if (m && JSON.stringify([g.sum, g.pts, g.wins, g.scores, g.tie, g.t]) !== want) throw new Error('poängen ändrades');
    if (g.r > r || g.round > round || (m && g.over)) throw new Error('fel omgång'); if (m && at === 7) again.push(id);
    JSON.stringify([g.init(), g.snap()]); for (let k = 0; k < 9000 && !g.over; k++) { g.step(1 / 30); g.hold = 0; } if (!g.over || g.scores.some((x) => !Number.isFinite(x))) throw new Error('tar inte slut');
  } catch (e) { console.error(`FEL: omgången kan inte börja om i ${id} efter ${at} s:`, e.message); process.exit(1); }
}
console.log('  ok  omgången kan börja om i: ' + again.join(', '));

const srv = http.createServer(), io = new Server(srv), lobby = new Lobby(io, { strict: true }); await new Promise((r) => srv.listen(0, r));
const open = async (ev, d) => { const s = connect(`http://localhost:${srv.address().port}`, { transports: ['websocket'], forceNew: true }); s.scenes = 0; s.on('scene', (x) => { s.scene = x; s.pad = null; s.scenes++; }); s.on('room', (x) => { s.room = x; }); s.on('pad', (p) => { s.pad = p; }); s.on('s', (x) => { s.T = x.T; s.W = x.W; }); s.on('paus', (d) => { s.paus = d; }); s.on('hb', (cb) => cb()); s.res = await s.timeout(4000).emitWithAck(ev, d); return s; };
const beat = (tv) => { tv.iv = setInterval(() => tv.emit('seen', { T: tv.scene?.ph === 'play' && !tv.frozen ? tv.T : tv.frozen || 0 }), 300); };
try {
  const host = await open('create', { cid: 'c0', name: 'A' }), code = host.res.code, P = [host]; for (let i = 1; i < 5; i++) P.push(await open('join', { code, cid: 'c' + i, name: 'M' + i }));
  let tv = await open('tv', { code }); beat(tv); const room = lobby.rooms.get(code);
  const blind = () => P.every((s) => s.scene.watch === false), sees = () => P.every((s) => s.scene.watch === true && s.pad?.type === 'stick');
  const start = async () => { await host.timeout(4000).emitWithAck('start', { id: 'sant' }); await until(() => host.scene.ph === 'intro', 1000); P.forEach((s) => s.emit('ready', {})); await until(() => room.game?.t > 0.5, 8000); };
  await start(); ok(blind() && host.room.tv === 1, 'med TV är mobilen bara styrspak');
  await wait(2500); ok(blind(), 'en TV som hinner med får vara i fred');
  const g = room.game; let q = g.q; const lives = [...g.lives]; tv.frozen = tv.T; let t0 = Date.now();
  ok(await until(() => P.every((s) => s.paus?.on), 3000) && Date.now() - t0 < 2500, `TV:n fryser: spelet pausas efter ${Date.now() - t0} ms`); ok(g.q !== q && g.r === 1 && String(g.lives) === String(lives), 'omgången börjar om med ny fråga och samma liv');
  await wait(1000); const t = g.t; await wait(500); ok(g.t === t && blind(), 'spelet står still medan vi väntar'); tv.frozen = 0;
  ok(await until(() => P.every((s) => s.paus?.on === 0), 1500) && blind(), 'TV:n kommer igång: nedräkning'); t0 = Date.now(); ok(await until(() => g.t > t, 4500) && Date.now() - t0 > 2300, `spelet fortsätter efter ${Date.now() - t0} ms`);
  await wait(1000); tv.frozen = tv.T;
  ok(await until(sees, 7000), 'TV:n fryser: alla fem mobiler visar spelet och har kvar styrspaken efter en stund'); ok(g.hold > 2 && host.room.tv === 0, 'spelet pausas medan mobilerna tar över');
  tv.frozen = 0; const n = P[1].scenes; await wait(2500); ok(P[1].scenes === n && sees(), 'mobilerna byter inte fram och tillbaka när TV:n kommer igång igen');
  await host.timeout(4000).emitWithAck('lobby', {}); await wait(700); ok(host.room.tv === 1, 'TV:n är med igen efter spelet');
  await start(); ok(blind(), 'nästa spel visas på TV:n'); clearInterval(tv.iv); tv.disconnect();
  ok(await until(sees, 1500), 'TV:n tappar nätet: mobilerna visar spelet och har kvar styrspaken'); ok(room.game.hold > 1, 'spelet pausas då också');
  tv = await open('tv', { code }); beat(tv); await wait(300); ok(sees() && tv.scene.ph === 'play', 'TV:n kommer tillbaka mitt i spelet: mobilerna fortsätter visa det');
  await host.timeout(4000).emitWithAck('lobby', {}); await wait(1200); ok(host.room.tv === 1, 'och TV:n tar över efter spelet');
  console.log('TV-testet klart.'); process.exit(0);
} catch (e) { console.error('FEL:', e.message); process.exit(1); }
