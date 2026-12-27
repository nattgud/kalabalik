// Kanoten: vagga mobilen från sida till sida för att paddla framåt, och luta mer åt ett håll för att svänga. Stockar sticker ut från stranden: åk genom öppningen.
// Alla har var sin lika lång fors med samma stockar.
import { Game, R, R1, clamp, grow, gauss, rnd, sec } from './base.js';
export const TAG = 0.5; // sekunder mellan två fulla tag. Vickar man fortare blir varje tag mindre, så det lönar sig varken att hetsa eller att vara lugn
export const TROG = 0.45, SVANG = 45; // sekunder tills kanoten har vridit sig dit man lutar, och hur många grader som mest
const KRAFT = 0.45, BROMS = 0.9, FART = 1 / 31, SLUT = 15, NOS = 1.35, AKTER = 0.7, FRI = -0.05; // SLUT: sekunder kvar efter den första i mål. FRI: så här långt från mitten går man fri
export default class Kanoten extends Game {
  static meta = { id: 'kanoten', name: 'Kanoten', rule: 'Vagga mobilen för att paddla, luta mer för att svänga förbi stockarna. Först i mål vinner!', cat: 'bana', pad: 'paddla', min: 2, near: true, rot: 'hojd', level: 1, aktiv: true };
  constructor(s) {
    super(s); this.limit = 80; this.botRate = [0.03, 0.06]; const n = this.n, k = grow(n), rows = n <= 10 ? 1 : 2, cols = Math.ceil(n / rows); this.W = R(1600 * k); this.H = R(900 * k); const cw = Math.min(330, (this.W - 60) / cols), top = 88 * k, rh = (this.H - top - 8) / rows; this.r = R(Math.min(58, cw * 0.22, rh * 0.076)); this.cw = R(Math.min(cw, this.r * 4.6));
    this.c = s.map((_, i) => { const q = Math.floor(i / cols), m = Math.min(cols, n - q * cols); return [R(this.W / 2 + (i % cols - (m - 1) / 2) * cw), R(top + (q + 1) * rh - this.r * 1.9), R(top + q * rh + this.r * 2.2)]; }); // farleden: x, start (nere) och mål (uppe)
    this.rd = this.r / (this.c[0][1] - this.c[0][2]); // en kanotradie i andelar av vägen
    const v = Math.random() < 0.5 ? 1 : -1; this.w = [[0.26, v], [0.55, -v], [0.84, Math.random() < 0.75 ? v : -v]]; // stockarna: var, och från vilken strand
    this.b = s.map(() => ({ x: 0, h: 0, l: 0, v: 0, d: 0, last: -9e9, n: 0, s: 0, q: 0, stop: 0, done: 0, at: 0, w: -1 })); this.bonk = s.map(() => 0); this.go = 0; this.padAll({ type: 'paddla', key: 'paddla', go: 0 });
  }
  init() { return { c: this.c, r: this.r, cw: this.cw, w: this.w }; }
  y(i) { const [, a, b] = this.c[i]; return a + (b - a) * this.b[i].d; }
  move(i, x) { this.b[i].l = clamp(x, -1, 1); } // hur mycket man lutar, alltså vart man vill
  // Tiden mellan tagen mäts av mobilen när den kan, så att ett ryckigt nät inte gör tagen sämre
  answer(i, v) { if (v === 1 || v === -1) this.tag(i, v, this.seats[i].hit === undefined ? this.now : this.now - Math.min(0.4, (performance.now() - this.seats[i].hit) / 1000 * (this.fart || 1))); }
  tag(i, s, T) { const b = this.b[i]; if (b.done || b.stop > 0 || this.t <= 0) return; const e = T - b.last; if (e < 0.09) return; b.last = T; b.q = Math.min(1, e / TAG); b.v += KRAFT * b.q; b.n++; b.s = s; }
  // Nästa stock att ta sig förbi, om den är nära
  nasta(b, syn, akter = AKTER) { return this.w.findIndex(([d]) => b.d < d + this.rd * akter && b.d > d - syn); }
  bot(i, sk) {
    const b = this.b[i]; if (b.done) return; const e = 1.1 - sk; if (!b.at) { b.at = this.t + rnd(0.2, 0.5 + e * 0.8); return; }
    const k = this.nasta(b, 0.2); if (k !== b.w) { b.w = k; b.syn = this.t + rnd(0.2, 0.6 + e * 2.2); b.mal = k < 0 ? 0 : -this.w[k][1] * rnd(0.3, 0.7); } if (this.t > b.syn) b.vill = b.mal;
    this.move(i, clamp(((b.vill || 0) - b.x) * 1.6 + b.s * 0.45 + gauss() * e * 0.25, -1, 1)); if (this.t < b.at) return;
    this.tag(i, -b.s || 1, this.t); b.at = this.t + Math.max(0.24, 0.52 + e * 0.17 + gauss() * (0.05 + e * 0.13)); if (Math.random() < e * 0.05) b.at += rnd(0.4, 1);
  }
  update(dt) {
    if (!this.go) { this.go = 1; this.padAll({ type: 'paddla', key: 'paddla', go: 1 }); }
    this.b.forEach((b, i) => {
      if (b.done) return; const k = this.nasta(b, 0.29, 0), s = k < 0 ? 0 : -this.w[k][1], h = s && b.x * s < (b.sagt === s ? 0.45 : 0.2) ? s : 0; if (h !== (b.sagt || 0)) { b.sagt = h; this.pad(i, { type: 'paddla', key: 'paddla', go: 1, h }); } // åt vilket håll öppningen är
      b.h += (b.l - b.h) * (1 - Math.exp(-dt / TROG)); b.v *= Math.exp(-BROMS * dt); if (b.stop > 0) { b.stop -= dt; return; }
      const d0 = b.d; b.d += b.v * FART * dt; b.x = clamp(b.x + b.h * (0.5 + Math.min(1, b.v)) * dt, -1, 1); // stranden är mjuk: där glider man bara längs med
      for (const [d, s] of this.w) {
        const nos = d - this.rd * NOS; if (b.d < nos || b.d > d + this.rd * AKTER || b.x * s <= FRI) continue; if (d0 >= nos) { b.x = FRI * s; continue; } // bredvid stocken: den tar emot
        b.d = nos - this.rd * 0.35; b.v *= 0.3; b.stop = 0.7; b.x = clamp(b.x - s * 0.3, -1, 1); this.bonk[i]++; this.ev('bonk', { i, x: R(this.c[i][0] + b.x * this.cw * 0.2), y: R(this.y(i) - this.r) }); // knuffas en bit mot öppningen, så att ingen fastnar
      }
      if (b.d >= 1) { b.done = this.t - dt * (b.d - 1) / Math.max(1e-6, b.d - d0); b.d = 1; b.h = 0; this.ev('goal', { i, x: this.c[i][0], y: this.c[i][2] }); this.pad(i, { type: 'msg', tone: 'good', big: 'I mål!', text: sec(b.done) }); if (this.b.filter((q) => q.done).length === 1) this.limit = Math.min(this.limit, this.t + SLUT); }
    });
    if (this.b.every((b) => b.done)) this.end();
  }
  finish() { this.b.forEach((b, i) => { this.scores[i] = b.done ? 1e6 - R(b.done * 100) : R(b.d * 10000); this.tie[i] = b.done ? -b.done : b.d; this.notes[i] = b.done ? `I mål på ${sec(b.done)}` : `Kom ${Math.floor(b.d * 100)} % av vägen`; }); }
  // p: x, y, kanotens vinkel, läge, antal tag, sida, tagets kraft, fart, väg
  snap() { return { p: this.b.map((b, i) => [R1(this.c[i][0] + b.x * this.cw * 0.2), R1(this.y(i)), R1(b.h * SVANG), b.done ? 4 : b.stop > 0 ? 2 : 0, b.n, b.s, R(b.q * 100), R(b.v * 100), R(b.d * 1000)]) }; }
}
