// Otroligt men sant: snabba rätta svar ger mest
import { Stages, R, rnd, shuffle, clamp } from './base.js';
import { QUIZ } from '../data/quiz.js';
let deck = [];
export default class Quiz extends Stages {
  static meta = { id: 'quiz', name: 'Otroligt men sant', rule: 'Vilket svar är sant? Det låter ofta påhittat. Rätt och snabbt ger mest!', cat: 'quiz', pad: 'choice', min: 2, level: 2, count: 1.5 };
  constructor(s) { super(s); this.r = 0; this.sum = s.map(() => 0); this.ok = s.map(() => 0); if (deck.length < 6) deck = shuffle(QUIZ); this.qs = deck.splice(0, 6); this.next(); }
  next() {
    if (this.r >= 6) return this.end(); const [q, ...a] = this.qs[this.r++]; this.q = q; this.o = shuffle(a); this.k = this.o.indexOf(a[0]); this.a = this.seats.map(() => null); this.w = this.seats.map(() => 0); this.plan = this.seats.map((x) => rnd(1.5, 7 - x.skill * 2));
    this.padAll({ type: 'choice', q, opts: this.o, style: 'color', cols: 1, key: this.r }); this.stage('ask', 14, () => this.show());
  }
  answer(i, v) { if (this.st !== 'ask' || this.a[i] !== null || !(v >= 0 && v < 4)) return; this.a[i] = v; if (v === this.k) this.tie[i] -= this.now - this.stStart - this.lag(i); this.w[i] = v === this.k ? R(500 + 500 * clamp(1 - (this.stT - this.lag(i)) / 14, 0, 1)) : 0; this.pad(i, { type: 'msg', big: this.o[v], text: 'Svaret är låst.', tone: 'c' + v }); this.ev('lock', { i }); if (this.a.every((x) => x !== null)) this.hurry(); }
  bot(i, sk) { if (this.st === 'ask' && this.stT > this.plan[i]) this.answer(i, Math.random() < 0.25 + sk * 0.5 ? this.k : Math.floor(rnd(4))); }
  show() { this.a.forEach((v, i) => { const ok = v === this.k; if (ok) { this.ok[i]++; this.sum[i] += this.w[i]; } this.pad(i, { type: 'msg', tone: ok ? 'good' : 'bad', big: ok ? 'Rätt!' : v === null ? 'Inget svar' : 'Fel', text: ok ? `+${this.w[i]}` : `Rätt svar: ${this.o[this.k]}` }); }); this.ev('show'); this.stage('show', 3.6, () => this.next()); }
  finish() { this.sum.forEach((v, i) => { this.scores[i] = v; this.notes[i] = `${this.ok[i]} av 6 rätt`; }); }
  snap() { return { st: this.st, r: this.r, q: this.q, o: this.o, k: this.st === 'show' ? this.k : -1, a: this.st === 'show' ? this.a : this.a.map((v) => (v === null ? null : -1)), left: this.left }; }
}
