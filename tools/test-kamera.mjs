// Kameraspelens räkning: färger i olika ljus, och om kameran är täckt i olika rum. Plus att spelen stängs av när de inte går att spela.   node tools/test-kamera.mjs
import { kam, ordna, sort, andelar, andel, NOG, Skugga, KOD } from '../public/js/kamera.js';
let fel = 0; const ok = (v, t) => { console.log(v ? 'ok ' : 'FEL', t); if (!v) fel++; }, N = ['röd', 'gul', 'grön', 'blå', 'rosa'], bruset = () => (Math.random() + Math.random() + Math.random() - 1.5) * 1.2;
// En yta med färgen [r,g,b] i ett visst ljus (styrka, färgton) med brus och skuggning, 20×20 punkter
const yta = (c, styrka, ton, brus = 9) => { const d = new Uint8ClampedArray(1600); for (let i = 0; i < 400; i++) { const s = styrka * (0.82 + 0.36 * ((i % 20) / 20)); for (let k = 0; k < 3; k++) d[i * 4 + k] = c[k] * s * ton[k] + bruset() * brus; d[i * 4 + 3] = 255; } return d; };
const LJUS = [['dagsljus', [1, 1, 1]], ['varm lampa', [1.06, 0.98, 0.82]], ['kall lampa', [0.95, 1, 1.07]]];
const SAK = { röd: [['ketchup', [178, 24, 28]], ['strumpa', [200, 30, 45]], ['bok', [160, 28, 30]], ['tomat', [214, 48, 34]]], gul: [['citron', [240, 208, 40]], ['kudde', [226, 184, 44]], ['post-it', [250, 230, 90]], ['banan', [235, 200, 60]]], grön: [['krukväxt', [70, 120, 48]], ['flaska', [30, 110, 60]], ['tröja', [52, 150, 90]], ['äpple', [128, 180, 56]]], blå: [['jeans', [62, 88, 138]], ['handduk', [36, 90, 190]], ['pärm', [28, 60, 150]], ['ljusblå mugg', [90, 160, 220]]], rosa: [['leksak', [232, 88, 160]], ['lila tröja', [120, 60, 160]], ['blomma', [214, 110, 190]], ['ljusrosa', [240, 150, 190]]] };
const INTE = [['ljus hud', [224, 178, 152]], ['hud', [198, 140, 108]], ['mörk hud', [110, 72, 54]], ['träbord', [170, 124, 80]], ['parkett', [196, 154, 104]], ['vit vägg', [226, 224, 218]], ['beige soffa', [206, 190, 164]], ['grå matta', [128, 128, 130]], ['svart tv', [18, 18, 20]], ['kartong', [180, 142, 100]]];
let miss = [], falsk = [], n = 0; for (const [ln, ton] of LJUS) for (const st of [0.55, 0.8, 1.02]) {
  for (const f in SAK) for (const [namn, c] of SAK[f]) { n++; const a = andelar(yta(c, st, ton)), i = N.indexOf(f); if (a[i] < 0.55) miss.push(`${namn} (${ln}, ${st}): ${a.map((x) => x.toFixed(1))}`); a.forEach((x, k) => { if (k !== i && x > 0.55) falsk.push(`${namn} blev ${N[k]} (${ln}, ${st})`); }); }
  for (const [namn, c] of INTE) { const a = andelar(yta(c, st, ton)); a.forEach((x, k) => { if (x > 0.55) falsk.push(`${namn} blev ${N[k]} (${ln}, ${st})`); }); }
}
ok(miss.length <= n * 0.08, `färger: ${n - miss.length} av ${n} saker känns igen${miss.length ? '. Missar: ' + miss.join('; ') : ''}`); ok(!falsk.length, `ingen hud, vägg eller möbel räknas som en färg${falsk.length ? ': ' + falsk.join('; ') : ''}`);
// Färgjakten är snäll: samma saker ska duga även när de är bleka, mörka eller bara fyller en del av ringen, men hud, möbler och helt andra färger får aldrig duga
{
  const GRANNE = { röd: ['rosa'], gul: ['grön'], grön: ['gul', 'blå'], blå: ['grön', 'rosa'], rosa: ['röd', 'blå'] }, EXTRA = { röd: [['vinröd', [120, 30, 40]], ['orangeröd', [226, 84, 30]]], gul: [['blekgul', [236, 216, 120]], ['senap', [200, 150, 34]]], grön: [['mossa', [84, 96, 56]], ['mint', [150, 210, 175]], ['turkos', [40, 170, 165]]], blå: [['urtvättade jeans', [110, 134, 168]], ['marin', [30, 42, 84]], ['turkos', [40, 165, 175]]], rosa: [['blekrosa', [236, 180, 205]], ['lavendel', [170, 150, 210]], ['aubergine', [84, 40, 88]]] };
  const miss = [], falsk = [], delvis = (d) => { for (let i = 0; i < 400; i++) if (i % 20 >= 9) for (let k = 0; k < 3; k++) d[i * 4 + k] = 205 + bruset() * 9; return d; }; let n = 0;
  for (const [ln, ton] of LJUS) for (const st of [0.55, 0.8, 1.02]) {
    for (const f in SAK) for (const [namn, c] of [...SAK[f], ...EXTRA[f]]) { n++; const i = N.indexOf(f); if (andel(delvis(yta(c, st, ton)), i) <= NOG) miss.push(`${namn} (${ln}, ${st})`); N.forEach((g, k) => { if (k !== i && !GRANNE[f].includes(g) && andel(yta(c, st, ton), k) > NOG) falsk.push(`${namn} dög som ${g} (${ln}, ${st})`); }); }
    for (const [namn, c] of INTE) N.forEach((g, k) => { const a = andel(yta(c, st, ton), k); if (a > NOG * 0.7) falsk.push(`${namn} dög som ${g} ${a.toFixed(2)} (${ln}, ${st})`); });
  }
  ok(miss.length <= n * 0.05, `snäll bedömning: ${n - miss.length} av ${n} saker duger när de fyller knappt halva ringen${miss.length ? '. Missar: ' + miss.join('; ') : ''}`); ok(!falsk.length, `snäll bedömning: hud, möbler och andra färger duger inte${falsk.length ? ': ' + falsk.join('; ') : ''}`);
}
// Täckt kamera: rummets ljus, vad handen släpper igenom, och kameror som vrider upp ljuset när det blir mörkt
let missT = 0, falskT = 0, tid = []; const daligt = []; for (const rum of [35, 60, 110, 170]) for (const hand of ['tät', 'glipa', 'uppvriden']) for (const hz of [30, 15]) for (let k = 0; k < 6; k++) {
  const log = []; let t = 1000; const s = new Skugga((on, e) => log.push([on, t - e, t])), dt = 1000 / hz, bild = (m, d) => { t += dt * (0.8 + Math.random() * 0.4); s.step(t, Math.max(1, m + bruset() * 2), Math.max(1, d + bruset() * 2)); }, kor = (ms, f) => { const t0 = t; while (t - t0 < ms) f((t - t0) / ms); };
  kor(3000, (q) => bild(rum * (1 + 0.2 * Math.sin(q * 12)), rum * 0.3 * (1 + 0.3 * Math.sin(q * 9)))); if (log.length) { falskT++; daligt.push(`fritt i ${rum}`); }
  const [tm, td] = hand === 'tät' ? [3, 1.5] : hand === 'glipa' ? [rum * 0.26, rum * 0.12] : [rum * 0.6, 2.5]; const a = t; kor(2000, () => bild(tm, td)); const n1 = log.length; if (n1 !== 1 || !log[0][0]) { missT++; daligt.push(`täckt ${hand} i ${rum}: ${n1}`); continue; } tid.push(log[0][2] - a); const b = t; kor(1500, () => bild(rum, rum * 0.3)); if (log.length !== 2 || log[1][0]) { missT++; daligt.push(`avtäckt ${hand} i ${rum}`); } else tid.push(log[1][2] - b);
}
tid.sort((a, b) => a - b); ok(!missT && !falskT, `täckt kamera: 144 försök, ${missT} missar, ${falskT} falska ${daligt.slice(0, 6).join('; ')}`); ok(tid.at(-1) < 230, `märks efter ${Math.round(tid[tid.length >> 1])} ms i mitten, som mest ${Math.round(tid.at(-1))}`);
{ let t = 0; const s = new Skugga(() => {}); for (let i = 0; i < 60; i++) s.step((t += 33), 14, 5); ok(s.mork, 'för mörkt rum: det sägs till och knappen erbjuds'); }
ok(['http', 'dator', 'saknas', 'nekad', 'svag', 'fel'].every((k) => KOD[k]), 'alla orsaker har en förklaring');
// Flera kameror på baksidan: huvudkameran ska väljas, aldrig vidvinkeln när det finns något bättre
const cam = (...l) => l.map((label, i) => ({ kind: 'videoinput', deviceId: 'd' + i, label }));
for (const [vad, l, forst, vill, visa] of [
  ['iPhone Pro', ['Front Camera', 'Back Ultra Wide Camera', 'Back Triple Camera', 'Back Dual Wide Camera', 'Back Camera', 'Back Telephoto Camera'], 'd1', 'Back Camera', 'Vanlig,Zoom,Vidvinkel'],
  ['iPhone på svenska', ['Främre kamera', 'Ultravidvinkelkamera på baksidan', 'Kamera på baksidan', 'Telekamera på baksidan'], 'd1', 'Kamera på baksidan', 'Vanlig,Zoom,Vidvinkel'],
  ['Android', ['camera2 3, facing back', 'camera2 2, facing back', 'camera2 1, facing front', 'camera2 0, facing back'], 'd0', 'camera2 0, facing back', 'Kamera 1,Kamera 2,Kamera 3'],
  ['en kamera', ['camera2 1, facing front', 'camera2 0, facing back'], 'd1', 'camera2 0, facing back', 'Vanlig'], ['okänt språk', ['Xyz', 'Qwe'], 'd1', 'Qwe', 'Vanlig'], ['bara zoom och vidvinkel', ['Back Ultra Wide Camera', 'Back Telephoto Camera'], 'd0', 'Back Telephoto Camera', 'Zoom,Vidvinkel'],
]) { const r = ordna(cam(...l), forst); ok(r[0]?.namn === vill && r.map((d) => d.visa).join() === visa, `${vad}: ${r[0]?.namn} av ${r.map((d) => d.visa).join(', ')}`); }
// Hela vägen med låtsaskameror: första gången, sparat val, byte, en kamera som inte startar och en som är för dålig
{
  const L = cam('Back Ultra Wide Camera', 'Back Camera', 'Back Telephoto Camera', 'Front Camera'), logg = []; let tillat = false, trasig = '', svag = '', sparat = null, oppna = 0; globalThis.localStorage = { getItem: () => sparat, setItem: (k, v) => { sparat = v; } };
  Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { maxTouchPoints: 5, mediaDevices: { enumerateDevices: async () => L.map((d) => tillat ? d : { ...d, deviceId: '', label: '' }), getUserMedia: async ({ video: v }) => {
    const id = v.deviceId?.exact || 'd0'; logg.push(id); if (id === trasig) throw Object.assign(new Error('x'), { name: 'NotReadableError' }); if (oppna) throw new Error('två kameror samtidigt'); tillat = true; oppna++; let pa = true; const t = { stop() { if (pa) { pa = false; oppna--; } }, getSettings: () => ({ deviceId: id, facingMode: 'environment' }), getCapabilities: () => ({}) }; return { id, getTracks: () => [t], getVideoTracks: () => [t] }; } } } });
  kam.video = { setAttribute() {}, play: async () => {}, get videoWidth() { return !this.srcObject ? 0 : this.srcObject.id === svag ? 640 : 1920; }, videoHeight: 480, currentTime: 0, requestVideoFrameCallback() {} }; const koder = []; kam.onkod = (k) => koder.push(k);
  ok(await kam.start() && kam.id === 'd1' && logg.join() === 'd0,d1', 'webbläsaren gav vidvinkeln: spelet byter till huvudkameran'); kam.stop(); logg.length = 0; await kam.start(); ok(logg.join() === 'd1', 'nästa gång öppnas huvudkameran direkt');
  await kam.byt(); ok(kam.id === 'd2' && kam.brant > 2, 'Byt kamera: zoomkameran'); kam.stop(); await kam.start(); ok(kam.id === 'd2', 'valet är sparat'); await kam.byt('d1'); ok(kam.id === 'd1', 'välja en viss kamera');
  svag = 'd2'; await kam.byt(); ok(kam.id === 'd0' && kam.kod === 'ok' && !koder.includes('svag'), 'en för dålig kamera hoppas över, och ingen i rummet märker det'); kam.trasiga.clear(); await kam.byt('d1'); trasig = 'd0'; svag = ''; await kam.rakna(kam.id); await kam.byt('d0'); ok(kam.id === 'd1' && kam.spelar && kam.strom, 'en kamera som inte startar: tillbaka till den gamla'); kam.stop(); ok(!oppna, 'alla kameror är avstängda');
}
process.exit(fel ? 1 : 0);
