// Allt ljud skapas i webbläsaren. TV:n (eller varje egen skärm) spelar det, handkontroller är tysta.
let ac = null, out = null, mus = null, muted = false, wantMusic = null, timer = 0, stepN = 0, nextT = 0;
try { muted = localStorage.getItem('kalabalik.mute') === '1'; } catch {}
export const isMuted = () => muted;
export function setMuted(v) { muted = v; try { localStorage.setItem('kalabalik.mute', v ? '1' : '0'); } catch {} if (out) out.gain.value = v ? 0 : 0.7; }
export function unlock() {
  if (!ac) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return; try { ac = new A(); } catch { return; } out = ac.createGain(); out.gain.value = muted ? 0 : 0.7; const cp = ac.createDynamicsCompressor(); out.connect(cp); cp.connect(ac.destination); mus = ac.createGain(); mus.gain.value = 0.26; mus.connect(out); }
  if (ac.state === 'suspended') ac.resume().catch(() => {});
}
function tone(f, d, { type = 'square', v = 0.2, to, at = 0, bus } = {}) {
  if (!ac || ac.state !== 'running') return; const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g); g.connect(bus || out); o.start(t); o.stop(t + d + 0.02);
}
let nb = null;
function noise(d, { v = 0.25, f = 1200, q = 0.8, at = 0, to, bus } = {}) {
  if (!ac || ac.state !== 'running') return; if (!nb) { nb = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const a = nb.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1; }
  const t = ac.currentTime + at, s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = nb; b.type = 'bandpass'; b.Q.value = q; b.frequency.setValueAtTime(f, t); if (to) b.frequency.exponentialRampToValueAtTime(to, t + d); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d); s.connect(b); b.connect(g); g.connect(bus || out); s.start(t, Math.random() * 0.5); s.stop(t + d);
}
const last = {};
const S = {
  tick: () => tone(660, 0.09, { type: 'triangle', v: 0.3 }), go: () => { tone(880, 0.35, { type: 'triangle', v: 0.35 }); tone(1320, 0.35, { type: 'triangle', v: 0.2 }); },
  jump: () => tone(300, 0.13, { to: 620, v: 0.07 }), flap: () => noise(0.09, { f: 700, to: 300, v: 0.12 }), dash: () => noise(0.18, { f: 500, to: 1800, v: 0.16 }), bump: () => tone(170, 0.12, { type: 'triangle', to: 70, v: 0.4 }),
  hit: () => { tone(220, 0.22, { to: 80, v: 0.16 }); noise(0.12, { f: 900, v: 0.2 }); }, fall: () => tone(620, 0.5, { type: 'triangle', to: 90, v: 0.25 }), splash: () => noise(0.5, { f: 1500, to: 300, v: 0.4 }),
  boom: () => { noise(0.8, { f: 300, to: 60, q: 0.4, v: 1 }); tone(120, 0.6, { type: 'sine', to: 35, v: 0.7 }); }, coin: () => { tone(988, 0.07, { v: 0.09 }); tone(1319, 0.2, { v: 0.09, at: 0.07 }); }, throw: () => noise(0.12, { f: 900, to: 2200, v: 0.1 }), puff: () => noise(0.1, { f: 2500, v: 0.08 }),
  kick: () => { tone(210, 0.12, { type: 'triangle', to: 60, v: 0.6 }); noise(0.05, { f: 1800, v: 0.2 }); }, goal: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.28, { at: i * 0.09, v: 0.14 })), win: () => [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.4, { at: i * 0.1, v: 0.14, type: 'triangle' })),
  good: () => { tone(660, 0.12, { type: 'triangle', v: 0.25 }); tone(990, 0.25, { type: 'triangle', v: 0.25, at: 0.1 }); }, bad: () => { tone(233, 0.2, { v: 0.12 }); tone(175, 0.35, { v: 0.12, at: 0.16 }); }, lock: () => tone(520, 0.07, { type: 'triangle', v: 0.2, to: 700 }), swish: () => noise(0.22, { f: 350, to: 1300, v: 0.3, q: 1.4 }),
  bell: () => { tone(1568, 0.7, { type: 'sine', v: 0.3 }); tone(2093, 0.5, { type: 'sine', v: 0.14 }); }, over: () => { [784, 784, 1047].forEach((f, i) => tone(f, i === 2 ? 0.6 : 0.13, { at: i * 0.15, type: 'triangle', v: 0.3 })); }, pop: () => tone(420, 0.08, { type: 'sine', to: 900, v: 0.3 }), warn: () => tone(440, 0.12, { v: 0.12 }),
};
export function sfx(n, gap = 45) { const t = performance.now(); if (!S[n] || t - (last[n] || 0) < gap) return; last[n] = t; S[n](); }

// Musik: enkla slingor med olika tempo och tonart
const N = (s) => 440 * 2 ** ((s - 9) / 12);
const SONGS = {
  lobby: { bpm: 104, ch: [[0, 4, 7], [9, 12, 16], [5, 9, 12], [7, 11, 14]], lead: 'x..x..x.x..x....', wave: 'triangle' },
  fart: { bpm: 150, ch: [[0, 3, 7], [0, 3, 7], [8, 12, 15], [10, 14, 17]], lead: 'x.xx.xx.x.xx.x.x', wave: 'square' },
  arena: { bpm: 134, ch: [[2, 5, 9], [10, 14, 17], [5, 9, 12], [0, 4, 7]], lead: 'x..xx..xx..xx.x.', wave: 'square' },
  tank: { bpm: 96, ch: [[9, 12, 16], [5, 9, 12], [2, 5, 9], [4, 8, 11]], lead: 'x...x...x..x..x.', wave: 'triangle' },
};
export function music(k) { if (k === wantMusic) return; wantMusic = k; stepN = 0; clearInterval(timer); timer = 0; if (!k) return; nextT = 0; timer = setInterval(beat, 60); }
function beat() {
  if (!ac || ac.state !== 'running' || muted || document.hidden) { nextT = 0; return; }
  const s = SONGS[wantMusic]; if (!s) return; if (!nextT || nextT < ac.currentTime) nextT = ac.currentTime + 0.05;
  while (nextT < ac.currentTime + 0.2) {
    const at = nextT - ac.currentTime, i = stepN % 16, ch = s.ch[Math.floor(stepN / 16) % 4], v = Math.floor(stepN / 64) % 2;
    if (i % 4 === 0) tone(N(ch[0] - 24), 0.2, { type: 'triangle', v: 0.55, at, bus: mus }); if (i % 8 === 6) tone(N(ch[2] - 24), 0.14, { type: 'triangle', v: 0.4, at, bus: mus });
    if (i % 4 === 2) noise(0.04, { f: 6000, v: 0.14, at, bus: mus }); if (i % 8 === 4) noise(0.12, { f: 1800, v: 0.22, at, bus: mus });
    if (s.lead[i] === 'x') tone(N(ch[(i * 5 + v * 2 + Math.floor(stepN / 16)) % 3] + (i % 6 === 3 ? 12 : 0)), 0.15, { type: s.wave, v: s.wave === 'square' ? 0.1 : 0.26, at, bus: mus });
    nextT += 60 / s.bpm / 4; stepN++;
  }
}
