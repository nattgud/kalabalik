// Vampyren: smyg hem till kistan. När tuppen gal ska man täcka kameran med handen innan solen går upp, annars blir man aska.
// Mobilen avgör själv om kameran är täckt (public/js/kamera.js) och skickar bara när det ändras. Samma signal kommer från knappen.
import { Game, VARSEL, R, rnd, sec, ord, grow } from './base.js';
const X0 = 250, FART = 104, SENT = 0.45; // SENT: så länge väntar servern på besked som är på väg
export default class Vampyr extends Game {
  static meta = { id: 'vampyr', name: 'Vampyren', rule: 'Smyg hem till din kista. När tuppen gal: täck kameran med handen innan solen går upp! Först hem vinner.', cat: 'bana', pad: 'skugga', min: 2, near: true, rot: 'hojd', level: 2, aktiv: true, kamera: true };
  constructor(s) {
    super(s); this.limit = 75; const k = (this.k = grow(this.n, 1.6)); this.W = R(1600 * k); this.H = R(900 * k); this.x1 = this.W - 190; this.botRate = [0.04, 0.08];
    this.p = s.map(() => ({ x: X0, v: 0, d: false, aska: false, done: 0 })); this.fin = 0; this.lap = 0; this.brain = s.map(() => ({})); this.natt();
  }
  init() { return { x0: X0, x1: this.x1, k: this.k }; }
  get holds() { return true; }
  visa() { this.p.forEach((p, i) => { if (!p.done) this.pad(i, { type: 'skugga', key: 'skugga', st: this.st, a: this.a, aska: p.aska ? 1 : 0 }); }); }
  get grace() { return Math.max(1.05, 1.5 - this.lap * 0.09); } // från att tuppen gal tills solen är uppe
  natt() { this.st = 'n'; this.a = 0; this.lap++; this.p.forEach((p) => { p.aska = false; }); this.until = this.t + rnd(this.lap === 1 ? 3 : 2, 5.6); this.brain.forEach((b, i) => { b.upp = this.t + rnd(0.3, 1.3 - this.seats[i].skill * 0.8); }); this.visa(); if (this.lap > 1) this.ev('natt'); }
  gal() { this.st = 'g'; this.at0 = this.t; this.dom = false; this.until = this.t + this.grace + rnd(1.4, 2.8); this.visa(); this.ev('gal'); this.brain.forEach((b, i) => { const sk = this.seats[i].skill; b.ner = this.t + rnd(0.45, 1.65 - sk * 0.75); b.kika = Math.random() < 0.16 * (1.1 - sk) ? this.t + this.grace + rnd(0.5, 1.2) : 0; }); }
  brinn(i) { const p = this.p[i]; if (p.aska || p.done) return; p.aska = true; this.ev('aska', { i, x: R(p.x) }); this.pad(i, { type: 'skugga', key: 'skugga', st: this.st, a: this.a, aska: 1 }); }
  btn(i, d) {
    const p = this.p[i]; if (p.d === d) return; p.d = d; if (this.st === 'n' || p.aska || p.done) return; const s = this.seats[i].bot ? this.t - this.at0 : (this.sedan(i) ?? this.t - this.lag(i) - this.at0);
    if (s > this.grace) this.brinn(i); // för sent, eller tittade fram för tidigt
  }
  bot(i) { const b = this.brain[i], p = this.p[i]; if (p.done) return; if (this.st === 'n') { if (p.d && this.t > b.upp) this.btn(i, false); } else if (b.kika && this.t > b.kika) { b.kika = 0; if (p.d) this.btn(i, false); } else if (!p.d && !p.aska && this.t > b.ner) this.btn(i, true); }
  update(dt) {
    if (this.st === 'n') { if (!this.a && this.until - this.t <= VARSEL) { this.a = this.klockan(this.until - this.t); this.visa(); this.ev('snart', { a: this.a }); } if (this.t >= this.until) this.gal(); } else {
      const s = this.t - this.at0; if (!this.dom && s > this.grace) { this.dom = 1; this.ev('sol'); } if (this.dom === 1 && s > this.grace + SENT) { this.dom = 2; this.p.forEach((p, i) => { if (!p.d) this.brinn(i); }); } if (this.dom === 2 && this.t >= this.until) this.natt();
    }
    this.p.forEach((p, i) => {
      if (p.done) return; if (p.aska) { p.v = 0; p.x = Math.max(X0, p.x - 130 * this.k * dt); return; }
      p.v += ((p.d ? 0 : FART * this.k) - p.v) * Math.min(1, dt * (p.d ? 14 : 5)); p.x += p.v * dt;
      if (p.x >= this.x1) { p.done = ++this.fin; this.tie[i] = p.x - this.x1; p.x = this.x1 + 40; this.scores[i] = 1e6 - this.t; this.notes[i] = sec(this.t); this.ev('hem', { i }); this.pad(i, { type: 'msg', tone: 'good', big: `${ord(p.done)} hem!`, text: 'Sov gott i kistan.' }); if (this.fin === 1) this.limit = Math.min(this.limit, this.t + 18); if (this.fin === this.n) this.end(); }
    });
  }
  finish() { this.p.forEach((p, i) => { if (!p.done) { this.scores[i] = p.x; this.notes[i] = `${R((p.x - X0) / (this.x1 - X0) * 100)} % av vägen`; } }); }
  snap() { return { p: this.p.map((p) => [R(p.x), 0, 0, p.done ? 4 : p.aska ? 2 : 0, p.d ? 1 : 0]), s: this.st === 'g' && this.dom ? 'd' : this.st, a: this.a, g: R(this.grace * 100) }; }
}
