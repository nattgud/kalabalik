// Färgjakten: rikta kameran mot något i rätt färg. Mobilen avgör färgen själv (public/js/kamera.js) och skickar bara att den hittat.
import { Game, rnd, clamp, shuffle, lineup } from './base.js';
const TID = 20, SENT = 0.4; // sekunder per färg, och hur länge vi väntar på besked från långsamma nät
export default class Fargjakt extends Game {
  static meta = { id: 'fargjakt', name: 'Färgjakten', rule: 'Hitta en sak i rätt färg i rummet och rikta kameran mot den! Snabbast får flest poäng.', cat: 'fart', pad: 'farga', min: 2, rot: 'hojd', level: 1, aktiv: true, kamera: true };
  constructor(s) { super(s); this.limit = 200; this.botRate = [0.1, 0.2]; const l = lineup(this.n, 470, 760); this.r = l.r; this.at = l.at; this.farger = shuffle([0, 1, 2, 3, 4]); this.round = 0; this.sum = s.map(() => 0); this.vinst = s.map(() => 0); this.newRound(); }
  init() { return { r: this.r }; }
  newRound() { this.round++; this.f = this.farger[this.round - 1]; this.tid = this.seats.map(() => 0); this.go = false; this.klar = 0; this.fick = this.seats.map(() => 0); this.bott = this.seats.map((s) => (Math.random() < 0.13 - s.skill * 0.1 ? 99 : rnd(4.2, 15 - s.skill * 8))); this.visa(); }
  visa() { this.padAll((i) => ({ type: 'farga', key: 'f' + this.round, f: this.f, go: this.go && !this.tid[i] && !this.klar ? 1 : 0, a: this.a, n: this.tid[i] ? this.plats(i) : 0, s: this.klar ? 1 : 0 })); }
  plats(i) { return 1 + this.tid.filter((t) => t && t < this.tid[i]).length; }
  answer(i, v) { if (v !== 1 || !this.go || this.klar || this.tid[i]) return; const s = this.seats[i].bot ? this.t - this.t0 : (this.sedan(i) ?? this.t - this.lag(i) - this.t0); this.tid[i] = clamp(s, 0.2, TID); this.ev('hitt', { i }); this.visa(); }
  bot(i) { if (this.go && !this.tid[i] && this.t - this.t0 > this.bott[i]) this.answer(i, 1); }
  update() {
    if (!this.go) { this.go = true; this.t0 = this.t; this.a = this.klockan(0); this.visa(); this.ev('ny'); }
    const s = this.t - this.t0, h = this.tid.filter(Boolean).length; if (h >= Math.min(3, this.n - 1) && !this.sista) this.sista = s + 5; // tre har hittat: fem sekunder till för de andra
    if (!this.klar && (h === this.n || s > Math.min(TID, this.sista || 99) + SENT)) { this.klar = this.t + 3; this.tid.forEach((t, i) => { this.sum[i] += t || TID; if (!t) return; const p = this.plats(i); if (p === 1) this.vinst[i]++; this.fick[i] = Math.max(1, 4 - p); this.scores[i] += this.fick[i]; }); this.visa(); this.ev('klar'); }
    if (this.klar && this.t > this.klar) { this.sista = 0; if (this.round >= 5) return this.end(); this.newRound(); this.hold = 3; }
  }
  get left() { return this.go && !this.klar ? Math.max(0.1, Math.min(TID, this.sista || 99) - (this.t - this.t0)) : 500; }
  finish() { this.scores.forEach((p, i) => { this.tie[i] = -this.sum[i]; this.notes[i] = `${p} poäng, först ${this.vinst[i]} av ${this.round}`; }); }
  snap() { return { p: this.at.map(([x, y], i) => [x, y, 0, 0, this.tid[i] ? this.plats(i) : 0, this.scores[i], this.fick[i]]), f: this.f, r: this.round, k: this.klar ? 1 : 0, g: this.go ? 1 : 0 }; }
}
