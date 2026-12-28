// Spelar alla spel som har sabotage med bottar och kontrollerar att knappen går att använda, att rätt spelare drabbas och att spelen tar slut som vanligt.
//   node tools/test-sabotage.mjs [spel ...]
import { GAMES, CATALOG } from '../server/games/index.js'; import { TICK } from '../server/games/base.js'; import { Sabotage, PASSAR } from '../server/sabotage.js';
const only = process.argv.slice(2), ANTAL = 4; let fel = 0;
const hel = (o, v = '') => { if (typeof o === 'number' && !Number.isFinite(o)) throw new Error('ogiltigt tal i ' + v); if (o && typeof o === 'object') for (const k in o) hel(o[k], v + '.' + k); };
for (const id of Object.keys(PASSAR)) if (!CATALOG.some((g) => g.id === id)) console.log(id + ': finns inte längre bland spelen');
for (const { id } of CATALOG) {
  if (!PASSAR[id] || (only.length && !only.includes(id))) continue; const ut = [];
  try {
    for (const n of [3, 6, 16]) {
      let tr = 0, tid = 0, utan = 0; const typer = {};
      for (let k = 0; k < ANTAL; k++) for (const med of [true, false]) {
        const g = new GAMES[id](Array.from({ length: n }, (_, i) => ({ name: 'B' + i, bot: true, skill: 0.2 + (i % 5) / 10, rtt: () => 60 }))); let sab = null;
        if (med) { sab = new Sabotage(g, id, (j, d) => { if (d.m !== 'traff') return; tr++; typer[d.typ] = (typer[d.typ] || 0) + 1; if (d.typ !== 'kyckling' && d.av === j) throw new Error('drabbade sig själv'); if (g.team && d.typ !== 'kyckling' && g.team[d.av] === g.team[j]) throw new Error('drabbade en lagkamrat'); if (sab.plats().sist[j]) throw new Error('drabbade den som ligger sist'); if (g.alive?.[j] === false) throw new Error('drabbade en som är ute'); }); if (sab.val.some((t) => !(t in { banan: 1, kyckling: 1, darr: 1, ljus: 1, tomat: 1, vind: 1 }))) throw new Error('okänt sabotage'); }
        while (!g.over) { g.step(TICK); sab?.step(TICK); for (const h of sab?.honor || []) if (h.mal === h.av || (g.team && g.team[h.mal] === g.team[h.av])) throw new Error('kycklingen siktar på fel spelare'); /* den tar alla i sin väg, men ska vara skickad mot en motståndare */ if (Math.random() < 0.05) { hel(g.snap(), 'snap'); hel(sab?.bild(), 'bild'); } g.events.length = 0; g.padOut.clear(); if (g.t > 260) throw new Error('tar aldrig slut'); }
        hel(g.scores, 'poäng'); if (med) tid += g.t; else utan += g.t;
      }
      if (!tr && n > 3) throw new Error(`inget sabotage alls med ${n} spelare`); ut.push(`${n}: ${(tr / ANTAL).toFixed(1)} st (${Object.keys(typer).join(' ')}) ${(tid / ANTAL).toFixed(0)} s, utan ${(utan / ANTAL).toFixed(0)} s`);
    }
  } catch (e) { fel++; ut.push('FEL ' + e.stack.split('\n').slice(0, 3).join(' ')); }
  console.log(id.padEnd(12), ut.join(' | '));
}
console.log(fel ? fel + ' fel' : 'Sabotage fungerar i alla spel.'); process.exit(fel ? 1 : 0);
