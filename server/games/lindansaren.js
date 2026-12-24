// Lindansaren: var sin lika lång lina, samma vind och samma fåglar. Luta emot för att hålla balansen. Ju rakare man står, desto fortare går man.
import { Game, R, R1, rnd, clamp, grow, sec } from './base.js';
export const LUT = 3, KUPA = 1.7, FRIK = 1, SNABB = 6, FART = 1 / 33, BROMS = 0.8; // lutningens kraft, hur gärna man välter, dämpning, hur snabbt stången hinner med, linor per sekund, och hur mycket en sned kropp bromsar
const HANG = 1.8, SLUT = 15, FAGEL = 0.75; // sekunder att klättra upp igen, sekunder kvar efter den första i mål, fågelns tyngd
export const gang = (a) => FART * (1 - BROMS * clamp((Math.abs(a) - 0.12) / 0.75, 0, 1)); // samma i public/js/own.js
export default class Lindansaren extends Game {
  static meta = { id: 'lindansaren', name: 'Lindansaren', rule: 'Luta mobilen åt sidan och håll balansen när vinden tar i. Ju rakare du står, desto fortare går du! Längst fram vinner.', cat: 'bana', pad: 'luta', min: 2, near: true, rot: 'hojd', level: 2, aktiv: true };
  constructor(s) {
    super(s); this.limit = 78; this.botRate = [0.08, 0.16]; const n = this.n, k = grow(n), rows = n <= 10 ? 1 : 2, cols = Math.ceil(n / rows); this.W = R(1600 * k); this.H = R(900 * k); const cw = (this.W - 110) / Math.max(cols, 3), top = 96 * k, rh = (this.H - top - 12) / rows; this.r = R(Math.min(64, cw * 0.25, rh * 0.13)); this.cw = R(cw);
    this.c = s.map((_, i) => { const q = Math.floor(i / cols), m = Math.min(cols, n - q * cols); return [R(this.W / 2 + (i % cols - (m - 1) / 2) * cw), R(top + (q + 1) * rh - this.r * 1.5), R(top + q * rh + this.r * 2.5)]; }); // linan: x, start (nere) och mål (uppe)
    this.b = s.map(() => ({ a: 0, w: 0, l: 0, m: 0, d: 0, hang: 0, done: 0, e: 0 })); this.falls = s.map(() => 0); this.f = 0; this.to = 0; this.byt = 1.5; this.nasta = 4; this.arm = null; this.bird = null; this.tilt(0);
  }
  init() { return { c: this.c, r: this.r, cw: this.cw }; }
  move(i, x) { this.b[i].m = clamp(x, -1, 1); }
  get kraft() { return this.f + (this.bird && this.t < this.bird.to ? this.bird.s * FAGEL : 0); }
  y(i) { const [, a, b] = this.c[i]; return a + (b - a) * this.b[i].d; }
  selfRules() { return { m: 'lina', LUT, KUPA, FRIK, SNABB, FART, BROMS }; }
  selfAt(i) { const b = this.b[i], z = (v) => R(v * 1000) / 1000; return b.done ? null : [this.c[i][0], R1(this.y(i)), z(b.a), z(b.w), z(b.l), z(this.kraft), R(Math.max(0, b.hang) * 100) / 100]; }
  // Boten känner att den välter och lutar emot, men sent och lite snett. Ju sämre, desto mer.
  bot(i, sk) { const b = this.b[i], o = b.old || b; b.e += (rnd(-1, 1) - b.e) * 0.35; this.move(i, -o.a * 1.7 - o.w * 0.95 + b.e * (1.15 - sk) * 2.3); if (Math.random() < 0.75) b.old = { a: b.a, w: b.w }; }
  update(dt) {
    if (!this.zeroed) this.tilt(1); const T = this.t;
    if (T > this.byt) { this.byt = T + rnd(1.4, 2.8); this.to = (this.to > 0 ? -1 : this.to < 0 ? 1 : Math.random() < 0.5 ? 1 : -1) * rnd(0.5, 1) * Math.min(1.3, 0.6 + T * 0.018); } this.f += (this.to - this.f) * Math.min(1, dt * 3);
    // Vindstöt eller fågel, alltid visad i förväg och likadan för alla
    if (!this.arm && T > this.nasta - 0.8) { this.arm = { s: Math.random() < 0.5 ? 1 : -1, f: this.antal++ % 2 }; this.ev('akta', this.arm); }
    if (T > this.nasta) { const { s, f } = this.arm; if (f) this.bird = { s, to: T + 3 }; else for (const b of this.b) if (!b.hang) b.w += s * Math.min(1.5, 0.95 + T * 0.012); this.ev(f ? 'landar' : 'vind', { s }); this.arm = null; this.nasta = T + Math.max(3, rnd(3.8, 5) - T * 0.02); }
    this.b.forEach((b, i) => {
      if (b.done) return; if (b.hang > 0) { b.hang -= dt; if (b.hang <= 0) { b.hang = b.a = b.w = b.l = 0; b.old = null; } return; }
      for (let k = 0; k < 2; k++) this.slide(b, dt / 2);
      if (Math.abs(b.a) > 1) { b.a = Math.sign(b.a); b.w = 0; b.hang = HANG; this.falls[i]++; this.ev('ramlar', { i, x: this.c[i][0], y: R(this.y(i)) }); return; }
      if (b.d >= 1) { b.done = T - (b.d - 1) / gang(b.a); b.d = 1; this.ev('goal', { i, x: this.c[i][0], y: this.c[i][2] }); this.pad(i, { type: 'msg', tone: 'good', big: 'I mål!', text: sec(b.done) }); if (this.b.filter((q) => q.done).length === 1) this.limit = Math.min(this.limit, T + SLUT); }
    });
    if (this.b.every((b) => b.done)) this.end();
  }
  antal = Math.floor(Math.random() * 2);
  slide(b, h) { // samma steg finns i public/js/own.js
    const m = SNABB * h; b.l += clamp(b.m - b.l, -m, m); b.w += (LUT * b.l + KUPA * b.a + this.kraft - FRIK * b.w) * h; b.a += b.w * h; b.d += gang(b.a) * h;
  }
  finish() { this.b.forEach((b, i) => { this.scores[i] = b.done ? 1e6 - R(b.done * 100) : R(b.d * 10000); this.tie[i] = b.done ? -b.done : b.d; this.notes[i] = b.done ? `I mål på ${sec(b.done)}` : `Kom ${Math.floor(b.d * 100)} % av vägen`; }); }
  snap() { return { p: this.b.map((b, i) => [this.c[i][0], R1(this.y(i)), R1(b.a * 40), b.done ? 4 : b.hang > 0 ? 2 : 0, R(b.l * 100), R(b.d * 1000)]), f: R(this.f * 100), b: this.bird && this.t < this.bird.to ? this.bird.s : 0 }; }
}
