// Finn fem fel: två nästan likadana bilder. Tryck där de skiljer sig. Flest fel vinner, lika många: snabbast.
import { Stages, rnd, int, pick, shuffle } from './base.js';
export const SIZE = 700; const N = 6, CELL = SIZE / N, HIT = 62, FEL = 5;
// Varje rad i bilden har sina saker. Ritas i public/js/bild.js.
const TEMA = {
  hav: [['moln', 'fagel', 'sol', 'ballong'], ['bat', 'bat', 'fagel', 'moln'], ['fisk', 'manet'], ['fisk', 'manet', 'stjarna'], ['fisk', 'manet', 'snacka'], ['snacka', 'stjarna', 'krabba']],
  park: [['moln', 'fagel', 'ballong', 'sol'], ['hus', 'trad', 'hus'], ['trad', 'blomma', 'hus'], ['blomma', 'svamp', 'katt'], ['katt', 'trad', 'blomma'], ['svamp', 'blomma', 'katt']],
  rymd: Array(6).fill(['planet', 'raket', 'ufo', 'stjarna', 'mane', 'planet']),
  kalas: Array(6).fill(['muffin', 'glass', 'munk', 'klubba', 'ballong', 'muffin']),
};
const VAND = ['fagel', 'bat', 'fisk', 'snacka', 'hus', 'katt', 'mane', 'raket', 'glass', 'krabba']; // ser olika ut spegelvända
const FARG = { sol: 1, moln: 1, trad: 1 }; // har alltid samma färg
export function motiv(tema) {
  const a = []; TEMA[tema].forEach((slag, y) => { for (let x = 0; x < N; x++) if (Math.random() < 0.93) a.push([pick(slag), Math.round((x + 0.5) * CELL + rnd(-9, 9)), Math.round((y + 0.5) * CELL + rnd(-7, 7)), int(84, 104), int(0, 7), int(0, 2), int(0, 1)]); });
  const b = a.map((e) => [...e]), fel = [], order = shuffle([...a.keys()]);
  // Mest lömska skillnader. Högst en sak saknas och högst en byter färg.
  for (const sort of shuffle(['v', 'v', pick(['flytt', 'storlek']), pick(['vand', 'v']), pick(['farg', 'borta', 'storlek'])])) {
    const k = order.findIndex((i) => (sort !== 'vand' || VAND.includes(a[i][0])) && (sort !== 'farg' || !FARG[a[i][0]]) && !fel.some((f) => Math.hypot(f[0] - a[i][1], f[1] - a[i][2]) < 2.2 * HIT)); if (k < 0) return motiv(tema);
    const i = order.splice(k, 1)[0], e = b[i];
    if (sort === 'v') e[5] = (e[5] + int(1, 2)) % 3; else if (sort === 'vand') e[6] ^= 1; else if (sort === 'farg') e[4] = (e[4] + int(1, 7)) % 8; else if (sort === 'borta') e[3] = 0;
    else if (sort === 'storlek') e[3] = Math.round(e[3] * (e[3] > 94 ? 0.74 : 1.3)); else { const s = e[1] > SIZE / 2 ? -1 : 1; e[1] += s * 25; e[2] += e[2] > SIZE / 2 ? -14 : 14; }
    fel.push([a[i][1], a[i][2], e[1], e[2]]);
  }
  return Math.random() < 0.5 ? { tema, a, b, fel } : { tema, a: b, b: a, fel: fel.map(([x, y, u, v]) => [u, v, x, y]) };
}
export default class Femfel extends Stages {
  static meta = { id: 'femfel', name: 'Finn fem fel', rule: 'Bilderna är nästan lika. Tryck där de skiljer sig! Trycker du fel får du vänta.', cat: 'klurigt', pad: 'spot', min: 2, rot: 'bredd', level: 3 };
  constructor(s) { super(s); this.r = 0; this.teman = shuffle(Object.keys(TEMA)); this.sum = s.map(() => 0); this.time = s.map(() => 0); this.next(); }
  get pic() { return { r: this.r, tema: this.m.tema, a: this.m.a, b: this.m.b }; }
  init() { return this.pic; }
  next() {
    if (this.r >= 2) return this.end();
    this.m = motiv(this.teman[this.r++]); this.f = this.seats.map(() => []); this.freeze = this.seats.map(() => 0); this.nt = this.seats.map((q) => 1 + this.wait(q.skill, 0)); this.ev('pic', this.pic);
    this.padAll({ type: 'msg', big: `Bild ${this.r} av 2`, text: 'Fem saker skiljer …' });
    this.stage('ready', this.r > 1 ? 2.6 : 1.4, () => { this.stage('find', 45, () => this.show()); this.seats.forEach((_, i) => this.tell(i)); this.ev('go'); });
  }
  // Den första skillnaden går ganska fort att se, sedan blir det svårare och svårare
  wait(sk, k) { return 2.5 - Math.log(1 - Math.random()) * (8 + k * 6) * (1.5 - sk); }
  tell(i, o = {}) { const k = this.f[i].length; this.pad(i, { type: 'spot', key: this.r, pic: this.pic, f: this.f[i].map((j) => this.m.fel[j]), q: k === FEL ? 'Alla fem! Snyggt.' : `${k} av ${FEL} hittade`, left: this.left, ...o }); }
  // v = y * 1000 + x i bildens mått
  answer(i, v) {
    if (this.st !== 'find' || !Number.isInteger(v) || v < 0 || v > 999999 || this.now < this.freeze[i] || this.f[i].length === FEL) return;
    const x = v % 1000, y = Math.floor(v / 1000), d = ([a, b, c, e]) => Math.min(Math.hypot(a - x, b - y), Math.hypot(c - x, e - y)), k = this.m.fel.map((f, j) => [d(f), j]).sort((p, q) => p[0] - q[0])[0];
    if (k[0] > HIT) { this.freeze[i] = this.now + 1.8; this.tell(i, { bad: [x, y], cool: 1800 }); this.ev('wrong', { i }); return; }
    if (this.f[i].includes(k[1])) return;
    this.f[i].push(k[1]); this.sum[i]++; this.time[i] += this.tagit(i, this.now - this.stStart); this.tell(i); this.ev('hit', { i }); if (this.f.every((f) => f.length === FEL)) this.hurry(0.8);
  }
  bot(i, sk) { if (this.st !== 'find' || this.stT < this.nt[i] || this.f[i].length === FEL) return; if (Math.random() < 0.22 - sk * 0.2) { this.nt[i] = this.stT + rnd(2.5, 5); this.answer(i, int(40, 660) * 1000 + int(40, 660)); return; } // tyckte sig se något
    this.nt[i] = this.stT + this.wait(sk, this.f[i].length + 1); const [x, y] = this.m.fel[pick(this.m.fel.map((_, j) => j).filter((j) => !this.f[i].includes(j)))]; this.answer(i, y * 1000 + x); }
  show() { this.stage('show', 5, () => this.next()); this.seats.forEach((_, i) => this.tell(i, { left: 0, q: `Du hittade ${this.f[i].length} av ${FEL}`, m: this.m.fel.filter((_, j) => !this.f[i].includes(j)) })); }
  finish() { this.sum.forEach((n, i) => { this.scores[i] = n; this.tie[i] = -this.time[i]; this.notes[i] = `${n} av ${2 * FEL} fel`; }); }
  snap() { return { st: this.st, r: this.r, p: this.f.map((f) => f.length), fel: this.st === 'show' ? this.m.fel : null }; }
}
