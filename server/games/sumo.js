// Sumoringen: knuffa ut de andra från isflaket som smälter
import { Arena, Survival, R, rnd } from './base.js';
export default class Sumo extends Survival(Arena) {
  static meta = { id: 'sumo', name: 'Sumoringen', rule: 'Knuffa ut de andra från isflaket. Det smälter, så håll dig i mitten!', cat: 'arena', pad: 'stick', min: 2, near: true, rot: 'bredd', level: 1 };
  constructor(s) { super(s); this.limit = 100; this.grip = 2.1; this.bounce = 1; this.speed = 300; this.dashV = 520; this.r0 = R(Math.max(330, 3.16 * this.r * Math.sqrt(this.n))); this.H = R(this.r0 * 2.4); this.W = R(this.H * 16 / 9); this.cx = this.W / 2; this.cy = R(this.H * 0.539); this.restart(); }
  restart() { this.revive(); this.rad = this.r0; this.t0 = this.t; this.ring(this.cx, this.cy, this.r0 * 0.7); this.padAll({ type: 'stick', btn: 'Knuffa', icon: 'dash' }); }
  init() { return { cx: this.cx, cy: this.cy }; }
  btn(i, d) { if (d) this.doDash(i); }
  get daze() { return true; }
  bot(i, sk) {
    const b = this.b[i], { cx: CX, cy: CY } = this; if (!b.on) return;
    const out = Math.hypot(b.x + b.vx * 0.4 - CX, b.y + b.vy * 0.4 - CY);
    if (out > this.rad * (1 - 0.3 * sk)) { this.go(i, CX, CY, 0.6 + sk * 0.4); return; }
    const e = this.nearest(i, this.b, (o) => o.on);
    if (e) { this.go(i, e.o.x + rnd(-20, 20), e.o.y + rnd(-20, 20), 0.6 + sk * 0.4); if (e.d < 150 && Math.random() < sk * 0.35) this.doDash(i); }
  }
  update(dt) {
    const { cx: CX, cy: CY, r0 } = this; this.rad = Math.max(95, r0 - Math.max(0, this.t - this.t0 - 4) * r0 / 75);
    this.physics(dt);
    this.b.forEach((b, i) => { if (b.on && Math.hypot(b.x - CX, b.y - CY) > this.rad + 6) { b.on = false; this.ev('splash', { x: R(b.x), y: R(b.y), i }); this.out(i, 'Kallt och blött.'); } });
    this.checkEnd();
  }
  edge(i) { return Math.max(0, 1 - Math.hypot(this.b[i].x - this.cx, this.b[i].y - this.cy) / 3000); } // närmast mitten
  snap() { return { p: this.bodies(), r: this.round, rad: R(this.rad) }; }
}
