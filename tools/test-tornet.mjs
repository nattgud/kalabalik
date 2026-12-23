// Tornet med fördröjd ledning: hamnar klossen där spelaren såg den? Kräver igång server.
//   node tools/test-tornet.mjs [adress] [path]
import { io } from 'socket.io-client';
const url = process.argv[2] || 'http://localhost:3100', path = process.argv[3], DELAY = 80;
async function run(oneway, withT) {
  const s = io(url, { transports: ['websocket'], forceNew: true, ...(path && { path }) }), later = (f) => setTimeout(f, oneway * (0.9 + Math.random() * 0.3)), call = (e, d = {}) => new Promise((r) => s.emit(e, d, r));
  const buf = [], err = []; let off = null, me = -1, b = null, wait = null, early = 0, tops = 0, done; const end = new Promise((r) => (done = r)), now = () => performance.now();
  s.on('hb', (f) => later(() => later(() => f?.())));
  s.on('scene', (x) => { if (x.ph === 'play') { me = x.seats.findIndex((p) => p.name === 'Test'); b = x.init.b[me]; } if (x.ph === 'result') done(); });
  s.on('s', (x) => later(() => { const o = now() - x.T; off = off === null || o < off ? o : off + (o - off) * 0.02; buf.push(x); if (buf.length > 12) buf.shift(); }));
  const events = (l) => later(() => { for (const e of l) if (e.i === me && (e.k === 'blk' || e.k === 'topple')) {
    if (!wait) early++; else if (e.k === 'blk') { const c = b[b.length - 1][0]; if (e.b[0] !== c) err.push(Math.abs(c + 2 * (e.b[0] - c) - wait.x)); } else tops++;
    if (e.k === 'blk') b.push(e.b); else b = e.b; wait = null; } });
  s.on('ev', events); s.on('s', (x) => { if (x.ev) events(x.ev); }); // det som hänt följer oftast med bilden
  await new Promise((r) => s.on('connect', r)); await call('create', { name: 'Test', cid: 'torn' + oneway + withT }); s.emit('bots', { d: 1, n: 1 }); await new Promise((r) => setTimeout(r, 400)); await call('start', { id: 'tornet' }); s.emit('ready', {});
  const tick = setInterval(() => {
    if (off === null || !b || wait) return; const T = now() - off - DELAY; let i = buf.length - 1; while (i > 0 && buf[i].T > T) i--; const a = buf[i], z = buf[i + 1]; if (!a || !z || a.T > T) return;
    const p = a.p[me], q = z.p[me]; if (p[2] || p[1] !== b.length - 1 || q[1] !== p[1]) return; const x = p[0] + (q[0] - p[0]) * (T - a.T) / (z.T - a.T), c = b[b.length - 1][0], off2 = x - c;
    if (Math.abs(off2) < 90 || Math.abs(off2) > 200) return; // siktar lite vid sidan om, så att klossen kapas och läget går att läsa av
    wait = { x }; for (let k = 0; k < 2; k++) setTimeout(() => later(() => { s.emit('b', { d: 1, ...(withT && { T: Math.round(T) }) }); s.emit('b', { d: 0 }); }), k * 60); // dubbeltryck: det andra ska inte räknas
  }, 8);
  await Promise.race([end, new Promise((r) => setTimeout(r, 32000))]); clearInterval(tick); s.close();
  const m = err.sort((x, y) => x - y), ok = m.length > 3 && early === 0 && (!withT || m[Math.floor(m.length / 2)] < 25);
  console.log(`ledning ${oneway} ms ${withT ? 'med ' : 'utan'} tid från mobilen: ${m.length} klossar, fel i mitten ${m[Math.floor(m.length / 2)]?.toFixed(0)}, störst ${m[m.length - 1]?.toFixed(0)} (perfekt < 75), räknade dubbeltryck ${early}${ok ? '' : '  FEL'}`); return ok;
}
const r = await Promise.all([[5, true], [60, true], [130, true], [60, false]].map((a) => run(...a))); process.exit(r.every(Boolean) ? 0 : 1);
