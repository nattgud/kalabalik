// Häll saften: luta mobilen som en kanna och sluta precis vid strecket. Mobilen räknar ut hur mycket som runnit (public/js/rorelse.js),
// så att nätet aldrig avgör hur mycket som hamnar i glaset.
import { Game, R, rnd, clamp, gauss, shuffle, lineup } from './base.js';
const TID = 12, SENT = 0.5, VANTA = 2.5, MAX = 1.1, FLODE = 0.36; // VANTA: så länge får ett segt nät på sig att lämna slutmängden. FLODE: glas per sekund på full lutning, samma som i rorelse.js
export default class Saft extends Game {
  static meta = { id: 'saft', name: 'Häll saften', rule: 'Luta mobilen framåt som en kanna och häll precis till strecket. Närmast vinner, men spiller du får du noll!', cat: 'tajming', pad: 'halla', min: 2, near: true, rot: 'hojd', level: 1, aktiv: true };
  constructor(s) {
    super(s); this.limit = 120; this.botRate = [0.05, 0.05]; const n = this.n, m = n <= 8 ? 1 : n <= 18 ? 2 : 3, l = lineup(n, ...[[680, 700], [440, 800], [352, 822]][m - 1]); this.r = l.r; this.at = l.at; this.gh = [330, 200, 128][m - 1]; // glasets höjd
    this.sort = [...shuffle([0, 1, 2]), 3]; this.round = 0; this.fel = s.map(() => 0); this.newRound();
  }
  init() { return { r: this.r, gh: this.gh }; }
  // Fjärde glaset är en mugg: där ser man inte hur mycket som är i förrän efteråt
  newRound() { this.round++; this.k = this.sort[this.round - 1]; this.m = R(rnd(0.55, 0.86) * 100) / 100; this.vol = this.seats.map(() => 0); this.q = this.seats.map(() => 0); this.sen = this.seats.map(() => 0); this.go = false; this.klar = 0; this.inne = this.seats.map(() => false); this.fick = this.seats.map(() => -1); this.plan = this.seats.map((s) => ({ t: rnd(0.4, 1.8), v: clamp(this.m + gauss() * (this.k === 3 ? 0.17 : 0.1) * (1.25 - s.skill), 0.2, MAX), f: rnd(0.55, 1) })); this.visa(); }
  visa() { this.padAll({ type: 'halla', key: 'h' + this.round, go: this.go && !this.klar ? 1 : 0, k: this.k, slut: this.klar ? 1 : 0 }); }
  move(i, x, y) { if (!this.go || this.klar > 1) return; const v = clamp(x, 0, 1) * MAX; if (v > this.vol[i] && v <= FLODE * 1.35 * (this.t - this.t0) + 0.12) this.vol[i] = v; this.q[i] = clamp(y, 0, 1); if (this.q[i] > 0.02) this.sen[i] = this.t; }
  answer(i, v) { if (this.klar !== 1 || !Number.isFinite(v)) return; this.move(i, v, 0); this.inne[i] = true; } // mobilens slutmängd
  bot(i) { const p = this.plan[i]; if (!this.go || this.klar || this.t - this.t0 < p.t) return; const f = this.vol[i] >= p.v ? 0 : p.f; this.q[i] = f; if (f) { this.vol[i] = Math.min(p.v, this.vol[i] + f * FLODE * 0.05); this.sen[i] = this.t; } }
  update() {
    if (!this.go) { this.go = true; this.t0 = this.t; this.visa(); }
    if (!this.klar && (this.t - this.t0 > TID || this.vol.every((v, i) => v > 0.05 && (v > 1 || (this.q[i] <= 0.02 && this.t - this.sen[i] > 1.7))))) { this.klar = 1; this.slut = this.t + SENT; this.visa(); this.ev('stopp'); }
    if (this.klar === 1 && this.t > this.slut && (this.t > this.slut + VANTA - SENT || this.seats.every((s, i) => s.bot || s.p?.on === false || this.inne[i]))) {
      this.klar = 2; this.slut = this.t + 3.2; this.q.fill(0); let b = -1; this.vol.forEach((v, i) => { const e = v > 1 || v < 0.05 ? 0.5 : Math.abs(v - this.m); this.fel[i] += e; this.fick[i] = e >= 0.5 ? 0 : Math.max(5, R(100 - e * 350)); this.scores[i] += this.fick[i]; if (this.fick[i] > 0 && (b < 0 || e < Math.abs(this.vol[b] - this.m))) b = i; }); this.ev('visa', { b, sp: this.vol.flatMap((v, i) => (v > 1 ? [i] : [])) });
    }
    if (this.klar === 2 && this.t > this.slut) { if (this.round >= 4) return this.end(); this.newRound(); this.hold = 3; }
  }
  get left() { return this.go && !this.klar ? Math.max(0.1, TID - (this.t - this.t0)) : 500; }
  finish() { this.scores.forEach((p, i) => { this.tie[i] = -this.fel[i]; this.notes[i] = `${p} av 400 poäng`; }); }
  snap() { return { p: this.at.map(([x, y], i) => [x, y, 0, this.vol[i] > 1 ? 2 : 0, R(this.vol[i] * 1000), R(this.q[i] * 10), this.fick[i], this.scores[i]]), k: this.k, m: this.m, r: this.round, s: this.klar }; }
}
