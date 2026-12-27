// Tjuven: ledtrådarna kommer en i taget. Peka ut rätt person, så tidigt du vågar.
import { Stages, rnd, int, pick, shuffle, sec } from './base.js';
const RUNDOR = [[9, [6, 3, 1]], [9, [6, 4, 2, 1]], [12, [8, 5, 2, 1]], [12, [8, 5, 3, 2, 1]]], C = 3, TAKT = 4.5, SIST = 14, SPARR = 5; // antal misstänkta, och hur många som är kvar efter varje ledtråd
// En person: [på huvudet, glasögon, skägg, tröja]. Ritas i public/js/klur.js
const HUVUD = ['inget på huvudet', 'hatt', 'keps'], TROJA = ['röd', 'blå', 'gul', 'grön'];
const drag = (p) => [['h', p[0]], ['g', p[1]], ['s', p[2]], ['t', p[3]]];
/** Alla ledtrådar som stämmer in på person q bland L. Varje ledtråd: text, vilka den passar in på, vad den handlar om och om den är klurig. */
export function tradar(L, q) {
  const ut = [], rad = (k) => Math.floor(k / C), kol = (k) => k % C, rader = L.length / C, lagg = (t, f, om, klurig = 0) => { const ja = L.map((p, k) => !!f(p, k)); if (ja[q]) ut.push({ t, ja, om, klurig }); };
  for (const v of [0, 1, 2]) { lagg(`Tjuven har ${HUVUD[v]}.`, (p) => p[0] === v, 'h'); if (v) lagg(`Tjuven har inte ${HUVUD[v]}.`, (p) => p[0] !== v, 'h'); else lagg('Tjuven har något på huvudet.', (p) => p[0] > 0, 'h'); }
  for (const [n, ord, om] of [[1, 'glasögon', 'g'], [2, 'skägg', 's']]) { lagg(`Tjuven har ${ord}.`, (p) => p[n], om); lagg(`Tjuven har inte ${ord}.`, (p) => !p[n], om); }
  TROJA.forEach((f, v) => { lagg(`Tjuven har ${f} tröja.`, (p) => p[3] === v, 't'); lagg(`Tjuven har inte ${f} tröja.`, (p) => p[3] !== v, 't'); });
  lagg('Tjuven har glasögon eller skägg, men inte båda.', (p) => p[1] !== p[2], 'gs', 1); lagg('Tjuven har både glasögon och skägg, eller inget av dem.', (p) => p[1] === p[2], 'gs', 1);
  lagg('Tjuven står i ett hörn.', (_, k) => [0, C - 1].includes(kol(k)) && [0, rader - 1].includes(rad(k)), 'plats', 1); lagg('Tjuven står inte i översta raden.', (_, k) => rad(k) > 0, 'plats', 1); lagg('Tjuven står inte i nedersta raden.', (_, k) => rad(k) < rader - 1, 'plats', 1); lagg('Tjuven står inte i mitten av sin rad.', (_, k) => kol(k) !== 1, 'plats', 1);
  for (const [dx, dy, var_] of [[1, 0, 'till höger om'], [-1, 0, 'till vänster om'], [0, -1, 'precis ovanför'], [0, 1, 'precis under']]) {
    const gr = (k) => { const x = kol(k) + dx, y = rad(k) + dy; return x < 0 || x >= C || y < 0 || y >= rader ? null : L[y * C + x]; };
    for (const [ord, f] of [['hatt', (p) => p[0] === 1], ['keps', (p) => p[0] === 2], ['glasögon', (p) => p[1]], ['skägg', (p) => p[2]], ...TROJA.map((n, v) => [n + ' tröja', (p) => p[3] === v])]) lagg(`Personen ${var_} tjuven har ${ord}.`, (_, k) => gr(k) && f(gr(k)), 'granne', 1);
  }
  return ut;
}
export function fall(n, mal, svar) {
  for (;;) {
    const alla = []; for (let h = 0; h < 3; h++) for (let g = 0; g < 2; g++) for (let s = 0; s < 2; s++) for (let t = 0; t < 4; t++) alla.push([h, g, s, t]);
    const L = shuffle(alla).slice(0, n), q = int(0, n - 1), pool = shuffle(tradar(L, q)), val = [], om = new Set(); let kvar = L.map(() => true);
    for (let k = 0; k < mal.length; k++) {
      const antal = kvar.filter(Boolean).length, sist = k === mal.length - 1; let b = null, bp = 1e9;
      for (const l of pool) { const m = l.ja.filter((x, i) => x && kvar[i]).length; if (m >= antal || (m === 1) !== sist || val.includes(l)) continue; const p = Math.abs(m - mal[k]) + (om.has(l.om) ? 1.2 : 0) + (svar ? (l.klurig ? 0 : 0.7) : l.klurig * 9) + Math.random() * 0.8; if (p < bp) { b = l; bp = p; } }
      if (!b) break; val.push(b); om.add(b.om); kvar = kvar.map((x, i) => x && b.ja[i]);
    }
    if (val.length === mal.length) return { L, q, l: val.map((v) => v.t), ja: val.map((v) => v.ja) };
  }
}
export default class Tjuven extends Stages {
  static meta = { id: 'tjuven', name: 'Tjuven', rule: 'Läs ledtrådarna och tryck på tjuven! Tidigt svar ger mest. Fel person kostar poäng och tid.', cat: 'klurigt', pad: 'tjuv', min: 2, rot: 'hojd', level: 2 };
  constructor(s) { super(s); this.r = 0; this.sum = s.map(() => 0); this.ratt = s.map(() => 0); this.res = s.map(() => null); this.f = null; this.fel = s.map(() => []); this.antal = 0;
    this.padAll({ type: 'msg', big: 'Gör dig redo!', text: 'Någon har stulit tårtan …' }); this.stage('ready', 0, () => this.next()); }
  next() {
    if (this.r >= RUNDOR.length) return this.end(); const [n, mal] = RUNDOR[this.r++]; this.f = fall(n, mal, this.r > 1); this.key = int(1, 1e9); this.res = this.seats.map(() => null); this.is = this.seats.map(() => 0); this.fel = this.seats.map(() => []); this.antal = 1; this.tot = (mal.length - 1) * TAKT + SIST;
    this.plan = this.seats.map((q) => (mal.length - 1) * TAKT + 2 - Math.log(1 - Math.random()) * 4.5 * (1.5 - q.skill)); this.chans = this.seats.map((q) => (Math.random() < 0.3 - q.skill * 0.15 ? (mal.length - 2) * TAKT + rnd(1.5, 4) : 1e9)); // ibland chansar en bot innan sista ledtråden
    this.stage('run', this.tot, () => this.show()); this.seats.forEach((_, i) => this.tell(i));
  }
  tell(i, o = {}) { const sp = this; this.pad(i, { type: 'tjuv', key: this.key, L: this.f.L, c: C, l: this.f.l.slice(0, this.antal), n: this.f.l.length, fel: this.fel[i], get left() { return sp.left; }, tot: this.tot, ...o }); }
  tick() { if (this.st !== 'run' || this.antal >= this.f.l.length || this.stT < this.antal * TAKT) return; this.antal++; this.ev('trad'); this.res.forEach((x, i) => { if (x === null) this.tell(i, this.is[i] > this.t ? { cool: (this.is[i] - this.t) * 1000 } : {}); }); }
  answer(i, v) {
    if (this.st !== 'run' || this.res[i] !== null || this.is[i] > this.now + 0.05 || !Number.isInteger(v) || v < 0 || v >= this.f.L.length || this.fel[i].includes(v)) return;
    if (v !== this.f.q) { this.fel[i].push(v); this.is[i] = this.t + SPARR; this.sum[i] = Math.max(0, this.sum[i] - 20); this.tell(i, { bad: 1, cool: SPARR * 1000 }); this.ev('wrong', { i }); return; }
    const x = Math.max(0.1, this.now - this.stStart - this.lag(i)); this.res[i] = Math.round(x * 100) / 100; this.ratt[i]++; const p = Math.max(20, Math.round(100 - 80 * x / this.tot)); this.sum[i] += p; this.tie[i] -= x;
    this.pad(i, { type: 'msg', tone: 'good', big: 'Du tog tjuven!', text: `+${p} poäng` }); this.ev('hit', { i }); if (this.res.every((y) => y !== null)) this.hurry();
  }
  bot(i, sk) {
    if (this.st !== 'run' || this.res[i] !== null || this.is[i] > this.t) return; const kvar = this.f.L.map((_, k) => k).filter((k) => !this.fel[i].includes(k) && this.f.ja.slice(0, this.antal).every((j) => j[k]));
    if (this.stT > this.chans[i]) { this.chans[i] = 1e9; return this.answer(i, pick(kvar)); }
    if (this.stT < this.plan[i]) return; if (Math.random() < 0.2 - sk * 0.2) { this.plan[i] = this.stT + SPARR + rnd(1.5, 4); return this.answer(i, int(0, this.f.L.length - 1)); } this.answer(i, this.f.q); // läste fel
  }
  show() { this.res.forEach((x, i) => { if (x === null) this.pad(i, { type: 'msg', tone: 'bad', big: 'Tjuven kom undan', text: 'Titta vem det var!' }); }); this.ev('show'); this.stage('show', 4, () => this.breath(this.r >= RUNDOR.length)); }
  finish() { this.sum.forEach((v, i) => { this.scores[i] = v; this.notes[i] = `${this.ratt[i]} av ${RUNDOR.length} tjuvar, ${v} poäng`; }); }
  snap() { const f = this.f; return { st: this.st, r: Math.max(1, this.r), of: RUNDOR.length, L: f ? f.L : [], c: C, tr: f ? f.l.slice(0, this.antal) : [], n: f ? f.l.length : 0, q: this.st === 'show' && f ? f.q : -1, res: this.res, sp: this.is ? this.is.map((x) => (x > this.t ? 1 : 0)) : [] }; }
}
