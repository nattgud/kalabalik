// Månlandningen: raketen faller. Håll inne för att bromsa och landa mjukt innan bränslet tar slut.
import { Game, R, R1, rnd, grow, bodyR, sec } from './base.js';
export const ACC = 390, MJUKT = 105, TANK = 2.7; // motorns kraft, högsta fart vid landning, och sekunder bränsle
const ROUNDS = 5;
export default class Mane extends Game {
  static meta = { id: 'mane', name: 'Månlandningen', rule: 'Håll inne för att bromsa raketen. Landa mjukt, och så snabbt du kan! Bränslet räcker inte länge.', cat: 'tajming', pad: 'button', min: 2, near: true, rot: 'bredd', level: 2 };
  constructor(s) { super(s); this.limit = 120; this.botRate = [0.03, 0.05]; const k = (this.k = grow(this.n)); this.W = R(1600 * k); this.H = R(900 * k); this.lane = (this.W - (this.n > 16 ? 60 : 260 * k)) / this.n; /* plats till höger för mobilens knapp */ this.r = Math.min(bodyR(this.n), R(this.lane * 0.42)); this.y1 = this.H - 80; this.y0 = 150 * k; this.pts = s.map(() => 0); this.sum = s.map(() => 0); this.land = s.map(() => 0); this.best = s.map(() => 99); this.down = s.map(() => 0); this.round = 0; this.padAll({ type: 'button', label: 'Bromsa', icon: 'up' }); this.next(); }
  next() {
    if (this.round >= ROUNDS) return this.end(); this.round++; this.t0 = this.t; this.until = this.t + 11; this.show = 0; this.g = R([150, 175, 130, 205, 165][this.round - 1] * this.k); this.a = R(ACC * this.k); // månen drar olika hårt varje omgång, lika för alla
    this.b = this.seats.map((_, i) => ({ x: R(30 + (i + 0.5) * this.lane), y: this.y0, v: 0, fu: TANK, st: 0, burn: 0, got: 0, err: null })); if (this.round > 1) { this.hold = 1.2; this.ev('round', { r: this.round }); }
  }
  get max() { return MJUKT * this.k; }
  init() { return { y1: this.y1, r: this.r, lane: this.lane, max: this.max, tank: TANK }; }
  get holds() { return true; }
  btn(i, d) { this.down[i] = d ? 1 : 0; }
  bot(i, sk) { const b = this.b[i]; if (b.st) return; if (b.err === null) b.err = rnd(-0.55, 1) * (1.15 - sk) * 0.42; const h = this.y1 - this.r - b.y, stop = (b.v * b.v - (this.max * 0.6) ** 2) / 2 / (this.a - this.g); this.down[i] = b.v > this.max * 0.62 && h < stop * (1 + b.err) + 14 * this.k ? 1 : 0; }
  update(dt) {
    this.b.forEach((b, i) => {
      if (b.st) return; b.burn = this.down[i] && b.fu > 0 ? 1 : 0; if (b.burn) b.fu -= dt; b.v += (this.g - (b.burn ? this.a : 0)) * dt; b.y += b.v * dt; if (b.y < 90 * this.k) { b.y = 90 * this.k; b.v = Math.max(0, b.v); }
      const lim = this.y1 - this.r; if (b.y < lim) return; const over = b.v > 0 ? (b.y - lim) / b.v : 0; b.y = lim; b.burn = 0; b.time = this.t - this.t0 - over;
      if (b.v <= this.max) { b.st = 3; this.land[i]++; this.sum[i] += b.time; this.best[i] = Math.min(this.best[i], b.time); this.ev('landat', { x: b.x, y: R(b.y), i, s: sec(b.time) }); } else { b.st = 2; this.ev('krasch', { x: b.x, y: R(b.y), i }); }
    });
    if (!this.show && (this.b.every((b) => b.st) || this.t > this.until)) { // snabbast mjuka landning ger mest
      this.show = this.t + 2; const o = this.b.filter((b) => b.st === 3); this.b.forEach((b, i) => { b.got = b.st === 3 ? this.n - o.filter((q) => q.time < b.time).length : 0; this.pts[i] += b.got; });
    }
    if (this.show && this.t >= this.show) this.next();
  }
  selfRules() { return { m: 'mane', a: this.a, r: this.r }; }
  selfAt(i) { const b = this.b[i]; return [b.x, R1(b.y), R(b.v), Math.max(0, R(b.fu * 100) / 100), b.st, this.g]; }
  get left() { return 500; } // ingen klocka på skärmen
  finish() { this.pts.forEach((p, i) => { this.scores[i] = p; this.tie[i] = this.land[i] * 1000 - this.sum[i]; this.notes[i] = `${this.land[i]} av ${ROUNDS} landningar${this.land[i] ? ` · bäst ${sec(this.best[i])}` : ''}`; }); }
  snap() { return { p: this.b.map((b, i) => [b.x, R(b.y), 0, b.st, R(b.v), Math.max(0, R(b.fu / TANK * 100)), b.burn, b.got, this.pts[i]]), r: this.round, v: this.show ? 1 : 0 }; }
}
