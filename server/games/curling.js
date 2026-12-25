// Curlingkaos: alla glider mot mitten samtidigt och knuffar bort varandra. Fyra omgångar, närmast mitten ger mest.
import { Game, R, rnd, bodyR, clamp, shuffle } from './base.js';
const ROUNDS = 4, AIM = 8, ACC = 230, PER = 1.7; // sekunder att sikta på, isens broms, och hur snabbt kraften pendlar
export default class Curling extends Game {
  static meta = { id: 'curling', name: 'Curlingkaos', rule: 'Sikta med spaken. Håll inne knappen, släpp vid lagom kraft och glid mot mitten. Närmast mitten ger mest!', cat: 'tajming', pad: 'stick', min: 2, rot: 'bredd', level: 2 };
  constructor(s) {
    super(s); this.limit = 200; this.botRate = [0.03, 0.05]; const r = (this.r = bodyR(this.n)); this.rad = R(Math.max(380, 3.3 * r * Math.sqrt(this.n))); this.H = R(this.rad * 2.42); this.W = R(this.H * 16 / 9); this.cx = this.W / 2; this.cy = R(this.H * 0.535);
    this.zone = [0.12, 0.27, 0.44].map((k) => R(this.rad * k)); this.vmax = Math.sqrt(2 * ACC * this.rad * 0.92 * 1.55); this.pts = s.map(() => 0); this.dist = s.map(() => 0); this.round = 0; this.next();
  }
  next() {
    if (this.round >= ROUNDS) return this.end(); this.round++; this.st = 'sikta'; this.until = this.t + AIM; const o = shuffle([...this.seats.keys()]), a0 = rnd(6.28);
    this.b = this.seats.map((_, i) => { const a = a0 + o[i] / this.n * Math.PI * 2; return { x: this.cx + Math.cos(a) * this.rad * 0.92, y: this.cy + Math.sin(a) * this.rad * 0.92, vx: 0, vy: 0, home: a + Math.PI, aim: a + Math.PI, t0: -1, s0: 0, shot: false, on: true, got: 0, plan: null }; });
    this.padAll({ type: 'stick', btn: 'Kraft', icon: 'up' }); if (this.round > 1) this.ev('round', { r: this.round });
  }
  init() { return { cx: this.cx, cy: this.cy, rad: this.rad, zone: this.zone, r: this.r, per: PER }; }
  // Spaken pekar dit man vill glida, men bara halva utslaget räknas, så att det går att sikta noga
  move(i, x, y) { const b = this.b[i]; if (b.shot || Math.hypot(x, y) < 0.3) return; const d = Math.atan2(y, x) - b.home; b.aim = b.home + clamp(Math.atan2(Math.sin(d), Math.cos(d)), -1.2, 1.2) * 0.5; }
  power(s) { const k = (Math.max(0, s) / PER) % 1; return k < 0.5 ? k * 2 : 2 - k * 2; }
  btn(i, d) {
    const b = this.b[i], hit = this.seats[i].hit; if (this.st !== 'sikta' || b.shot) return; if (d) { if (b.t0 < 0) { const nu = performance.now(); b.s0 = hit ?? nu; b.t0 = this.now - (nu - b.s0) / 1000 * (this.fart || 1); } return; }
    if (b.t0 >= 0) this.fire(i, this.power(hit === undefined ? this.now - this.lag(i) - b.t0 : (hit - b.s0) / 1000 * (this.fart || 1))); // kraften som syntes på skärmen när man släppte. Skärmarna räknar ut den från s0 på den gemensamma klockan
  }
  fire(i, p) { const b = this.b[i], v = Math.max(0.12, p) * this.vmax; b.shot = true; b.vx = Math.cos(b.aim) * v; b.vy = Math.sin(b.aim) * v; this.ev('iväg', { x: R(b.x), y: R(b.y), i }); }
  bot(i, sk) {
    const b = this.b[i]; if (b.shot || this.st !== 'sikta') return; const e = 1.1 - sk;
    if (!b.plan) { b.plan = { at: this.t + rnd(0.8, 5), p: 0.803 + rnd(-1, 1) * 0.42 * e, a: rnd(-1, 1) * 0.42 * e }; b.aim = b.home + b.plan.a; }
    if (this.t < b.plan.at) return; if (b.t0 < 0) return this.btn(i, true); if (Math.abs(this.power(this.t - b.t0) - b.plan.p) < 0.055) this.btn(i, false);
  }
  update(dt) {
    const { cx, cy, r } = this, bs = this.b;
    if (this.st === 'sikta' && this.t >= this.until) bs.forEach((b, i) => { if (!b.shot) this.fire(i, b.t0 >= 0 ? this.power(this.t - b.t0) : 0.3); }); // den som inte hann glider iväg ändå
    for (let k = 0; k < 2; k++) { // två halva steg, så att snabba stenar inte går igenom varandra
      const h = dt / 2; for (const b of bs) { if (!b.on) continue; const v = Math.hypot(b.vx, b.vy); if (v < ACC * h) b.vx = b.vy = 0; else { const q = 1 - ACC * h / v; b.vx *= q; b.vy *= q; } b.x += b.vx * h; b.y += b.vy * h; }
      for (let i = 0; i < bs.length; i++) for (let j = i + 1; j < bs.length; j++) {
        const p = bs[i], q = bs[j]; if (!p.on || !q.on || (!p.shot && !q.shot)) continue; const dx = q.x - p.x, dy = q.y - p.y, d = Math.hypot(dx, dy) || 1; if (d >= r * 2) continue;
        const nx = dx / d, ny = dy / d, wp = !p.shot ? 0 : !q.shot ? 1 : 0.5, o = r * 2 - d; p.x -= nx * o * wp; p.y -= ny * o * wp; q.x += nx * o * (1 - wp); q.y += ny * o * (1 - wp); // den som inte har åkt än står fast
        const rel = (p.vx - q.vx) * nx + (p.vy - q.vy) * ny; if (rel <= 0) continue; const f = rel * 1.92; p.vx -= nx * f * wp; p.vy -= ny * f * wp; q.vx += nx * f * (1 - wp); q.vy += ny * f * (1 - wp); if (rel > 60) this.ev('krock', { x: R(p.x + nx * r), y: R(p.y + ny * r), v: R(rel) });
      }
    }
    bs.forEach((b, i) => { if (b.on && Math.hypot(b.x - cx, b.y - cy) > this.rad + r * 0.3) { b.on = false; b.vx = b.vy = 0; this.ev('plums', { x: R(b.x), y: R(b.y), i }); } });
    if (this.st === 'sikta' && bs.every((b) => b.shot && !b.vx && !b.vy)) {
      this.st = 'visa'; this.until = this.t + 2.4; let near = -1, nd = 1e9;
      bs.forEach((b, i) => { const d = b.on ? Math.hypot(b.x - cx, b.y - cy) : this.rad * 1.2; this.dist[i] += d; if (b.on) b.got = [10, 5, 2, 0][this.zone.findIndex((z) => d < z + r * 0.5)] ?? 0; if (b.on && d < nd) { nd = d; near = i; } });
      if (near >= 0) bs[near].got += 5; bs.forEach((b, i) => { this.pts[i] += b.got; }); this.ev('bäst', { i: near });
    }
    if (this.st === 'visa' && this.t >= this.until) this.next();
  }
  get left() { return 500; } // ingen klocka på skärmen
  finish() { this.pts.forEach((p, i) => { this.scores[i] = p; this.tie[i] = -this.dist[i]; this.notes[i] = `${p} poäng`; }); }
  snap() { return { p: this.b.map((b, i) => [R(b.x), R(b.y), R(b.aim * 57.3), b.on ? 0 : 1, b.shot ? -1 : b.t0 < 0 ? 0 : R(this.power(this.t - b.t0) * 100), b.got, this.pts[i], R(b.s0)]), st: this.st === 'visa' ? 1 : 0, r: this.round, left: this.st === 'sikta' ? Math.ceil(Math.max(0, this.until - this.t)) : 0 }; }
}
