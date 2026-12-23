// Guldruschen: samla mynt, och knuffa andra så att de tappar sina
import { Arena, R, rnd, clamp } from './base.js';
export default class Guld extends Arena {
  static meta = { id: 'guld', name: 'Guldruschen', rule: 'Samla mynt! Rusa in i andra så tappar de sina.', cat: 'arena', pad: 'stick', min: 2, near: true, rot: 'bredd', level: 1 };
  constructor(s) { super(s); this.limit = 50; this.arena(); this.speed = 340; this.dashV = 760; this.dashCd = 1.3; this.gold = s.map(() => 0); this.c = new Map(); this.id = 0; this.spawn = 0; this.fill(); for (let i = 0; i < this.n + 8; i++) this.coin(); this.padAll({ type: 'stick', btn: 'Rusa', icon: 'dash' }); }
  coin(x = rnd(this.box[0] + 40, this.box[2] - 40), y = rnd(this.box[1] + 40, this.box[3] - 40), k = Math.random() < 0.08 ? 5 : 1, tx = x, ty = y, own = -1) { this.c.set(++this.id, { x, y, k, tx: clamp(tx, this.box[0] + 30, this.box[2] - 30), ty: clamp(ty, this.box[1] + 30, this.box[3] - 30), t: this.t + 0.35, own }); }
  btn(i, d) { if (d) this.doDash(i); }
  get daze() { return true; }
  bot(i, sk) {
    const e = this.nearest(i, this.b, (o) => this.gold[this.b.indexOf(o)] > 2);
    if (e && e.d < 170 && this.b[i].cd <= 0 && Math.random() < sk * 0.5) { this.go(i, e.o.x, e.o.y); this.b[i].a = R(Math.atan2(e.o.y - this.b[i].y, e.o.x - this.b[i].x) * 57.3); this.doDash(i); return; }
    const c = this.nearest(i, [...this.c.values()], (o) => o.k > 1 || Math.random() < 0.75); if (c) this.go(i, c.o.x, c.o.y, 0.5 + sk * 0.5);
  }
  touch(i, j, rel) {
    for (const [a, b] of [[i, j], [j, i]]) {
      const p = this.b[a], q = this.b[b]; if (p.dash <= 0 || q.stun > 0 || q.dash > 0 || rel < 120) continue;
      q.stun = 0.5; const k = Math.min(this.gold[b], 2 + Math.floor(this.gold[b] / 4)); this.gold[b] -= k;
      for (let m = 0; m < k; m++) { const an = rnd(6.28); this.coin(q.x, q.y, 1, q.x + Math.cos(an) * rnd(80, 170), q.y + Math.sin(an) * rnd(80, 170), b); }
      this.ev(k ? 'spill' : 'bump', { x: R(q.x), y: R(q.y), i: b, v: 400 });
    }
  }
  update(dt) {
    this.physics(dt); this.walls();
    this.spawn -= dt * (1 + this.n * 0.42); if (this.spawn <= 0 && this.c.size < this.n * 2.2 + 12) { this.spawn = 0.7; this.coin(); }
    for (const [id, c] of this.c) {
      c.x += (c.tx - c.x) * Math.min(1, dt * 7); c.y += (c.ty - c.y) * Math.min(1, dt * 7);
      if (this.t < c.t) continue;
      const i = this.b.findIndex((b) => b.stun <= 0 && Math.hypot(b.x - c.x, b.y - c.y) < b.r + 24);
      if (i >= 0) { this.gold[i] += c.k; this.tie[i] = -this.t; this.c.delete(id); this.ev('coin', { x: R(c.x), y: R(c.y), v: c.k, i }); }
    }
  }
  finish() { this.gold.forEach((g, i) => { this.scores[i] = g; this.notes[i] = `${g} mynt`; }); }
  snap() { const c = {}; for (const [k, o] of this.c) c[k] = [R(o.x), R(o.y), o.k]; return { p: this.bodies((b, i) => [this.gold[i]]), c }; }
}
