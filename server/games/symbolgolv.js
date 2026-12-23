// Symbolgolvet: läs ledtråden och spring till en ruta som stämmer. Bilderna syns hela tiden.
import { Arena, Survival, R, rnd, pick } from './base.js';
import { golv } from '../data/saker.js';
const SX = 330, SY = 247, LAPS = 10;
export default class Symbolgolv extends Survival(Arena) {
  static meta = { id: 'symbolgolv', name: 'Symbolgolvet', rule: 'Läs vad du ska ställa dig på och spring dit innan de andra rutorna försvinner!', cat: 'klurigt', pad: 'stick', min: 2, near: true, rot: 'bredd', level: 1 };
  constructor(s) {
    super(s); this.limit = 150; this.speed = 400; this.bounce = 0.5; const [c, r] = this.n <= 8 ? [4, 3] : this.n <= 14 ? [5, 3] : this.n <= 22 ? [6, 4] : [7, 5];
    this.c = c; this.rw = r; this.W = c * SX + 200; this.x0 = 100; this.y0 = R(135 * this.W / 1600); this.H = this.y0 + r * SY + 45; this.box = [this.x0, this.y0, this.x0 + c * SX, this.y0 + r * SY]; this.speed = R(400 * (c / 4) ** 0.5); this.old = []; this.restart();
  }
  restart() { this.revive(); this.spread(...this.box); this.lap = 0; this.deal(); this.padAll({ type: 'stick' }); }
  deal() {
    // Från början får alla plats med god marginal. Sedan blir de rätta rutorna färre, tiden kortare, och från fjärde golvet gäller ibland både färg och sak.
    this.lap++; const tiles = this.c * this.rw, live = this.alive.filter(Boolean).length, good = Math.min(Math.floor(tiles / 2), Math.max([4, 3, 3, 2, 2][this.lap - 1] || 1, Math.ceil(live / (3 + this.lap))));
    const f = golv(tiles, good, this.lap > 3 && this.lap % 2 === 0, this.old.slice(-6)); this.g = f.g; this.ok = f.ok; this.text = f.t; this.old.push(f.t);
    this.st = 'look'; this.until = this.t + 1.6; this.mem = this.seats.map(() => null);
  }
  init() { return { c: this.c, r: this.rw, sx: SX, sy: SY, x0: this.x0, y0: this.y0 }; }
  at(b) { const cx = Math.floor((b.x - this.x0) / SX), cy = Math.floor((b.y - this.y0) / SY); return cx < 0 || cy < 0 || cx >= this.c || cy >= this.rw ? -1 : cy * this.c + cx; }
  mid(k) { return [this.x0 + (k % this.c + 0.5) * SX, this.y0 + (Math.floor(k / this.c) + 0.5) * SY]; }
  bot(i, sk) {
    if (this.st === 'look') { if (Math.random() < 0.2) this.move(i, rnd(-0.6, 0.6), rnd(-0.6, 0.6)); return; }
    // Som en människa: läsa, leta och springa. Ibland läser man fel, eller hittar ingen ruta och följer efter någon annan.
    const m = this.mem[i] ||= this.plan(i, sk); if (this.t < m.at) return; this.go(i, m.x, m.y);
  }
  plan(i, sk) {
    const ok = [...this.g.keys()].filter((k) => this.ok[k]).sort((a, b) => this.dist(i, a) - this.dist(i, b)), miss = Math.random() < 0.16 - sk * 0.15 + this.lap * 0.012;
    const k = miss ? pick([...this.g.keys()]) : ok[Math.random() < 0.75 ? 0 : Math.floor(rnd(ok.length))], [x, y] = this.mid(k); return { x: x + rnd(-70, 70), y: y + rnd(-50, 50), at: this.t + rnd(0.8, 2.2 - sk) };
  }
  dist(i, k) { const [x, y] = this.mid(k); return Math.hypot(this.b[i].x - x, this.b[i].y - y); }
  update(dt) {
    this.physics(dt); this.walls();
    if (this.st === 'drop') this.b.forEach((b, i) => { if (b.on && !this.ok[this.at(b)]) { b.on = false; this.ev('fall', { x: R(b.x), y: R(b.y), i }); this.out(i, 'Fel ruta.'); } });
    if (this.pause) return this.checkEnd();
    if (this.t < this.until) return;
    if (this.st === 'look') { this.st = 'run'; this.until = this.t + Math.max(2.6, 5.6 - this.lap * 0.35); this.ev('call'); }
    else if (this.st === 'run') { this.st = 'drop'; this.until = this.t + 1.5; this.ev('drop'); }
    else if (this.aliveCount <= 1) this.checkEnd(); else if (this.lap >= LAPS) this.end(); else this.deal();
  }
  get left() { return this.st === 'run' ? Math.max(0, this.until - this.t) : 0; }
  edge(i) { return Math.max(0, 1 - Math.min(...this.g.map((_, k) => (this.ok[k] ? this.dist(i, k) : 9e3))) / 4000); } // närmast en rätt ruta
  // Ledtråden visas inte förrän den gäller, och vilka rutor som är rätt först när de andra faller
  snap() { return { p: this.bodies(), g: this.g, st: this.st, q: this.st === 'look' ? '' : this.text, ok: this.st === 'drop' ? this.ok : null, r: this.round, lap: this.lap }; }
}
