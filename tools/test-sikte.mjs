// Låtsaskameror riktas mot en låtsas-TV, i olika rum och med olika händer. Siktet ska hitta TV:n och peka rätt.   node tools/test-sikte.mjs
import { spawn } from 'child_process';
import { Sikte, RUTA, BYTE, streck } from '../public/js/sikte.js';
const RUM = {
  ljust: { vagg: 150, ram: 14, tv: 0.85, svart: 8, brus: 3 }, 'vit vägg, svag TV': { vagg: 215, ram: 18, tv: 0.62, svart: 20, brus: 3 }, kvall: { vagg: 45, ram: 5, tv: 1.25, svart: 14, brus: 6 }, 'mörkt, överexponerat': { vagg: 14, ram: 4, tv: 2.4, svart: 40, brus: 9, blom: 1.6 }, stokigt: { vagg: 130, ram: 14, tv: 0.8, svart: 8, brus: 4, prylar: 1 },
};
const namn = Object.keys(RUM);
if (!process.argv[2]) {
  const r = await Promise.all(namn.flatMap((_, i) => [[i, 0], [i, 1]]).map((i) => new Promise((k) => { let ut = ''; const c = spawn(process.execPath, [process.argv[1], ...i]); c.stdout.on('data', (d) => (ut += d)); c.stderr.on('data', (d) => (ut += d)); c.on('exit', (e) => k([e, ut])); }))); for (const [, u] of r) console.log(u.trimEnd()); const f = r.filter(([e]) => e).length; console.log(f ? `${f} rum med fel` : 'Siktet håller i alla rum.'); process.exit(f ? 1 : 0);
}
const R = Math.random, gauss = () => (R() + R() + R() + R() - 2) / 0.577, rum = RUM[namn[+process.argv[2]]]; let fails = 0; const ok = (v, s) => { console.log(`${v ? 'ok ' : 'FEL'} ${s}`); if (!v) fails++; };
const mal = Array.from({ length: 9 }, () => [320 + R() * 960, 230 + R() * 500, 50 + R() * 40]), prylar = Array.from({ length: 26 }, () => [-2400 + R() * 6400, -2000 + R() * 5000, 40 + R() * 260, 40 + R() * 260, 60 + R() * 195]);
// Ljuset i en punkt på väggen, i TV-bildens mått
function rita(x, y, fas = 0) {
  if (x >= 0 && y >= 0 && x <= 1600 && y <= 900) {
    for (const [i, cx, cy] of [[0, RUTA.c, RUTA.c], [1, 1600 - RUTA.c, RUTA.c], [2, 1600 - RUTA.c, 900 - RUTA.c], [3, RUTA.c, 900 - RUTA.c]]) { const dx = Math.abs(x - cx), dy = Math.abs(y - cy), [sa, sb] = streck(i + fas); if (dx < sa / 2 && dy < sb / 2) return rum.svart; if (dx < RUTA.s / 2 && dy < RUTA.s / 2) return 235 * rum.tv; if (dx < RUTA.k && dy < RUTA.k) return rum.svart; }
    for (const [a, b, r] of mal) { const d = Math.hypot(x - a, y - b); if (d < r) return (Math.floor(d / r * 3) % 2 ? 110 : 230) * rum.tv; } if (y < 90 && x > 450 && x < 1150) return 225 * rum.tv; return (y > 620 ? 95 : 70) * rum.tv + rum.svart * 0.5;
  }
  if (x > -45 && y > -45 && x < 1645 && y < 945) return rum.ram; if (rum.prylar) for (const [a, b, w, h, v] of prylar) if (x > a && y > b && x < a + w && y < b + h) return v; return rum.vagg * (0.8 + 0.2 * Math.sin(x / 900) * Math.cos(y / 700));
}
// Ritas en gång till en karta: kameran läser sedan bara av den
const K0 = new Float32Array(1700 * 1000), KB = new Float32Array(1700 * 1000), K2 = new Float32Array(1900 * 1500); for (let y = 0; y < 1000; y++) for (let x = 0; x < 1700; x++) { K0[y * 1700 + x] = rita(x - 49.5, y - 49.5); KB[y * 1700 + x] = rita(x - 49.5, y - 49.5, 1); } let K1 = K0; for (let y = 0; y < 1500; y++) for (let x = 0; x < 1900; x++) K2[y * 1900 + x] = rita(x * 4 - 3000, y * 4 - 2500);
const ljus = (x, y) => { if (x > -50 && y > -50 && x < 1650 && y < 950) return K1[((y + 50) | 0) * 1700 + ((x + 50) | 0)]; const a = ((x + 3000) / 4) | 0, b = ((y + 2500) / 4) | 0; return a < 0 || b < 0 || a >= 1900 || b >= 1500 ? rum.vagg : K2[b * 1900 + a]; };
const rot = (y, p, r) => { const cy = Math.cos(y), sy = Math.sin(y), cp = Math.cos(p), sp = Math.sin(p), cr = Math.cos(r), sr = Math.sin(r); return (v) => { let [a, b, c] = v; [a, b] = [a * cr - b * sr, a * sr + b * cr]; [b, c] = [b * cp - c * sp, b * sp + c * cp]; [a, c] = [a * cy + c * sy, -a * sy + c * cy]; return [a, b, c]; }; };
const BRUS = Float32Array.from({ length: 65536 }, gauss), SLH = Float32Array.from({ length: 65536 }, R); let bi = 0; const bg = () => BRUS[bi = (bi + 1) & 65535], br = () => SLH[bi = (bi + 1) & 65535]; // färdiga slumptal, annars tar bilderna för lång tid
const res = []; let tid = 0, bilder = 0;
const FALL = [[35, 3, 1920, 1080, 66, 0], [35, 2, 1920, 1080, 66, 30], [32, 4, 1920, 1080, 66, 20], [55, 2.5, 1920, 1080, 66, 30], [65, 2, 1920, 1080, 66, 15], [35, 3, 1280, 720, 66, 30], [50, 4, 1280, 720, 66, 0], [35, 3, 1080, 1920, 41, 30], [35, 3, 1080, 1920, 41, 10, 1], [55, 3, 720, 1280, 41, 20, 3]]; // tum, meter, bild, synfält, grader från sidan, kvartsvarv
for (const [tum, avst, W, H, fov, sida, varv = 0] of FALL.filter((_, i) => i % 2 === +process.argv[3])) {
  const b = tum * 0.0254 * 0.8716, u = b / 1600, f = W / 2 / Math.tan(fov / 2 / 57.3), a = sida / 57.3, oga = [Math.sin(a) * avst / u, -200, -Math.cos(a) * avst / u], fel = []; let last = 0, forst = 0, T = 1000, nr = 0;
  // Handen: siktar på olika punkter, darrar en tredjedels grad och svänger däremellan
  let P = [800, 450], N = P, bas = [0, 0], roll = gauss() * 6 - varv * 90; const riktning = (p) => { const x = p[0] - 800 - oga[0], y = p[1] - 450 - oga[1], z = -oga[2]; return [Math.atan2(x, z), Math.atan2(y, Math.hypot(x, z))]; };
  let nu = riktning(P), hast = [0, 0], vill = nu; const s = new Sikte((sx, sy, sw, sh, w, h) => {
    const g = new Uint8ClampedArray(w * h), n = 3, blom = rum.blom || 0, kx = sw / w / f, ky = sh / h / f; bi = (R() * 65536) | 0; // 20 ms slutartid i tre steg
    const gir = Array.from({ length: n }, (_, k) => { const m = rot(nu[0] - hast[0] * k / n * 0.02, nu[1] - hast[1] * k / n * 0.02, roll / 57.3); return [...m([1, 0, 0]), ...m([0, 1, 0]), ...m([0, 0, 1])]; }), ox = (sx - W / 2) / f, oy = (sy - H / 2) / f;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let v = 0; for (let k = 0; k < n; k++) { const m = gir[k], X = ox + (x + br() + (blom ? bg() * blom : 0)) * kx, Y = -oy - (y + br() + (blom ? bg() * blom : 0)) * ky, d2 = m[2] * X + m[5] * Y + m[8]; if (d2 <= 0) continue; const z = -oga[2] / d2; v += Math.min(330, ljus(oga[0] + (m[0] * X + m[3] * Y + m[6]) * z + 800, oga[1] - (m[1] * X + m[4] * Y + m[7]) * z + 450)); } g[y * w + x] = v / n + bg() * rum.brus; } return g; });
  let klar = 0, tb = -1, slap = 0; for (let i = -80; i < 100; i++) { // först håller man siktet mot TV:n tills strecken har bytt
    { const b = Math.floor(T / 1000 / BYTE); if (b !== tb) { tb = b; slap = R() * 90 + (R() < 0.1 ? 150 : 0); } K1 = Math.floor((T - slap) / 1000 / BYTE) % 2 ? KB : K0; } // TV:n släpar olika mycket, ibland rejält
     if (i >= 0 && i % 11 === 10) { N = [120 + R() * 1360, 130 + R() * 640]; vill = riktning(N); } const dt = 1 / 30; for (const k of [0, 1]) { const v = Math.max(-1, Math.min(1, (vill[k] - nu[k]) * 9)); hast[k] = v + gauss() * 0.035; nu[k] += hast[k] * dt; } bas = nu; T += 1000 / 30;
    const t0 = performance.now(), svar = s.step(W, H, T, varv), ms = performance.now() - t0; bilder++; void ms; const d = rot(nu[0], nu[1], 0)([0, 0, 1]), z = -oga[2] / d[2], sant = [oga[0] + d[0] * z + 800, oga[1] - d[1] * z + 450];
    if (process.env.SVANS && svar && Math.hypot(...hast) < 0.12 && Math.hypot(svar[0] - sant[0], svar[1] - sant[1]) > 40) console.log('svans', namn[+process.argv[2]], tum, avst, W, i, Math.round(T % 800), s.antal, svar.map(Math.round), sant.map(Math.round), roll.toFixed(0)); if (svar) klar ||= i + 81; if (i < 0) continue; // Hur många hörn ryms i kamerans bild? Är färre än tre med har siktet inte mycket att gå på, så de bilderna räknas inte
    const M = rot(nu[0], nu[1], roll / 57.3), ax = [M([1, 0, 0]), M([0, 1, 0]), M([0, 0, 1])], syns = [[0, 0], [1600, 0], [1600, 900], [0, 900]].filter(([X, Y]) => { const w = [X - 800 - oga[0], oga[1] + 450 - Y, -oga[2]], [p, q, z] = ax.map((a) => a[0] * w[0] + a[1] * w[1] + a[2] * w[2]); return Math.abs(p / z * f) < W / 2 && Math.abs(q / z * f) < H / 2; }).length;
    if (!klar) continue; /* starten har en egen gräns */ if (syns < 3) { if (svar && Math.hypot(...hast) < 0.12) fel.push(Math.hypot(svar[0] - sant[0], svar[1] - sant[1])); continue; } if (svar) { last++; forst ||= i + 1; if (Math.hypot(...hast) < 0.12) fel.push(Math.hypot(svar[0] - sant[0], svar[1] - sant[1])); } nr++;
  }
  fel.sort((x, y) => x - y); res.push({ n: `${tum}" ${avst} m ${W}×${H} ${sida}°${varv ? ' låst skärm' : ''}`, las: last / nr, forst, klar: klar ? klar / 30 : 9, m: fel[fel.length >> 1] ?? 999, h: fel[Math.floor(fel.length * 0.95)] ?? 999 });
}
{ // ren räknetid för en vanlig bild
  const g = new Uint8ClampedArray(520 * 330).map((_, i) => (i * 7919) % 97 < 9 ? 200 : 60); const { flackar, fyrkant } = await import('../public/js/sikte.js'); const t0 = performance.now(); for (let i = 0; i < 40; i++) fyrkant(flackar(g, 520, 330)); tid = (performance.now() - t0) / 40;
}
{ // utan TV i bild får siktet inte hitta på något
  // Tre sorters rum: fyrkanter, tavlor med ram, och likadana tavlor. Kravet är noll
  let lurad = 0, N = 0; const t0 = performance.now(); while (performance.now() - t0 < 12000 && N < 900) {
    N++; const K = new Float32Array(640 * 640).fill(rum.vagg), TS = 14 + R() * 30, sort = N % 3, fyll = (a, b, c, d, e) => { for (let y = Math.max(0, Math.ceil(b)); y < Math.min(640, b + d); y++) if (a < 640 && a + c > 0) K.fill(e, y * 640 + Math.max(0, Math.ceil(a)), y * 640 + Math.min(640, Math.ceil(a + c))); };
    for (let j = 0; j < 30; j++) { const a = R() * 640, b = R() * 640; if (!sort) { fyll(a, b, 8 + R() * 60, 8 + R() * 60, R() * 255); continue; } const z = sort === 1 ? 30 * (0.6 + R()) : TS; fyll(a, b, z, z, sort === 1 ? R() * 40 : 12); fyll(a + z * 0.22, b + z * 0.22, z * 0.56, z * 0.56, 200 + R() * 40); fyll(a + z * 0.4, b + z * 0.4, z * 0.2, z * 0.2, 15 + R() * 60); }
    let jx = 0, jy = 0; const kant = (v) => Math.min(639, Math.max(0, v | 0)), s = new Sikte((sx, sy, sw, sh, w, h) => { const g = new Uint8ClampedArray(w * h), kx = sw / w, ky = sh / h; bi = (R() * 65536) | 0; for (let y = 0; y < h; y++) { const Y = kant(sy + y * ky + jy) * 640; for (let x = 0; x < w; x++) g[y * w + x] = K[Y + kant(sx + x * kx + jx)] + bg() * rum.brus; } return g; });
    let h = 0; for (let i = 0; i < 60; i++) { jx = jx * 0.9 + (R() - 0.5) * 3; jy = jy * 0.9 + (R() - 0.5) * 3; if (s.step(640, 640, 1000 + i * 33)) h++; if (i === 6 && !s.q) break; } if (h) lurad++;
  } ok(!lurad && N > 50, `${namn[+process.argv[2]]}: ser en TV som inte finns i ${lurad} av ${N} rum fulla av fyrkanter och tavlor`);
}
// Handen sveper till ett nytt mål tre gånger i sekunden, så siktet hinner tappas korta stunder. Medelvärdet ska vara högt och ingen mobil får vara dålig
const haller = res.every((r) => r.las > 0.6) && res.reduce((a, r) => a + r.las, 0) / res.length > 0.85, las = Math.min(...res.map((r) => r.las)), m = Math.max(...res.map((r) => r.m)), h = Math.max(...res.map((r) => r.h)); if (process.env.ALLT) for (const r of res) console.log('   ', r.n.padEnd(36), `klar efter ${r.klar.toFixed(1)} s  låst ${(r.las * 100).toFixed(0)} %  första bild ${r.forst}  fel ${r.m.toFixed(0)}, 95 % under ${r.h.toFixed(0)}`);
ok(Math.max(...res.map((r) => r.klar)) < 3.5, `${namn[+process.argv[2]]}: siktet är igång efter högst ${Math.max(...res.map((r) => r.klar)).toFixed(1)} s`);
ok(haller && Math.max(...res.map((r) => r.forst)) <= 20 && m < 14 && h < 120, `${namn[+process.argv[2]]}: TV:n syns i minst ${(las * 100).toFixed(0)} % av bilderna, felet är högst ${m.toFixed(0)} (95 % under ${h.toFixed(0)}) av TV:ns 1600 enheters bredd, ${tid.toFixed(1)} ms per bild`);
process.exit(fails ? 1 : 0);
