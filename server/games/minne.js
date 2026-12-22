// Kom ihåg!: upprepa mönstret. Ett steg längre för varje omgång, ett enda fel och du är ute.
import { Stages, rnd, int } from './base.js';
export const SYM = ['▲', '●', '■', '★'];
export default class Minne extends Stages {
  static meta = { id: 'minne', name: 'Kom ihåg!', rule: 'Titta på mönstret och tryck likadant. Ett enda fel och du är ute!', cat: 'minne', pad: 'choice', min: 2, level: 2 };
  constructor(s) { super(s); this.r = 0; this.on = s.map(() => true); this.seq = [int(0, 3), int(0, 3)]; this.time = s.map(() => 0); this.got = s.map(() => 0); this.ok = s.map(() => 0); this.next(); }
  gap() { return Math.max(0.3, 0.68 - this.r * 0.045); }
  next() {
    if (this.on.filter(Boolean).length <= 1 || this.r >= 11) return this.end();
    this.r++; let c; do c = int(0, 3); while (this.seq.length > 1 && c === this.seq[this.seq.length - 1] && c === this.seq[this.seq.length - 2]); this.seq.push(c);
    this.at = this.seats.map(() => 0); this.done = this.on.map((o) => !o); this.bt = this.seats.map(() => rnd(0.5, 1.2)); this.err = this.seats.map((q) => (q.bot && Math.random() < (0.03 + (1 - q.skill) * 0.045) * this.seq.length ? int(0, this.seq.length - 1) : -1));
    this.on.forEach((o, i) => { if (o) this.pad(i, { type: 'msg', big: 'Titta!', text: `${this.seq.length} steg` }); });
    this.stage('look', 0.9 + this.seq.length * this.gap(), () => this.ask());
  }
  tell(i) { this.pad(i, { type: 'choice', q: `Din tur! ${this.at[i]} av ${this.seq.length}`, opts: SYM, style: 'color big', cols: 2, key: this.r }); }
  ask() { this.on.forEach((o, i) => { if (o) this.tell(i); }); this.ev('go'); this.stage('go', 3 + this.seq.length * 0.85, () => this.show()); }
  answer(i, v) {
    if (this.st !== 'go' || !this.on[i] || this.done[i] || !(v >= 0 && v < 4)) return;
    if (v !== this.seq[this.at[i]]) { this.done[i] = true; this.fail(i, 'Fel knapp.'); } else {
      this.at[i]++; this.got[i]++; if (this.at[i] === this.seq.length) { this.done[i] = true; this.ok[i] = this.r; this.time[i] += this.now - this.stStart; this.pad(i, { type: 'msg', tone: 'good', big: 'Rätt!', text: 'Väntar på de andra …' }); this.ev('ok', { i }); } else this.tell(i);
    }
    if (this.done.every(Boolean)) this.hurry(0.8);
  }
  fail(i, text) { this.on[i] = false; this.time[i] += this.now - this.stStart; this.pad(i, { type: 'msg', tone: 'bad', big: 'Ute!', text }); this.ev('out', { i }); }
  bot(i) { if (this.st !== 'go' || this.done[i] || !this.on[i] || this.stT < this.bt[i]) return; this.bt[i] = this.stT + rnd(0.25, 0.6); const k = this.at[i]; this.answer(i, k === this.err[i] ? (this.seq[k] + 1) % 4 : this.seq[k]); }
  show() { this.on.forEach((o, i) => { if (o && !this.done[i]) this.fail(i, 'Tiden tog slut.'); }); this.stage('show', 2.2, () => this.next()); }
  // Längst vinner. Åker de sista ut samtidigt vinner den som kom flest steg, sedan den som var snabbast.
  finish() { this.on.forEach((o, i) => { this.scores[i] = (o ? 1e6 : 0) + this.got[i]; this.tie[i] = -this.time[i]; this.notes[i] = `Klarade ${this.ok[i] ? this.ok[i] + 2 : 0} steg`; }); }
  snap() { const k = this.st === 'look' ? (this.stT - 0.7) / this.gap() : -1; return { st: this.st, r: this.r, n: this.seq.length, lit: k >= 0 && k % 1 < 0.72 && k < this.seq.length ? this.seq[Math.floor(k)] : -1, s: Math.floor(k), a: this.at, on: this.on.map(Number), sq: this.st === 'show' ? this.seq : null }; }
}
