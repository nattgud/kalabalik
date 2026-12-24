// Spelar varje minispel med bottar i olika gruppstorlekar och kontrollerar att det tar slut,
// att resultatet är giltigt och att det som skickas till skärmarna är rimligt stort.
//   node tools/test-games.mjs [spel] [antal omgångar]
import { GAMES, CATALOG } from '../server/games/index.js';
import { TICK } from '../server/games/base.js';
import { between } from '../public/js/clock.js';
const only = process.argv[2] && GAMES[process.argv[2]] ? process.argv[2] : null, reps = +process.argv[3] || 2;
let bad = 0;
const glide = (p, q) => q.slice(0, 2).map((v, i) => p[i] + v); // som i stage.js: kraschar om p inte är figurer
const finite = (o, path = '') => { if (typeof o === 'number' && !Number.isFinite(o)) throw new Error('ogiltigt tal i ' + path); if (o && typeof o === 'object') for (const k in o) finite(o[k], path + '.' + k); };
for (const { id, min } of CATALOG) {
  if (only && id !== only) continue;
  const line = [];
  for (const n of [2, 3, 5, 8, 16, 32]) {
    if (n < min) continue;
    let T = 0, big = 0, win = 0, uniq = 0, cpu = 0;
    try {
      for (let k = 0; k < reps; k++) {
        // Sista omgången: hälften är människor som inte gör någonting alls
        const idle = k === reps - 1 && !process.env.BOTS;
        const g = new GAMES[id](Array.from({ length: n }, (_, i) => ({ name: 'B' + i, bot: !(idle && i % 2), skill: 0.35 + (i % 7) / 10, rtt: () => 60 })));
        const c0 = performance.now(); let ticks = 0, prev = null;
        finite(g.init(), 'init');
        while (!g.over) {
          g.step(TICK); ticks++;
          if (ticks % 7 === 0) { const s = JSON.parse(JSON.stringify(g.snap())); finite(g.snap(), 'snap'); if (prev) between([{ ...prev, T: 0 }, { ...s, T: 33 }], 10, ['p'], glide); prev = s; if (['l', 'T', 'W', 'me', 'ev'].some((k) => k in s)) throw new Error('fälten l, T, W, me och ev i snap() är upptagna'); big = Math.max(big, JSON.stringify(s).length); }
          g.events.length = 0; g.padOut.clear();
          if (ticks > 250 / TICK) throw new Error('tar aldrig slut');
        }
        finite(g.init(), 'init'); cpu += (performance.now() - c0) / ticks;
        finite(g.scores, 'poäng');
        if (g.tie.length !== n || g.tie.some((x) => !Number.isFinite(x))) throw new Error('tie'); if (g.notes.some((x) => !x)) throw new Error('not saknas');
        T += g.t; const best = [...g.scores.keys()].sort((a, b) => g.scores[b] - g.scores[a] || g.tie[b] - g.tie[a])[0]; win += g.scores.filter((s, i) => s === g.scores[best] && g.tie[i] === g.tie[best]).length; uniq += new Set(g.scores).size;
      }
      line.push(`${n}: ${(T / reps).toFixed(0)}s v${(win / reps).toFixed(0)} ${(uniq / reps).toFixed(0)}pl ${big}B ${(cpu / reps).toFixed(2)}ms`);
    } catch (e) { bad++; line.push(`${n}: FEL ${e.stack.split('\n').slice(0, 3).join(' ')}`); }
  }
  console.log(id.padEnd(11), line.join(' | '));
}
console.log(bad ? `${bad} fel` : 'Alla minispel klarade testet.');
process.exit(bad ? 1 : 0);
