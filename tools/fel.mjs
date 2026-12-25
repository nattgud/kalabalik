// Visar felen från spelarnas mobiler och TV-apparater, samma fel hopslagna.
//   node tools/fel.mjs            hämtar från servern (deploy.json)
//   node tools/fel.mjs fil.jsonl  läser en fil
import fs from 'fs'; import os from 'os'; import path from 'path'; import { execFileSync } from 'child_process'; import { fileURLToPath } from 'url';
let txt; if (process.argv[2]) txt = fs.readFileSync(process.argv[2], 'utf8'); else {
  const c = JSON.parse(fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), '../deploy.json'), 'utf8').replace(/^\uFEFF/, '')), l = `'${c.stack}/logg/fel.jsonl'`;
  txt = execFileSync('ssh', ['-i', c.key.replace(/^~/, os.homedir()), '-o', 'BatchMode=yes', `${c.user}@${c.server}`, `cat ${l}.1 ${l} 2>/dev/null || true`], { encoding: 'utf8', maxBuffer: 1e7 });
}
const grupper = new Map(); for (const r of txt.split('\n')) { let d; try { d = JSON.parse(r); } catch { continue; } const k = `${d.m}|${d.spel || ''}|${d.v || ''}`, g = grupper.get(k) || { ...d, n: 0, e: new Set() }; g.n++; g.t = d.t; if (d.enhet) g.e.add((d.tv ? 'TV: ' : '') + d.enhet); grupper.set(k, g); }
if (!grupper.size) console.log('Inga fel har rapporterats.');
for (const g of [...grupper.values()].sort((a, b) => b.n - a.n)) console.log(`${g.n} ggr  ${g.m}\n   ${[g.vad, g.spel && 'i ' + g.spel, g.fas, g.v && 'version ' + g.v, 'senast ' + g.t].filter(Boolean).join(', ')}\n   ${[...g.e].join(' | ')}\n${(g.st || '').split('\n').slice(0, 4).map((x) => '     ' + x.trim()).join('\n')}\n`);
