// Kopparna: en kula göms under en kopp och kopparna blandas allt snabbare. Var är kulan?
import { Stages, R, rnd, int, shuffle } from './base.js';
const ANTAL = [3, 3, 4, 4, 5, 5], BYTEN = [4, 6, 7, 9, 10, 12], TEMPO = [0.6, 0.48, 0.46, 0.38, 0.36, 0.3], SIST = 6, VILA = 0.8; // VILA: så länge står kopparna stilla innan man får välja
export default class Kopparna extends Stages {
  static meta = { id: 'kopparna', name: 'Kopparna', rule: 'Följ kulan med blicken när kopparna blandas. Tryck sedan på rätt kopp på skärmen, snabbt!', cat: 'klurigt', pad: 'kopp', min: 2, near: true, rot: 'bredd', level: 2, count: 1.5 };
  constructor(s) { super(s); this.r = 0; this.ok = s.map(() => 0); this.time = s.map(() => 0); this.pick = s.map(() => null); this.next(); }
  at(slot) { return 800 + (slot - (this.m - 1) / 2) * (this.m > 4 ? 280 : 330); }
  next() {
    if (this.r >= SIST) return this.end(); this.r++; const k = this.r - 1; this.m = ANTAL[k]; this.slot = [...Array(this.m).keys()]; this.ball = int(0, this.m - 1); this.pick = this.seats.map(() => null); this.swap = null; this.kvar = BYTEN[k]; this.dur = TEMPO[k];
    this.kopp('Följ kulan!'); this.stage('visa', 2, () => { this.stage('blanda', 60, () => this.stage('vila', VILA, () => this.ask())); this.byt(); });
  }
  // Mobilen: tryck direkt på kopparna. on = nu får man välja, val = ens egen kopp, ratt = kulans kopp när den visas
  kopp(q, i = -1, o = {}) { const p = { type: 'kopp', key: this.r, n: this.m, on: 0, q, ...o }; if (i < 0) this.padAll(p); else this.pad(i, p); }
  byt() { if (!this.kvar--) { this.swap = null; this.stEnd = this.t; return; } const last = this.swap; let a, b; do [a, b] = shuffle([...Array(this.m).keys()]); while (last && this.m > 2 && ((a === last.a && b === last.b) || (a === last.b && b === last.a))); this.swap = { a, b, t0: this.t, d: this.dur * rnd(0.9, 1.1) }; this.ev('byt'); }
  get left() { return this.st === 'gissa' ? super.left : 500; } // klockan syns bara när man ska gissa
  tick() { if (this.st === 'blanda' && this.swap && this.t >= this.swap.t0 + this.swap.d) { const { a, b } = this.swap; [this.slot[a], this.slot[b]] = [this.slot[b], this.slot[a]]; this.byt(); } }
  ask() {
    this.kopp('Var är kulan?', -1, { on: 1 }); this.ev('go');
    // En bot tappar bort kulan oftare ju fler och snabbare byten det är. Då gissar den.
    this.plan = this.seats.map((q) => { const lose = Math.min(0.95, (0.14 + this.r * 0.13) * (1.45 - q.skill)); return { t: rnd(0.7, 2) + (1 - q.skill) * 0.6, v: Math.random() < lose ? int(0, this.m - 1) : this.slot[this.ball] }; }); this.stage('gissa', 6, () => this.show());
  }
  answer(i, v) { if (this.st !== 'gissa' || this.pick[i] !== null || !(v >= 0 && v < this.m)) return; this.pick[i] = v; if (v === this.slot[this.ball]) { this.ok[i]++; this.time[i] += Math.max(0, this.now - this.stStart - this.lag(i)); } this.kopp('Väntar på de andra …', i, { val: v }); this.ev('svar', { i }); if (this.pick.every((x) => x !== null)) this.hurry(0.5); }
  bot(i) { if (this.st === 'gissa' && this.pick[i] === null && this.stT > this.plan[i].t) this.answer(i, this.plan[i].v); }
  show() { const k = this.slot[this.ball]; this.pick.forEach((v, i) => this.kopp(v === k ? 'Rätt!' : v === null ? 'För sent!' : 'Fel kopp!', i, { val: v ?? -1, ratt: k })); this.ev('facit', { x: this.at(k) }); this.stage('facit', 2.6, () => this.next()); }
  finish() { this.ok.forEach((v, i) => { this.scores[i] = v; this.tie[i] = -this.time[i]; this.notes[i] = `${v} av ${SIST} rätt`; }); }
  snap() {
    const lift = this.st === 'visa' ? Math.max(0, Math.min(1, this.stT * 4, (1.7 - this.stT) * 4)) : this.st === 'facit' ? Math.min(1, this.stT * 5) : 0;
    const k = this.slot.map((s, id) => { let x = this.at(s), y = 0; const w = this.swap; if (w && (id === w.a || id === w.b)) { const q = Math.min(1, (this.t - w.t0) / w.d), e = q * q * (3 - 2 * q), x2 = this.at(this.slot[id === w.a ? w.b : w.a]); x += (x2 - x) * e; y = Math.sin(q * Math.PI) * (id === w.a ? 62 : -62); } return [R(x), R(y)]; });
    const open = this.st === 'visa' || this.st === 'facit'; return { st: this.st, r: this.r, k, up: R(lift * 100), b: open ? this.ball : -1, a: this.st === 'facit' ? this.pick : this.pick.map((v) => (v === null ? null : 1)), facit: this.st === 'facit' ? this.slot[this.ball] : -1, ok: this.ok }; // var kulan är skickas bara när den syns
  }
}
