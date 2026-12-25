// Rättvis tajming: tre spelare gör exakt samma sak samtidigt, men deras besked kommer fram olika sent. Alla ska få samma resultat.
// node tools/test-tajming.mjs
import Snabbdrag from '../server/games/snabbdrag.js'; import Duell from '../server/games/duell.js'; import Tiosek from '../server/games/tiosek.js'; import Frys from '../server/games/frys.js'; import Curling from '../server/games/curling.js'; import Siffror from '../server/games/siffror.js';
const NAT = [2, 60, 260]; let fel = 0, nu = 1e6; performance.now = () => nu; // klockan styrs av testet, så att det går fort och blir exakt
const ok = (v, t) => { console.log(v ? 'ok ' : 'FEL', t); if (!v) fel++; };
function kor(G) { // post[]: [när det kommer fram, spelare, hit, funktion]
  const g = new G(NAT.map((d, i) => ({ name: 'S' + i, bot: false, skill: 0.5, rtt: () => d * 2 }))), post = [];
  const steg = (n = 1) => { while (n--) for (let k = 0; k < 10; k++) { nu += 10 / 3; for (const p of post.filter((x) => x[0] <= nu)) { post.splice(post.indexOf(p), 1); Object.assign(g.seats[p[1]], p[2]); p[3](p[1]); g.seats[p[1]].hit = g.seats[p[1]].sett = undefined; } if (k === 9) g.step(1 / 30); } };
  const alla = (t, f, extra = () => ({})) => NAT.forEach((d, i) => post.push([t + d, i, { hit: t, ...extra(i) }, f])), tills = (f) => { for (let k = 0; k < 6000 && !f(); k++) steg(); };
  return { g, steg, alla, tills };
}
const lika = (a, tol) => Math.max(...a) - Math.min(...a) <= tol;
for (const G of [Snabbdrag, Duell]) {
  const { g, steg, alla, tills } = kor(G); tills(() => g.a > 0); alla(g.a + 250, (i) => g.btn(i, true)); steg(45); ok(g.res.every((v) => v === 250), `${G.meta.name}: samma tryck ger samma tid (${g.res.join(', ')} ms, rätt 250)`);
  const b = kor(G); b.tills(() => b.g.a > 0); b.alla(b.g.a - 40, (i) => b.g.btn(i, true)); b.steg(45); ok(b.g.res.every((v) => v === -1), `${G.meta.name}: tryck strax före NU är tjuvstart för alla`);
}
{ const { g, steg, alla, tills } = kor(Tiosek); tills(() => g.a > 0); alla(g.a + 4000, (i) => g.btn(i, true)); steg(160); ok(g.res.every((v) => v === 4), `Tidskänslan: samma stopp ger samma tid (${g.res.join(', ')} s, rätt 4)`); }
{ const { g, steg, alla, tills } = kor(Frys); g.seats.forEach((_, i) => g.btn(i, true)); tills(() => g.a > 0); alla(g.a + 300, (i) => g.btn(i, false)); steg(45); ok(g.stop.every((v) => Math.abs(v - 0.3) < 0.002) && g.alive.every(Boolean), `Frys!: den som stannar samtidigt fryser samtidigt (${g.stop.map((v) => v.toFixed(3)).join(', ')} s, rätt 0,300)`); }
{ const { g, steg, alla } = kor(Curling); steg(5); const t = nu + 100; alla(t, (i) => g.btn(i, true)); alla(t + 700, (i) => g.btn(i, false)); const v = []; for (let k = 0; k < 60; k++) { steg(); g.b.forEach((b, i) => { if (b.shot && !v[i]) v[i] = Math.hypot(b.vx, b.vy); }); } const r = g.power(0.7) * g.vmax; ok(v.length === 3 && v.every((x) => x > r - 9 && x <= r + 0.1), `Curling: samma släpp ger samma kraft (${v.map(Math.round).join(', ')}, rätt strax under ${Math.round(r)})`); }
{ const { g, steg, tills } = kor(Siffror); tills(() => g.st === 'run'); const t0 = nu; // knapparna kommer fram efter d ms, och spelaren behöver 300 ms per tal
  const post = []; for (let k = 1; k <= g.m; k++) NAT.forEach((d, i) => post.push([t0 + 2 * d + k * 300, i, k * 300, g.g.indexOf(k)])); for (let n = 0; n < 200; n++) { steg(); for (const p of post.filter((x) => x[0] <= nu)) { post.splice(post.indexOf(p), 1); g.seats[p[1]].sett = p[2]; g.answer(p[1], p[3]); } } ok(lika(g.tm, 0.02), `Sifferjakten: lika snabba spelare får samma tid (${g.tm.map((x) => x?.toFixed(2)).join(', ')} s)`); }
console.log(fel ? `${fel} fel.` : 'Tajmingen är rättvis.'); process.exit(fel ? 1 : 0);
