// Fiskelyckan: håll inne för att sänka kroken, släpp för att dra upp den. Stora fiskar djupast, och akta stövlarna.
import { Game, R, rnd, clamp, grow, bodyR, pick } from './base.js';
export const NER = 360, UPP = 430;
// Fiskarna: vikt, halva längden, fart, var de simmar (0 = ytan, 1 = botten) och hur snabbt de går att dra upp
export const FISK = [{ kg: 1, w: 30, v: [80, 150], d: [0.12, 0.5], up: 520 }, { kg: 3, w: 44, v: [90, 170], d: [0.38, 0.8], up: 430 }, { kg: 8, w: 66, v: [70, 130], d: [0.74, 0.97], up: 330 }, { kg: -3, w: 32, v: [35, 70], d: [0.2, 0.95], up: 400 }, { kg: 15, w: 40, v: [230, 290], d: [0.5, 0.95], up: 430 }];
export default class Fiske extends Game {
  static meta = { id: 'fiske', name: 'Fiskelyckan', rule: 'Håll inne för att sänka kroken, släpp för att dra upp. Störst fiskar finns djupast, men akta stövlarna!', cat: 'tajming', pad: 'button', min: 2, near: true, rot: 'bredd', level: 2 };
  constructor(s) {
    super(s); this.limit = 55; this.botRate = [0.14, 0.32]; const k = grow(this.n); this.W = R(1600 * k); this.H = R(900 * k); this.y0 = R(262 * k); this.y1 = this.H - 40; this.lane = (this.W - 100) / this.n; this.r = Math.min(bodyR(this.n), R(this.lane * 0.44)); this.top = this.y0 + 26;
    this.b = s.map((_, i) => ({ x: R(50 + (i + 0.5) * this.lane), y: this.top, d: 0, c: -1, kg: 0, goal: 0, wait: 0, paus: 0 })); this.last = s.map(() => 0); this.big = s.map(() => 0); this.f = new Map(); this.id = 0; this.want = R(9 + this.n * 0.75); this.next = 0; for (let i = 0; i < this.want; i++) this.fish(rnd(100, this.W - 100));
    this.padAll({ type: 'button', label: 'Sänk', sub: 'Släpp för att dra upp', icon: 'drop' });
  }
  fish(x) { const q = Math.random(), k = q < 0.36 ? 0 : q < 0.62 ? 1 : q < 0.77 ? 2 : q < 0.96 ? 3 : 4, F = FISK[k], dir = Math.random() < 0.5 ? 1 : -1; this.f.set(++this.id, { x: x ?? (dir > 0 ? -90 : this.W + 90), y: this.y0 + 60 + rnd(...F.d) * (this.y1 - this.y0 - 90), v: rnd(...F.v) * dir, k }); }
  init() { return { y0: this.y0, y1: this.y1, top: this.top, r: this.r, lane: this.lane }; }
  get holds() { return true; }
  btn(i, d) { this.b[i].d = d ? 1 : 0; }
  bot(i, sk) {
    const b = this.b[i]; if (b.c >= 0) { b.d = 0; b.paus = this.t + FISK[b.c].w / 60 + rnd(0.2, 3) * (1.1 - sk); return; } if (this.t < b.paus) { b.d = 0; return; } // pustar ut mellan fiskarna
    if (b.wait < this.t) { b.wait = this.t + rnd(3, 6); b.goal = this.y0 + (this.y1 - this.y0) * pick(sk > 0.35 ? [0.45, 0.6, 0.85, 0.88] : [0.3, 0.45, 0.65, 0.85]); }
    let y = b.goal; for (const f of this.f.values()) { const t = (b.x - f.x) / f.v; if (f.k === 3 && t > -0.5 && t < 1.3 && Math.abs(f.y - b.y) < 95 && Math.random() < 0.1 + sk * 0.8) y = b.y + (f.y > b.y ? -140 : 140); else if (f.k !== 3 && t > 0.1 && t < 1.4 && Math.abs(f.y - b.y) < NER * t && Math.random() < sk * 0.7) y = f.y; }
    b.d = b.y < y ? 1 : 0;
  }
  update(dt) {
    this.next -= dt; if (this.f.size < this.want && this.next <= 0) { this.next = 0.12; this.fish(); }
    for (const [id, f] of this.f) { f.x += f.v * dt; if (f.x < -100 || f.x > this.W + 100) this.f.delete(id); }
    this.b.forEach((b, i) => {
      if (b.c >= 0) { b.y -= FISK[b.c].up * dt; if (b.y <= this.top) { const kg = FISK[b.c].kg; b.y = this.top; b.kg = Math.max(0, b.kg + kg); if (kg > 0) { this.last[i] = this.t; this.big[i] = Math.max(this.big[i], kg); } this.ev('upp', { x: b.x, y: this.y0, i, v: kg }); b.c = -1; } return; }
      b.y = clamp(b.y + (b.d ? NER : -UPP) * dt, this.top, this.y1 - 20); if (b.y < this.top + 25) return;
    });
    // Den krok som är närmast fiskens mun får den, inte den som råkar komma först i listan
    for (const [id, f] of this.f) { const F = FISK[f.k]; let best = -1, bd = 1e9; this.b.forEach((b, i) => { if (b.c >= 0 || b.y < this.top + 25) return; const dx = Math.abs(b.x - f.x), dy = Math.abs(b.y - f.y); if (dx < F.w * 0.9 && dy < F.w * 0.5 + 10 && dx + dy < bd) { bd = dx + dy; best = i; } }); if (best >= 0) { this.b[best].c = f.k; this.f.delete(id); this.ev('napp', { x: this.b[best].x, y: R(f.y), i: best, k2: f.k }); } }
  }
  selfRules() { return { m: 'fiske', NER, UPP, up: FISK.map((f) => f.up) }; }
  selfAt(i) { const b = this.b[i]; return [b.x, R(b.y), b.c]; }
  finish() { this.b.forEach((b, i) => { this.scores[i] = b.kg; this.tie[i] = this.big[i] * 1000 - this.last[i]; this.notes[i] = `${b.kg} kg`; }); }
  snap() { const f = {}; for (const [k, o] of this.f) f[k] = [R(o.x), R(o.y), o.k, o.v < 0 ? -1 : 1]; return { p: this.b.map((b) => [b.x, R(b.y), 0, 0, b.c, b.kg]), f }; }
}
