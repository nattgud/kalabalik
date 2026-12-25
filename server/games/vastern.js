// Vilda västern: mobilen hänger rakt ner som en pistol i hölstret. När det smäller rycker alla upp den. Smällen bestäms i förväg på den gemensamma klockan (a), så att den kommer samtidigt i alla mobiler. Först ett provskott som inte räknas, sedan fem dueller där snabbast ger mest.
// Reaktionen räknas från att mobilen lämnar hölstret (public/js/rorelse.js), så varken armens längd eller telefonen spelar någon roll.
import { Stages, R, rnd, lineup } from './base.js';
const ROUNDS = 5, TIDIGT = 0.09, SVAR = 2.6, VARSEL = 0.8; // snabbare än så är en gissning, och så länge väntar vi på drag
export default class Vastern extends Stages {
  static meta = { id: 'vastern', name: 'Vilda västern', rule: 'Snabbast på att dra vinner! Låt armen hänga, vänta på SMÄLLEN och ryck upp mobilen. Vi börjar med ett provskott.', cat: 'tajming', pad: 'dra', min: 2, rot: 'hojd', level: 1, aktiv: true, count: 2.4 };
  constructor(s) { super(s); this.r = 0; this.pts = s.map(() => 0); this.wins = s.map(() => 0); this.best = s.map(() => 9999); this.got = s.map(() => 0); this.botRate = [0.02, 0.04]; const l = lineup(this.n, 430, 800); this.rad = l.r; this.at = l.at; this.key = 0; this.prov = 0; this.next(); }
  init() { return { r: this.rad }; }
  get holds() { return true; }
  next() {
    if (this.r >= ROUNDS) return this.end(); // Provskottet: missar någon människa det får alla prova en gång till
    if (this.prov < 1 || (this.prov === 1 && this.seats.some((q, i) => !q.bot && !(this.res[i] > 0)))) { this.prov++; this.ov = true; } else { this.ov = false; this.prov = 9; this.r++; } this.res = this.seats.map(() => null); this.got.fill(0); this.hol = this.seats.map((q) => !!q.bot); this.bot_ = this.seats.map((q) => ({ at: q.bot ? rnd(0.42, 0.97 - q.skill * 0.3) : 0, fel: q.bot && Math.random() < 0.13 * (1.15 - q.skill) }));
    this.a = 0; this.seats.forEach((_, i) => this.give(i)); if (this.r === 1 && !this.ov) this.ev('say', { t: 'Nu gäller det!' }); else if (this.r > 1) this.ev('round', { r: this.r }); this.stage('in', 9, () => this.tense());
  }
  give(i) { this.pad(i, { type: 'dra', key: ++this.key, st: this.st === 'wait' || this.st === 'go' ? this.st : 'in' }); }
  say(st) { this.pads.forEach((p, i) => { if (p?.type === 'dra' && this.res[i] === null) this.pad(i, { ...p, st, a: this.a }); }); } // mobilen visar alltid vad man ska göra just nu
  answer(i, v) { this.hol[i] = v === 1; }
  tense() { const d = this.ov ? rnd(2, 3) : rnd(1.8, 5.6); this.bot_.forEach((b) => { b.fel = b.fel ? this.t + rnd(0.6, d) : 0; }); this.stage('wait', d, () => this.bang()); this.say('wait'); }
  bang() { this.goAt = this.t; this.ev('now'); this.stage('go', this.ov ? 4 : SVAR, () => this.show()); this.say('go'); if (this.res.every((v) => v !== null)) this.hurry(0.6); }
  // Alla ska ha hunnit få ner mobilen innan spänningen börjar, men ingen kan stoppa spelet
  tick() { if (this.st === 'in' && this.stT > 1.6 && this.hol.every(Boolean)) this.hurry(0); if (this.st === 'wait' && !this.a && this.stEnd - this.t <= VARSEL) { this.a = this.klockan(this.stEnd - this.t); this.ev('snart', { a: this.a }); this.say('wait'); } }
  btn(i, d) {
    if (!d || this.res[i] !== null || this.st === 'show') return; if (this.st === 'in') return this.give(i); const at = this.seats[i].bot && this.st === 'go' ? this.goAt + this.bot_[i].at : this.now - this.lag(i); // bottens egen tid, annars avgör ordningen när två drar i samma steg
    const hit = this.a > 0 ? this.seats[i].hit : undefined; // mobilen vet själv när den drogs på samma klocka som smällen. Då spelar nätet ingen roll
    if (hit === undefined ? this.st === 'wait' || at < this.goAt + TIDIGT : hit < this.a + TIDIGT * 1000) { this.res[i] = -1; this.pad(i, { type: 'msg', tone: 'bad', big: 'För tidigt!', text: 'Du drog innan det small. Vänta på SMÄLLEN!' }); this.ev('fel', { i }); }
    else { const ms = Math.min(SVAR * 1000, hit === undefined ? (at - this.goAt) * 1000 : hit - this.a); this.res[i] = ms; if (!this.ov) this.best[i] = Math.min(this.best[i], ms); this.pad(i, { type: 'msg', tone: 'good', big: this.ov ? 'Precis så!' : `${R(ms)} ms`, text: this.ov ? 'Nu kan du det. Snart gäller det på riktigt.' : '' }); this.ev('skott', { i }); }
    if (this.res.every((v) => v !== null)) { if (this.st === 'go') this.hurry(0.6); else if (!this.a) { this.a = -1; this.stage('wait', 0.6, () => this.show()); } }
  }
  bot(i) { const b = this.bot_[i]; if (this.st === 'go' && this.stT > b.at) this.btn(i, true); if (this.st === 'wait' && b.fel && this.t > b.fel) this.btn(i, true); }
  show() {
    const ok = this.res.filter((v) => v > 0), top = Math.min(...ok); this.win = -1;
    if (this.ov) { this.res.forEach((v, i) => { if (v === null) this.pad(i, { type: 'msg', tone: 'bad', big: 'Du drog aldrig', text: 'Ryck upp mobilen direkt när det smäller.' }); }); return this.stage('show', 3, () => this.next()); }
    this.res.forEach((v, i) => { if (v > 0) { this.got[i] = 1 + this.seats.length - 1 - ok.filter((q) => q < v).length; this.tie[i] -= v; if (v === top) { this.win = i; this.wins[i]++; } } else this.tie[i] -= SVAR * 1000; this.pts[i] += this.got[i]; if (v === null) this.pad(i, { type: 'msg', tone: 'bad', big: 'För sent!', text: 'Ryck upp mobilen direkt när det smäller.' }); });
    this.ev('bäst', { i: this.win }); this.stage('show', 3, () => this.next());
  }
  get left() { return 0; }
  finish() { this.pts.forEach((v, i) => { this.scores[i] = v; this.notes[i] = this.best[i] < 9999 ? `${this.wins[i]} ${this.wins[i] === 1 ? 'vinst' : 'vinster'} · bäst ${R(this.best[i])} ms` : 'Fick aldrig iväg ett skott'; }); }
  snap() { const s = this.st === 'show'; return { p: this.at.map(([x, y], i) => [x, y, 0, 0, this.res[i] === null ? 0 : this.res[i] < 0 ? -1 : R(this.res[i]), s ? this.got[i] : 0, this.pts[i], this.hol[i] ? 1 : 0]), s: this.st, a: Math.max(0, this.a), r: this.ov ? 0 : this.r, w: s ? this.win : -1 }; }
}
