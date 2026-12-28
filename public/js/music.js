// Fånig musik, helt gjord i webbläsaren. Varje låt är egenskriven: en melodi i åttondelar (halvtoner från C4),
// ett ackord per takt och ett komp. '.' är paus och '-' håller kvar tonen.
const hz = (s) => 261.63 * 2 ** (s / 12);
const env = (g, t, d, v, a = 0.012) => { g.setValueAtTime(0.0001, t); g.exponentialRampToValueAtTime(v, t + a); g.setValueAtTime(v, t + Math.max(a, d * 0.6)); g.exponentialRampToValueAtTime(0.0001, t + d); };
function osc(ac, type, f, t, d, to) { const o = ac.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); o.start(t); o.stop(t + d + 0.03); void to; return o; }
const filt = (ac, type, f, q) => { const b = ac.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; return b; };
const amp = (ac, bus) => { const g = ac.createGain(); g.connect(bus); return g; };
const wobble = (ac, p, t, d, rate, depth) => { const l = osc(ac, 'sine', rate, t, d), g = ac.createGain(); g.gain.value = depth; l.connect(g); g.connect(p); };

let nb = null; // en sekund brus som alla delar
function brus(ac, t, d) { if (!nb || nb.sampleRate !== ac.sampleRate) { nb = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const a = nb.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1; } const s = ac.createBufferSource(); s.buffer = nb; s.loop = true; s.start(t, Math.random() * 0.8); s.stop(t + d + 0.03); return s; }
const del = (ac, v, bus) => { const g = ac.createGain(); g.gain.value = v; g.connect(bus); return g; }; // en delton med egen styrka
const dor = (g, t, d, v) => { g.setValueAtTime(0.0001, t); g.exponentialRampToValueAtTime(v, t + 0.004); g.exponentialRampToValueAtTime(0.0001, t + d); }; // anslag som klingar av
const glid = (o, f, t, d) => o.frequency.exponentialRampToValueAtTime(f, t + d);

export const INST = {
  // Ljudkretsen i ett gammalt arkadspel: fyrkantsvåg som hoppar rakt till tonen
  blip(ac, bus, s, t, d) { const f = hz(s), g = amp(ac, bus), top = filt(ac, 'lowpass', 5200, 0.5); top.connect(g); for (const [k, v] of [[1, 0.15], [2, 0.04]]) osc(ac, 'square', f * k, t, d).connect(del(ac, v, top)); dor(g.gain, t, d, 1); },
  // Kazoo: två surrande röster som glider upp i tonen, genom ett litet plaströr
  kazoo(ac, bus, s, t, d) {
    const f = hz(s), g = amp(ac, bus), top = filt(ac, 'lowpass', 7000, 0.5), a = filt(ac, 'peaking', 1350, 1.1), low = filt(ac, 'highpass', 260, 0.6); a.gain.value = 9; low.connect(a); a.connect(top); top.connect(g);
    for (const [c, v] of [[-7, 0.13], [6, 0.13]]) { const o = osc(ac, 'sawtooth', f * 0.92, t, d); o.detune.value = c; glid(o, f, t, 0.05); wobble(ac, o.frequency, t, d, 27, f * 0.012); wobble(ac, o.frequency, t, d, 5.5, f * 0.006); o.connect(del(ac, v, low)); } env(g.gain, t, d, 1.45);
  },
  // Visselpipa: rund ton med lite luft i, som halkar till slutet
  whistle(ac, bus, s, t, d, prev) {
    const f = hz(s + 12), g = amp(ac, bus), b = filt(ac, 'bandpass', f, 6), fr = prev === undefined ? f : hz(prev + 12);
    for (const [k, v] of [[1, 0.24], [2, 0.03], [3, 0.012]]) { const o = osc(ac, 'sine', fr * k, t, d); glid(o, f * k, t, Math.min(0.07, d / 2)); wobble(ac, o.frequency, t, d, 6, f * k * 0.012); o.connect(del(ac, v, g)); } brus(ac, t, d).connect(b); b.connect(del(ac, 0.16, g)); env(g.gain, t, d, 1, 0.022);
  },
  // Gubbe som sjunger "bah" och "boh": två strupar och tre formanter
  voice(ac, bus, s, t, d, prev, n = 0) {
    const f = hz(s - 12), g = amp(ac, bus), mun = ac.createGain();
    for (const [c, v] of [[-6, 0.6], [7, 0.6]]) { const o = osc(ac, 'sawtooth', f * 1.06, t, d); o.detune.value = c; glid(o, f, t, 0.06); wobble(ac, o.frequency, t, d, 5.6, f * 0.013); o.connect(del(ac, v, mun)); }
    for (const [a, q, v] of n % 2 ? [[480, 5, 1], [850, 7, 0.75], [2500, 8, 0.22]] : [[760, 5, 1], [1180, 7, 0.8], [2650, 8, 0.28]]) { const b = filt(ac, 'bandpass', a * 0.5, q); b.frequency.setValueAtTime(a * 0.5, t); b.frequency.exponentialRampToValueAtTime(a, t + 0.05); mun.connect(b); b.connect(del(ac, v, g)); } const w = filt(ac, 'lowpass', 300, 0.5); mun.connect(w); w.connect(del(ac, 0.1, g)); env(g.gain, t, d, 1.6);
  },
  // Stel gummisnodd med ett litet knäpp i början
  boing(ac, bus, s, t, d) {
    const f = hz(s), g = amp(ac, bus); for (const [k, v] of [[1, 0.34], [2.01, 0.07]]) { const o = osc(ac, 'triangle', f * 1.5 * k, t, d); glid(o, f * k, t, 0.04); wobble(ac, o.frequency, t, d, 15, f * k * 0.045); o.connect(del(ac, v, g)); } env(g.gain, t, d, 1, 0.005);
    const k = amp(ac, bus), b = filt(ac, 'bandpass', f * 4, 2); brus(ac, t, 0.03).connect(b); b.connect(k); dor(k.gain, t, 0.03, 0.2);
  },
  // Tuba: blåset öppnar tonen och en mjuk underton bär upp den
  tuba(ac, bus, s, t, d) {
    const f = hz(s - 24), g = amp(ac, bus), b = filt(ac, 'lowpass', 240, 1.6), o = osc(ac, 'sawtooth', f * 1.1, t, d), u = osc(ac, 'sine', f * 1.1, t, d), h = osc(ac, 'triangle', f * 2.2, t, d);
    b.frequency.setValueAtTime(240, t); b.frequency.exponentialRampToValueAtTime(950, t + 0.045); b.frequency.exponentialRampToValueAtTime(420, t + d); glid(o, f, t, 0.045); glid(u, f, t, 0.045); glid(h, f * 2, t, 0.045); o.connect(del(ac, 0.38, b)); b.connect(g); u.connect(del(ac, 0.07, g)); h.connect(del(ac, 0.12, g)); env(g.gain, t, d, 1, 0.014);
  },
  // Pruttbas: låg ton som fladdrar
  prutt(ac, bus, s, t, d) { const f = hz(s - 24), g = amp(ac, bus), k = amp(ac, g), b = filt(ac, 'lowpass', 900, 4), o = osc(ac, 'sawtooth', f * 1.25, t, d), u = osc(ac, 'sine', f * 1.25, t, d); k.gain.value = 0.5; glid(o, f * 0.8, t, d); glid(u, f * 0.8, t, d); wobble(ac, k.gain, t, d, 31, 0.5); o.connect(b); b.connect(k); u.connect(del(ac, 0.12, g)); env(g.gain, t, d, 0.7); },
  // "Pah": ett litet dragspel som knäpper till
  pah(ac, bus, c, t) { const g = amp(ac, bus), b = filt(ac, 'lowpass', 3400, 0.8); b.frequency.setValueAtTime(3400, t); b.frequency.exponentialRampToValueAtTime(900, t + 0.15); b.connect(g); for (const x of c) for (const [k, v] of [[-5, 0.05], [6, 0.05]]) { const o = osc(ac, 'sawtooth', hz(x), t, 0.17); o.detune.value = k; o.connect(del(ac, v, b)); } dor(g.gain, t, 0.17, 1); },
  // Trummor: hatt, klapp, koskälla och en mjuk duns under basen
  h(ac, bus, _, t) { const g = amp(ac, bus), b = filt(ac, 'highpass', 7200, 0.8); brus(ac, t, 0.05).connect(b); b.connect(g); dor(g.gain, t, 0.05, 0.36); },
  k(ac, bus, _, t) { const b = filt(ac, 'bandpass', 1700, 0.8); for (const [at, l, v] of [[0, 0.02, 0.3], [0.012, 0.13, 0.42]]) { const g = amp(ac, bus); b.connect(g); g.gain.setValueAtTime(0, t); dor(g.gain, t + at, l, v); } brus(ac, t, 0.15).connect(b); const o = osc(ac, 'triangle', 235, t, 0.09), g = amp(ac, bus); glid(o, 160, t, 0.08); o.connect(g); dor(g.gain, t, 0.09, 0.22); },
  c(ac, bus, _, t) { const g = amp(ac, bus), b = filt(ac, 'bandpass', 900, 1.6); for (const [f, v] of [[562, 1], [845, 0.8], [1690, 0.25]]) osc(ac, 'square', f, t, 0.2).connect(del(ac, v, b)); b.connect(g); dor(g.gain, t, 0.2, 0.24); },
  duns(ac, bus, _, t) { const g = amp(ac, bus), o = osc(ac, 'sine', 125, t, 0.14); glid(o, 48, t, 0.07); o.connect(g); dor(g.gain, t, 0.14, 0.2); },
};

// Mixerbordet: solo i mitten, komp åt vänster och trummor åt höger, och allt utom basen får lite rum omkring sig.
const RUM = 0.5; // sekunder
export function desk(ac, dest) {
  const rum = ac.createConvolver(), n = Math.floor(ac.sampleRate * RUM), ir = ac.createBuffer(2, n, ac.sampleRate);
  for (let c = 0; c < 2; c++) { const a = ir.getChannelData(c); let y = 0; for (let i = 0; i < n; i++) { const q = i / n; y += ((Math.random() * 2 - 1) - y) * (0.6 - 0.45 * q); a[i] = i < ac.sampleRate * 0.008 ? 0 : y * (1 - q) ** 3; } } // diskanten dör först, som i ett riktigt rum
  rum.buffer = ir; rum.connect(del(ac, 0.9, dest)); return { ac, dest, rum };
}
const PLATS = { solo: [0, 0.2], bas: [0, 0], komp: [-0.35, 0.22], slag: [0.3, 0.1] }; // [vänster–höger, rum]
// Varje låt får egna reglage, så att en låt som byts ut kan tonas bort utan att sista tonerna blandas med nästa.
export function strip(d) {
  const { ac } = d, ut = amp(ac, d.dest), sk = amp(ac, d.rum), b = { ut, sk }; for (const k in PLATS) { const [x, r] = PLATS[k], g = (b[k] = ac.createGain()); if (x && ac.createStereoPanner) { const p = ac.createStereoPanner(); p.pan.value = x; g.connect(p); p.connect(ut); } else g.connect(ut); if (r) g.connect(del(ac, r, sk)); }
  b.stop = () => { for (const g of [ut, sk]) g.gain.setTargetAtTime(0, ac.currentTime, 0.02); setTimeout(() => { ut.disconnect(); sk.disconnect(); }, 250); }; return b;
}

// Tonerna räknas ut en gång i förväg och spelas sedan som färdiga inspelningar. Det låter likadant, men kostar nästan ingenting.
// Tills en ton är klar (eller om webbläsaren inte kan) spelas den direkt.
const bank = new Map(); // låt|längd → Map(ton → AudioBuffer)
const OFF = globalThis.OfflineAudioContext || globalThis.webkitOfflineAudioContext, SVANS = 0.03;
const spela = (ac, bus, [i, s, d, prev, n], t) => INST[i](ac, bus, s, t, d, prev, n);
const namn = ([i, s, d, prev, n]) => `${i}|${s}|${d.toFixed(3)}|${prev ?? ''}|${i === 'voice' ? n % 2 : 0}`;
const langd = ([i, , d]) => ({ pah: 0.17, h: 0.05, k: 0.15, c: 0.2, duns: 0.14 })[i] || d;
export async function prepare(ac, s, len) {
  const id = `${s.bpm}|${len.toFixed(4)}`; if (!OFF || bank.has(id)) return; const m = new Map(); bank.set(id, m); if (bank.size > 3) bank.delete(bank.keys().next().value);
  const alla = new Map(); for (let n = 0; n < s.notes.length * s.lead.length; n++) for (const [, x] of parts(s, n, len)) alla.set(namn(x), x);
  const kvar = [...alla]; try { while (kvar.length && bank.get(id) === m) { // några i taget, så att bilden inte hackar
    const del8 = kvar.splice(0, 6), sek = del8.reduce((a, [, x]) => Math.max(a, langd(x)), 0) + SVANS, oc = new OFF(del8.length, Math.ceil(sek * ac.sampleRate), ac.sampleRate), mg = oc.createChannelMerger(del8.length); mg.connect(oc.destination); oc.destination.channelInterpretation = 'discrete';
    del8.forEach(([, x], i) => { const g = oc.createGain(); g.channelCount = 1; g.channelCountMode = 'explicit'; g.connect(mg, 0, i); spela(oc, g, x, 0); });
    const r = await new Promise((ok, fel) => { oc.oncomplete = (e) => ok(e.renderedBuffer); oc.startRendering()?.catch?.(fel); });
    del8.forEach(([k, x], i) => { const l = Math.ceil((langd(x) + SVANS) * ac.sampleRate), b = ac.createBuffer(1, l, ac.sampleRate); b.getChannelData(0).set(r.getChannelData(i).subarray(0, l)); m.set(k, b); }); await new Promise((ok) => setTimeout(ok, 30));
  } } catch {}
}

const M = [0, 4, 7], m = [0, 3, 7], D7 = [0, 4, 10], ch = (r, k = M) => k.map((x) => x + r);
// komp: t = bas på grundtonen, T = bas på kvinten, p = prutt, o = ackord ("pah"), c = koskälla, h = hatt, k = klapp
export const SONGS = {
  retro: { bpm: 138, lead: ['blip', 'blip'], comp: 't.t.t.tt', perc: 'k.h.k.hh', ch: [ch(-3, m), ch(-3, m), ch(-7), ch(-7), ch(0), ch(0), ch(-5), ch(-5), ch(-3, m), ch(-3, m), ch(-7), ch(-7), ch(2, m), ch(2, m), ch(-8, D7), ch(-3, m)],
    mel: '9 . 12 . 16 . 12 . | 9 . 16 14 12 . . . | 5 . 9 . 12 . 9 . | 5 . 12 11 9 . . . | 7 . 12 . 16 . 12 . | 19 . 16 . 12 . . . | 7 . 11 . 14 . 11 . | 14 12 11 9 7 . . . | 9 9 . 9 12 . 16 . | 17 16 14 12 9 . . . | 9 9 . 9 12 . 17 . | 16 14 12 11 9 . . . | 14 . 9 . 17 . 14 . | 12 . 9 . 5 . . . | 8 . 11 . 14 . 16 . | 9 . . 9 9 . . .' },
  lobby: { bpm: 122, lead: ['kazoo', 'voice'], comp: 'to.oTo.o', perc: 'h.k.h.kc', ch: [ch(0), ch(0), ch(-5, D7), ch(-5, D7), ch(-5, D7), ch(-5, D7), ch(0), ch(0), ch(5), ch(5), ch(0), ch(0), ch(2, D7), ch(-5, D7), ch(0), ch(0)],
    mel: '4 . 7 . 12 . 7 . | 9 7 4 7 4 . . . | 5 . 7 . 11 . 7 . | 9 7 5 7 2 . . . | 2 2 5 5 7 . 11 . | 14 - 11 . 7 . . . | 12 . 7 . 4 5 6 7 | 0 . 12 . . . . . | 9 - 5 . 9 . 12 . | 14 12 9 5 9 . . . | 7 - 4 . 7 . 12 . | 13 12 7 4 7 . . . | 6 . 9 . 12 . 9 . | 11 9 7 5 2 . 1 . | 0 4 7 4 12 . 11 . | 12 . . 0 0 . . .' },
  fart: { bpm: 164, lead: ['whistle', 'kazoo'], comp: 'tooTootT', perc: 'hhkhhhkc', ch: [ch(-3, m), ch(-3, m), ch(-4), ch(-5, D7), ch(-3, m), ch(-3, m), ch(-1, D7), ch(-8, D7), ch(0), ch(-5), ch(-3, m), ch(-8, D7), ch(0), ch(-5), ch(-8, D7), ch(-3, m)],
    mel: '9 9 . 12 9 . 4 . | 9 10 11 12 9 . . . | 8 8 . 12 8 . 3 . | 7 8 9 11 7 . . . | 9 9 . 12 16 . 12 . | 9 8 7 6 4 . . . | 3 . 6 . 9 . 11 . | 12 11 9 8 4 . . . | 16 - 12 . 7 . 12 . | 14 - 11 . 7 . . . | 12 - 9 . 4 . 9 . | 11 - 8 . 4 . . . | 16 16 . 15 16 . 12 . | 14 14 . 13 14 . 11 . | 12 11 12 11 8 . 4 . | 9 . . 9 9 . . .' },
  bana: { bpm: 144, lead: ['boing', 'whistle'], comp: 't.oop.oo', perc: 'c.k.chk.', ch: [ch(-5), ch(-5), ch(0), ch(-5), ch(-5), ch(-5), ch(2, D7), ch(2, D7), ch(0), ch(0), ch(-5), ch(-5), ch(2, D7), ch(0), ch(-5), ch(-5)],
    mel: '7 9 11 . 14 . 11 . | 7 9 11 9 7 . . . | 4 7 9 . 12 . 9 . | 11 9 7 4 2 . . . | 7 9 11 . 14 . 16 . | 14 11 9 11 7 . . . | 6 . 6 7 9 . 12 . | 9 - - . 2 . . . | 16 - 12 . 12 . 7 . | 9 10 9 7 4 . . . | 14 - 11 . 11 . 7 . | 9 10 11 9 7 . . . | 14 12 9 6 2 . 6 . | 12 9 7 4 0 . 4 . | 7 . 2 . 10 11 14 11 | 7 . . 7 7 . . .' },
  arena: { bpm: 136, lead: ['voice', 'kazoo'], comp: 'p.o.t.oo', perc: 'k.hhk.hc', ch: [ch(2, m), ch(2, m), ch(-3, D7), ch(2, m), ch(-5, m), ch(2, m), ch(-3, D7), ch(-3, D7), ch(5), ch(0), ch(-2), ch(-3, D7), ch(2, m), ch(-5, m), ch(-3, D7), ch(2, m)],
    mel: '14 . 9 . 5 . 9 . | 14 13 14 16 17 . . . | 16 . 13 . 9 . 13 . | 14 . 9 . 2 . . . | 10 . 10 9 7 . 10 . | 9 . 9 8 9 . 5 . | 4 5 7 8 9 . 13 . | 16 - 15 - 9 . . . | 17 . 12 . 9 . 12 . | 16 . 12 . 7 . . . | 14 . 10 . 5 . 10 . | 13 . 9 . 4 . . . | 14 . 14 . 17 . 14 . | 10 . 10 . 14 . 10 . | 9 10 9 8 7 5 4 1 | 2 . . 14 2 . . .' },
  tank: { bpm: 106, lead: ['whistle', 'boing'], comp: 't...T..o', perc: 'h..h..hc', ch: [ch(-3, m), ch(-3, m), ch(-7), ch(-8, D7), ch(-3, m), ch(-10, m), ch(-8, D7), ch(-3, m)],
    mel: '4 . . 3 4 . 9 . | . . 8 9 12 . . . | 5 . . 4 5 . 9 . | 8 - - . . . 4 . | 9 . 10 . 11 . 12 . | 14 . . 13 14 . 5 . | 4 . 8 . 11 10 9 8 | 9 . . . -3 . . .' },
  seger: { bpm: 128, lead: ['kazoo', 'voice'], comp: 'toToToTo', perc: 'k.khk.kc', ch: [ch(0), ch(5), ch(-5), ch(0), ch(-3, m), ch(5), ch(-5, D7), ch(0)],
    mel: '7 7 7 12 - - 7 . | 9 9 9 17 - - 12 . | 14 . 11 . 7 . 11 . | 16 - 15 - 16 . . . | 12 12 12 16 - - 9 . | 17 - 14 . 9 . 12 . | 11 . 14 . 17 . 16 14 | 12 . 7 . 0 . 12 .' },
};
for (const s of Object.values(SONGS)) s.notes = s.mel.split('|').flatMap((b) => b.trim().split(/\s+/));

// Allt som låter på åttondel nummer n: [reglage, [instrument, ton, längd, förra tonen, n]]. Varannan gång byts soloinstrumentet.
function parts(s, n, len) {
  const L = s.notes.length, i = n % L, b = i % 8, c = s.ch[Math.floor(i / 8)], turn = Math.floor(n / L), q = s.comp[b], e = len * 0.85, ut = [];
  if (q === 't') ut.push(['bas', ['tuba', c[0], e]]); if (q === 'T') ut.push(['bas', ['tuba', c[0] + 7 - (c[0] > 0 ? 12 : 0), e]]); if (q === 'p') ut.push(['bas', ['prutt', c[0], len * 1.3]]); if (q === 't' || q === 'p') ut.push(['bas', ['duns', 0, 0]]);
  if (q === 'o') ut.push(['komp', ['pah', c, 0]]); const p = s.perc[b]; if (p === 'h' || p === 'k' || (p === 'c' && (turn % 2 || i % 16 > 7))) ut.push(['slag', [p, 0, 0]]);
  const x = s.notes[i]; if (x !== '.' && x !== '-') { let k = 1; while (s.notes[i + k] === '-') k++; const lead = s.lead[turn % s.lead.length], pr = lead === 'whistle' ? +s.notes[i - 1] : NaN; ut.push(['solo', [lead, +x, len * (k - 0.12), isNaN(pr) ? undefined : +x + Math.max(-4, Math.min(4, pr - x)), n]]); }
  return ut;
}
// Spelar åttondel nummer n i låten. o = { key: transponering, len: åttondelens längd, full: längden tonerna är uträknade för }.
export function step(ac, b, s, n, t, { key = 0, len, full = len }) {
  const m = bank.get(`${s.bpm}|${full.toFixed(4)}`), kort = len / full, rate = 2 ** (key / 12);
  for (const [k, x] of parts(s, n, full)) {
    const buf = m?.get(namn(x)), slag = k === 'slag' || x[0] === 'duns';
    if (!buf) { const y = [...x]; if (!slag) y[1] = Array.isArray(x[1]) ? x[1].map((v) => v + key) : x[1] + key; if (y[3] !== undefined) y[3] += key; y[2] *= kort; spela(ac, b[k], y, t); continue; }
    const q = ac.createBufferSource(); q.buffer = buf; q.playbackRate.value = slag ? 1 : rate;
    if (kort < 0.99 && x[2]) { const g = amp(ac, b[k]), d = x[2] * kort; g.gain.setValueAtTime(1, t); g.gain.setValueAtTime(1, t + d * 0.75); g.gain.linearRampToValueAtTime(0, t + d); q.connect(g); q.start(t); q.stop(t + d + 0.01); } else { q.connect(b[k]); q.start(t); }
  }
}
