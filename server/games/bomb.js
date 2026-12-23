// Het potatis: bli av med bomben genom att springa in i någon
import { Arena, Survival, R, rnd, shuffle } from './base.js';
export default class Bomb extends Survival(Arena) {
  static meta = { id: 'bomb', name: 'Het potatis', rule: 'Har du bomben? Spring in i någon så får de den i stället. Snabbt!', cat: 'arena', pad: 'stick', min: 2, near: true, rot: 'bredd', level: 1 };
  constructor(s) { super(s); this.limit = 130; this.speed = 335; this.dashV = 600; this.dashCd = 1.8; this.has = s.map(() => 0); this.safe = s.map(() => 0); this.arena(); this.restart(); }
  restart() { this.revive(); this.has.fill(0); this.fill(); this.boom = 0; this.wait = 1; this.padAll({ type: 'stick', btn: 'Rusa', icon: 'dash' }); }
  arm() { const live = shuffle(this.b.map((b, i) => (b.on ? i : -1)).filter((i) => i >= 0)); live.slice(0, Math.max(1, Math.ceil(live.length / 4.5))).forEach((i) => { this.has[i] = 1; }); this.boom = this.t + rnd(6.5, 9.5); this.ev('arm'); }
  btn(i, d) { if (d) this.doDash(i); }
  get daze() { return true; }
  bot(i, sk) {
    const b = this.b[i]; if (!b.on) return;
    if (this.has[i]) { const e = this.nearest(i, this.b, (o) => o.on && !this.has[this.b.indexOf(o)]); if (e) { this.go(i, e.o.x + e.o.vx * 0.2, e.o.y + e.o.vy * 0.2, 0.6 + sk * 0.4); if (e.d < 220 && Math.random() < sk * 0.3) this.doDash(i); } return; }
    const e = this.nearest(i, this.b, (o) => o.on && this.has[this.b.indexOf(o)]);
    if (e && e.d < 160 + sk * 330) { let x = b.x - e.o.x, y = b.y - e.o.y; const l = Math.hypot(x, y) || 1; x /= l; y /= l; x += (this.mx - b.x) / this.mx * 0.9; y += (this.my - b.y) / this.H * 2.1; this.move(i, x, y); } else this.go(i, this.mx + Math.sin(this.t * 0.7 + i) * this.W * 0.31, this.my + Math.cos(this.t * 0.6 + i * 2) * this.H * 0.28, 0.5);
  }
  touch(i, j) {
    for (const [a, b] of [[i, j], [j, i]]) if (this.has[a] && !this.has[b] && this.safe[a] < this.t && this.safe[b] < this.t) { this.has[a] = 0; this.has[b] = 1; this.safe[a] = this.t + 0.8; this.safe[b] = this.t + 0.45; this.b[b].stun = 0.25; this.ev('pass', { x: R(this.b[b].x), y: R(this.b[b].y), i: b }); return; }
  }
  update(dt) {
    this.b.forEach((b, i) => { b.boost = this.has[i] ? 1.17 : 1; });
    this.physics(dt); this.walls();
    if (this.boom) {
      if (this.t >= this.boom) {
        this.b.forEach((b, i) => { if (!this.has[i]) return; this.has[i] = 0; b.on = false; this.ev('boom', { x: R(b.x), y: R(b.y), i }); this.out(i, 'Pang!'); });
        this.boom = 0; this.wait = 1.3;
      }
    } else if (!this.pause && this.aliveCount > 1 && (this.wait -= dt) <= 0) this.arm();
    this.checkEnd();
  }
  get left() { return this.boom ? Math.max(0, this.boom - this.t) : 0; }
  // Hur nära smällen är visas bara ungefär, som en stubin
  snap() { return { r: this.round, p: this.bodies((b, i) => [this.has[i]]), f: this.boom ? R(Math.max(0, this.boom - this.t) * 10) : -1 }; }
}
