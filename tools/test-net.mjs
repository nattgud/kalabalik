// Startar en riktig server och låter 32 mobiler och en TV spela alla minispel över nätet, i högre fart.
//   node tools/test-net.mjs [del/antal], t.ex. 1/3. Utan argument körs flera delar samtidigt, efter hur många kärnor datorn har.
import { GAMES } from '../server/games/index.js';
import { spawn } from 'child_process';
import http from 'http'; import os from 'os';
import { Server } from 'socket.io';
import { io as connect } from 'socket.io-client';
import { Lobby } from '../server/rooms.js';
import { CATALOG } from '../server/games/index.js';
if (!process.argv[2]) { // dela upp testet på flera processer
  const N = Math.max(4, Math.min(12, Math.floor(os.cpus().length * 0.75))), codes = await Promise.all(Array.from({ length: N }, (_, i) => new Promise((r) => spawn(process.execPath, [process.argv[1], `${i + 1}/${N}`], { stdio: 'inherit' }).on('exit', r))));
  process.exit(codes.some(Boolean) ? 1 : 0);
}
const [PART, PARTS] = process.argv[2].split('/').map(Number);
const SPEED = 12, srv = http.createServer(), io = new Server(srv, { maxHttpBufferSize: 100000 }), lobby = new Lobby(io, { speed: SPEED, strict: true });
const wait = (ms) => new Promise((r) => setTimeout(r, ms)), ok = (c, m) => { if (!c) throw new Error(m); };
const call = (s, e, d = {}) => s.timeout(4000).emitWithAck(e, d);
await new Promise((r) => srv.listen(0, r)); const url = `http://localhost:${srv.address().port}`, socks = [];
const join = async (cid, ev, d) => { const s = connect(url, { transports: ['websocket'], forceNew: true }); socks.push(s); s.st = {}; s.on('scene', (x) => { s.scene = x; }); s.on('room', (x) => { s.room = x; }); s.on('pad', (p) => { s.pad = p; }); s.on('s', (x) => { if (x.me) s.own = (s.own || 0) + 1; if (x.ev) s.evs = (s.evs || 0) + 1; const n = Date.now(); if (s.snaps) s.gap = Math.max(s.gap || 0, n - s.last); s.last = n; s.snaps = (s.snaps || 0) + 1; }); s.on('hb', (cb) => cb()); const r = await call(s, ev, { cid, name: 'Test' + cid, ...d }); return [s, r]; };
const junk = [null, undefined, NaN, 'x', -1, 1e9, {}, [], { s: 'x' }, { s: [[1, 2], null, [9, 9, 'a', {}]] }, '<b>hej</b>'.repeat(50), 0, 1, 2, 3];
const play = (s) => { const p = s.pad; if (!p) return; const r = Math.random; s.emit('m', { x: r() * 2 - 1, y: r() * 2 - 1 }); s.emit('b', { d: r() < 0.5 }); if (r() < 0.05) { s.emit('a', { v: junk[Math.floor(r() * junk.length)] }); s.emit('m', junk[Math.floor(r() * junk.length)]); } if (p.type === 'choice') s.emit('a', { v: Math.floor(r() * p.opts.length) }); if (p.type === 'number') s.emit('a', { v: 20 }); };
try {
  const [host, r] = await join('c0', 'create'); ok(r.ok, 'skapa rum'); const code = r.code;
  ok(!(await call(host, 'start')).ok, 'ska inte gå att starta ensam');
  const [tv] = await join('tv', 'tv', { code }); const P = [host];
  for (let i = 1; i < 32; i++) { const [s, q] = await join('c' + i, 'join', { code: code.toLowerCase() }); ok(q.ok, 'gå med ' + i); P.push(s); }
  const [, full] = await join('c99', 'join', { code }); ok(!full.ok, 'spelare 33 ska nekas');
  ok(!(await call(P[3], 'start')).ok, 'bara värden får starta');
  await wait(100); ok(host.room.players.length === 32 && host.room.tv === 1, '32 spelare och en TV'); ok(new Set(host.room.players.map((p) => p.c + ',' + p.h)).size === 32, 'alla ser olika ut');
  // Utan TV: alla mobiler visar spelet även om en TV är ansluten
  const tills = async (f) => { for (let k = 0; k < 40 && !f(); k++) await wait(50); }; host.emit('set', { tv: false }); await tills(() => host.room.tv === 0 && P[5].scene.watch === true); ok(host.room.tv === 0 && P[5].scene.watch === true, 'utan TV ska alla se spelet'); host.emit('set', { tv: true }); await tills(() => host.room.tv === 1 && P[5].scene.watch === false); ok(host.room.tv === 1 && P[5].scene.watch === false, 'med TV är mobilen handkontroll i lobbyn');
  for (const g of CATALOG.filter((_, i) => i % PARTS === PART - 1)) {
    ok((await call(host, 'start', { id: g.id })).ok, 'start ' + g.id); await wait(60); ok(tv.scene.ph === 'intro' && tv.scene.id === g.id, 'intro ' + g.id); tv.snaps = P[1].snaps = P[1].own = 0; tv.gap = 0; P.forEach((s) => s.emit('ready', {}));
    const t0 = Date.now(); let re = false;
    while (host.scene.ph !== 'final') {
      if (host.scene.ph === 'play') P.forEach(play); await wait(25);
      if (!re && host.scene.ph === 'play' && host.scene.init !== null && Date.now() - t0 > 900) { re = true; P[5].disconnect(); await wait(30); const [s, q] = await join('c5', 'join', { code }); ok(q.ok, 'återanslutning'); await wait(60); ok(['play', 'result', 'final'].includes(s.scene.ph), 'återansluten i spelet: ' + s.scene.ph); P[5] = s; }
      if (host.scene.ph === 'result' && host.scene.rows) ok(host.scene.rows.length === 32 && host.scene.rows.every((x) => x.pts >= 10 && x.note), 'resultat ' + g.id); if (host.scene.ph === 'result' && host.scene.rows) { const w = host.scene.rows.filter((x) => x.place === 1); ok(g.team ? w.length < 32 && new Set(w.map((x) => x.note.split(' ·')[0])).size === 1 : w.length === 1, `en tydlig vinnare i ${g.id}, inte ${w.length}`); }
      ok(Date.now() - t0 < 40000, g.id + ' hänger sig');
    }
    ok(tv.snaps > 5, 'TV:n fick bilder i ' + g.id); ok(tv.gap < 900, `TV-bilden stod still ${tv.gap} ms i ${g.id}`); ok(!!P[1].snaps === !!GAMES[g.id].meta.near, `mobilen ska ${GAMES[g.id].meta.near ? '' : 'inte '}få närbilden i ${g.id}`); ok(!!P[1].own === (!!GAMES[g.id].meta.near && !!GAMES[g.id].prototype.selfRules.call({})), `mobilen ska ${P[1].own ? 'inte ' : ''}få sin egen figur i ${g.id}`); console.log('  ' + g.id.padEnd(11), ((Date.now() - t0) / 1000).toFixed(1) + ' s', tv.snaps + ' bilder, längsta glapp ' + tv.gap + ' ms');
  }
  if (PART < PARTS) process.exit(0);
  // En hel match med omröstning
  await call(host, 'set', { rounds: 3, mode: 'rosta' }); ok((await call(host, 'start')).ok, 'match'); const seen = new Set(), t0 = Date.now();
  let ph = ''; while (host.scene.ph !== 'final') { if (process.env.LOG && host.scene.ph !== ph) { ph = host.scene.ph; console.log(((Date.now() - t0) / 1000).toFixed(1), ph, host.scene.id || '', host.scene.round); } if (host.scene.ph === 'vote') P.forEach((s) => s.emit('vote', { i: 1 })); if (host.scene.ph === 'intro') { seen.add(host.scene.id); P.forEach((s) => s.emit('ready', {})); } if (host.scene.ph === 'play') P.forEach(play); await wait(30); ok(Date.now() - t0 < 45000, 'matchen hänger sig'); }
  ok(seen.size === 3, 'tre olika spel, inte ' + [...seen]);
  ok(host.scene.rows.filter((x) => x.place === 1).length === 1, 'en slutvinnare');
  // Helt lika i toppen: duell, sedan exakt en vinnare. I lagspel vinner hela duellvinnarens lag.
  const room = lobby.rooms.get(code), fake = (o) => ({ n: 32, seats: room.players.map((p) => ({ p })), scores: Array(32).fill(5), tie: Array(32).fill(0), notes: Array(32).fill('x'), ...o });
  for (const [id, o, want] of [['sumo', {}, 1], ['fotboll', { team: [...Array(32).keys()].map((i) => i % 2) }, 16]]) { room.round = room.rounds = 1; host.scene = {}; room.result(id, fake(o)); await wait(80); ok(host.scene.id === 'duell' && host.scene.duel, 'duell vid lika'); while (host.scene.ph === 'play') { P.forEach((s, i) => { if (s.pad?.type === 'button' && i % 3) s.emit('b', { d: Math.random() < 0.2 }); }); await wait(20); } ok(host.scene.ph === 'result' && host.scene.rows.filter((x) => x.place === 1).length === want, 'duellens vinnare ' + id); }
  // Värden försvinner: någon annan tar över. TV:n försvinner: alla ser spelet själva.
  tv.disconnect(); await wait(100); await call(host, 'lobby'); await call(host, 'start', { id: 'sumo' }); P.forEach((s) => s.emit('ready', {})); await wait(1500); ok(P[1].snaps > 3, 'utan TV ska mobilen få spelbilden'); await call(host, 'leave'); await wait(100); ok(P[1].room.host !== r.id, 'ny värd');
  // Inga människor kvar i en pågående match: rummet stängs och TV:n får veta det. Tappar man bara nätet hinner man tillbaka.
  for (const how of ['lämnar', 'tappar nätet', 'kommer tillbaka']) {
    let [a, q] = await join('e1', 'create'); const c = q.code, [b] = await join('e2', 'join', { code: c }), [t] = await join('etv', 'tv', { code: c }); let shut = 0; t.on('closed', () => shut++);
    await call(a, 'bots', { n: 3 }); await call(a, 'start', { id: 'sumo' }); await wait(40); [a, b].forEach((s) => s.emit('ready', {})); await wait(150); ok(t.scene.ph === 'play', 'spelet ska vara igång: ' + t.scene.ph);
    await call(b, 'leave'); await wait(40); ok(lobby.rooms.has(c) && !shut, 'en människa är kvar: rummet ska leva');
    if (how === 'lämnar') { await call(a, 'leave'); await wait(60); } else { a.disconnect(); await wait(300); ok(lobby.rooms.has(c), 'rummet ska vänta en stund'); if (how === 'kommer tillbaka') { [a, q] = await join('e1', 'join', { code: c }); ok(q.ok, 'tillbaka i matchen'); } await wait(20000 / SPEED); }
    const back = how === 'kommer tillbaka'; ok(lobby.rooms.has(c) === back && shut === (back ? 0 : 1), `alla ${how}: rummet ${back ? 'ska leva' : 'ska stängas'}`); if (!back) { const n = await call(t, 'tv', { code: '' }); ok(n.ok && n.code !== c, 'TV:n får ett nytt rum'); }
  }
  console.log('Nätverkstestet klart.'); process.exit(0);
} catch (e) { console.error('FEL:', e.message, e.stack.split('\n')[2]); process.exit(1); }
