// "Synka TV:n": hittar mätningen rätt fördröjning i ett stökigt rum, och säger den ifrån när den inte kan höra?
//   node tools/test-synktv.mjs
import { svep, matt } from '../public/js/horsel.js';
let fel = 0; const ok = (v, t) => { console.log(v ? 'ok ' : 'FEL', t); if (!v) fel++; };
function rum({ rate = 48000, sen, egen = 0.12, tvLjud = 0.1, egenLjud = 0.5, brus = 0.01, eko = 0.5, prat = 0, hopp = 0 }) {
  const tv = [], eg = [], x = new Float32Array(Math.round(9 * rate)); for (let k = 0; k < 5; k++) { tv.push(0.5 + k * 1.6); eg.push(1.4 + k * 1.6); }
  const lagg = (t, m, v) => { const i = Math.round(t * rate); for (let j = 0; j < m.length && i + j < x.length; j++) x[i + j] += m[j] * v; }, u = svep(rate, true), n = svep(rate, false);
  const lat = (t, m, v) => { lagg(t, m, v); for (let e = 1; e < 12; e++) lagg(t + 0.006 * e + Math.random() * 0.004, m, v * eko * 0.8 ** e); };
  tv.forEach((t, k) => lat(t + sen + egen * 0.4 + (Math.random() - 0.5) * hopp, u, tvLjud)); eg.forEach((t) => lat(t + egen * 0.4, n, egenLjud));
  for (let i = 0; i < x.length; i++) x[i] += (Math.random() - 0.5) * brus * 2 + prat * Math.sin(i / rate * 2 * Math.PI * (180 + 60 * Math.sin(i / rate * 3))) * (Math.sin(i / rate * 9) > 0);
  return matt(x, rate, tv, eg);
}
for (const rate of [44100, 48000, 16000]) for (const sen of [0, 0.035, 0.12, 0.31, 0.5]) { const r = rum({ rate, sen }); ok(Math.abs(r.ms - sen * 1000) <= 5, `${rate} Hz, TV:n ${sen * 1000} ms sen → ${JSON.stringify(r)}`); }
for (const [t, o] of [['svag TV långt bort', { tvLjud: 0.01 }], ['folk som pratar', { prat: 0.2 }], ['mycket eko', { eko: 0.9 }], ['brusigt', { brus: 0.08 }], ['mobilen är sen (300 ms)', { egen: 0.7 }]]) { const r = rum({ sen: 0.14, ...o }); ok(Math.abs(r.ms - 140) <= 6, `${t} → ${JSON.stringify(r)}`); }
ok(rum({ sen: 0.1, tvLjud: 0 }).fel === 'tv', 'tyst TV: säger ifrån'); ok(rum({ sen: 0.1, egenLjud: 0 }).fel === 'egen', 'tyst mobil: säger ifrån'); ok(rum({ sen: 0.2, hopp: 0.25 }).fel === 'tv', 'TV som hoppar: gissar inte');
const t = performance.now(); rum({ sen: 0.1 }); console.log(`En mätning tar ${Math.round(performance.now() - t)} ms att räkna ut.`); console.log(fel ? `${fel} fel.` : 'Mätningen stämmer.'); process.exit(fel ? 1 : 0);
