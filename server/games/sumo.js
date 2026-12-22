// Sumoringen: knuffa ut de andra från isflaket som smälter
import { Arena, Survival, R, rnd } from './base.js';
const CX = 800, CY = 485;
export default class Sumo extends Survival(Arena) {
  static meta = { id: 'sumo', name: 'Sumoringen', rule: 'Knuffa ut de andra från isflaket. Det smälter, så håll dig i mitten!', cat: 'arena', pad: 'stick', min: 2, near: true, rot: 'bredd', level: 1 };
  constructor(s) { super(s); this.limit = 100; this.grip = 2.1; this.bounce = 1; this.speed = 300; this.dashV = 520; this.restart(); }
  restart() { this.revive(); this.rad = 375; this.t0 = this.t; this.ring(CX, CY, this.n > 12 ? 310 : 250); this.padAll({ type: 'stick', btn: 'Knuffa', icon: 'dash' }); }
  init() { return { cx: CX, cy: CY }; }
  btn(i, d) { if (d) this.doDash(i); }
  get daze() { return true; }
  bot(i, sk) {
    const b = this.b[i]; if (!b.on) return;
    const out = Math.hypot(b.x + b.vx * 0.4 - CX, b.y + b.vy * 0.4 - CY);
    if (out > this.rad * (1 - 0.3 * sk)) { this.go(i, CX, CY, 0.6 + sk * 0.4); return; }
    const e = this.nearest(i, this.b, (o) => o.on);
    if (e) { this.go(i, e.o.x + rnd(-20, 20), e.o.y + rnd(-20, 20), 0.6 + sk * 0.4); if (e.d < 150 && Math.random() < sk * 0.35) this.doDash(i); }
  }
  update(dt) {
    this.rad = Math.max(95, 375 - Math.max(0, this.t - this.t0 - 4) * 5);
    this.physics(dt);
    this.b.forEach((b, i) => { if (b.on && Math.hypot(b.x - CX, b.y - CY) > this.rad + 6) { b.on = false; this.ev('splash', { x: R(b.x), y: R(b.y), i }); this.out(i, 'Kallt och blött.'); } });
    this.checkEnd();
  }
  edge(i) { return Math.max(0, 1 - Math.hypot(this.b[i].x - CX, this.b[i].y - CY) / 900); } // närmast mitten
  snap() { return { p: this.bodies(), r: this.round, rad: R(this.rad) }; }
}
