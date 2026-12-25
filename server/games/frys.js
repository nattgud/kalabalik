// Frys!: dansa medan musiken spelar och stå blickstilla när den tystnar. Sist kvar vinner.
// Mobilen avgör själv om den rör sig (public/js/rorelse.js) och skickar bara när det börjar och slutar. Samma signal kommer från knappen.
import { Game, Survival, VARSEL, R, rnd, clamp, lineup } from './base.js';
const FULL = 1.6, TOM = 1.5, NOG = 0.3, SENT = 0.75; // sekunder att fylla och tömma dansmätaren, hur full den måste vara, och hur länge servern väntar på långsamma besked
export default class Frys extends Survival(Game) {
  static meta = { id: 'frys', name: 'Frys!', rule: 'Dansa med mobilen i handen när musiken spelar. Stå blickstilla när den tystnar! Rör du dig, eller fryser sist, åker du ut.', cat: 'fart', pad: 'frys', min: 2, rot: 'hojd', level: 1, aktiv: true };
  constructor(s) { super(s); this.limit = 170; this.botRate = [0.03, 0.06]; const l = lineup(this.n, 380, 760); this.r = l.r; this.at = l.at; this.mov = s.map(() => false); this.stop = s.map(() => 0); this.brain = s.map(() => ({})); this.restart(); }
  init() { return { r: this.r }; }
  restart() { this.lap = 0; this.mov.fill(false); this.pads.fill(null); this.dance(); }
  get holds() { return true; }
  show() { this.alive.forEach((a, i) => { if (a) this.pad(i, { type: 'frys', key: 'frys', st: this.st, a: this.a }); }); }
  dance() { this.st = 'd'; this.a = 0; this.lap++; this.bar = this.seats.map(() => 0); this.until = this.t + rnd(3.6, 7); this.show(); if (this.lap > 1) this.ev('musik'); }
  get grace() { return Math.max(0.85, 1.25 - this.lap * 0.07); } // så här snabbt måste man ha stannat
  freeze() {
    this.st = 'f'; this.at0 = this.t; this.done = false; this.late = -1; this.until = this.t + this.grace + SENT + rnd(0.9, 2); this.stop = this.mov.map((m) => (m ? 99 : 0)); this.gag = Math.random() < 0.6 ? this.t + this.grace + rnd(0.2, 1) : 0; this.ev('tyst'); this.show();
    this.bar.forEach((b, i) => { if (this.alive[i] && b < NOG) { this.ev('ute', { i, lat: 1 }); this.out(i, 'Du måste dansa när musiken spelar!'); } });
    this.brain.forEach((b, i) => { const sk = this.seats[i].skill; b.off = this.t + rnd(0.32, 1.05 - sk * 0.35); b.slip = Math.random() < 0.2 * (1.15 - sk) ? this.t + this.grace + rnd(0.1, 1.2) : 0; });
  }
  btn(i, d) {
    if (d === this.mov[i] && !(this.st === 'f' && !d)) return; const s = this.seats[i].bot && !d ? this.brain[i].off - this.at0 : this.sedan(i) ?? this.t - this.lag(i) - this.at0; this.mov[i] = d; if (this.st !== 'f' || this.done || !this.alive[i] || this.pause) return;
    if (d) { if (s > this.grace) this.caught(i); else this.stop[i] = 99; } else { this.stop[i] = clamp(s, 0, 90); if (s > this.grace) this.caught(i); }
  }
  caught(i) { this.stop[i] = Math.max(this.stop[i], this.grace); if (this.aliveCount > 1 || this.alive[i]) { this.ev('ute', { i }); this.out(i, 'Du rörde dig!'); } }
  bot(i) { const b = this.brain[i]; if (!this.alive[i]) return; if (this.st === 'd') { if (this.t > (b.on || 0)) { this.mov[i] = Math.random() < 0.86; b.on = this.t + rnd(0.3, 0.8); } } else if (b.slip && this.t > b.slip) { b.slip = 0; this.btn(i, true); } else if (this.mov[i] && this.t > b.off) this.btn(i, false); }
  update(dt) {
    if (this.pause) return this.checkEnd();
    if (this.st === 'd') { this.bar = this.bar.map((b, i) => clamp(b + (this.mov[i] ? dt / FULL : -dt / TOM), 0, 1)); if (!this.a && this.until - this.t <= VARSEL) { this.a = this.klockan(this.until - this.t); this.ev('snart', { a: this.a }); this.show(); } if (this.t >= this.until) this.freeze(); return this.checkEnd(); }
    const s = this.t - this.at0; if (this.gag && this.t > this.gag) { this.gag = 0; this.ev('gag', { g: Math.floor(rnd(4)) }); }
    if (!this.done && s > this.grace + SENT) this.alive.forEach((a, i) => { if (a && this.mov[i]) this.caught(i); });
    if (!this.done && this.t >= this.until) { // Alla stod still: då åker den som frös sist, så att det alltid tar slut
      this.done = true; const live = [...this.alive.keys()].filter((i) => this.alive[i]);
      if ((this.lap >= 3 || this.n > 10) && live.length > 1 && !this.wentOut()) { const worst = [...live].sort((a, b) => this.stop[b] - this.stop[a]).slice(0, Math.max(1, Math.round(live.length / 6))).filter((i) => this.stop[i] > 0); if (worst.length < live.length) for (const i of worst) { this.ev('ute', { i, sist: R(this.stop[i] * 100) }); this.out(i, 'Du frös sist av alla.'); } }
      this.until = this.t + 0.9; return this.checkEnd();
    }
    if (this.done && this.t >= this.until && this.aliveCount > 1) this.dance(); this.checkEnd();
  }
  wentOut() { return this.outT.some((v, i) => !this.alive[i] && v >= R(this.at0 * 30)); }
  edge(i) { return clamp(1 - this.stop[i] / 100, 0, 1) * 0.9; } // åkte flera ut samtidigt: den som frös först
  get left() { return 500; }
  snap() { return { p: this.at.map(([x, y], i) => [x, y, 0, this.alive[i] ? 0 : 1, this.mov[i] ? 1 : 0, R(this.bar[i] * 20)]), s: this.pause ? 'p' : this.st, g: this.st === 'f' && this.t - this.at0 < this.grace ? 1 : 0, a: this.a, r: this.round, v: this.lap }; }
}
