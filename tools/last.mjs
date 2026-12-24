// Lasttest: hur mycket processor och nät använder servern när många rum spelar samtidigt?
//   node tools/last.mjs [rum] [spelare per rum] [spel] [sekunder]     t.ex. node tools/last.mjs 20 8 fotboll 15
// Startar servern i en egen process och mäter bara den. UTAN_TV=1 låter alla mobiler visa hela spelet. PROF=1 sparar en processorprofil.
import { spawn } from 'child_process';
import os from 'os';
import path from 'path';
import { fileURLToPath } from 'url';
import { WebSocket } from 'ws';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), PORT = 3977;
const ROOMS = +process.argv[2] || 10, N = +process.argv[3] || 8, GAME = process.argv[4] || 'fotboll', SECS = +process.argv[5] || 15, NOTV = !!process.env.UTAN_TV;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const PART = +process.env.DEL || 0; // satt i de processer som bara är klienter
// Lätta klienter direkt på WebSocket, så att testet självt tar så lite processor som möjligt
let on = false, bytes = 0; const count = {}, gaps = []; let sent = 0;
class Client {
  constructor() { this.ack = new Map(); this.id = 0; this.scene = null; this.last = 0; }
  open() { return new Promise((ok, bad) => { const w = (this.w = new WebSocket(`ws://127.0.0.1:${PORT}/socket.io/?EIO=4&transport=websocket`, { perMessageDeflate: false })); w.on('error', bad); w.on('message', (b) => this.got(b.toString(), ok)); }); }
  got(s, ok) {
    if (s[0] === '0') return this.w.send('40'); if (s === '2') return this.w.send('3'); if (s.startsWith('40')) return ok();
    const m = /^4([23])(\d*)/.exec(s); if (!m) return;
    if (m[1] === '3') { this.ack.get(+m[2])?.(JSON.parse(s.slice(m[0].length))[0]); return; }
    const k = s.slice(m[0].length + 2, s.indexOf('"', m[0].length + 2)); if (k === 'hb') return this.w.send('43' + m[2] + '[]');
    if (k === 'scene') this.scene = JSON.parse(s.slice(2))[1];
    if (!on) return; bytes += Buffer.byteLength(s); count[k] = (count[k] || 0) + 1; if (k === 's') for (const x of ['me', 'ev']) if (s.includes(`,"${x}":`)) count['varav ' + x] = (count['varav ' + x] || 0) + 1;
    if (k === 's') { const n = performance.now(); if (this.last) gaps.push(n - this.last); this.last = n; }
  }
  emit(ev, d = {}) { this.w.send('42' + JSON.stringify([ev, d])); if (on) sent++; }
  call(ev, d = {}) { return new Promise((r) => { this.ack.set(++this.id, r); this.w.send('42' + this.id + JSON.stringify([ev, d])); }); }
}
if (PART) {
  const rooms = [];
  for (let r = 0; r < ROOMS; r++) {
    const P = []; let code; for (let i = 0; i < N; i++) { const c = new Client(); await c.open(); const a = await c.call(i ? 'join' : 'create', { cid: `d${PART}r${r}c${i}`, name: 'Test' + i, code }); if (!a.ok) throw new Error(a.error); code ||= a.code; P.push(c); }
    if (!NOTV) { const tv = new Client(); await tv.open(); await tv.call('tv', { code }); } rooms.push(P);
  }
  process.send('klar'); await new Promise((r) => process.once('message', r));
  for (const P of rooms) await P[0].call('start', { id: GAME });
  await wait(200); for (const P of rooms) for (const c of P) c.emit('ready');
  let q = 0; rooms.flat().forEach((c, i) => { let k = i; setTimeout(() => setInterval(() => { if (c.scene?.ph !== 'play') return; k += 0.3; q++; c.emit('m', { x: +Math.cos(k).toFixed(2), y: +Math.sin(k).toFixed(2), q }); if (q % 40 === 0) c.emit('b', { d: 1, q }); }, 66), i * 7 % 66); });
  await wait(6000); on = true; await wait(SECS * 1000); on = false;
  process.send({ bytes, sent, count, gaps, still: rooms.filter((P) => P[0].scene?.ph === 'play').length }); await wait(200); process.exit(0);
}
const srv = spawn(process.execPath, [...(process.env.PROF ? ['--cpu-prof', '--cpu-prof-dir=' + process.env.PROF] : []), '--import', 'data:text/javascript,' + encodeURIComponent(`process.on('message',(m)=>{if(m==='slut')process.exit(0);process.send({cpu:process.cpuUsage(),mem:process.memoryUsage().rss})})`), path.join(process.env.SERVER || ROOT, 'server/server.js')], { env: { ...process.env, PORT, HOST: '127.0.0.1' }, stdio: ['ignore', 'ignore', 'inherit', 'ipc'] });
const ask = () => new Promise((r) => { srv.once('message', r); srv.send('x'); });
for (let i = 0; ; i++) { try { await fetch(`http://127.0.0.1:${PORT}/health`); break; } catch { if (i > 50) throw new Error('servern startar inte'); await wait(100); } }
const K = Math.min(ROOMS, Math.max(1, Math.min(3, os.cpus().length - 1))), kids = Array.from({ length: K }, (_, i) => spawn(process.execPath, [process.argv[1], Math.floor((ROOMS + i) / K), N, GAME, SECS], { env: { ...process.env, DEL: i + 1 }, stdio: ['ignore', 'inherit', 'inherit', 'ipc'] }));
const say = () => Promise.all(kids.map((k) => new Promise((r, bad) => { k.once('message', r); k.once('exit', (c) => c && bad(new Error('klientprocessen dog'))); })));
await say(); const done = say(); kids.forEach((k) => k.send('kör')); await wait(6400);
const a = await ask(), t0 = performance.now(), health = await fetch(`http://127.0.0.1:${PORT}/health`).then((r) => r.json()), res = await done;
const b = await ask(), s = (performance.now() - t0) / 1000, cpu = (b.cpu.user + b.cpu.system - a.cpu.user - a.cpu.system) / 1e4 / s, sum = (k) => res.reduce((p, r) => p + r[k], 0), all = {};
for (const r of res) { for (const k in r.count) all[k] = (all[k] || 0) + r.count[k]; } const gap = res.flatMap((r) => r.gaps).sort((x, y) => x - y);
console.log(`${GAME}: ${ROOMS} rum × ${N} spelare${NOTV ? ' utan TV' : ' + TV'} (${sum('still')} rum spelade hela tiden)${health.busy ? ', sparläge' : ''}`);
console.log(`  processor ${cpu.toFixed(1)} % av en kärna (varav system ${((b.cpu.system - a.cpu.system) / 1e4 / s).toFixed(1)}), ${(cpu / ROOMS).toFixed(2)} % per rum, minne ${(b.mem / 1048576).toFixed(0)} MB`);
console.log(`  ut ${(sum('bytes') / SECS / 1024).toFixed(0)} kB/s, in ${(sum('sent') / SECS).toFixed(0)} meddelanden/s, ut per sekund: ${Object.entries(all).map(([k, v]) => `${k} ${(v / SECS).toFixed(0)}`).join(', ')}`);
if (gap.length) console.log(`  tid mellan bilder: median ${gap[gap.length >> 1].toFixed(0)} ms, p99 ${gap[Math.floor(gap.length * 0.99)].toFixed(0)} ms, längst ${gap[gap.length - 1].toFixed(0)} ms`);
srv.send('slut'); setTimeout(() => process.exit(0), process.env.PROF ? 2000 : 100);
