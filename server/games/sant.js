// Sant eller bluff: spring till rätt sida innan golvet öppnas på den andra
import { Arena, Survival, R, rnd, shuffle, readT } from './base.js';
import { SANT } from '../data/sant.js';
const MAX = 10;
let deck = [];
export default class Sant extends Survival(Arena) {
  static meta = { id: 'sant', name: 'Sant eller bluff', rule: 'Är det sant? Spring till rätt sida, för på den andra öppnas golvet!', cat: 'quiz', pad: 'stick', min: 2, rot: 'bredd', level: 1 };
  constructor(s) { super(s); this.limit = 600; this.arena(); this.box[1] = R(250 * this.k); this.speed = R(430 * this.k ** 0.7); this.bounce = 0.4; this.lives = s.map(() => (this.n <= 4 ? 3 : 2)); this.r = 0; if (deck.length < MAX) deck = shuffle(SANT); this.qs = deck.splice(0, MAX); this.spread(this.W * 0.27, this.box[1] + 30, this.W * 0.73, this.box[3] - 20); this.next(); }
  renew() { if (!deck.length) deck = shuffle(SANT).filter((x) => !this.qs.some((y) => y[0] === x[0])); this.qs[this.r] = deck.pop(); }
  next() {
    if (this.r >= MAX) return this.end();
    [this.q, this.k] = this.qs[this.r++]; this.st = 'run'; this.until = this.t + (this.r === 1 ? 9 : 8);
    // Vissa påståenden lurar nästan alla, andra är lätta. Den som är osäker tittar vart de andra springer.
    const easy = rnd(-0.22, 0.18); this.plan = this.seats.map((x) => { const sure = Math.random() < 0.25 + x.skill * 0.5, right = Math.random() < 0.49 + x.skill * 0.25 + easy; return { at: this.t + readT(this.q) + rnd(0.4, sure ? 1.6 : 3), left: !!this.k === right, x: rnd(110, this.W * 0.41), y: rnd(this.box[1] + 70, this.box[3] - 70), look: sure ? 0 : this.until - rnd(1.8, 3.2) }; });
    this.alive.forEach((a, i) => { if (a) this.pad(i, { type: 'stick', hint: this.q }); }); this.ev('ask');
  }
  bot(i) { const p = this.plan[i]; if (!this.alive[i] || this.st !== 'run') return; if (p.look && this.t > p.look) { p.look = 0; const o = this.b.filter((b, j) => j !== i && this.alive[j]), l = o.filter((b) => b.x < this.mx).length / (o.length || 1); if (Math.abs(l - 0.5) > 0.15 && Math.random() < 0.5) p.left = l > 0.5; }
    if (this.t > p.at) this.go(i, p.left ? p.x : this.W - p.x, p.y); else if (Math.random() < 0.1) this.move(i, rnd(-0.4, 0.4), rnd(-0.4, 0.4)); }
  update(dt) {
    if (this.st !== 'run') for (const b of this.b) { b.mx = b.my = 0; }
    this.physics(dt); this.walls();
    if (this.t < this.until) return;
    if (this.st === 'run') this.judge(); else if (this.aliveCount <= 1 || this.r >= MAX) this.end(); else if (this.st === 'show') { this.st = 'rest'; this.hold = 2; } else this.next();
  }
  judge() {
    this.st = 'show'; this.until = this.t + 3.4; const live = [...this.alive.keys()].filter((i) => this.alive[i]), wrong = live.filter((i) => (this.b[i].x < this.mx) !== !!this.k);
    // Alla fel: då åker ingen ut, så att det alltid finns någon kvar som kan vinna
    const all = wrong.length === live.length; if (all) this.ev('say', { t: 'Alla hade fel!' });
    for (const i of live) {
      if (!wrong.includes(i)) { this.pad(i, { type: 'msg', tone: 'good', big: 'Rätt!', text: '' }); continue; }
      if (!all) this.lives[i]--; this.b[i].stun = 3.2; this.ev('fall', { x: R(this.b[i].x), y: R(this.b[i].y), i });
      if (this.lives[i]) this.pad(i, { type: 'msg', tone: 'bad', big: 'Fel!', text: all ? 'Men det hade alla. Ingen åker ut.' : `${this.lives[i]} liv kvar.` }); else { this.b[i].on = false; this.out(i, 'Fel sida.'); }
    }
    this.ev('show');
  }
  edge(i) { return this.lives[i] / 10; }
  finish() { super.finish(); this.alive.forEach((a, i) => { this.notes[i] = a ? `${this.lives[i]} liv kvar` : `Ute efter ${sec(this.outT[i] / 30)}`; }); }
  get left() { return Math.max(0, this.until - this.t); }
  snap() { return { p: this.bodies((b, i) => [this.lives[i]]), st: this.st === 'run' ? 'run' : 'show', q: this.q, r: this.r, k: this.st === 'run' ? -1 : this.k }; }
}
const sec = (s) => `${R(s)} s`;
