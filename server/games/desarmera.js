// Bombröjaren: lägg ner mobilen på bordet så mjukt det går innan tiden är slut. Mobilen mäter hur fort den gick i bordet, i cm/s (public/js/rorelse.js).
import { Game, R, rnd, clamp, gauss, lineup } from './base.js';
const TID = [9, 7, 5.5], SENT = 1.2; // SENT: mobilen behöver ligga still en stund innan den vet att den ligger, och beskedet ska hinna fram
export const PANG = 75; // cm/s. Så fort går det om man släpper mobilen från knappt tre centimeter
export default class Desarmera extends Game {
  static meta = { id: 'desarmera', name: 'Bombröjaren', rule: 'Mobilen är en bomb! Lägg ner den på bordet så MJUKT du kan innan tiden är slut. Minst stöt vinner.', cat: 'tajming', pad: 'lagg', min: 2, rot: 'hojd', level: 2, aktiv: true };
  constructor(s) { super(s); this.limit = 90; this.botRate = [0.08, 0.12]; const l = lineup(this.n, 400, 760); this.r = l.r; this.at = l.at; this.round = 0; this.sum = s.map(() => 0); this.basta = s.map(() => 999); this.newRound(); }
  init() { return { r: this.r, p: PANG }; }
  newRound() { this.round++; this.st = this.seats.map(() => 0); this.v = this.seats.map(() => 0); this.go = false; this.klar = 0; this.fick = this.seats.map(() => -1); this.T = TID[this.round - 1]; this.plan = this.seats.map((s) => ({ t: rnd(this.T * 0.45, this.T * 0.92 + (Math.random() < 0.09 ? 1.2 : 0)), v: Math.random() < 0.07 ? rnd(76, 95) : clamp(R(13 + (1 - s.skill) * 26 + gauss() * 11), 5, 70) })); this.visa(); }
  visa(i) { const f = (j) => ({ type: 'lagg', key: 'b' + this.round, go: this.go && !this.klar && !this.st[j] ? 1 : 0, s: this.T, a: this.slutA, st: this.st[j], v: this.v[j], n: this.klar ? this.fick[j] : -1 }); if (i === undefined) this.padAll(f); else this.pad(i, f(i)); }
  answer(i, v) { if (!this.go || this.klar || this.st[i] || !Number.isFinite(v)) return; const t = this.seats[i].bot ? this.t : this.t - this.lag(i); if (t - this.t0 > this.T) return this.pang(i, 1); this.v[i] = R(clamp(v, 1, 300)); if (this.v[i] >= PANG) return this.pang(i); this.st[i] = 1; this.ev('lagd', { i, v: this.v[i] }); this.visa(i); }
  pang(i, sen) { this.st[i] = 2; this.ev('pang', { i, s: sen ? 1 : 0 }); this.visa(i); }
  bot(i) { const p = this.plan[i]; if (this.go && !this.st[i] && this.t - this.t0 > p.t) this.answer(i, p.v); }
  update() {
    if (!this.go) { this.go = true; this.t0 = this.t; this.slutA = this.klockan(this.T); this.visa(); this.ev('tick'); }
    const s = this.t - this.t0; if (!this.klar && (s > this.T + SENT || this.st.every(Boolean))) {
      this.st.forEach((x, i) => { if (!x) this.pang(i, 1); }); this.klar = this.t + 3.2; const o = (i) => (this.st[i] === 1 ? this.v[i] : 999);
      this.fick = this.st.map((x, i) => (x === 1 ? 1 + this.st.filter((_, j) => o(j) > o(i)).length : 0)); this.fick.forEach((p, i) => { this.scores[i] += p; this.sum[i] += Math.min(300, o(i)); this.basta[i] = Math.min(this.basta[i], o(i)); }); const b = Math.max(...this.fick); this.visa(); this.ev('klar', { b: b > 0 ? this.fick.flatMap((p, i) => (p === b ? [i] : [])) : [] });
    }
    if (this.klar && this.t > this.klar) { if (this.round >= 3) return this.end(); this.newRound(); this.hold = 3; }
  }
  get left() { return this.go && !this.klar ? Math.max(0.1, this.T - (this.t - this.t0)) : 500; }
  finish() { this.scores.forEach((p, i) => { this.tie[i] = -this.sum[i]; this.notes[i] = this.basta[i] < 999 ? `${p} poäng, mjukast ${this.basta[i]} cm/s` : 'Smällde varje gång!'; }); }
  snap() { return { p: this.at.map(([x, y], i) => [x, y, 0, 0, this.st[i], this.v[i], this.fick[i], this.scores[i]]), r: this.round, k: this.klar ? 1 : 0, u: this.go && !this.klar ? Math.max(0, R((this.T - (this.t - this.t0)) * 10)) : 0 }; }
}
