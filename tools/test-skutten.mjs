// Skutten: varje hopp ska vara exakt en nivå, trampolinen exakt två, och bara den som landar uppifrån får hoppa.
//   node tools/test-skutten.mjs
import Skutten, { G, STEG, HOPP, FJADER, FART, KANT, TOPP } from '../server/games/skutten.js'; import { Own } from '../public/js/own.js';
let bad = 0; const ok = (v, t) => { if (!v) bad++; console.log((v ? 'ok    ' : 'FEL   ') + t); };
const seats = (n, bot, skill = 0.35) => Array.from({ length: n }, () => ({ name: 'A', bot, skill, rtt: () => 60 }));
const upp = (v) => v * v / 2 / G / STEG; ok(upp(HOPP) > 1.2 && upp(HOPP) < 1.5, `ett hopp når ${upp(HOPP).toFixed(2)} nivåer`); ok(upp(FJADER) > 2.15 && upp(FJADER) < 2.5, `trampolinen når ${upp(FJADER).toFixed(2)} nivåer`);

// 1. Många som styr helt vilt, i olika långa tidssteg: hur många nivåer blir varje hopp, och hur högt når det?
for (const dt of [1 / 30, 1 / 60, 1 / 20]) {
  let hopp = 0, fel = 0, under = 0, tramp = 0, hojd = 0; const steg = {};
  for (let k = 0; k < 30; k++) {
    const g = new Skutten(seats(16, k % 2 === 0, 0.6)), pre = g.b.map(() => null); g.hold = 0;
    while (!g.over && g.t < 45) {
      const y0 = g.b.map((b) => b.y); if (k % 2) g.b.forEach((b, i) => { if (Math.random() < 0.06) g.move(i, Math.floor(Math.random() * 3) - 1); }); const v = g.v; g.step(dt); if (g.hold > 0) { g.hold = 0; pre.fill(null); }
      for (const e of g.events) { if (e.k !== 'studs' && e.k !== 'boing') continue; const b = g.b[e.i], p = pre[e.i]; if (y0[e.i] + g.r > e.y + 1.5) under++; if (p) { const d = b.lv - p.lv, max = p.k; hopp++; steg[d] = (steg[d] || 0) + 1; if (d > max) fel++; } if (e.k === 'boing') tramp++; pre[e.i] = { lv: b.lv, k: e.k === 'boing' ? 2 : 1 }; }
      if (g.events.some((e) => e.k === 'win' || e.k === 'round')) pre.fill(null); g.b.forEach((b, i) => { if (g.alive[i]) hojd = Math.min(hojd, b.y - g.r); }); g.events.length = 0; g.padOut.clear(); void v;
    }
  }
  ok(!fel && hopp > 3000, `steg ${Math.round(dt * 1000)} ms: ${hopp} hopp (${tramp} trampoliner), ${fel} för höga. Nivåer upp: ${Object.entries(steg).filter(([d]) => d >= 0).map(([d, n]) => `${d}: ${n}`).join(', ')}`); ok(!under, `steg ${Math.round(dt * 1000)} ms: ingen studsar underifrån`); ok(hojd >= 0, `steg ${Math.round(dt * 1000)} ms: ingen försvinner ut upptill`);
}
// 2. Från varje moln går det att nå ett moln på nästa nivå med ett enda hopp
{
  let n = 0, miss = 0, langst = 0; const T = Math.sqrt(2 * 1.3 * STEG / G) + Math.sqrt(2 * 0.3 * STEG / G), nar = FART * (T - 0.1); // 0,1 s går åt till att få upp farten
  for (let k = 0; k < 60; k++) for (const antal of [2, 8, 16, 32]) for (const c of [0, 25, 60]) { const g = new Skutten(seats(antal, true)); g.t += c; g.g.clear(); g.top = 5000; g.rows(); const L = [...g.g.values()]; for (const a of L) { const up = L.filter((o) => o.lv === a.lv + 1); if (!up.length) continue; const d = Math.min(...up.map((o) => Math.max(0, Math.abs(o.x - a.x) - o.w / 2 + g.r * 0.3))); n++; langst = Math.max(langst, d); if (d > nar * 0.85) miss++; } }
  ok(!miss, `${n} moln: nästa nivå är alltid inom räckhåll (längst ${Math.round(langst)}, man hinner ${Math.round(nar)})`);
}
// 3. Mobilen räknar fram samma hopp som servern, även på ojämna nät
const NET = { 'bra wifi': () => 10 + Math.random() * 8, 'skakigt wifi': () => 18 + Math.random() * 30 + (Math.random() < 0.03 ? 90 : 0), '4G': () => 40 + Math.random() * 50 + (Math.random() < 0.02 ? 150 : 0) };
for (const [net, lag] of Object.entries(NET)) {
  const ryck = []; for (let rep = 0; rep < 12; rep++) {
    const g = new Skutten(seats(2, false)), own = new Own(g.selfRules(), g.init(), 0), up = [], down = []; let T = 0, acc = 0, lu = 0, ld = 0, q = 0, all = null, nasta = 500, h = [];
    for (let now = 0; now < 25000 && g.round === 1 && !g.over; now += 1000 / 60) {
      if (now > nasta) { nasta = now + 200 + Math.random() * 500; const e = { q: ++q, x: Math.floor(Math.random() * 3) - 1, y: 0 }; own.input({ ...e }, now); lu = Math.max(lu, now + lag()); up.push([lu, e]); }
      while (up[0]?.[0] <= now) { const [, e] = up.shift(); g.seats[0].q = e.q; g.move(0, e.x); }
      for (acc += 1000 / 60; acc >= 1000 / 30; acc -= 1000 / 30) { g.b[1].y = 400; g.b[1].vy = 0; g.step(1 / 30); T += 1000 / 30; ld = Math.max(ld, now + lag()); down.push([ld, JSON.parse(JSON.stringify(g.snap())), { T: Math.round(T), q: g.seats[0].q || 0, s: g.selfAt(0), h: g.hold > 0 ? 1 : 0 }]); }
      while (down[0]?.[0] <= now) { const [, s, m] = down.shift(); all = s; own.w.all = s; own.server(m, s.p, now); } if (!all) continue; const p = own.frame(now, all.p[0]); if (!p || !own.s) { h = []; continue; }
      h.push(p[1]); if (h.length > 3) h.shift(); if (h.length === 3 && Math.abs(own.s.vy) < 450) ryck.push(Math.abs(h[2] - 2 * h[1] + h[0])); // mitt i luften ska farten ändras jämnt: fritt fall ger 0,4
    }
  }
  ryck.sort((a, b) => a - b); const j = ryck[Math.floor(ryck.length * 0.95)]; ok(j < 5, `${net}: ryck i höjdled på mobilen ${j.toFixed(1)} (95 av 100 bilder, fritt fall ≈ 0,4)`);
}
// 4. Hur länge en omgång räcker för bottar
console.log('sekunder per bot i första omgången:', [0.1, 0.35, 0.6].map((sk) => { const v = []; for (let k = 0; k < 15; k++) { const g = new Skutten(seats(8, true, sk)); while (g.round === 1 && !g.over && !g.pause) { g.step(1 / 30); g.events.length = 0; g.padOut.clear(); } v.push(...g.outT.map((t) => (t || g.t * 30) / 30)); } return `${sk}: ${(v.reduce((a, b) => a + b) / v.length).toFixed(1)}`; }).join('   '));
void KANT; void TOPP; process.exit(bad ? 1 : 0);
