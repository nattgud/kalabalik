// Symbolgolvet: minns var symbolerna finns och spring till rätt ruta
import { Arena, Survival, R, rnd, pick, shuffle } from './base.js';
const C = 4, RW = 3, SX = 350, SY = 247, X0 = 100, Y0 = 115, KINDS = 6; // få och stora rutor: det ska gå att minnas
export default class Symbolgolv extends Survival(Arena) {
  static meta = { id: 'symbolgolv', name: 'Symbolgolvet', rule: 'Minns var symbolerna är. Spring till rätt ruta innan de andra försvinner!', cat: 'minne', pad: 'stick', min: 2, rot: 'bredd', level: 2 };
  constructor(s) { super(s); this.limit = 120; this.speed = 400; this.bounce = 0.5; this.restart(); }
  restart() { this.revive(); this.spread(X0, Y0, X0 + C * SX, Y0 + RW * SY); this.lap = 0; this.deal(); this.padAll({ type: 'stick' }); }
  deal() {
    this.lap++; // Bara fyra sorters symboler åt gången, fem när det har gått ett tag. Rätt rutor blir färre och färre.
    const good = [4, 3, 3, 2, 2][this.lap - 1] || 1, kinds = shuffle([...Array(KINDS).keys()]).slice(0, this.lap < 5 ? 4 : 5); this.target = kinds[0];
    const rest = Array.from({ length: C * RW - good }, (_, k) => kinds[1 + k % (kinds.length - 1)]);
    this.g = shuffle([...Array(good).fill(this.target), ...rest]);
    this.st = 'look'; this.until = this.t + Math.max(2.2, 4.4 - this.lap * 0.25); this.mem = this.seats.map(() => null);
  }
  init() { return { c: C, r: RW, sx: SX, sy: SY, x0: X0, y0: Y0 }; }
  at(b) { const cx = Math.floor((b.x - X0) / SX), cy = Math.floor((b.y - Y0) / SY); return cx < 0 || cy < 0 || cx >= C || cy >= RW ? -1 : cy * C + cx; }
  bot(i, sk) {
    if (this.st === 'look') { if (Math.random() < 0.2) this.move(i, rnd(-0.6, 0.6), rnd(-0.6, 0.6)); return; }
    // Som en människa: man hinner lägga några rutor i närheten på minnet, och minns ibland fel ruta bredvid.
    // Såg man inte rätt symbol följer man efter någon annan och hoppas.
    const m = this.mem[i] ||= this.recall(i, sk); if (this.t < m.at) return;
    if (m.k < 0) { const o = this.b.map((b, j) => (j !== i && b.on && (this.mem[j]?.k >= 0 || !this.seats[j].bot) ? this.at(b) : -1)).filter((k) => k >= 0); m.k = o.length && Math.random() < 0.7 ? pick(o) : pick([...this.g.keys()]); }
    const k = m.k; this.go(i, X0 + (k % C + 0.5) * SX, Y0 + (Math.floor(k / C) + 0.5) * SY);
  }
  recall(i, sk) {
    const near = [...this.g.keys()].map((k) => [this.dist(i, k) + rnd(0, 420), k]).sort((a, b) => a[0] - b[0]).slice(0, Math.round(2.5 + sk * 5 + rnd(-1, 1))).map(([, k]) => k), hit = near.filter((k) => this.g[k] === this.target).sort((a, b) => this.dist(i, a) - this.dist(i, b))[0];
    if (hit === undefined) return { k: -1, at: this.t + rnd(0.9, 1.5) };
    const wrong = Math.random() < 0.2 - sk * 0.2, c = hit % C; return { k: wrong ? hit + (c === 0 ? 1 : c === C - 1 ? -1 : pick([-1, 1])) : hit, at: this.t + rnd(0.25, 0.8) };
  }
  dist(i, k) { return Math.hypot(this.b[i].x - X0 - (k % C + 0.5) * SX, this.b[i].y - Y0 - (Math.floor(k / C) + 0.5) * SY); }
  update(dt) {
    this.physics(dt); this.walls(X0, Y0, X0 + C * SX, Y0 + RW * SY);
    if (this.st === 'drop') this.b.forEach((b, i) => { if (b.on && this.g[this.at(b)] !== this.target) { b.on = false; this.ev('fall', { x: R(b.x), y: R(b.y), i }); this.out(i, 'Fel ruta.'); } });
    if (this.pause) return this.checkEnd();
    if (this.t < this.until) return;
    if (this.st === 'look') { this.st = 'run'; this.until = this.t + Math.max(2.1, 4.3 - this.lap * 0.25); this.ev('call'); }
    else if (this.st === 'run') { this.st = 'drop'; this.until = this.t + 1.5; this.ev('drop'); }
    else if (this.aliveCount <= 1) this.checkEnd(); else if (this.lap >= 10) this.end(); else this.deal();
  }
  get left() { return Math.max(0, this.until - this.t); }
  edge(i) { return Math.max(0, 1 - Math.min(...this.g.map((v, k) => (v === this.target ? this.dist(i, k) : 9e3))) / 2000); } // närmast en rätt ruta
  // Klienten får bara se symbolerna när de ska synas
  snap() { return { p: this.bodies(), g: this.st === 'run' ? null : this.g, st: this.st, k: this.st === 'look' ? -1 : this.target, r: this.round, lap: this.lap }; }
}
