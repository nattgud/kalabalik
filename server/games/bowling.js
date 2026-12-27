// Bowlingen: alla kastar samtidigt på var sin bana. Sikta, svinga och släpp. Tre omgångar med två kast i varje, flest käglor vinner.
import { Game, R, R1, clamp, grow, gauss, rnd } from './base.js';
const OMG = 3, AIM = [9, 7.5];
// Banans mått: bredden är 1, käglorna står från FRAM och bortåt
export const LANG = 3.05, FRAM = 2.3, KAGLOR = [[0, 0], [-0.105, 1], [0.105, 1], [-0.21, 2], [0, 2], [0.21, 2], [-0.315, 3], [-0.105, 3], [0.105, 3], [0.315, 3]].map(([x, r]) => [x, FRAM + r * 0.18]);
const RK = 0.045, RB = 0.095, BOLL = 3, BRED = 0.64; // käglans och bollens radie, bollens tyngd, var bollen är vid främsta käglan med fullt utslag
/** Ett helt kast. Samma sikte, fart och käglor ger alltid samma resultat: ingen slump. mask = käglorna som står. */
export function kast(mask, sikt, kraft) {
  const F = 1.9 + 1.3 * kraft, l = Math.hypot(sikt * BRED, FRAM), b = { x: 0, y: 0, vx: sikt * BRED / l * F, vy: FRAM / l * F, m: BOLL, r: RB }, K = KAGLOR.map(([x, y], i) => ({ i, x, y, vx: 0, vy: 0, m: 1, r: RK, on: !!(mask & (1 << i)), fall: false })), h = 1 / 240, vag = [[0, 0, 0]], f = []; let t = 0, ranna = false;
  const stot = (p, q) => {
    const dx = q.x - p.x, dy = q.y - p.y, d = Math.hypot(dx, dy), m = p.r * (p.fall ? 1.15 : 1) + q.r * (q.fall ? 1.15 : 1); if (d >= m || d < 1e-9) return false; const nx = dx / d, ny = dy / d, rel = (p.vx - q.vx) * nx + (p.vy - q.vy) * ny; if (rel <= 0) return false;
    const j = 1.7 * rel / (1 / p.m + 1 / q.m); p.vx -= j / p.m * nx; p.vy -= j / p.m * ny; q.vx += j / q.m * nx; q.vy += j / q.m * ny; for (const k of [p, q]) if (k !== b && !k.fall && Math.hypot(k.vx, k.vy) > 0.12) { k.fall = true; f.push([k.i, t, k.vx, k.vy]); } return true;
  };
  for (; t < 4 && (b.y < LANG + 0.2 || K.some((k) => k.on && (k.vx || k.vy))); t += h) {
    b.x += b.vx * h; b.y += b.vy * h; if (!ranna && Math.abs(b.x) > 0.5) { ranna = true; b.x = Math.sign(b.x) * 0.55; b.vx = 0; b.vy = F; vag.push([t, b.x, b.y]); }
    for (const k of K) { if (!k.on || (!k.vx && !k.vy)) continue; k.x += k.vx * h; k.y += k.vy * h; const v = Math.hypot(k.vx, k.vy), q = Math.max(0, 1 - 2.4 * h / v); k.vx *= q; k.vy *= q; if (Math.abs(k.x) > 0.62 || k.y > LANG + 0.25) k.on = false; }
    for (let i = 0; i < 10; i++) { const p = K[i]; if (!p.on) continue; if (!ranna && stot(b, p)) vag.push([t, b.x, b.y]); for (let j = i + 1; j < 10; j++) if (K[j].on) stot(p, K[j]); }
  }
  vag.push([t, b.x, b.y]); for (let i = vag.length - 2; i > 0; i--) if (vag[i + 1][0] - vag[i][0] < 0.03) vag.splice(i, 1); const z = (v) => R(v * 1000) / 1000; return { vag: vag.map((q) => q.map(z)), f: f.map(([i, ...q]) => [i, ...q.map(z)]), tid: t, kvar: f.reduce((m, [i]) => m & ~(1 << i), mask), ranna };
}
export const antal = (m) => { let n = 0; for (; m; m &= m - 1) n++; return n; };
export default class Bowling extends Game {
  static meta = { id: 'bowling', name: 'Bowlingen', rule: 'Luta mobilen och sikta med pilen. Håll inne knappen så låses siktet, svinga armen och släpp! Flest käglor vinner.', cat: 'tajming', pad: 'bowla', min: 2, near: true, rot: 'hojd', level: 2, aktiv: true };
  constructor(s) {
    super(s); this.limit = 200; this.botRate = [0.1, 0.2]; const n = this.n, k = grow(n), rows = n <= 8 ? 1 : 2, cols = Math.ceil(n / rows); this.W = R(1600 * k); this.H = R(900 * k); const top = 88 * k, rh = (this.H - top - 10) / rows, sp = Math.min(400, (this.W - 40) / cols); this.b1 = R(Math.min(sp * 0.8, rh / (LANG + 0.62))); this.sp = R(sp); this.r = R(Math.min(this.b1 * 0.27, 54));
    this.c = s.map((_, i) => { const q = Math.floor(i / cols), m = Math.min(cols, n - q * cols); return [R(this.W / 2 + (i % cols - (m - 1) / 2) * sp), R(top + q * rh + this.b1 * (LANG + 0.12))]; }); // banans mitt och övertrampslinjen
    this.sum = s.map(() => 0); this.strike = s.map(() => 0); this.forsta = s.map(() => 0); this.omg = 1; this.nr = 1; this.a = s.map(() => 0); this.k = s.map(() => null); this.mask = s.map(() => 1023); this.nya();
  }
  init() { return { c: this.c, b: this.b1, r: this.r, sp: this.sp, k: this.k.map((q) => q && { v: q.vag, f: q.f }) }; } // k: för den som kommer in mitt i ett kast
  nya() { // nästa kast. Den som slog alla i det första står över det andra
    this.st = 'sikta'; this.until = this.t + AIM[this.nr - 1]; this.k.fill(null); this.a.fill(0); this.hall = this.seats.map(() => 0); this.fall = this.seats.map(() => 0); this.plan = this.seats.map(() => null); this.kan = this.mask.map((m) => m > 0);
    this.padAll((i) => (this.kan[i] ? { type: 'bowla', key: 'bowla', go: this.t > 0 ? 1 : 0, nr: this.nr } : { type: 'bowla', key: 'bowla', go: 0, text: 'Alla käglor! Vila nu.' }));
  }
  move(i, x) { if (this.kan[i] && !this.k[i] && !this.hall[i]) this.a[i] = clamp(x, -1, 1); }
  btn(i, d) { if (this.kan[i] && !this.k[i]) this.hall[i] = d ? 1 : 0; }
  // Mobilen skickar siktet den visade när knappen trycktes in och svingens fart, så att nätet inte kan ändra kastet
  answer(i, v) { if (!Array.isArray(v) || !this.kan[i] || this.k[i] || this.st !== 'sikta' || this.t <= 0 || !Number.isFinite(v[0]) || !Number.isFinite(v[1])) return; this.a[i] = clamp(v[0], -1, 1); this.slapp(i, clamp(v[1], 0, 1)); }
  slapp(i, kraft) { // hela kastet skickas en gång, sedan spelar skärmarna upp det
    const k = (this.k[i] = kast(this.mask[i], this.a[i], kraft)); k.t0 = this.t; k.fore = this.mask[i]; this.mask[i] = k.kvar; this.fall[i] = antal(k.fore) - antal(k.kvar); this.hall[i] = 0; this.ev('rull', { i, v: k.vag, f: k.f }); this.pad(i, { type: 'bowla', key: 'bowla', go: 0, text: 'Titta på bollen!' });
  }
  bot(i, sk) {
    if (this.st !== 'sikta' || !this.kan[i] || this.k[i]) return; const e = 1.1 - sk;
    if (!this.plan[i]) { let mal = Math.random() < 0.5 ? 0.13 : -0.13; if (this.nr === 2) { const q = KAGLOR.filter((_, j) => this.mask[i] & (1 << j)), [x, y] = q[Math.floor(Math.random() * q.length)]; mal = x * FRAM / y / BRED; } this.plan[i] = { at: this.t + rnd(1.6, 5), a: clamp(mal + gauss() * (0.12 + e * 0.38), -1, 1), k: rnd(0.55, 1) }; }
    const p = this.plan[i]; this.a[i] += (p.a - this.a[i]) * 0.3 + gauss() * 0.02; if (this.t > p.at - 0.6) this.hall[i] = 1; if (this.t > p.at) { this.a[i] = p.a; this.slapp(i, p.k); }
  }
  update() {
    if (this.st === 'sikta') {
      if (!this.go1) { this.go1 = 1; this.nya(); }
      if (this.t >= this.until) this.k.forEach((k, i) => { if (!k && this.kan[i]) this.slapp(i, 0.6); }); // den som inte hann kastar ändå, dit pilen pekar
      if (this.k.every((k, i) => !this.kan[i] || (k && this.t > k.t0 + k.tid + 0.25))) {
        this.st = 'visa'; this.until = this.t + 2; this.k.forEach((k, i) => { if (!this.kan[i]) return; const n = this.fall[i]; this.sum[i] += n; if (this.nr === 1) { this.forsta[i] += n; if (!this.mask[i]) this.strike[i]++; } }); this.ev('visa', { b: Math.max(...this.fall) });
      }
    } else if (this.t >= this.until) {
      if (this.nr === 1 && this.mask.some((m) => m)) { this.nr = 2; return this.nya(); }
      if (this.omg >= OMG) return this.end(); this.omg++; this.nr = 1; this.mask.fill(1023); this.ev('round', { r: this.omg }); this.nya();
    }
  }
  get left() { return 500; } // egen klocka på skärmen
  finish() { this.sum.forEach((v, i) => { this.scores[i] = v; this.tie[i] = this.strike[i] * 100 + this.forsta[i]; this.notes[i] = `${v} käglor${this.strike[i] ? `, ${this.strike[i]} strike` : ''}`; }); }
  // p: x, y, sikte, läge (5 = håller inne), stående käglor före kastet, summan, käglor i kastet, hundradelar sedan kastet (-1 = inte kastat)
  snap() {
    return { p: this.c.map(([x, y], i) => [x, y, R1(this.a[i] * 100), this.hall[i] ? 5 : this.kan[i] ? 0 : 6, this.k[i] ? this.k[i].fore : this.mask[i], this.sum[i], this.fall[i], this.k[i] ? R((this.t - this.k[i].t0) * 100) : -1]), st: this.st === 'visa' ? 1 : 0, r: this.omg, nr: this.nr, left: this.st === 'sikta' && this.kan.some((q, i) => q && !this.k[i]) ? Math.ceil(Math.max(0, this.until - this.t)) : 0 };
  }
}
