// Flotten: alla står på samma flotte. Den lutar dit de flesta står, och vågorna gungar den mer och mer.
import { Arena, Survival, R, R2, rnd, clamp } from './base.js';
const TUNNA = 44;
export default class Flotten extends Survival(Arena) {
  static meta = { id: 'flotten', name: 'Flotten', rule: 'Flotten lutar dit de flesta står. Spring åt andra hållet, akta tunnorna och glid inte i vattnet!', cat: 'arena', pad: 'stick', min: 2, near: true, rot: 'bredd', level: 2 };
  constructor(s) { super(s); this.limit = 100; this.grip = 3.2; this.speed = 290; this.dashV = 420; this.dashCd = 1.6; this.rad = R(Math.max(330, 3.1 * this.r * Math.sqrt(this.n))); this.H = R(this.rad * 2.45); this.W = R(this.H * 16 / 9); this.cx = this.W / 2; this.cy = R(this.H * 0.53); this.box = [0, 0, this.W, this.H]; this.restart(); }
  restart() { this.revive(); this.t0 = this.t; this.tx = this.ty = this.wx = this.wy = 0; this.ph = rnd(6.28); this.tun = []; this.nasta = 5; this.ring(this.cx, this.cy, this.rad * 0.6); this.padAll({ type: 'stick', btn: 'Rusa', icon: 'dash' }); }
  init() { return { cx: this.cx, cy: this.cy, rad: this.rad }; }
  btn(i, d) { if (d) this.doDash(i); }
  get daze() { return true; }
  bot(i, sk) {
    const b = this.b[i]; if (!b.on) return; const l = Math.hypot(this.tx, this.ty), x = this.cx - this.tx * this.rad * 0.55, y = this.cy - this.ty * this.rad * 0.55, t = this.nearest(i, this.tun); // stå på den höga sidan, men inte för nära kanten
    if (t && t.d < 170 && Math.random() < 0.1 + sk) { const s = (b.x - t.o.x) * -t.o.vy + (b.y - t.o.y) * t.o.vx > 0 ? 1 : -1; this.move(i, -t.o.vy * s, t.o.vx * s); return; }
    const e = this.nearest(i, this.b, (o) => o.on); if (e && e.d < 120 && l < 0.5 && Math.random() < sk * 0.06) { this.go(i, e.o.x, e.o.y); this.doDash(i); return; }
    this.go(i, x + Math.sin(i * 2.4 + this.t * 0.7) * this.rad * 0.42 * (1.25 - sk), y + Math.cos(i * 2.4 + this.t * 0.7) * this.rad * 0.42 * (1.25 - sk), 0.5 + sk * 0.5);
  }
  update(dt) {
    const c = this.t - this.t0, live = this.b.filter((b) => b.on), { cx, cy, rad } = this; let mx = 0, my = 0; for (const b of live) { mx += (b.x - cx) / rad / live.length; my += (b.y - cy) / rad / live.length; }
    // Lutningen: tyngdpunkten och vågorna, båda starkare med tiden
    const sea = Math.min(0.85, 0.08 + c * 0.021), load = 1.1 + Math.min(1.1, c * 0.03); this.ph += dt * (0.55 + Math.sin(c * 0.37) * 0.3); let X = mx * load + Math.cos(this.ph) * sea, Y = my * load + Math.sin(this.ph) * sea; const l = Math.hypot(X, Y); if (l > 1) { X /= l; Y /= l; } if (c < 1) X = Y = 0;
    this.wx += ((X - this.tx) * 5 - this.wx * 2.6) * dt; this.wy += ((Y - this.ty) * 5 - this.wy * 2.6) * dt; this.tx = clamp(this.tx + this.wx * dt, -1.1, 1.1); this.ty = clamp(this.ty + this.wy * dt, -1.1, 1.1);
    const pull = 840 + Math.min(500, c * 13); this.gx = this.tx * pull; this.gy = this.ty * pull; for (const b of live) { b.vx += this.gx * dt; b.vy += this.gy * dt; } this.physics(dt);
    // Tunnorna rullar nedför och knuffar den som står i vägen
    if (!this.pause && c > this.nasta && this.tun.length < 1 + Math.floor(this.n / 9)) { this.nasta = c + rnd(2.5, 4.5); const a = rnd(6.28); this.tun.push({ x: cx + Math.cos(a) * rad * 0.25, y: cy + Math.sin(a) * rad * 0.25, vx: 0, vy: 0, t: this.t + 0.8 }); this.ev('tunna', { x: R(this.tun[this.tun.length - 1].x), y: R(this.tun[this.tun.length - 1].y) }); }
    this.tun = this.tun.filter((q) => { if (q.t > this.t) return true; q.vx += this.gx * 0.55 * dt; q.vy += this.gy * 0.55 * dt; q.x += q.vx * dt; q.y += q.vy * dt; for (const b of live) { const dx = b.x - q.x, dy = b.y - q.y, d = Math.hypot(dx, dy) || 1; if (d > b.r + TUNNA) continue; const nx = dx / d, ny = dy / d, v = (q.vx - b.vx) * nx + (q.vy - b.vy) * ny; b.x = q.x + nx * (b.r + TUNNA); b.y = q.y + ny * (b.r + TUNNA); if (v > 0) { b.vx += nx * v * 1.25; b.vy += ny * v * 1.25; q.vx -= nx * v * 0.2; q.vy -= ny * v * 0.2; if (v > 120) this.ev('bump', { x: R(b.x), y: R(b.y), v: R(v) }); } } if (Math.hypot(q.x - cx, q.y - cy) < rad + 20) return true; this.ev('plums', { x: R(q.x), y: R(q.y) }); return false; });
    this.b.forEach((b, i) => { if (b.on && Math.hypot(b.x - cx, b.y - cy) > rad + 6) { b.on = false; this.ev('splash', { x: R(b.x), y: R(b.y), i }); this.out(i, 'Man överbord!'); } }); this.checkEnd();
  }
  edge(i) { return Math.max(0, 1 - Math.hypot(this.b[i].x - this.cx, this.b[i].y - this.cy) / 3000); }
  selfAt(i) { const s = super.selfAt(i); if (s) s.push(0, R(this.gx || 0), R(this.gy || 0)); return s; }
  snap() { return { p: this.bodies(), q: this.tun.map((q) => [R(q.x), R(q.y), q.t > this.t ? R((q.t - this.t) * 100) : 0]), v: [R2(this.tx + 2), R2(this.ty + 2)], r: this.round }; } // lutningen + 2, eftersom R2 inte klarar under -1
}
