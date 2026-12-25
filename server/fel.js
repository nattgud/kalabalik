// Felrapporter från mobiler och TV-apparater (public/js/fel.js) och serverns egna fel, en rad JSON per fel.
// Läs dem med:  node tools/fel.mjs      FELLOGG = filen. Utan den skrivs de bara i terminalen.
import fs from 'fs';
const FIL = process.env.FELLOGG || '', MAX = 1e6, FALT = { m: 300, st: 900, vad: 20, v: 20, enhet: 60, skarm: 12, spel: 20, fas: 10 };
let antal = 0, minut = 0; const ce = console.error;
export function rent(d) { if (!d || typeof d !== 'object' || typeof d.m !== 'string' || !d.m) return null; const o = {}; for (const k in FALT) if (typeof d[k] === 'string' && d[k]) o[k] = d[k].slice(0, FALT[k]).replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, ' '); if (d.tv === true) o.tv = true; return o; }
export function spara(d) {
  const o = rent(d), nu = Math.floor(Date.now() / 60000); if (!o) return false; if (nu !== minut) { minut = nu; antal = 0; } if (++antal > 60) return false; // en trasig klient ska inte kunna fylla disken
  if (!FIL) { if (o.vad !== 'server') ce('Fel hos en spelare:', JSON.stringify(o)); return true; }
  try { if (fs.existsSync(FIL) && fs.statSync(FIL).size > MAX) fs.renameSync(FIL, FIL + '.1'); fs.appendFileSync(FIL, JSON.stringify({ t: new Date().toISOString(), ...o }) + '\n'); } catch (e) { ce('Fellogg:', e.message); }
  return true;
}
const serverns = (l) => { const e = l.find((x) => x instanceof Error); if (e) spara({ m: `${l.filter((x) => typeof x === 'string').join(' ')} ${e.message}`.trim(), st: e.stack, vad: 'server' }); };
export function bevaka() { console.error = (...l) => { ce(...l); serverns(l); }; process.on('uncaughtExceptionMonitor', (e) => serverns(['Servern kraschade:', e])); }
