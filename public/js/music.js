// Fånig musik, helt gjord i webbläsaren. Varje låt är egenskriven: en melodi i åttondelar (halvtoner från C4),
// ett ackord per takt och ett komp. '.' är paus och '-' håller kvar tonen.
const hz = (s) => 261.63 * 2 ** (s / 12);
const env = (g, t, d, v, a = 0.012) => { g.setValueAtTime(0.0001, t); g.exponentialRampToValueAtTime(v, t + a); g.setValueAtTime(v, t + Math.max(a, d * 0.6)); g.exponentialRampToValueAtTime(0.0001, t + d); };
function osc(ac, type, f, t, d, to) { const o = ac.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); o.start(t); o.stop(t + d + 0.03); void to; return o; }
const filt = (ac, type, f, q) => { const b = ac.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; return b; };
const amp = (ac, bus) => { const g = ac.createGain(); g.connect(bus); return g; };
const wobble = (ac, p, t, d, rate, depth) => { const l = osc(ac, 'sine', rate, t, d), g = ac.createGain(); g.gain.value = depth; l.connect(g); g.connect(p); };

export const INST = {
  // Kazoo: surrig, lite sur och glider upp i tonen
  kazoo(ac, bus, s, t, d) { const f = hz(s), g = amp(ac, bus), b = filt(ac, 'bandpass', 1500, 0.9), o = osc(ac, 'sawtooth', f * 0.92, t, d); o.frequency.exponentialRampToValueAtTime(f, t + 0.05); wobble(ac, o.frequency, t, d, 27, f * 0.02); o.connect(b); b.connect(g); env(g.gain, t, d, 0.72); },
  // Visselpipa som svajar och halkar till slutet
  whistle(ac, bus, s, t, d, prev) { const f = hz(s + 12), g = amp(ac, bus), o = osc(ac, 'sine', prev === undefined ? f : hz(prev + 12), t, d); o.frequency.exponentialRampToValueAtTime(f, t + Math.min(0.07, d / 2)); wobble(ac, o.frequency, t, d, 7, f * 0.018); o.connect(g); env(g.gain, t, d, 0.24, 0.02); },
  // Gubbe som sjunger "bah" och "boh"
  voice(ac, bus, s, t, d, prev, n = 0) { const f = hz(s - 12), g = amp(ac, bus), o = osc(ac, 'sawtooth', f * 1.06, t, d); o.frequency.exponentialRampToValueAtTime(f, t + 0.06); wobble(ac, o.frequency, t, d, 6, f * 0.015); for (const [a, q, v] of n % 2 ? [[480, 7, 1], [850, 8, 0.7]] : [[760, 7, 1], [1180, 8, 0.8]]) { const b = filt(ac, 'bandpass', a * 0.5, q), k = ac.createGain(); b.frequency.setValueAtTime(a * 0.5, t); b.frequency.exponentialRampToValueAtTime(a, t + 0.05); k.gain.value = v; o.connect(b); b.connect(k); k.connect(g); } env(g.gain, t, d, 1.5); },
  // Stel gummisnodd
  boing(ac, bus, s, t, d) { const f = hz(s), g = amp(ac, bus), o = osc(ac, 'triangle', f * 1.5, t, d); o.frequency.exponentialRampToValueAtTime(f, t + 0.04); wobble(ac, o.frequency, t, d, 15, f * 0.06); o.connect(g); env(g.gain, t, d, 0.34, 0.005); },
  tuba(ac, bus, s, t, d) { const f = hz(s - 24), g = amp(ac, bus), b = filt(ac, 'lowpass', 520, 3), o = osc(ac, 'sawtooth', f * 1.12, t, d); o.frequency.exponentialRampToValueAtTime(f, t + 0.05); o.connect(b); b.connect(g); env(g.gain, t, d, 0.5); },
  // Pruttbas: låg ton som fladdrar
  prutt(ac, bus, s, t, d) { const f = hz(s - 24), g = amp(ac, bus), k = amp(ac, g), b = filt(ac, 'lowpass', 900, 5), o = osc(ac, 'sawtooth', f * 1.25, t, d); k.gain.value = 0.5; o.frequency.exponentialRampToValueAtTime(f * 0.8, t + d); wobble(ac, k.gain, t, d, 31, 0.5); o.connect(b); b.connect(k); env(g.gain, t, d, 0.75); },
};
let nb = null;
function hit(ac, bus, t, f, d, v) { if (!nb || nb.sampleRate !== ac.sampleRate) { nb = ac.createBuffer(1, ac.sampleRate / 2, ac.sampleRate); const a = nb.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1; } const s = ac.createBufferSource(), b = filt(ac, 'bandpass', f, 1), g = amp(ac, bus); s.buffer = nb; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d); s.connect(b); b.connect(g); s.start(t); s.stop(t + d); }
function bell(ac, bus, t) { const g = amp(ac, bus), b = filt(ac, 'bandpass', 900, 2); for (const f of [562, 845]) osc(ac, 'square', f, t, 0.13).connect(b); b.connect(g); g.gain.setValueAtTime(0.26, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.13); }

const M = [0, 4, 7], m = [0, 3, 7], D7 = [0, 4, 10], ch = (r, k = M) => k.map((x) => x + r);
// komp: t = bas på grundtonen, T = bas på kvinten, p = prutt, o = ackord ("pah"), c = koskälla, h = hatt, k = klapp
export const SONGS = {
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

// Spelar åttondel nummer n i låten. o = { key: transponering, len: åttondelens längd }. Varannan gång byts soloinstrumentet.
export function step(ac, bus, s, n, t, { key = 0, len }) {
  const L = s.notes.length, i = n % L, b = i % 8, c = s.ch[Math.floor(i / 8)], turn = Math.floor(n / L), q = s.comp[b], e = len * 0.85;
  if (q === 't') INST.tuba(ac, bus, c[0] + key, t, e); if (q === 'T') INST.tuba(ac, bus, c[0] + 7 - (c[0] > 0 ? 12 : 0) + key, t, e); if (q === 'p') INST.prutt(ac, bus, c[0] + key, t, len * 1.3);
  if (q === 'o') for (const x of c) { const g = amp(ac, bus); osc(ac, 'square', hz(x + key), t, 0.07).connect(g); g.gain.setValueAtTime(0.055, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.09); }
  const p = s.perc[b]; if (p === 'h') hit(ac, bus, t, 7000, 0.04, 0.22); if (p === 'k') hit(ac, bus, t, 1500, 0.11, 0.5); if (p === 'c' && (turn % 2 || i % 16 > 7)) bell(ac, bus, t);
  const x = s.notes[i]; if (x !== '.' && x !== '-') { let k = 1; while (s.notes[i + k] === '-') k++; const prev = s.notes[i - 1]; INST[s.lead[turn % s.lead.length]](ac, bus, +x + key, t, len * (k - 0.12), isNaN(+prev) ? undefined : +prev + key, n); }
}
