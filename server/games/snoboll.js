// Snöbollskrig: spring, sikta dit du är på väg och kasta
import { Arena, Survival, R, rnd } from './base.js';
export default class Snoboll extends Survival(Arena) {
  static meta = { id: 'snoboll', name: 'Snöbollskrig', rule: 'Kasta snöboll åt det håll du springer. Tre träffar och du är ute!', cat: 'arena', pad: 'stick', min: 2, near: true, rot: 'bredd', level: 2 };
  constructor(s) {
    super(s); this.limit = 100; this.arena(); const [x0, y0, x1, y1] = this.box, many = R(7 * this.k * this.k); this.speed = 270; this.balls = new Map(); this.id = 0; this.cd = s.map(() => 0); this.lives = s.map(() => 3); this.inv = s.map(() => 1.5); this.hits = s.map(() => 0);
    this.cover = []; for (let k = 0; k < 600 && this.cover.length < many; k++) { const c = { x: R(rnd(x0 + 170, x1 - 170)), y: R(rnd(y0 + 125, y1 - 120)), r: R(rnd(50, 72)) }; if (this.cover.every((o) => Math.hypot(o.x - c.x, o.y - c.y) > 270)) this.cover.push(c); }
    this.restart();
  }
  restart() { this.revive(); this.balls.clear(); this.lives.fill(3); this.inv.fill(1.5); this.fill(); this.padAll({ type: 'stick', btn: 'Kasta', icon: 'throw' }); }
  init() { return { cover: this.cover }; }
  btn(i, d) {
    const b = this.b[i]; if (!d || !b.on || this.cd[i] > this.t || b.stun > 0) return;
    this.cd[i] = this.t + 0.5; let a = b.a / 57.2958;
    // Lite sikthjälp, för tummar är trubbiga
    let best = 0.38, to = a; this.b.forEach((o, j) => { if (j === i || !o.on) return; const d2 = Math.hypot(o.x - b.x, o.y - b.y); if (d2 > 620) return; const q = Math.atan2(o.y + o.vy * d2 / 700 - b.y, o.x + o.vx * d2 / 700 - b.x), e = Math.abs(Math.atan2(Math.sin(q - a), Math.cos(q - a))); if (e < best) { best = e; to = q; } }); a = to;
    this.balls.set(++this.id, { x: b.x + Math.cos(a) * b.r, y: b.y + Math.sin(a) * b.r, vx: Math.cos(a) * 690, vy: Math.sin(a) * 690, i, t: this.t + 1.05 }); this.ev('throw', { x: R(b.x), y: R(b.y) });
  }
  get daze() { return true; }
  bot(i, sk) {
    const b = this.b[i]; if (!b.on) return;
    const e = this.nearest(i, this.b, (o) => o.on); if (!e) return;
    if (Math.random() > 0.35 + sk) { this.move(i, 0, 0); return; } // tvekar
    const s = Math.sin(this.t * 1.3 + i * 2) > 0 ? 1 : -1, dx = (e.o.x - b.x) / e.d, dy = (e.o.y - b.y) / e.d;
    if (e.d < 480 && Math.random() < 0.18 + sk * 0.3) { this.move(i, dx, dy); b.a = R(Math.atan2(dy, dx) * 57.3 + rnd(-34, 34) * (1.1 - sk)); this.btn(i, true); } else if (e.d < 280) this.move(i, -dy * s - dx * 0.3, dx * s - dy * 0.3); else this.move(i, dx - dy * s * 0.6, dy + dx * s * 0.6);
  }
  solids(o, r) { for (const c of this.cover) { const dx = o.x - c.x, dy = o.y - c.y, d = Math.hypot(dx, dy); if (d < c.r + r) return [dx / (d || 1), dy / (d || 1), c]; } return null; }
  update(dt) {
    this.physics(dt); this.walls();
    this.b.forEach((b, i) => { this.inv[i] -= dt; const s = b.on && this.solids(b, b.r); if (s) { b.x = s[2].x + s[0] * (s[2].r + b.r); b.y = s[2].y + s[1] * (s[2].r + b.r); } });
    for (const [id, q] of this.balls) {
      q.x += q.vx * dt; q.y += q.vy * dt;
      if (this.t > q.t || q.x < this.box[0] - 10 || q.x > this.box[2] + 10 || q.y < this.box[1] - 10 || q.y > this.box[3] + 10 || this.solids(q, 6)) { this.balls.delete(id); this.ev('puff', { x: R(q.x), y: R(q.y) }); continue; }
      const j = this.b.findIndex((b, k) => k !== q.i && b.on && Math.hypot(b.x - q.x, b.y - q.y) < b.r + 15);
      if (j < 0) continue;
      this.balls.delete(id); this.ev('puff', { x: R(q.x), y: R(q.y) });
      if (this.inv[j] > 0) continue;
      const b = this.b[j]; b.vx += q.vx * 0.55; b.vy += q.vy * 0.55; b.stun = 0.25; this.inv[j] = 0.9; this.lives[j]--; this.hits[q.i]++; this.ev('hit', { x: R(b.x), y: R(b.y), i: j });
      if (!this.lives[j]) { b.on = false; this.out(j, `Du träffade ${this.hits[j]} gånger.`); }
    }
    this.checkEnd();
  }
  finish() { super.finish(); this.scores.forEach((v, i) => { this.scores[i] = v * 100 + Math.min(99, this.hits[i]); this.notes[i] += ` · ${this.hits[i]} träffar`; }); }
  snap() { const q = {}, r = this.round; for (const [k, o] of this.balls) q[k] = [R(o.x), R(o.y)]; return { p: this.bodies((b, i) => [this.lives[i], this.inv[i] > 0 ? 1 : 0]), q, r }; }
}
