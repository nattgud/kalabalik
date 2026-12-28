// Hur mycket varje sabotage kostar.   node tools/test-effekt.mjs <del> <antal delar> <sekunder per spel> [spel ...]
// En slumpad spelare av 8 lika bra bottar drabbas så ofta reglerna tillåter. Utan verkan blir placeringen 50 % och vinsterna 12,5 %.
import { GAMES } from '../server/games/index.js'; import { TICK } from '../server/games/base.js'; import { Sabotage, PASSAR } from '../server/sabotage.js';
const [del, av, sek, ...bara] = process.argv.slice(2), N = 8; let ids = Object.keys(PASSAR).filter((i) => !bara.length || bara.includes(i)); ids = ids.filter((_, k) => k % +av === +del);
for (const id of ids) for (const typ of PASSAR[id]) {
  let n = 0, sum = 0, kv = 0, vin = 0, tr = 0; const t0 = Date.now(), tid = +sek * 1000 / PASSAR[id].length;
  while (Date.now() - t0 < tid) {
    const g = new GAMES[id](Array.from({ length: N }, (_, i) => ({ name: 'B' + i, bot: true, skill: 0.35, rtt: () => 60 }))), j = Math.floor(Math.random() * N), s = new Sabotage(g, id); s.s.forEach((q) => (q.full = Infinity)); const start = 8 + Math.random() * 6;
    while (!g.over) { g.step(TICK); s.step(TICK); g.events.length = 0; g.padOut.clear(); if (!g.over && g.t > start && g.t > 0 && s.lage && s.fri(j, typ) && !s.plats().sist[j] && !s.honor.length) { if (typ === 'ljus') s.ljuset(j, -1); else s[{ darr: 'darren' }[typ] || typ](j, -1); } }
    const v = g.scores.map((x, k) => x * 1e9 + (g.tie?.[k] || 0)), b = v.filter((x) => x < v[j]).length, l = v.filter((x) => x === v[j]).length - 1, r = (b + l / 2) / (N - 1); n++; sum += r; kv += r * r; tr += s.s[j].drabbad; if (b + l === N - 1) vin += 1 / (l + 1);
  }
  const m = sum / n, se = Math.sqrt((kv / n - m * m) / n); console.log(id.padEnd(12), typ.padEnd(9), `placering ${(m * 100).toFixed(1)} ±${(se * 200).toFixed(1)}  vinner ${(vin / n * 100).toFixed(1)} %  träffar/spel ${(tr / n).toFixed(1)}  (${n} spel)`);
}
