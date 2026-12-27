// Mäter hur bra bottarna är, så att man kan jämföra med riktiga människor.
//   node tools/test-bottar.mjs [antal matcher] [spel ...]
import { GAMES } from '../server/games/index.js';
import { TICK } from '../server/games/base.js';
const reps = +process.argv[2] || 40, only = process.argv.slice(3), N = 8, SK = [0.1, 0.35, 0.6];
const avg = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : NaN);
// Vad som mäts efter varje match: ett tal per bot
const M = {
  quiz: ['rätt av 6', (g) => g.ok],
  sant: ['andel rätt sida', (g) => [g.hit / g.asked], (g) => { if (g.st === 'show' && g.seen !== g.r) { g.seen = g.r; g.b.forEach((b, i) => { if (g.alive[i] || g.outT[i] >= Math.round(g.t * 30) - 2) { g.asked = (g.asked || 0) + 1; g.hit = (g.hit || 0) + ((b.x < 800) === !!g.k); } }); } }],
  minne: ['klarade steg', (g) => g.ok.map((v) => (v ? v + 2 : 2))],
  symbolgolv: ['golv per omgång', (g) => [g.laps / g.round], (g) => { if (g.st === 'drop' && g.was !== 'drop') g.laps = (g.laps || 0) + 1; g.was = g.st; }],
  femfel: ['fel av 10', (g) => g.sum],
  rormokaren: ['s per bana', (g) => g.sum.map((s) => s / 3)],
  tjuven: ['tjuvar av 4', (g) => g.ratt],
  roboten: ['framme av 4', (g) => g.fram],
  kodlaset: ['s per lås', (g) => g.sum.map((s) => s / 3)],
  hurmanga: ['% fel i snitt', (g) => g.err.map((e) => e / 3 * 100)],
  siffror: ['s per tal', (g) => g.sum.map((s) => s / 60)],
  udda: ['hittade av 5', (g) => g.found],
  tiosek: ['s fel per försök', (g) => g.err.map((e) => e / 3)],
  snabbdrag: ['bästa ms', (g) => g.best.filter((v) => v < 9999)],
  tornet: ['våningar', (g) => g.p.map((p) => p.b.length - 1)],
  hinderbana: ['s till mål', (g) => g.p.map((p, i) => (p.done ? 1e6 - g.scores[i] : 85))],
  rodljus: ['s till mål', (g) => g.p.map((p, i) => (p.done ? 1e6 - g.scores[i] : 70))],
  flaxa: ['s kvar i luften', (g) => g.alive.map((a, i) => (a ? g.t : g.outT[i] / 30))],
  hopprep: ['varv per omgång', (g) => [g.laps / g.round], (g) => { if (g.count > (g.was || 0)) g.laps = (g.laps || 0) + 1; g.was = g.count; }],
  kurva: ['s per omgång', (g) => [g.t / g.rounds]],
  curling: ['poäng per omgång', (g) => g.pts.map((p) => p / 4)],
  fiske: ['kg fisk', (g) => g.scores],
  kopparna: ['rätt av 6', (g) => g.ok],
  lianen: ['s i mål', (g) => g.p.map((p, i) => (p.end ? 1e6 - g.scores[i] : 75))],
  mane: ['landningar av 5', (g) => g.land],
  kulan: ['s i mål', (g) => g.done.map((d, i) => (d ? 1e6 - g.scores[i] : 85))],
  servitoren: ['s per omgång', (g) => [g.t / g.round]],
  frys: ['rätt frysta %', (g) => [100 * (1 - g.bad / Math.max(1, g.tot))], (g) => { g.bad = (g.bad || 0) + g.events.filter((e) => e.k === 'ute' && e.sist === undefined).length; if (g.st === 'f' && g.was !== 'f') g.tot = (g.tot || 0) + g.aliveCount; g.was = g.st; }],
  vastern: ['bästa ms', (g) => g.best.filter((v) => v < 9999)],
  lindansaren: ['s i mål', (g) => g.b.map((b) => b.done || 85)],
  kanoten: ['s i mål', (g) => g.b.map((b) => b.done || 85)],
  bowling: ['käglor av 30', (g) => g.sum],
  fargjakt: ['s per färg', (g) => g.sum.map((s) => s / 5)],
  vampyr: ['s i mål', (g) => g.p.map((p, i) => (p.done ? 1e6 - g.scores[i] : 75))],
  saft: ['% fel i snitt', (g) => g.fel.map((e) => e * 25)],
  desarmera: ['smällar av 3', (g) => g.sm, (g) => { g.sm ||= g.seats.map(() => 0); for (const e of g.events) if (e.k === 'pang') g.sm[e.i]++; }],
  dirigenten: ['% fel i snitt', (g) => g.sum.map((v) => v / 4)],
};
console.log('spel'.padEnd(11), 'mått'.padEnd(17), SK.map((s) => ('skicklighet ' + s).padStart(16)).join(''));
for (const id in M) {
  if (only.length && !only.includes(id)) continue;
  const [name, get, each] = M[id];
  console.log(id.padEnd(11), name.padEnd(17), SK.map((skill) => {
    const v = [];
    for (let k = 0; k < reps; k++) {
      const g = new GAMES[id](Array.from({ length: N }, (_, i) => ({ name: 'B' + i, bot: true, skill, rtt: () => 60 })));
      while (!g.over) { g.step(TICK); each?.(g); g.events.length = 0; g.padOut.clear(); }
      v.push(...get(g));
    }
    return avg(v).toFixed(2).padStart(16);
  }).join(''));
}
