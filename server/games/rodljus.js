// Rött ljus, grönt ljus: håll inne för att springa, släpp när vakten vänder sig om
import { Game, rnd, R, sec, ord, grow } from './base.js';
const X0 = 90;
export default class Rodljus extends Game {
  static meta = { id: 'rodljus', name: 'Rött ljus, grönt ljus', rule: 'Håll inne för att springa. Släpp innan ugglan vänder sig om, annars åker du bakåt!', cat: 'bana', pad: 'button', min: 2, near: true, rot: 'bredd', level: 1 };
  constructor(s) {
    super(s); this.limit = 70; const k = (this.k = grow(this.n, 1.6)); this.W = R(1600 * k); this.H = R(900 * k); this.x1 = this.W - 220; // fler spelare: större äng, och alla springer i motsvarande mån fortare
    this.botRate = [0.04, 0.08];
    this.p = s.map(() => ({ x: X0, v: 0, go: false, done: 0, st: 0, rel: 0 }));
    this.light = 'g'; this.next = rnd(2.2, 3.5); this.redAt = 0; this.fin = 0; this.react = s.map(() => 0.2);
    this.padAll({ type: 'button', label: 'Spring', sub: 'Håll inne', icon: 'run', hold: true });
  }
  init() { return { x0: X0, x1: this.x1, k: this.k }; }
  get holds() { return true; }
  btn(i, d) { this.p[i].go = d; if (!d) this.p[i].rel = this.t; }
  // Bottar är som folk: sega i starten, stannar ibland av rädsla mitt i det gröna, och springer ibland för länge
  bot(i, sk) {
    const p = this.p[i]; if (p.lap !== this.redAt) { p.lap = this.redAt; p.wait = rnd(0.3, 1.1 - sk * 0.7); p.scare = Math.random() < 0.4 - sk * 0.5 ? rnd(0.7, 2) : 99; p.pause = rnd(0.4, 0.9); this.react[i] = rnd(0.15, 1.1 - sk * 0.5); }
    const t = this.t - this.redAt - p.wait;
    if (this.light === 'g') p.go = t > 0 && !(t > p.scare && t < p.scare + p.pause);
    else if (this.t - this.yel > this.react[i]) p.go = false;
  }
  update(dt) {
    const X1 = this.x1, k = this.k;
    if (this.t > this.next) {
      if (this.light === 'g') { this.light = 'y'; this.yel = this.t; this.next = this.t + rnd(0.45, 0.8); this.ev('turn'); }
      else if (this.light === 'y') { this.light = 'r'; this.redOn = this.t; this.next = this.t + rnd(1.2, 2.6); this.ev('red'); }
      else { this.light = 'g'; this.redAt = this.t; this.next = this.t + rnd(1.1, 3.6); this.ev('green'); }
    }
    this.p.forEach((p, i) => {
      if (p.done) return;
      if (p.st > 0) { p.st -= dt; p.x = Math.max(X0, p.x - 430 * k * dt); p.v = 0; return; }
      p.v += ((p.go ? 128 * k : 0) - p.v) * Math.min(1, dt * (p.go ? 5 : 16));
      p.x += p.v * dt;
      if (this.light === 'r' && p.go && this.t - this.redOn > 0.12 + this.lag(i)) { p.st = 0.75; this.ev('caught', { x: R(p.x), i }); }
      if (p.x >= X1) { p.done = ++this.fin; this.tie[i] = p.x - X1; p.x = X1 + 30; this.scores[i] = 1e6 - this.t; this.notes[i] = sec(this.t); this.ev('goal', { i }); this.pad(i, { type: 'msg', tone: 'good', big: `${ord(p.done)} i mål!`, text: 'Ugglan såg dig aldrig.' }); if (this.fin === 1) this.limit = Math.min(this.limit, this.t + 20); if (this.fin === this.n) this.end(); }
    });
  }
  selfRules() { return { m: 'rodljus' }; }
  selfAt(i) { const p = this.p[i]; return p.done ? null : [Math.round(p.x * 10) / 10, R(p.v), Math.max(0, p.st)]; }
  finish() { this.p.forEach((p, i) => { if (!p.done) { this.scores[i] = p.x; this.notes[i] = `${R((p.x - X0) / (this.x1 - X0) * 100)} % av vägen`; } }); }
  snap() { return { p: this.p.map((p) => [R(p.x), 0, 0, p.done ? 4 : p.st > 0 ? 2 : p.v > 20 ? 3 : 0]), q: this.light }; }
}
