// Sifferjakten: tryck på talen i ordning, snabbast totalt vinner
import { Stages, rnd, shuffle, sec } from './base.js';
const SIZE = [[2, 8], [2, 10], [3, 12], [3, 14], [4, 16]], MAX = 30; // spalter och antal tal: två fler för varje runda
export default class Siffror extends Stages {
  static meta = { id: 'siffror', name: 'Sifferjakten', rule: 'Tryck på 1, 2, 3 och så vidare i rätt ordning. Snabbast vinner!', cat: 'fart', pad: 'choice', min: 2, rot: 'hojd', level: 1 };
  constructor(s) { super(s); this.r = 0; this.sum = s.map(() => 0); this.wins = s.map(() => 0); this.m = SIZE[0][1]; this.k = s.map(() => 0); this.tm = s.map(() => null);
    // Talen delas ut först när nedräkningen är slut: ingen ska kunna leta i förväg
    this.padAll({ type: 'msg', big: 'Gör dig redo!', text: 'Talen kommer när det börjar.' }); this.stage('ready', 0, () => this.next()); }
  next() {
    if (this.r >= SIZE.length) return this.end(); const [c, n] = SIZE[this.r++]; this.c = c; this.m = n; this.g = shuffle([...Array(n).keys()]).map((x) => x + 1); this.gg = this.seats.map(() => this.g); /* gg: varje spelares tal, sabotaget byter plats på två */
    this.k = this.seats.map(() => 0); this.tm = this.seats.map(() => null); this.ice = this.seats.map(() => 0); this.bt = this.seats.map(() => rnd(0.4, 1.2)); this.seats.forEach((_, i) => this.tell(i)); this.stage('run', MAX, () => this.show());
  }
  tell(i, x) { this.pad(i, { type: 'choice', q: `Tryck på ${this.k[i] + 1}`, opts: this.gg[i].map(String), style: 'nums', cols: this.c, key: this.r, done: this.k[i], ...x }); }
  answer(i, v) {
    if (this.st !== 'run' || this.tm[i] !== null || this.ice[i] > this.t || !(v >= 0 && v < this.m)) return; const x = this.gg[i][v]; if (x <= this.k[i]) return;
    if (x !== this.k[i] + 1) { this.ice[i] = this.t + 0.9; return this.tell(i, { bad: v, cool: 900 }); }
    if (++this.k[i] < this.m) return this.tell(i);
    this.tm[i] = Math.max(0.1, this.tagit(i, this.now - this.stStart)); const best = this.tm.every((y) => y === null || y >= this.tm[i]), first = this.tm.filter((y) => y !== null).length === 1; if (first) { this.wins[i]++; this.stEnd = Math.min(this.stEnd, this.t + 10); }
    this.pad(i, { type: 'msg', tone: 'good', big: best ? 'Först!' : 'Klar!', text: sec(this.tm[i], 2) }); this.ev('done', { i }); if (this.tm.every((y) => y !== null)) this.hurry(0.8);
  }
  bot(i, sk) { if (this.st === 'run' && this.tm[i] === null && this.stT > this.bt[i]) { // Ibland ser man bara inte talet, och någon gång trycker man bredvid
    if (Math.random() < 0.035 * (1.3 - sk)) { this.bt[i] = this.stT + rnd(1.2, 2); this.answer(i, Math.floor(rnd(this.m))); return; }
    this.bt[i] = this.stT + rnd(0.65, 1.8 - sk * 0.7) + (Math.random() < 0.14 ? rnd(0.8, 2.6) : 0); this.answer(i, this.gg[i].indexOf(this.k[i] + 1)); } }
  // Den som inte hann klart får rundans tid plus tillägg för varje tal som saknas
  show() { this.tm.forEach((y, i) => { this.sum[i] += y ?? this.stT + (this.m - this.k[i]); if (y === null) this.pad(i, { type: 'msg', tone: 'bad', big: 'Tiden är ute', text: `Du kom till ${this.k[i]} av ${this.m}.` }); }); this.ev('show'); this.stage('show', 2.8, () => this.breath(this.r >= SIZE.length)); }
  finish() { this.sum.forEach((v, i) => { this.scores[i] = -v; this.notes[i] = `${sec(v)} totalt`; }); }
  snap() { return { st: this.st, r: Math.max(1, this.r), of: SIZE.length, m: this.m, k: this.k, tm: this.tm.map((y) => (y === null ? null : Math.round(y * 100) / 100)) }; }
}
