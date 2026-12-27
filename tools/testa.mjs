// Speltesterna och nätverkstestet inför publicering. Har de redan gått igenom med exakt samma kod hoppas de över.
//   node tools/testa.mjs [--om]   --om kör dem ändå
import { spawn } from 'child_process'; import { createHash } from 'crypto'; import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const ROT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), KVITTO = path.join(ROT, '.cache', 'testad'), TEST = ['tools/test-games.mjs', 'tools/test-net.mjs'];
// Allt som testerna läser: servern med alla spel, klockan som delas med mobilen, testerna själva och paketen
const filer = (p) => { const f = path.join(ROT, p); return fs.statSync(f).isDirectory() ? fs.readdirSync(f).sort().flatMap((n) => filer(p + '/' + n)) : [p]; };
const kod = () => { const h = createHash('sha256').update(process.version); for (const f of ['server', 'public/js/clock.js', 'package.json', 'package-lock.json', ...TEST].flatMap(filer)) h.update('\0' + f + '\0').update(fs.readFileSync(path.join(ROT, f))); return h.digest('hex'); };
const fore = kod(); let sist = ''; try { sist = fs.readFileSync(KVITTO, 'utf8'); } catch {}
if (sist === fore && !process.argv.includes('--om')) { console.log('Servern och spelen är oförändrade sedan testerna sist gick igenom. Hoppar över dem.'); process.exit(0); }
const t0 = Date.now(), svar = await Promise.all(TEST.map((t) => new Promise((r) => spawn(process.execPath, [t], { cwd: ROT, stdio: 'inherit' }).on('exit', r))));
if (svar.some((k) => k !== 0)) { console.error('Testerna gick inte igenom.'); process.exit(1); }
if (kod() === fore) { fs.mkdirSync(path.dirname(KVITTO), { recursive: true }); fs.writeFileSync(KVITTO, fore); } // ändrades något under tiden gäller inte resultatet
console.log(`Testerna gick igenom på ${Math.round((Date.now() - t0) / 1000)} s.`);
