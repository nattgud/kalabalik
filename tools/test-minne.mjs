// Kom ihåg!: en spelare läser av mönstret precis som det visas på skärmen och trycker likadant. Då ska det alltid bli rätt.
//   node tools/test-minne.mjs [adress]   (kräver igång server)
import { io } from 'socket.io-client';
const url = process.argv[2] || 'http://localhost:3100', opt = { transports: ['websocket'], forceNew: true }; if (process.argv[3]) opt.path = process.argv[3];
const s = io(url, opt), call = (e, d = {}) => new Promise((r) => s.emit(e, d, r)), seen = []; let last = -1, r = 0, right = 0, facit = 0, bad = 0, at = 0, me = 0;
const stop = (t, code) => { console.log(t); s.close(); process.exit(code); }; setTimeout(() => stop('FEL: tidsgräns', 1), 100000);
s.on('scene', (x) => { if (x.ph === 'play') me = x.seat ?? 0; if (x.ph === 'result') stop(right >= 2 && facit >= 2 && !bad ? `Kom ihåg! visar rätt mönster (${right} omgångar rätt, ${facit} jämförda med facit).` : `FEL: ${right} rätt, ${facit} jämförda, ${bad} fel`, right >= 2 && facit >= 2 && !bad ? 0 : 1); });
s.on('s', (x) => {
  if (x.r !== r) { r = x.r; seen.length = 0; last = -1; at = 0; }
  if (x.st === 'look' && x.lit >= 0 && x.s !== last) { last = x.s; seen.push(x.lit); }
  if (x.sq && at !== r + 100) { at = r + 100; facit++; if (x.sq.join() !== seen.join()) { bad++; console.log('  visades', seen.join(), 'facit', x.sq.join()); } if (facit >= 5 && right >= 5 && !bad) stop(`Kom ihåg! visar rätt mönster (${facit} omgångar jämförda med facit, alla rätt).`, 0); }
});
s.on('pad', (p) => { if (p?.type === 'choice' && /^Din tur/.test(p.q)) { const k = +p.q.match(/(\d+) av/)[1]; setTimeout(() => s.emit('a', { v: seen[k] }), 60); } if (p?.big === 'Rätt!') right++; if (p?.big === 'Ute!') { bad++; console.log('  ute i omgång', r, 'visade', seen.join()); } });
s.on('connect', async () => { await call('create', { name: 'Test', cid: 'minnestest' }); for (let i = 0; i < 9; i++) s.emit('bots', { d: 1, n: 1 }); setTimeout(async () => { await call('start', { id: 'minne' }); s.emit('ready', {}); }, 500); });
