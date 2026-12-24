// Vilda västern: mobilen hänger rakt ner som en pistol i hölstret. När det smäller rycker alla upp den. Fem dueller, snabbast ger mest.
// Reaktionen räknas från att mobilen lämnar hölstret (public/js/rorelse.js), så varken armens längd eller telefonen spelar någon roll.
import { Stages, R, rnd, pick, clamp, lineup } from './base.js';
const ROUNDS = 5, TIDIGT = 0.09, SVAR = 2.6; // snabbare än så är en gissning, och så länge väntar vi på drag
export default class Vastern extends Stages {
  static meta = { id: 'vastern', name: 'Vilda västern', rule: 'Håll mobilen rakt ner. Ryck upp den när det SMÄLLER! Drar du för tidigt är du ute ur duellen.', cat: 'tajming', pad: 'dra', min: 2, rot: 'hojd', level: 1, aktiv: true, count: 2.4 };
  constructor(s) { super(s); this.r = 0; this.pts = s.map(() => 0); this.wins = s.map(() => 0); this.best = s.map(() => 9999); this.got = s.map(() => 0); this.botRate = [0.02, 0.04]; const l = lineup(this.n, 430, 770); this.rad = l.r; this.at = l.at; this.key = 0; this.next(); }
  init() { return { r: this.rad }; }
  get holds() { return true; }
  next() {
    if (this.r >= ROUNDS) return this.end(); this.r++; this.res = this.seats.map(() => null); this.got.fill(0); this.hol = this.seats.map((q) => !!q.bot); this.bot_ = this.seats.map((q) => ({ at: q.bot ? rnd(0.42, 0.97 - q.skill * 0.3) : 0, fel: q.bot && Math.random() < 0.13 * (1.15 - q.skill) }));
    this.seats.forEach((_, i) => this.give(i)); if (this.r > 1) this.ev('round', { r: this.r }); this.stage('in', 9, () => this.tense());
  }
  give(i) { this.pad(i, { type: 'dra', key: ++this.key }); }
  answer(i, v) { this.hol[i] = v === 1; }
  tense() { const d = rnd(1.8, 5.6); this.skoj = Math.random() < 0.55 ? this.t + rnd(0.7, d - 0.7) : 0; this.bot_.forEach((b) => { b.fel = b.fel ? this.t + rnd(0.6, d) : 0; }); this.stage('wait', d, () => this.bang()); }
  bang() { this.goAt = this.t; this.ev('now'); this.stage('go', SVAR, () => this.show()); }
  // Alla ska ha hunnit få ner mobilen innan spänningen börjar, men ingen kan stoppa spelet
  tick() { if (this.st === 'in' && this.stT > 1.6 && this.hol.every(Boolean)) this.hurry(0); if (this.st === 'wait' && this.skoj && this.t > this.skoj) { this.skoj = 0; this.ev('skoj', { g: pick([0, 1, 2]) }); } }
  btn(i, d) {
    if (!d || this.res[i] !== null || this.st === 'show') return; if (this.st === 'in') return this.give(i); const at = this.seats[i].bot && this.st === 'go' ? this.goAt + this.bot_[i].at : this.now - this.lag(i); // bottens egen tid, annars avgör ordningen när två drar i samma steg
    if (this.st === 'wait' || at < this.goAt + TIDIGT) { this.res[i] = -1; this.pad(i, { type: 'msg', tone: 'bad', big: 'För tidigt!', text: 'Vänta på smällen.' }); this.ev('fel', { i }); }
    else { const ms = Math.min(SVAR, at - this.goAt) * 1000; this.res[i] = ms; this.best[i] = Math.min(this.best[i], ms); this.pad(i, { type: 'msg', tone: 'good', big: `${R(ms)} ms`, text: '' }); this.ev('skott', { i }); }
    if (this.res.every((v) => v !== null)) { if (this.st === 'go') this.hurry(0.6); else this.stage('wait', 0.6, () => this.show()); }
  }
  bot(i) { const b = this.bot_[i]; if (this.st === 'go' && this.stT > b.at) this.btn(i, true); if (this.st === 'wait' && b.fel && this.t > b.fel) this.btn(i, true); }
  show() {
    const ok = this.res.filter((v) => v > 0), top = Math.min(...ok); this.win = -1;
    this.res.forEach((v, i) => { if (v > 0) { this.got[i] = 1 + this.seats.length - 1 - ok.filter((q) => q < v).length; this.tie[i] -= v; if (v === top) { this.win = i; this.wins[i]++; } } else this.tie[i] -= SVAR * 1000; this.pts[i] += this.got[i]; if (v === null) this.pad(i, { type: 'msg', tone: 'bad', big: 'För sent!', text: 'Du drog aldrig.' }); });
    this.ev('bäst', { i: this.win }); this.stage('show', 3, () => this.next());
  }
  get left() { return 0; }
  finish() { this.pts.forEach((v, i) => { this.scores[i] = v; this.notes[i] = this.best[i] < 9999 ? `${this.wins[i]} ${this.wins[i] === 1 ? 'vinst' : 'vinster'} · bäst ${R(this.best[i])} ms` : 'Fick aldrig iväg ett skott'; }); }
  snap() { const s = this.st === 'show'; return { p: this.at.map(([x, y], i) => [x, y, 0, 0, this.res[i] === null ? 0 : this.res[i] < 0 ? -1 : R(this.res[i]), s ? this.got[i] : 0, this.pts[i], this.hol[i] ? 1 : 0]), s: this.st, r: this.r, w: s ? this.win : -1 }; }
}
