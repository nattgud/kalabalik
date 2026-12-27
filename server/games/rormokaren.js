// Rörmokaren: vrid rörbitarna så att vattnet når från kranen till poolen. Alla får samma rör, kortast tid totalt vinner.
import { Stages, rnd, int, pick, shuffle, gauss, clamp, sec } from './base.js';
const STORLEK = [[4, 5, 45], [5, 6, 60], [5, 7, 70]], SIST = 15; // spalter, rader och sekunder. När den första är klar har de andra så här lång tid kvar
// Varje bit är fyra bitar: 1 upp, 2 höger, 4 ner, 8 vänster. Samma räkning finns i public/js/klur.js
const DX = [0, 1, 0, -1], DY = [-1, 0, 1, 0], vrid = (m) => ((m << 1) & 15) | (m >> 3);
const samma = (a, b) => { for (let k = 0; k < 4; k++) { if (a === b) return true; b = vrid(b); } return false; }; // samma bit, fast vriden
/** Hur långt vattnet når: antal steg från kranen till varje bit (-1 = torr), och om det når poolen. */
export function vatten(g, c, a, b) {
  const d = g.map(() => -1), r = g.length / c, ko = []; if (g[a] & 1) { d[a] = 0; ko.push(a); }
  for (const k of ko) for (let q = 0; q < 4; q++) { if (!(g[k] & (1 << q))) continue; const x = k % c + DX[q], y = Math.floor(k / c) + DY[q], n = y * c + x; if (x < 0 || y < 0 || x >= c || y >= r || d[n] >= 0 || !(g[n] & (1 << ((q + 2) % 4)))) continue; d[n] = d[k] + 1; ko.push(n); }
  const m = (r - 1) * c + b; return { d, klar: d[m] >= 0 && !!(g[m] & 4) };
}
export function bana(c, r) {
  for (;;) {
    const a = int(0, c - 1), b = int(0, c - 1), slut = (r - 1) * c + b, vag = [a], med = new Set(vag);
    const ga = (k) => { if (k === slut) return true; for (const q of shuffle([0, 1, 2, 3])) { const x = k % c + DX[q], y = Math.floor(k / c) + DY[q], n = y * c + x; if (x < 0 || y < 0 || x >= c || y >= r || med.has(n)) continue; med.add(n); vag.push(n); if (ga(n)) return true; vag.pop(); } return false; };
    if (!ga(a) || vag.length < r + 3 || vag.length > r * 2 + c) continue;
    const l = Array.from({ length: c * r }, () => pick([3, 3, 5, 7])); vag.forEach((k, i) => { let m = 0; for (const [o, ut] of [[vag[i - 1], 1], [vag[i + 1], 4]]) m |= o === undefined ? ut : o === k - c ? 1 : o === k + c ? 4 : o === k + 1 ? 2 : 8; l[k] = m; });
    const g = l.map((m) => { for (let k = int(0, 3); k > 0; k--) m = vrid(m); return m; }), fel = vag.filter((k) => g[k] !== l[k]).length; if (fel < vag.length * 0.6) continue; // inte halvklar från början
    return { c, r, a, b, l, g, langd: vag.length };
  }
}
export default class Rormokaren extends Stages {
  static meta = { id: 'rormokaren', name: 'Rörmokaren', rule: 'Tryck på rören så att de vrids. Led vattnet från kranen till poolen! Snabbast vinner.', cat: 'klurigt', pad: 'ror', min: 2, rot: 'hojd', level: 2 };
  constructor(s) { super(s); this.r = 0; this.sum = s.map(() => 0); this.klara = s.map(() => 0); this.tm = s.map(() => null); this.k = s.map(() => 0); this.m = null;
    this.padAll({ type: 'msg', big: 'Gör dig redo!', text: 'Rören kommer när det börjar.' }); this.stage('ready', 0, () => this.next()); }
  next() {
    if (this.r >= STORLEK.length) return this.end(); const [c, r, tid] = STORLEK[this.r++]; this.m = bana(c, r); this.key = int(1, 1e9); this.g = this.seats.map(() => [...this.m.g]); this.tm = this.seats.map(() => null); this.k = this.seats.map(() => 0);
    this.plan = this.seats.map((q) => this.m.langd * [1.5, 1.8, 2.1][this.r - 1] * (1.55 - q.skill) * Math.exp(clamp(gauss() * 0.35, -0.6, 0.8))); // sekunder tills en bot har löst det
    this.stage('run', tid, () => this.show()); this.tot = tid; this.seats.forEach((_, i) => this.tell(i));
  }
  tell(i) { const sp = this; const { c, a, b } = this.m; this.pad(i, { type: 'ror', key: this.key, c, a, b, g: this.g[i], get left() { return sp.left; }, tot: this.tot }); }
  // Mobilen skickar alla sina rör varje gång, så att ett tryck som försvann på vägen rättas vid nästa
  answer(i, v) {
    if (this.st !== 'run' || this.tm[i] !== null || !Array.isArray(v) || v.length !== this.m.g.length || !v.every((m, k) => samma(m, this.m.g[k]))) return;
    this.g[i] = [...v]; this.pads[i].g = this.g[i]; const { d, klar } = vatten(this.g[i], this.m.c, this.m.a, this.m.b); this.k[i] = (d.reduce((m, x, k) => (x >= 0 ? Math.max(m, Math.floor(k / this.m.c) + 1) : m), 0)) / this.m.r; if (klar) this.fram(i);
  }
  fram(i) {
    this.tm[i] = Math.max(0.1, this.tagit(i, this.now - this.stStart)); this.k[i] = 1; this.klara[i]++; const klara = this.tm.filter((y) => y !== null), forst = klara.length === 1, bast = klara.every((y) => y >= this.tm[i]);
    this.pad(i, { type: 'msg', tone: 'good', big: bast ? 'Först!' : 'Vattnet rinner!', text: sec(this.tm[i]) }); this.ev('hit', { i }); if (klara.length === this.n) return this.hurry(1);
    if (forst && this.left > SIST) { this.stEnd = this.t + SIST; this.ev('snart15'); this.tm.forEach((y, j) => { if (y === null) this.tell(j); }); }
  }
  bot(i) { if (this.st !== 'run' || this.tm[i] !== null) return; const q = this.stT / this.plan[i]; if (q >= 1) return this.fram(i); this.k[i] = Math.max(this.k[i], Math.min(0.85, Math.floor(q * this.m.r * 0.9) / this.m.r)); }
  // Den som inte hann får rundans tid och tio sekunder till
  show() { this.tm.forEach((y, i) => { this.sum[i] += y ?? this.stT + 10; if (y === null) this.pad(i, { type: 'msg', tone: 'bad', big: 'Tiden är ute', text: 'Vattnet kom inte fram.' }); }); this.ev('show'); this.stage('show', 4, () => this.breath(this.r >= STORLEK.length)); }
  finish() { this.sum.forEach((v, i) => { this.scores[i] = -v; this.notes[i] = `${this.klara[i]} av ${STORLEK.length} klara, ${sec(v, 0)}`; }); }
  snap() { const m = this.m; return { st: this.st, r: Math.max(1, this.r), of: STORLEK.length, m: m && { c: m.c, a: m.a, b: m.b, g: this.st === 'show' ? m.l : m.g }, id: this.key, k: this.k.map((x) => Math.round(x * 100) / 100), tm: this.tm.map((y) => (y === null ? null : Math.round(y * 100) / 100)) }; }
}
