// Udda ute: hitta den som inte är som de andra
import { Stages, R, rnd, shuffle, int, sec } from './base.js';
import { PAR } from '../data/saker.js';
export default class Udda extends Stages {
  static meta = { id: 'udda', name: 'Udda ute', rule: 'En av bilderna är inte som de andra. Tryck på den först!', cat: 'klurigt', pad: 'choice', min: 2, rot: 'hojd', level: 2, count: 1.5 };
  constructor(s) { super(s); this.r = 0; this.sum = s.map(() => 0); this.found = s.map(() => 0); this.pairs = shuffle(PAR); this.c = 4; this.g = []; this.res = s.map(() => null); // bilderna visas först när det går att trycka
    this.padAll({ type: 'msg', big: 'Gör dig redo!', text: 'Bilderna kommer när det börjar.' }); this.stage('ready', 0, () => this.next()); }
  next() {
    if (this.r >= 5) return this.end(); this.r++; const [c, r] = [[4, 4], [5, 5], [6, 6], [6, 7], [7, 8]][this.r - 1], p = shuffle(this.pairs[this.r]); this.c = c; this.k = int(0, c * r - 1);
    this.g = Array(c * r).fill(p[0]); this.g[this.k] = p[1]; this.res = this.seats.map(() => null); this.freeze = this.seats.map(() => 0); const lik = rnd(0.7, 1.5); this.plan = this.seats.map((q) => 1.7 - Math.log(1 - Math.random()) * (1.6 + this.r * 1.15) * lik * (1.5 - q.skill)); // ögat letar på måfå: ibland direkt, ibland aldrig
    this.padAll({ type: 'choice', q: 'Vilken är udda?', opts: this.g, style: 'bilder', cols: c, key: this.r }); this.stage('find', 14, () => this.show());
  }
  answer(i, v) {
    if (this.st !== 'find' || this.res[i] !== null || this.freeze[i] > this.t) return;
    if (v !== this.k) { this.freeze[i] = this.t + 1.4; this.pad(i, { type: 'choice', q: 'Fel! Vänta lite …', opts: this.g, style: 'bilder', cols: this.c, key: this.r, q0: 'Vilken är udda?', bad: v, cool: 1400 }); this.ev('wrong', { i }); return; }
    const x = Math.max(0.1, this.now - this.stStart - this.lag(i)); this.tie[i] -= x; this.res[i] = R(x * 100) / 100; this.found[i]++; this.sum[i] += R(1000 * (1 - this.res[i] / 18)); this.pad(i, { type: 'msg', tone: 'good', big: 'Hittad!', text: `${sec(this.res[i])}` }); this.ev('hit', { i });
    if (this.res.every((x) => x !== null)) this.hurry();
  }
  bot(i, sk) { if (this.st !== 'find' || this.stT < this.plan[i] || this.res[i] !== null) return; if (Math.random() < 0.13 - sk * 0.12) { this.plan[i] = this.stT + rnd(1.8, 4); this.answer(i, int(0, this.g.length - 1)); } else this.answer(i, this.k); }
  show() { this.res.forEach((v, i) => { if (v === null) this.pad(i, { type: 'msg', tone: 'bad', big: 'Tiden är ute', text: '' }); }); this.stage('show', 2.4, () => this.breath(this.r >= 5)); }
  finish() { this.sum.forEach((v, i) => { this.scores[i] = v; this.notes[i] = `${this.found[i]} av 5 hittade`; }); }
  snap() { return { st: this.st, r: this.r, c: this.c, g: this.g, k: this.st === 'show' ? this.k : -1, res: this.res }; }
}
