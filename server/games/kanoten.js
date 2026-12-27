// Kanoten: var sin lika lång fors med samma virvlar. Paddla varannan sida. Bara ena sidan, så svänger kanoten in i strandkanten.
import { Game, R, R1, clamp, grow, gauss, rnd, sec } from './base.js';
export const TAG = 0.5, SVANG = 0.3; // sekunder mellan två fulla tag, och hur mycket ett tag vrider kanoten
const KRAFT = 0.45, BROMS = 0.9, FART = 1 / 31, SLUT = 15; // SLUT: sekunder kvar efter den första i mål
export default class Kanoten extends Game {
  static meta = { id: 'kanoten', name: 'Kanoten', rule: 'Luta mobilen åt vänster och höger och paddla varannan sida, i lugna tag. Bara ena sidan, så åker du snett! Först i mål vinner.', cat: 'bana', pad: 'paddla', min: 2, near: true, rot: 'hojd', level: 1, aktiv: true };
  constructor(s) {
    super(s); this.limit = 80; this.botRate = [0.03, 0.06]; const n = this.n, k = grow(n), rows = n <= 10 ? 1 : 2, cols = Math.ceil(n / rows); this.W = R(1600 * k); this.H = R(900 * k); const cw = Math.min(330, (this.W - 60) / cols), top = 88 * k, rh = (this.H - top - 8) / rows; this.r = R(Math.min(58, cw * 0.22, rh * 0.12)); this.cw = R(cw);
    this.c = s.map((_, i) => { const q = Math.floor(i / cols), m = Math.min(cols, n - q * cols); return [R(this.W / 2 + (i % cols - (m - 1) / 2) * cw), R(top + (q + 1) * rh - this.r * 1.9), R(top + q * rh + this.r * 2.2)]; }); // farleden: x, start (nere) och mål (uppe)
    let v = Math.random() < 0.5 ? 1 : -1; this.w = [0.2, 0.4, 0.6, 0.8].map((d) => [d + rnd(-0.03, 0.03), (v = Math.random() < 0.7 ? -v : v)]); // virvlarna: var, och åt vilket håll de vrider kanoten
    this.b = s.map(() => ({ x: 0, h: 0, v: 0, d: 0, last: -9e9, n: 0, s: 0, q: 0, w: 0, stop: 0, done: 0, at: 0 })); this.bonk = s.map(() => 0); this.go = 0; this.padAll({ type: 'paddla', key: 'paddla', go: 0 });
  }
  init() { return { c: this.c, r: this.r, cw: this.cw, w: this.w }; }
  y(i) { const [, a, b] = this.c[i]; return a + (b - a) * this.b[i].d; }
  // Tiden mellan tagen mäts av mobilen när den kan, så att ett ryckigt nät inte gör tagen sämre
  answer(i, v) { if (v === 1 || v === -1) this.tag(i, v, this.seats[i].hit === undefined ? this.now : this.now - Math.min(0.4, (performance.now() - this.seats[i].hit) / 1000 * (this.fart || 1))); }
  tag(i, s, T) {
    const b = this.b[i]; if (b.done || b.stop > 0 || this.t <= 0) return; const e = T - b.last; if (e < 0.09) return; b.last = T;
    const q = Math.min(1, e / TAG) ** 1.5; // hetsar man plaskar det mest: täta tag ger mindre än lugna
    b.v += KRAFT * q; b.h = clamp(b.h - s * SVANG * q, -1, 1); b.n++; b.s = s; b.q = q;
  }
  bot(i, sk) {
    const b = this.b[i]; if (b.done || this.t < b.at) return; const e = 1.1 - sk; if (!b.at) { b.at = this.t + rnd(0.2, 0.5 + e * 0.8); return; }
    const ratt = Math.abs(b.h) > 0.28 ? Math.sign(b.h) : -b.s || 1; this.tag(i, Math.random() < 0.05 + e * 0.13 ? -ratt : ratt, this.t); b.at = this.t + Math.max(0.24, 0.52 + e * 0.17 + gauss() * (0.05 + e * 0.13)); if (Math.random() < e * 0.05) b.at += rnd(0.4, 1);
  }
  update(dt) {
    if (!this.go) { this.go = 1; this.padAll({ type: 'paddla', key: 'paddla', go: 1 }); }
    this.b.forEach((b, i) => { const h = b.stop > 0 || Math.abs(b.h) < 0.38 ? 0 : Math.sign(b.h); if (!b.done && h !== b.sagt) { if (b.sagt !== undefined || h) this.pad(i, { type: 'paddla', key: 'paddla', go: 1, h }); b.sagt = h; } }); // vilken sida som behöver ett tag till
    this.b.forEach((b, i) => {
      if (b.done) return; if (b.stop > 0) { b.stop -= dt; if (b.stop <= 0) b.h = b.x > 0 ? -0.12 : 0.12; b.x *= 1 - dt * 0.5; return; }
      b.v *= Math.exp(-BROMS * dt); const d0 = b.d, rak = 1 - 0.8 * clamp((Math.abs(b.h) - 0.32) / 0.5, 0, 1); b.d += b.v * rak * FART * dt;
      while (b.w < this.w.length && b.d >= this.w[b.w][0]) { const s = this.w[b.w++][1]; b.h = clamp(b.h + s * 0.55, -1, 1); this.ev('virvel', { i, s }); }
      b.x += (b.h * Math.min(1, b.v) * 0.75 - b.x * 0.45) * dt;
      if (Math.abs(b.x) >= 1) { b.x = Math.sign(b.x); b.stop = 0.8; b.v *= 0.35; b.s = 0; this.bonk[i]++; this.ev('bonk', { i, x: R(this.c[i][0] + b.x * this.cw * 0.2), y: R(this.y(i)) }); }
      if (b.d >= 1) { b.done = this.t - dt * (b.d - 1) / Math.max(1e-6, b.d - d0); b.d = 1; b.h = 0; this.ev('goal', { i, x: this.c[i][0], y: this.c[i][2] }); this.pad(i, { type: 'msg', tone: 'good', big: 'I mål!', text: sec(b.done) }); if (this.b.filter((q) => q.done).length === 1) this.limit = Math.min(this.limit, this.t + SLUT); }
    });
    if (this.b.every((b) => b.done)) this.end();
  }
  finish() { this.b.forEach((b, i) => { this.scores[i] = b.done ? 1e6 - R(b.done * 100) : R(b.d * 10000); this.tie[i] = b.done ? -b.done : b.d; this.notes[i] = b.done ? `I mål på ${sec(b.done)}` : `Kom ${Math.floor(b.d * 100)} % av vägen`; }); }
  // p: x, y, kanotens vinkel, läge, antal tag, sida, tagets kraft, fart, väg
  snap() { return { p: this.b.map((b, i) => [R1(this.c[i][0] + b.x * this.cw * 0.2), R1(this.y(i)), R1(b.h * 55), b.done ? 4 : b.stop > 0 ? 2 : 0, b.n, b.s, R(b.q * 100), R(b.v * 100), R(b.d * 1000)]) }; }
}
