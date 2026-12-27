// Roboten: lägg pilar i förväg. Roboten åker rakt fram tills något stoppar den, så man måste tänka ut hela vägen innan den startar.
import { Stages, int, pick, rnd, shuffle } from './base.js';
const C = 8, R = 5, RUNDOR = [[3, 30], [4, 40], [5, 50], [6, 62]], MAX = 8, SLOT = 0.75; // kortaste vägen och sekunder att tänka. Så många pilar får plats, och så lång tid tar varje i körningen
export const Z = 112, X0 = 352, Y0 = 112; // brädet på TV:n, samma i public/js/games/roboten.js
const DX = [0, 1, 0, -1], DY = [-1, 0, 1, 0]; // upp, höger, ner, vänster
/** Åk åt håll q tills något tar emot. Kör den över batteriet är den framme. */
export function ak(m, k, q) { for (;;) { if (k === m.b) return k; const x = k % C + DX[q], y = Math.floor(k / C) + DY[q], n = y * C + x; if (x < 0 || y < 0 || x >= C || y >= R || m.bl.includes(n)) return k; k = n; } }
/** Kortaste vägen från s till batteriet, som en lista med pilar, eller null. */
export function losning(m) { const fran = new Map([[m.s, null]]), ko = [m.s]; for (const k of ko) { if (k === m.b) { const v = []; for (let p = fran.get(k); p; p = fran.get(p[0])) v.unshift(p[1]); return v; } for (let q = 0; q < 4; q++) { const n = ak(m, k, q); if (!fran.has(n)) { fran.set(n, [k, q]); ko.push(n); } } } return null; }
// Hur många lika korta vägar finns det?
function antal(m, langd) { let nu = new Map([[m.s, 1]]); for (let i = 0; i < langd; i++) { const n = new Map(); for (const [k, w] of nu) for (let q = 0; q < 4; q++) { const e = ak(m, k, q); if (e !== k) n.set(e, (n.get(e) || 0) + w); } nu = n; } return nu.get(m.b) || 0; }
// Måste roboten någon gång åka bort från batteriet? Då räcker det inte att sikta dit man ska
function omvag(m, l) { const a = (k) => Math.abs(k % C - m.b % C) + Math.abs(Math.floor(k / C) - Math.floor(m.b / C)); let k = m.s; return l.some((q) => { const n = ak(m, k, q), bort = a(n) > a(k); k = n; return bort; }); }
/** En bana där kortaste vägen är så lång, har högst två varianter och kräver en omväg. */
export function bana(langd) {
  let bast = null, hogst = -1;
  for (let f = 0; f < 4000; f++) {
    const o = shuffle(Array.from({ length: C * R }, (_, k) => k)), m = { s: o[0], b: o[1], bl: o.slice(2, 2 + int(7, 11)) }, l = losning(m); if (!l || l.length > langd || l.length * 3 + 2 <= hogst) continue;
    const p = l.length * 3 + (antal(m, l.length) <= 2 ? 1 : 0) + (omvag(m, l) ? 1 : 0); if (p > hogst) { hogst = p; bast = { ...m, losn: l }; } if (p === langd * 3 + 2) break;
  }
  return bast;
}
export default class Roboten extends Stages {
  static meta = { id: 'roboten', name: 'Roboten', rule: 'Roboten åker tills något stoppar den. Lägg pilarna i rätt ordning så att den når batteriet! Kortast väg ger bonus.', cat: 'klurigt', pad: 'robot', min: 2, rot: 'hojd', level: 3 };
  constructor(s) { super(s); this.r = 0; this.pts = s.map(() => 0); this.fram = s.map(() => 0); this.sum = s.map(() => 0); this.m = null; this.v = s.map(() => []); this.last = s.map(() => null); this.res = s.map(() => 0);
    this.padAll({ type: 'msg', big: 'Gör dig redo!', text: 'Banan kommer när det börjar.' }); this.stage('ready', 0, () => this.next()); }
  next() {
    if (this.r >= RUNDOR.length) return this.end(); const [l, tid] = RUNDOR[this.r++]; this.m = bana(l); this.key = int(1, 1e9); this.v = this.seats.map(() => []); this.last = this.seats.map(() => null); this.res = this.seats.map(() => 0); this.spar = null; this.tot = tid;
    this.plan = this.seats.map((q) => tid * Math.min(0.98, 0.22 + rnd(0.1, 0.5) * (1.6 - q.skill))); this.stage('plan', tid, () => this.kor()); this.seats.forEach((_, i) => this.tell(i));
  }
  tell(i) { const sp = this; const { s, b, bl } = this.m; this.pad(i, { type: 'robot', key: this.key, c: C, r: R, s, b, bl, v: this.v[i], max: MAX, get left() { return sp.left; }, tot: this.tot }); }
  // v = pilarna just nu, las = 1 när spelaren är nöjd. Pilarna skickas varje gång, så att de gäller även om tiden tar slut
  answer(i, v, las) {
    if (this.st !== 'plan' || this.last[i] !== null || !Array.isArray(v) || v.length > MAX || v.some((q) => ![0, 1, 2, 3].includes(q))) return; this.v[i] = [...v]; this.pads[i].v = this.v[i];
    if (!las || !v.length) return; this.last[i] = this.tagit(i, this.now - this.stStart); this.pad(i, { type: 'msg', tone: 'good', big: 'Klart!', text: 'Roboten startar när alla är klara.' }); this.ev('las', { i }); if (this.last.every((x) => x !== null)) this.hurry(0.5);
  }
  bot(i, sk) {
    if (this.st !== 'plan' || this.last[i] !== null || this.stT < this.plan[i]) return; const l = [...this.m.losn], svar = l.length; let v = l;
    if (Math.random() > (0.5 + sk * 0.75) - (svar - 3) * 0.13) { v = l.slice(0, int(1, svar)); v[v.length - 1] = pick([0, 1, 2, 3]); if (Math.random() < 0.5) v.push(int(0, 3)); } // tänkte fel någonstans
    this.answer(i, v, 1);
  }
  kor() {
    this.spar = this.v.map((v) => { const p = [this.m.s]; for (const q of v) { if (p[p.length - 1] === this.m.b) break; p.push(ak(this.m, p[p.length - 1], q)); } return p; }); const steg = Math.max(1, ...this.spar.map((p) => p.length - 1));
    this.padAll({ type: 'msg', big: 'Nu kör vi!', text: '' }); this.ev('kor'); this.stage('kor', steg * SLOT + 0.5, () => this.show());
  }
  tick() { if (this.st !== 'kor') return; this.spar.forEach((p, i) => { if (!this.res[i] && p[p.length - 1] === this.m.b && this.stT > (p.length - 1) * SLOT - 0.1) { this.res[i] = p.length - 1 <= this.m.losn.length ? 3 : 2; this.ev('fram', { i }); } }); }
  show() {
    this.res.forEach((x, i) => { this.pts[i] += x; if (x) this.fram[i]++; this.sum[i] += (x && this.last[i]) || this.tot; this.pad(i, x ? { type: 'msg', tone: 'good', big: 'Framme!', text: x === 3 ? '3 poäng: kortaste vägen!' : `2 poäng. Det gick på ${this.m.losn.length} pilar.` } : { type: 'msg', tone: 'bad', big: 'Den kom inte fram', text: `Det gick på ${this.m.losn.length} pilar.` }); });
    this.ev('show'); this.stage('show', 4, () => this.breath(this.r >= RUNDOR.length));
  }
  finish() { this.pts.forEach((v, i) => { this.scores[i] = v; this.tie[i] = -this.sum[i]; this.notes[i] = `${v} poäng, framme ${this.fram[i]} av ${RUNDOR.length}`; }); }
  lage(i) { const p = this.spar[i], t = Math.min(p.length - 1, this.st === 'show' ? 99 : this.stT / SLOT), k = Math.floor(t), a = p[k], b = p[Math.min(k + 1, p.length - 1)], f = Math.min(1, (t - k) / 0.8), e = f * f * (3 - 2 * f), at = (q) => [X0 + (q % C + 0.5) * Z, Y0 + (Math.floor(q / C) + 0.5) * Z], [x, y] = at(a), [u, w] = at(b); return [Math.round(x + (u - x) * e), Math.round(y + (w - y) * e), 0, this.res[i] ? 3 : 0]; }
  snap() { const m = this.m; return { st: this.st, r: Math.max(1, this.r), of: RUNDOR.length, m: m && { s: m.s, b: m.b, bl: m.bl, l: this.st === 'show' ? m.losn : null }, id: this.key, p: this.spar && (this.st === 'kor' || this.st === 'show') ? this.spar.map((_, i) => this.lage(i)) : [], ok: this.last.map((x) => (x === null ? 0 : 1)), res: this.res }; }
}
