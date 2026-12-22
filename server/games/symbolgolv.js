// Symbolgolvet: minns var symbolerna finns och spring till rätt ruta
import { Arena, Survival, R, rnd, pick, shuffle } from './base.js';
const C = 7, RW = 4, SX = 200, SY = 185, X0 = 100, Y0 = 115, KINDS = 6;
export default class Symbolgolv extends Survival(Arena) {
  static meta = { id: 'symbolgolv', name: 'Symbolgolvet', rule: 'Minns var symbolerna är. Spring till rätt ruta innan de andra försvinner!', cat: 'minne', pad: 'stick', min: 2, rot: 'bredd', level: 2 };
  constructor(s) { super(s); this.limit = 120; this.speed = 400; this.bounce = 0.5; this.restart(); }
  restart() { this.revive(); this.spread(X0, Y0, X0 + C * SX, Y0 + RW * SY); this.lap = 0; this.deal(); this.padAll({ type: 'stick' }); }
  deal() {
    this.lap++; const good = Math.max(1, 6 - this.lap);
    this.target = Math.floor(rnd(KINDS));
    const rest = Array.from({ length: C * RW - good }, (_, k) => [0, 1, 2, 3, 4, 5].filter((x) => x !== this.target)[k % 5]);
    this.g = shuffle([...Array(good).fill(this.target), ...rest]);
    this.st = 'look'; this.until = this.t + Math.max(1.7, 3.6 - this.lap * 0.25); this.mem = this.seats.map(() => -1);
  }
  init() { return { c: C, r: RW, sx: SX, sy: SY, x0: X0, y0: Y0 }; }
  at(b) { const cx = Math.floor((b.x - X0) / SX), cy = Math.floor((b.y - Y0) / SY); return cx < 0 || cy < 0 || cx >= C || cy >= RW ? -1 : cy * C + cx; }
  bot(i, sk) {
    if (this.st === 'look') { if (Math.random() < 0.2) this.move(i, rnd(-0.6, 0.6), rnd(-0.6, 0.6)); return; }
    if (this.mem[i] < 0) { const good = this.g.map((v, k) => (v === this.target ? k : -1)).filter((k) => k >= 0), know = Math.random() < 0.5 + sk * 0.5 - this.lap * 0.02; this.mem[i] = know ? good.sort((a, b) => this.dist(i, a) - this.dist(i, b))[0] : pick([...this.g.keys()]); this.off = 1; }
    const k = this.mem[i]; this.go(i, X0 + (k % C + 0.5) * SX, Y0 + (Math.floor(k / C) + 0.5) * SY);
  }
  dist(i, k) { return Math.hypot(this.b[i].x - X0 - (k % C + 0.5) * SX, this.b[i].y - Y0 - (Math.floor(k / C) + 0.5) * SY); }
  update(dt) {
    this.physics(dt); this.walls(X0, Y0, X0 + C * SX, Y0 + RW * SY);
    if (this.st === 'drop') this.b.forEach((b, i) => { if (b.on && this.g[this.at(b)] !== this.target) { b.on = false; this.ev('fall', { x: R(b.x), y: R(b.y), i }); this.out(i, 'Fel ruta.'); } });
    if (this.pause) return this.checkEnd();
    if (this.t < this.until) return;
    if (this.st === 'look') { this.st = 'run'; this.until = this.t + Math.max(1.7, 3.9 - this.lap * 0.27); this.ev('call'); }
    else if (this.st === 'run') { this.st = 'drop'; this.until = this.t + 1.5; this.ev('drop'); }
    else if (this.aliveCount <= 1) this.checkEnd(); else if (this.lap >= 10) this.end(); else this.deal();
  }
  get left() { return Math.max(0, this.until - this.t); }
  edge(i) { return Math.max(0, 1 - Math.min(...this.g.map((v, k) => (v === this.target ? this.dist(i, k) : 9e3))) / 2000); } // närmast en rätt ruta
  // Klienten får bara se symbolerna när de ska synas
  snap() { return { p: this.bodies(), g: this.st === 'run' ? null : this.g, st: this.st, k: this.st === 'look' ? -1 : this.target, r: this.round, lap: this.lap }; }
}
