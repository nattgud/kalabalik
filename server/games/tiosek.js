// Tio sekunder: stoppa klockan på rätt tid, utan att se den
import { Stages, R, rnd, sec, gauss } from './base.js';
export default class Tiosek extends Stages {
  static meta = { id: 'tiosek', name: 'Tidskänslan', rule: 'Stoppa klockan på exakt rätt tid. Efter tre sekunder göms den!', cat: 'tajming', pad: 'button', min: 2, level: 2, count: 1.5 };
  constructor(s) { super(s); this.r = 0; this.err = s.map(() => 0); this.best = s.map(() => 99); this.botRate = [0.02, 0.03]; this.tempo = s.map((q) => gauss() * 0.17 * (1.35 - q.skill)); this.next(); }
  next() {
    if (this.r >= 3) return this.end(); this.r++; this.a = 0; this.goal = R(rnd([5, 7, 9][this.r - 1], [7, 10, 13][this.r - 1]) * 2) / 2; this.res = this.seats.map(() => null);
    // Man räknar rätt så länge klockan syns. Sedan räknar var och en i sin egen takt, för fort eller för sakta
    this.plan = this.seats.map((q, i) => 3 + (this.goal - 3) * Math.max(0.3, 1 + this.tempo[i] + gauss() * 0.1 * (1.35 - q.skill)) + gauss() * 0.15); this.padAll({ type: 'msg', big: sec(this.goal), text: 'Gör dig redo …' }); this.stage('ready', 2.8, () => this.run());
  }
  run() { this.padAll({ type: 'button', label: 'Stopp!', sub: `Mål: ${sec(this.goal)}`, icon: 'stop', key: this.r }); this.ev('go'); this.stage('run', this.goal + 4, () => this.show()); }
  tick() { this.varsla('ready'); } // klockan startar i samma ögonblick på alla skärmar
  show() { this.res.forEach((v, i) => { if (v === null) this.tie[i] -= 5; const e = v === null ? 5 : Math.min(5, Math.abs(v - this.goal)); this.err[i] += e; this.best[i] = Math.min(this.best[i], e); if (v === null) this.pad(i, { type: 'msg', tone: 'bad', big: 'Försent!', text: '' }); }); this.ev('show'); this.stage('show', 4.5, () => this.next()); }
  btn(i, d) { if (!d || this.st !== 'run' || this.res[i] !== null) return; const v = Math.max(0, this.sedan(i) ?? this.now - this.stStart - this.lag(i)); this.res[i] = R(v * 100) / 100; this.tie[i] -= Math.abs(v - this.goal); this.pad(i, { type: 'msg', big: 'Stoppad!', text: 'Hur nära kom du?' }); this.ev('stop', { i }); if (this.res.every((x) => x !== null)) this.hurry(0.7); }
  bot(i) { if (this.st === 'run' && this.stT >= this.plan[i]) this.btn(i, true); }
  get left() { return 0; }
  finish() { this.err.forEach((e, i) => { this.scores[i] = -R(e * 100); this.notes[i] = `Bäst: ${sec(this.best[i], 2)} fel`; }); }
  snap() { return { st: this.st, r: this.r, goal: this.goal, a: this.a, c: this.st === 'run' && this.stT < 3 ? R(this.stT * 100) / 100 : null, res: this.st === 'show' ? this.res : this.res.map((v) => (v === null ? null : 0)) }; }
}
