// Servitören: håll brickan rak medan alla knuffas åt precis samma håll. Den som tappar sist vinner.
import { Game, Survival, R, R1, rnd, clamp } from './base.js';
export const LUT = 2.6, KUPA = 0.8, FRIK = 0.8, SNABB = 6; // allt i brickans radier: lutningens kraft, brickans kupighet, friktionen, och hur snabbt brickan hinner luta
const SAKER = 4;
export default class Servitoren extends Survival(Game) {
  static meta = { id: 'servitoren', name: 'Servitören', rule: 'Luta mobilen så att tårtan stannar på brickan. Det blåser, och boxhandsken slår till! Luta emot. Den som tappar sist vinner.', cat: 'tajming', pad: 'luta', min: 2, near: true, rot: 'bredd', level: 2, aktiv: true };
  constructor(s) {
    super(s); this.limit = 150; this.botRate = [0.08, 0.16]; const n = this.n, cols = [0, 1, 2, 3, 2, 3, 3, 4, 4][n] || (n <= 10 ? 5 : n <= 12 ? 6 : n <= 18 ? 6 : 8), rows = Math.ceil(n / cols), cw = 1540 / cols, ch = 800 / rows; this.rad = R(Math.min(170, cw * 0.41, ch * 0.36));
    this.c = s.map((_, i) => { const k = Math.floor(i / cols), m = Math.min(cols, n - k * cols); return [R(800 + (i % cols - (m - 1) / 2) * cw), R(90 + (k + 0.5) * ch + this.rad * 0.22)]; }); this.restart();
  }
  restart() { this.t0 = this.t; this.b = this.seats.map(() => ({ x: 0, y: 0, vx: 0, vy: 0, tx: 0, ty: 0, mx: 0, my: 0, ex: 0, ey: 0 })); this.f = [0, 0]; this.a = rnd(6.28); this.next_ = this.t + 1.2; this.puff = this.t + 3.2; this.arm = null; this.sak = (this.sak ?? Math.floor(rnd(SAKER)) - 1) + 1; this.tilt(0); }
  init() { return { c: this.c, rad: this.rad }; }
  move(i, x, y) { const b = this.b[i], l = Math.max(1, Math.hypot(x, y)); b.mx = x / l; b.my = y / l; }
  selfRules() { return { m: 'bricka', R: this.rad, LUT, KUPA, FRIK, SNABB }; }
  selfAt(i) { const b = this.b[i], [x, y] = this.c[i], r = this.rad; return this.alive[i] ? [R1(x + b.x * r), R1(y + b.y * r), R(b.vx * 1000) / 1000, R(b.vy * 1000) / 1000, R(b.tx * 100) / 100, R(b.ty * 100) / 100, R(this.f[0] * 100) / 100, R(this.f[1] * 100) / 100] : null; }
  // Boten känner vart tårtan är på väg och lutar emot, men reagerar sent och lite snett. Ju sämre, desto mer.
  bot(i, sk) {
    const b = this.b[i]; if (!this.alive[i]) return; const e = 1.1 - sk; b.ex += (rnd(-1, 1) - b.ex) * 0.35; b.ey += (rnd(-1, 1) - b.ey) * 0.35;
    (b.h ||= []).push([b.x, b.y, b.vx, b.vy]); if (b.h.length > 6) b.h.shift(); const n = Math.floor(1 + e * 1.1 + Math.random()), [x, y, vx, vy] = b.h[Math.max(0, b.h.length - 1 - n)], fel = (0.5 + e) * 1.6; // n: så många blickar gammal är bilden den styr efter
    this.move(i, -x * 1.5 - vx * 0.95 + b.ex * fel, -y * 1.5 - vy * 0.95 + b.ey * fel);
  }
  update(dt) {
    if (this.pause) return this.checkEnd(); if (!this.zeroed) this.tilt(1); const T = this.t - this.t0;
    if (this.t > this.next_) { this.a += rnd(1.2, 4.2); this.next_ = this.t + rnd(1.3, 2.4); const g = 0.45 + T * 0.042; this.to = [Math.cos(this.a) * g, Math.sin(this.a) * g]; } // vinden: byter håll och blir starkare
    if (this.to) this.f = this.f.map((v, k) => v + (this.to[k] - v) * Math.min(1, dt * 4));
    if (!this.arm && this.t > this.puff - 1) { const a = rnd(6.28); this.arm = a; this.ev('akta', { a: R(a * 57.3) }); } // knuffen syns i förväg
    if (this.t > this.puff) { const v = 0.55 + T * 0.018, a = this.arm; this.b.forEach((b) => { b.vx += Math.cos(a) * v; b.vy += Math.sin(a) * v; }); this.ev('knuff', { a: R(a * 57.3) }); this.arm = null; this.puff = this.t + Math.max(1.7, rnd(3, 4.4) - T * 0.05); }
    this.b.forEach((b, i) => {
      if (!this.alive[i]) return; for (let k = 0; k < 2; k++) this.slide(b, dt / 2);
      const d = Math.hypot(b.x, b.y); if (d > 1) { b.last = d; const [x, y] = this.c[i]; this.ev('tappad', { x: R(x + b.x * this.rad), y: R(y + b.y * this.rad), i }); this.out(i, 'Där rök tårtan.'); }
    });
    this.checkEnd();
  }
  slide(b, h) { // samma steg finns i public/js/own.js
    const m = SNABB * h; b.tx += clamp(b.mx - b.tx, -m, m); b.ty += clamp(b.my - b.ty, -m, m);
    b.vx += (LUT * b.tx + KUPA * b.x + this.f[0] - FRIK * b.vx) * h; b.vy += (LUT * b.ty + KUPA * b.y + this.f[1] - FRIK * b.vy) * h; b.x += b.vx * h; b.y += b.vy * h;
  }
  edge(i) { const b = this.b[i]; return Math.max(0, 1 - Math.hypot(b.x, b.y) / 3); } // vid samma steg: den som var minst utanför
  get left() { return 500; } // spelet slutar när någon är ensam kvar, ingen klocka
  snap() { return { p: this.b.map((b, i) => { const [x, y] = this.c[i], a = this.alive[i]; return [R1(x + b.x * this.rad), R1(y + b.y * this.rad), 0, a ? 0 : 1, R(b.tx * 100), R(b.ty * 100)]; }), r: this.round, k: this.sak % SAKER, f: [R(this.f[0] * 100), R(this.f[1] * 100)] }; }
}
