// Snabbdraget: tryck när det står NU, inte när det står något annat
import { Stages, R, rnd, pick, clamp } from './base.js';
const FAKES = ['NUDLAR!', 'NÄ!', 'SNART…', 'VÄNTA!', 'NYSS!', 'BANAN!', 'NUMMER!', 'INTE ÄN', 'HUNDVALP!', 'STOPP!', 'MU!'];
export default class Snabbdrag extends Stages {
  static meta = { id: 'snabbdrag', name: 'Snabbdraget', rule: 'Tryck så fort det står NU! Tryck inte på något annat ord.', cat: 'tajming', pad: 'button', min: 2, level: 1, count: 1.5 };
  constructor(s) { super(s); this.r = 0; this.best = s.map(() => 9999); this.sum = s.map(() => 0); this.botRate = [0.02, 0.04]; this.next(); }
  get rounds() { return 5; }
  get fakes() { return Math.floor(rnd(0, 3.6)); }
  next() {
    if (this.r >= this.rounds) return this.end();
    this.r++; this.res = this.seats.map(() => null); this.word = null; this.plan = []; let at = rnd(1.4, 2.6);
    for (let k = this.fakes; k > 0; k--) { this.plan.push([at, pick(FAKES.filter((f) => !this.plan.some((p) => p[1] === f)))]); at += rnd(1.1, 2.2); }
    this.goAt = this.t + at; this.plan = this.plan.map(([a, w]) => [this.t + a, w]); this.bt = this.seats.map((q) => (q.bot ? rnd(0.22, 0.62 - q.skill * 0.25) : 0)); this.false = this.seats.map((q) => q.bot && this.plan.length && Math.random() < 0.13 * (1.2 - q.skill) ? pick(this.plan)[0] + 0.3 : 0);
    this.padAll({ type: 'button', label: 'NU!', icon: 'bang', key: this.r }); this.stage('wait', at, () => this.go());
  }
  go() { this.word = 'NU!'; this.goAt = this.t; this.ev('now'); this.stage('go', 1.6, () => this.show()); }
  show() { this.res.forEach((v, i) => { this.sum[i] += v > 0 ? Math.max(100, 1000 - v) : 0; if (!(v > 0)) this.tie[i] -= 1600; if (v === null) this.pad(i, { type: 'msg', tone: 'bad', big: 'För sent!', text: '' }); }); this.word = null; this.stage('show', 2.6, () => this.next()); }
  btn(i, d) {
    if (!d || this.res[i] !== null || this.st === 'show') return; const at = this.now - this.lag(i);
    // Trycket räknas från när skärmen faktiskt visade ordet
    if (this.st === 'wait' || at < this.goAt + 0.02) { this.res[i] = -1; this.pad(i, { type: 'msg', tone: 'bad', big: 'Tjuvstart!', text: 'Vänta på ordet NU.' }); this.ev('false', { i }); }
    else { const ms = (at - this.goAt) * 1000; this.res[i] = Math.max(1, R(ms)); this.tie[i] -= ms; this.best[i] = Math.min(this.best[i], ms); this.pad(i, { type: 'msg', tone: 'good', big: `${this.res[i]} ms`, text: '' }); this.ev('hit', { i }); }
    if (this.res.every((v) => v !== null)) { if (this.st === 'go') this.hurry(0.5); else this.stage('wait', 0.6, () => this.show()); }
  }
  bot(i) { if (this.st === 'go' && this.stT > this.bt[i]) this.btn(i, true); if (this.st === 'wait' && this.false[i] && this.t > this.false[i]) this.btn(i, true); }
  tick() { if (this.st === 'wait') { this.word = null; for (const [a, w] of this.plan) if (this.t >= a && this.t < a + 0.75) this.word = w; if (this.word !== this.lw && this.word) this.ev('fake'); this.lw = this.word; } }
  get left() { return 0; }
  finish() { this.sum.forEach((v, i) => { this.scores[i] = v; this.notes[i] = this.best[i] < 9999 ? `Bäst: ${R(this.best[i])} ms` : 'Bara tjuvstarter'; }); }
  snap() { return { st: this.st, w: this.word, r: this.r, res: this.res, p: [] }; }
}
