// Hur många? Uppskatta antalet djur innan de springer iväg
import { Stages, R, int, pick, shuffle, clamp, rnd, gauss } from './base.js';
const NAMES = ['får', 'grodor', 'pingviner', 'grisar', 'kycklingar'];
export default class Hurmanga extends Stages {
  static meta = { id: 'hurmanga', name: 'Hur många?', rule: 'Titta noga på djuren och gissa hur många de är!', cat: 'klurigt', pad: 'number', min: 2, level: 2, count: 1.5 };
  constructor(s) { super(s); this.r = 0; this.err = s.map(() => 0); this.tie.fill(0); this.exact = s.map(() => 0); this.kinds = shuffle([0, 1, 2, 3, 4]); this.next(); }
  next() {
    if (this.r >= 3) return this.end(); this.r++; const k = this.kinds;
    this.groups = this.r === 1 ? [[k[0], int(12, 34)]] : this.r === 2 ? [[k[1], int(38, 105)]] : [[k[2], int(9, 32)], [k[3], int(10, 26)], [k[4], int(8, 22)]];
    this.true = this.groups[0][1]; this.max = this.r === 2 ? 150 : 60; this.seed = int(1, 1e6); this.g = this.seats.map(() => null);
    this.padAll({ type: 'msg', big: 'Räkna!', text: this.r === 3 ? `Bara ${NAMES[this.groups[0][0]]} räknas.` : 'Titta på skärmen.' }); this.stage('look', this.r === 2 ? 5 : 6, () => this.ask());
  }
  ask() { this.padAll({ type: 'number', q: `Hur många ${NAMES[this.groups[0][0]]}?`, min: 0, max: this.max, key: this.r }); this.stage('guess', 12, () => this.show()); }
  answer(i, v) { v = R(+v); if (this.st !== 'guess' || this.g[i] !== null || !Number.isFinite(v)) return; this.g[i] = clamp(v, 0, this.max); this.tie[i] -= this.tagit(i, this.now - this.stStart); this.pad(i, { type: 'msg', big: String(this.g[i]), text: 'Din gissning är låst.' }); this.ev('lock', { i }); if (this.g.every((x) => x !== null)) this.hurry(); }
  // Folk underskattar stora flockar och gissar gärna på jämna tal
  bot(i, sk) {
    if (this.st !== 'guess' || this.stT < 1.5 || Math.random() > 0.05) return; const big = this.true > 35, v = this.true * Math.exp(gauss() * (0.16 + (1 - sk) * 0.22) - (big ? 0.14 : 0.04)), e = big ? pick([5, 10, 10]) : Math.random() < 0.3 ? 5 : 1;
    this.answer(i, Math.max(3, R(v / e) * e));
  }
  show() { this.g.forEach((v, i) => { const e = v === null ? 1 : Math.min(1, Math.abs(v - this.true) / this.true); this.err[i] += e; if (e === 0) this.exact[i]++; const d = v === null ? null : Math.abs(v - this.true); this.pad(i, { type: 'msg', tone: d === null || e > 0.4 ? 'bad' : 'good', big: d === null ? 'Ingen gissning' : d === 0 ? 'Exakt rätt!' : `${d} fel`, text: `De var ${this.true}.` }); }); this.ev('show'); this.stage('show', 5, () => this.breath(this.r >= 3)); }
  finish() { this.err.forEach((e, i) => { this.scores[i] = -R(e * 1000); this.notes[i] = this.exact[i] ? `${this.exact[i]} exakt rätt` : `${R(e / 3 * 100)} % fel i snitt`; }); }
  snap() { return { st: this.st, r: this.r, seed: this.seed, gr: this.groups.map(([k, c]) => [k, c]), what: NAMES[this.groups[0][0]], ans: this.st === 'show' ? this.true : null, g: this.st === 'show' ? this.g : this.g.map((v) => (v === null ? null : -1)) }; }
}
