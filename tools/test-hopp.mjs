// Hinderbanan: är hoppet på den egna mobilen mjukt, bild för bild, även på ojämna nät?
//   node tools/test-hopp.mjs
import { GAMES } from '../server/games/index.js'; import { Own } from '../public/js/own.js';
const NET = { 'bra wifi': () => 10 + Math.random() * 8, 'skakigt wifi': () => 18 + Math.random() * 30 + (Math.random() < 0.03 ? 90 : 0), '4G': () => 40 + Math.random() * 50 + (Math.random() < 0.02 ? 150 : 0) };
const at = (a, k) => [...a].sort((x, y) => x - y)[Math.floor(a.length * k)] ?? 0, F = 1000 / 60; let bad = 0;
for (const [net, lag] of Object.entries(NET)) {
  const worst = [], off = []; let krock = 0;
  for (let rep = 0; rep < 12; rep++) {
    const g = new GAMES.hinderbana([{ name: 'A', skill: 1, rtt: () => 60 }, { name: 'B', skill: 1, rtt: () => 60 }]), init = g.init(), own = new Own(g.selfRules(), init, 0), up = [], down = []; let at0 = 0, q = 0, T = 0, acc = 0, lu = 0, ld = 0, others = null, h = [], rel = 0, next = 1500, jump = 0, fl = 0, ny = -9e9; // ny: senaste krock, fall eller våningsbyte, då figuren ska kastas om
    const send = (d, now) => { const e = { q: ++q, d }; own.input({ ...e }, now); lu = Math.max(lu, now + lag()); up.push([lu, e]); };
    const done = () => { if (at0 - ny < 500 || ny > at0) krock++; else if (h.length > 8) { // hela hoppet utom avstampet: hur mycket ändras farten i höjdled mellan två bilder? Fritt fall ger ungefär 1
      let m = 0; for (let k = 3; k < h.length; k++) { if (h[k][1] || h[k - 1][1] || h[k - 2][1]) continue; m = Math.max(m, Math.abs(h[k][0] - 2 * h[k - 1][0] + h[k - 2][0])); } worst.push(m); } h = []; };
    for (let now = 0; now < 30000 && !g.over; now += F) {
      while (up[0]?.[0] <= now) { const [, e] = up.shift(); g.seats[0].q = e.q; g.btn(0, !!e.d); }
      for (acc += F; acc >= 1000 / 30; acc -= 1000 / 30) { g.step(1 / 30); T += 1000 / 30; ld = Math.max(ld, now + lag()); down.push([ld, JSON.parse(JSON.stringify(g.snap())), { T: Math.round(T), q: g.seats[0].q || 0, s: g.selfAt(0), h: 0 }]); }
      while (down[0]?.[0] <= now) { const [, s, m] = down.shift(); others = s; own.server(m, s.p, now); }
      if (!others) continue; const p = own.frame(now, others.p[0]), s = own.s; if (!p || !s || s.st) { h = []; ny = now; continue; } if (s.f !== fl) { fl = s.f; ny = now; }
      const gnd = s.vh === 0 && s.h < 60; h.push([p[1] - init.floors[s.f], gnd]); if (jump && now - jump > 60 && gnd) { at0 = jump; jump = 0; done(); const sv = g.p[0]; if (sv.f === s.f && !sv.st) off.push(Math.abs(sv.s - s.s)); }
      // Hoppar framför hindren, med lite olika tajming och olika långa tryck
      const o = init.obs.find((o) => { if (o.f !== s.f) return false; const d = (s.f % 2 ? init.x1 - o.x : o.x - init.x0) - o.w / 2 - s.s; return d > 5 && d < 45; });
      if (rel && now > rel) { rel = 0; send(0, now); } else if (!rel && !jump && gnd && o && now > next) { h = []; send(1, now); jump = now; rel = now + 90 + Math.random() * 260; next = now + 300; }
    }
  }
  const J = at(worst, 0.9), ok = J < 1.6 && worst.length > 40; if (!ok) bad++; console.log(`${net.padEnd(13)} ${String(worst.length).padStart(4)} hopp   största ryck i ett hopp: hälften under ${at(worst, 0.5).toFixed(1)}, nio av tio under ${J.toFixed(1)}, värst ${Math.max(...worst).toFixed(1)} enheter (fritt fall ≈ 1)   avstånd till servern ${at(off, 0.9).toFixed(0)}   (${krock} hopp med krock räknas inte)${ok ? '' : '   KOLLA'}`);
}
process.exit(bad ? 1 : 0);
