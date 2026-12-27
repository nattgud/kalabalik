// Kodlåset: lista ut koden till kassaskåpet. Efter varje försök syns vilka siffror som är rätt. Alla har samma kod, kortast tid totalt vinner.
import { Stages, rnd, int, pick, shuffle, sec } from './base.js';
const RUNDOR = [[3, 5, 45], [4, 6, 70], [4, 6, 70]], SIST = 20; // siffror i koden, siffror att välja bland, och sekunder
/** 2 = rätt siffra på rätt plats, 1 = finns i koden på en annan plats, 0 = finns inte. Ingen siffra finns två gånger i koden. */
export const jamfor = (kod, v) => v.map((x, i) => (kod[i] === x ? 2 : kod.includes(x) ? 1 : 0));
const alla = (n, m) => { let l = [[]]; for (let k = 0; k < n; k++) { const u = []; for (const a of l) for (let x = 1; x <= m; x++) if (!a.includes(x)) u.push([...a, x]); l = u; } return l; };
export default class Kodlaset extends Stages {
  static meta = { id: 'kodlaset', name: 'Kodlåset', rule: 'Knäck koden! Grönt är rätt plats, gult är fel plats och grått finns inte i koden. Snabbast vinner.', cat: 'klurigt', pad: 'kod', min: 2, rot: 'hojd', level: 3 };
  constructor(s) { super(s); this.r = 0; this.sum = s.map(() => 0); this.klara = s.map(() => 0); this.tm = s.map(() => null); this.kod = []; this.f = s.map(() => []);
    this.padAll({ type: 'msg', big: 'Gör dig redo!', text: 'Kassaskåpet kommer när det börjar.' }); this.stage('ready', 0, () => this.next()); }
  next() {
    if (this.r >= RUNDOR.length) return this.end(); const [n, m, tid] = RUNDOR[this.r++]; this.kn = n; this.km = m; this.kod = shuffle(Array.from({ length: m }, (_, k) => k + 1)).slice(0, n); this.key = int(1, 1e9); this.f = this.seats.map(() => []); this.tm = this.seats.map(() => null); this.tot = tid;
    this.at = this.seats.map((q) => rnd(3, 6) * (1.5 - q.skill)); this.stage('run', tid, () => this.show()); this.seats.forEach((_, i) => this.tell(i));
  }
  tell(i) { const sp = this; this.pad(i, { type: 'kod', key: this.key, n: this.kn, m: this.km, f: this.f[i], get left() { return sp.left; }, tot: this.tot }); }
  answer(i, v) {
    if (this.st !== 'run' || this.tm[i] !== null || !Array.isArray(v) || v.length !== this.kn || v.some((x) => !Number.isInteger(x) || x < 1 || x > this.km) || new Set(v).size !== v.length || this.f[i].length >= 40) return;
    const s = jamfor(this.kod, v); this.f[i].push([[...v], s]); if (s.some((x) => x !== 2)) { this.tell(i); this.ev('fel', { i }); return; }
    this.tm[i] = Math.max(0.1, this.tagit(i, this.now - this.stStart)); this.klara[i]++; const k = this.tm.filter((y) => y !== null), bast = k.every((y) => y >= this.tm[i]), g = this.f[i].length; this.pad(i, { type: 'msg', tone: 'good', big: bast ? 'Först!' : 'Upplåst!', text: `${g} försök, ${sec(this.tm[i])}` }); this.ev('hit', { i });
    if (k.length === this.n) return this.hurry(1); if (k.length === 1 && this.left > SIST) { this.stEnd = this.t + SIST; this.tm.forEach((y, j) => { if (y === null) this.tell(j); }); }
  }
  bot(i, sk) { // väljer oftast något som stämmer med det den sett, men glömmer ibland ett försök
    if (this.st !== 'run' || this.tm[i] !== null || this.stT < this.at[i]) return; this.at[i] = this.stT + rnd(5, 10) * (1.55 - sk); const minns = this.f[i].filter(() => Math.random() < 0.62 + sk * 0.5), l = alla(this.kn, this.km).filter((k) => minns.every(([v, s]) => jamfor(k, v).every((x, j) => x === s[j]))); this.answer(i, pick(l));
  }
  bast(i) { return this.f[i].reduce((m, [, s]) => Math.max(m, s.filter((x) => x === 2).length), 0); }
  // Den som inte hann får rundans tid och tillägg för varje siffra som saknades i det bästa försöket
  show() { this.tm.forEach((y, i) => { this.sum[i] += y ?? this.stT + 5 + 3 * (this.kn - this.bast(i)); if (y === null) this.pad(i, { type: 'msg', tone: 'bad', big: 'Tiden är ute', text: `Koden var ${this.kod.join(' ')}` }); }); this.ev('show'); this.stage('show', 3.5, () => this.breath(this.r >= RUNDOR.length)); }
  finish() { this.sum.forEach((v, i) => { this.scores[i] = -v; this.notes[i] = `${this.klara[i]} av ${RUNDOR.length} lås, ${sec(v, 0)}`; }); }
  snap() { return { st: this.st, r: Math.max(1, this.r), of: RUNDOR.length, n: this.kn || 3, kod: this.st === 'show' ? this.kod : null, id: this.key, f: this.f.map((x) => x.length), b: this.f.map((x) => (x.length ? x[x.length - 1][1].filter((q) => q === 2).length : 0)), tm: this.tm.map((y) => (y === null ? null : Math.round(y * 100) / 100)) }; }
}
