// Allt ljud skapas i webbläsaren. TV:n (eller varje egen skärm) spelar det, handkontroller är tysta.
import { SONGS, INST, step, desk, strip, prepare } from './music.js';
let ac = null, skjut = 0, out = null, mus = null, bord = null, band = null,  muted = false, wantMusic = null, timer = 0, stepN = 0, nextT = 0;
try { muted = localStorage.getItem('kalabalik.mute') === '1'; } catch {}
export const isMuted = () => muted;
export function setMuted(v) { muted = v; try { localStorage.setItem('kalabalik.mute', v ? '1' : '0'); } catch {} if (out) out.gain.value = v ? 0 : 0.7; }
export function unlock() {
  if (!ac) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return; try { ac = new A(); } catch { return; } out = ac.createGain(); out.gain.value = muted ? 0 : 0.7; const cp = ac.createDynamicsCompressor(); out.connect(cp); cp.connect(ac.destination); mus = ac.createGain(); mus.gain.value = 0.4; mus.connect(out); bord = desk(ac, mus); }
  if (ac.state === 'suspended') ac.resume().catch(() => {});
}
function tone(f, d, { type = 'square', v = 0.2, to, at = 0, bus } = {}) {
  if (!ac || ac.state !== 'running') return; const t = ac.currentTime + at + skjut, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g); g.connect(bus || out); o.start(t); o.stop(t + d + 0.02);
}
let nb = null;
function noise(d, { v = 0.25, f = 1200, q = 0.8, at = 0, to, bus } = {}) {
  if (!ac || ac.state !== 'running') return; if (!nb) { nb = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const a = nb.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1; }
  const t = ac.currentTime + at + skjut, s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = nb; b.type = 'bandpass'; b.Q.value = q; b.frequency.setValueAtTime(f, t); if (to) b.frequency.exponentialRampToValueAtTime(to, t + d); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d); s.connect(b); b.connect(g); g.connect(bus || out); s.start(t, Math.random() * 0.5); s.stop(t + d);
}
const silly = (k, n, d, at = 0) => { if (ac && ac.state === 'running') INST[k](ac, out, n, ac.currentTime + at + skjut, d); };
const last = {};
const S = {
  tick: () => tone(660, 0.09, { type: 'triangle', v: 0.3 }), go: () => { tone(880, 0.35, { type: 'triangle', v: 0.35 }); tone(1320, 0.35, { type: 'triangle', v: 0.2 }); },
  jump: () => tone(300, 0.13, { to: 620, v: 0.07 }), flap: () => noise(0.09, { f: 700, to: 300, v: 0.12 }), dash: () => noise(0.18, { f: 500, to: 1800, v: 0.16 }), bump: () => silly('boing', -10, 0.2),
  hit: () => { tone(220, 0.22, { to: 80, v: 0.16 }); noise(0.12, { f: 900, v: 0.2 }); }, fall: () => tone(1250, 0.6, { type: 'sine', to: 160, v: 0.3 }), splash: () => noise(0.5, { f: 1500, to: 300, v: 0.4 }),
  boom: () => { noise(0.8, { f: 300, to: 60, q: 0.4, v: 1 }); tone(120, 0.6, { type: 'sine', to: 35, v: 0.7 }); }, coin: () => { tone(988, 0.07, { v: 0.09 }); tone(1319, 0.2, { v: 0.09, at: 0.07 }); }, throw: () => noise(0.12, { f: 900, to: 2200, v: 0.1 }), puff: () => noise(0.1, { f: 2500, v: 0.08 }),
  kick: () => { tone(210, 0.12, { type: 'triangle', to: 60, v: 0.6 }); noise(0.05, { f: 1800, v: 0.2 }); }, goal: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.28, { at: i * 0.09, v: 0.14 })), win: () => [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.4, { at: i * 0.1, v: 0.14, type: 'triangle' })),
  good: () => { tone(660, 0.12, { type: 'triangle', v: 0.25 }); tone(990, 0.25, { type: 'triangle', v: 0.25, at: 0.1 }); }, bad: () => { silly('voice', 3, 0.2); silly('voice', -2, 0.42, 0.19); }, lock: () => tone(520, 0.07, { type: 'triangle', v: 0.2, to: 700 }), swish: () => noise(0.22, { f: 350, to: 1300, v: 0.3, q: 1.4 }),
  boo: () => { tone(520, 0.7, { type: 'sine', to: 130, v: 0.4 }); silly('voice', -8, 0.6, 0.05); }, off: () => { tone(420, 0.9, { type: 'sawtooth', to: 40, v: 0.14 }); noise(0.12, { f: 2600, v: 0.2 }); }, thunder: () => noise(1.3, { f: 260, to: 50, q: 0.4, v: 0.8 }), heart: () => { tone(70, 0.12, { type: 'sine', to: 45, v: 0.8 }); tone(62, 0.14, { type: 'sine', to: 40, v: 0.6, at: 0.17 }); },
  bell: () => { tone(1568, 0.7, { type: 'sine', v: 0.3 }); tone(2093, 0.5, { type: 'sine', v: 0.14 }); }, prutt: () => silly('prutt', 2, 0.35), over: () => { [784, 784, 1047].forEach((f, i) => tone(f, i === 2 ? 0.6 : 0.13, { at: i * 0.15, type: 'triangle', v: 0.3 })); }, pop: () => tone(420, 0.08, { type: 'sine', to: 900, v: 0.3 }), warn: () => tone(440, 0.12, { v: 0.12 }),
};
export function sfx(n, gap = 45) { const t = performance.now(); if (!S[n] || t - (last[n] || 0) < gap) return; last[n] = t; S[n](); }
// Ljud som ska HÖRAS vid en bestämd tid (performance.now()). Ljudkort, hörlurar och högtalare är olika sena, så ljudet skickas iväg så mycket tidigare.
const sortera = (l, k) => [...l].sort((a, b) => a - b)[Math.floor((l.length - 1) * k)];
let lagen = []; const lat = () => (ac.outputLatency > 0 ? ac.outputLatency : ac.baseLatency || 0) + 0.006; // 6 ms är kompressorn
function lyssna() { if (!ac || ac.state !== 'running') return; const t = performance.now(); lagen = lagen.filter((x) => x[0] > t - 4000); lagen.push([t, ac.currentTime - t / 1000, Math.min(0.5, lat())]); }
const ctxTid = (ms) => { lyssna(); return ms / 1000 + sortera(lagen.map((x) => x[1]), 0.2) - sortera(lagen.map((x) => x[2]), 0.5); }; // ljudklockan går i små hopp, därför flera mätningar
export function sikta(ms = 600) { const slut = performance.now() + ms, i = setInterval(() => { lyssna(); if (performance.now() > slut) clearInterval(i); }, 17); }
export function sfxVid(names, ms) { if (!ac || ac.state !== 'running') return; skjut = Math.max(0, ctxTid(ms) - ac.currentTime); try { for (const n of names) S[n]?.(); } finally { skjut = 0; } }

// Musik: låtarna finns i music.js. Tonarten slumpas så att samma låt inte låter likadant varje gång.
let key = 0, rush = false; const nyLat = () => { band?.stop(); band = null; };
export function music(k) { hush(false); if (k === wantMusic) return; wantMusic = k; stepN = 0; rush = false; key = Math.floor(Math.random() * 5) - 2; clearInterval(timer); timer = 0; nyLat(); if (!k) return; nextT = 0; timer = setInterval(beat, 60); }
let quiet = false; export function hush(v) { if (v === quiet || !mus) return; quiet = v; mus.gain.setTargetAtTime(v ? 0 : 0.4, ac.currentTime, 0.015); } // Hela havet stormar: musiken tystnar tvärt
// Dirigenten: ett bestämt antal slag i en bestämd takt, sedan helt tyst. Första slaget hörs exakt vid tiden vid (performance.now()). Allt läggs på ljudkortets egen klocka, så takten är exakt även om bilden hackar.
export function groove(bpm, beats, nr, vid) {
  clearInterval(timer); hush(false); nyLat(); wantMusic = 'groove'; key = Math.floor(Math.random() * 5) - 2; const s = SONGS[['lobby', 'seger', 'bana', 'arena'][nr % 4]], len = 30 / bpm; let n = 0, t = 0; if (ac) prepare(ac, s, len);
  const go = () => {
    if (!ac || n >= beats * 2) return clearInterval(timer); if (ac.state !== 'running') { n = t = 0; lagen = []; return; } if (!t) { const x = ctxTid(vid); if (x > ac.currentTime + 0.3) return; t = x; } const late = Math.ceil((ac.currentTime - t) / len); if (late > 0) { n += late; t += late * len; } // hann inte med: hoppa över, men byt aldrig takt
    while (n < beats * 2 && t < ac.currentTime + 0.35) { if (!muted) { step(ac, (band ||= strip(bord)), s, n, t, { key, len }); if (n % 2 === 0) { const at = t - ac.currentTime; tone(n % 8 ? 880 : 1175, 0.07, { type: 'triangle', v: 0.34, at }); noise(0.04, { f: 2200, v: 0.3, at }); } } n++; t += len; }
  }; go(); timer = setInterval(go, 40);
}
export const hurry = (on) => { rush = on; }; // sista sekunderna: snabbare, men i samma tonart
function beat() {
  if (!ac || ac.state !== 'running' || muted || document.hidden) { nextT = 0; return; }
  const s = SONGS[wantMusic]; if (!s) return; if (!nextT || nextT < ac.currentTime) nextT = ac.currentTime + 0.05;
  const full = 30 / s.bpm; if (!band) { band = strip(bord); prepare(ac, s, full); }
  while (nextT < ac.currentTime + 0.35) { const len = full / (rush ? 1.25 : 1); step(ac, band, s, stepN++, nextT, { key, len, full }); nextT += len; } // god marginal, så att musiken inte hackar när bilden gör det
}
