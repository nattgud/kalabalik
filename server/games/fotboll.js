// Fotboll: två lag, fler bollar när många är med
import { Arena, makeTeams, R, rnd, clamp } from './base.js';
const X0 = 90, X1 = 1510, Y0 = 105, Y1 = 865, CY = 485, GH = 150;
export default class Fotboll extends Arena {
  static meta = { id: 'fotboll', name: 'Fotboll', rule: 'Två lag. Spring in i bollen eller skjut den i motståndarnas mål!', cat: 'lag', pad: 'stick', min: 2, near: true, rot: 'bredd', level: 1, team: true };
  constructor(s) {
    super(s); this.limit = 75; this.speed = 310; this.bounce = 0.3; this.team = makeTeams(s, 2); this.goals = [0, 0]; this.mine = s.map(() => 0);
    const size = [0, 1].map((t) => this.team.filter((x) => x === t).length);
    this.b.forEach((b, i) => { if (size[this.team[i]] < size[1 - this.team[i]]) b.boost = 1.1; });
    this.balls = Array.from({ length: this.n <= 10 ? 1 : this.n <= 20 ? 2 : 3 }, () => ({})); this.kick = s.map(() => 0); this.gh = GH + (this.n > 10 ? 25 : 0);
    this.lineup(); this.balls.forEach((_, k) => this.place(k));
    this.padAll((i) => ({ type: 'stick', btn: 'Skjut', icon: 'kick', team: this.team[i], hint: this.team[i] ? 'Blå · skjut åt vänster' : 'Röd · skjut åt höger' }));
  }
  init() { return { team: this.team, box: [X0, Y0, X1, Y1], gh: this.gh }; }
  lineup() { for (const t of [0, 1]) { const m = this.b.filter((_, i) => this.team[i] === t), c = Math.ceil(m.length / 6); m.forEach((b, k) => { const col = Math.floor(k / 6), inCol = Math.min(6, m.length - col * 6); b.x = t ? X1 - 230 - col * 90 : X0 + 230 + col * 90; b.y = Y0 + (k % 6 + 0.5) * (Y1 - Y0) / inCol; b.vx = b.vy = 0; b.a = t ? 180 : 0; }); void c; } }
  place(k) { const q = this.balls[k]; q.x = 800; q.y = CY + (k - (this.balls.length - 1) / 2) * 190; q.vx = q.vy = 0; q.last = -1; q.wait = 0.8; }
  btn(i, d) {
    if (!d || this.kick[i] > this.t) return; const b = this.b[i]; let hit = false;
    for (const q of this.balls) { const dx = q.x - b.x, dy = q.y - b.y, l = Math.hypot(dx, dy); if (l < b.r + 74) { const a = b.a / 57.3, x = dx / (l || 1) * 0.5 + Math.cos(a), y = dy / (l || 1) * 0.5 + Math.sin(a), m = Math.hypot(x, y) || 1; q.vx = x / m * 930; q.vy = y / m * 930; q.last = i; hit = true; this.ev('kick', { x: R(q.x), y: R(q.y) }); } }
    if (hit) this.kick[i] = this.t + 0.35; else this.doDash(i);
  }
  get daze() { return true; }
  bot(i, sk) {
    const b = this.b[i], t = this.team[i], gx = t ? X0 : X1, q = this.nearest(i, this.balls)?.o; if (!q) return;
    const mates = this.b.map((o, j) => [Math.hypot(o.x - q.x, o.y - q.y), j]).filter(([, j]) => this.team[j] === t).sort((a, c) => a[0] - c[0]).slice(0, 3).some(([, j]) => j === i);
    if (!mates) { this.go(i, q.x + (t ? 1 : -1) * (170 + (i % 4) * 80), q.y + Math.sin(i * 3) * 230, 0.85); return; }
    const a = Math.atan2(CY - q.y, gx - q.x), d = this.go(i, q.x - Math.cos(a) * (b.r + 10), q.y - Math.sin(a) * (b.r + 10), 0.7 + sk * 0.3);
    if (d < 50) { this.go(i, q.x + Math.cos(a) * 60, q.y + Math.sin(a) * 60); if (Math.random() < 0.3 + sk * 0.4) { b.a = R(a * 57.3 + rnd(-18, 18)); this.btn(i, true); } }
  }
  update(dt) {
    if (this.t + dt >= this.limit && !this.golden && this.goals[0] === this.goals[1]) { this.golden = true; this.limit += 25; this.ev('say', { t: 'Nästa mål vinner!' }); }
    this.physics(dt); this.walls(X0, Y0, X1, Y1);
    this.balls.forEach((q, k) => {
      if (this.over) return;
      if (q.wait > 0) { q.wait -= dt; return; }
      q.x += q.vx * dt; q.y += q.vy * dt; const f = Math.exp(-dt * 0.85); q.vx *= f; q.vy *= f;
      this.b.forEach((b, i) => { const dx = q.x - b.x, dy = q.y - b.y, d = Math.hypot(dx, dy) || 1, m = b.r + 32; if (d >= m) return; const nx = dx / d, ny = dy / d; q.x = b.x + nx * m; q.y = b.y + ny * m; const rel = (q.vx - b.vx) * nx + (q.vy - b.vy) * ny; if (rel < 0) { q.vx -= 1.75 * rel * nx; q.vy -= 1.75 * rel * ny; if (rel < -200) this.ev('tap', { x: R(q.x), y: R(q.y) }); } q.last = i; });
      const inGoal = Math.abs(q.y - CY) < this.gh - 22;
      if (q.y < Y0 + 32) { q.y = Y0 + 32; q.vy = Math.abs(q.vy) * 0.8; } if (q.y > Y1 - 32) { q.y = Y1 - 32; q.vy = -Math.abs(q.vy) * 0.8; }
      if (!inGoal) { if (q.x < X0 + 32) { q.x = X0 + 32; q.vx = Math.abs(q.vx) * 0.8; } if (q.x > X1 - 32) { q.x = X1 - 32; q.vx = -Math.abs(q.vx) * 0.8; } }
      const sp = Math.hypot(q.vx, q.vy); if (sp > 1000) { q.vx *= 1000 / sp; q.vy *= 1000 / sp; }
      if (q.x < X0 - 12 || q.x > X1 + 12) { const t = q.x > 800 ? 0 : 1; this.goals[t]++; const i = q.last; if (i >= 0 && this.team[i] === t) this.mine[i]++; this.ev('goal', { x: R(clamp(q.x, 60, 1540)), y: R(q.y), t, i }); this.place(k); if (this.balls.length === 1) this.lineup(); if (this.golden || this.goals[t] >= 5 * this.balls.length) this.end(); }
    });
  }
  finish() { this.team.forEach((t, i) => { this.scores[i] = this.goals[t]; this.notes[i] = `${t ? 'Blå' : 'Röd'} · ${this.goals[t]}–${this.goals[1 - t]}${this.mine[i] ? ` · ${this.mine[i]} mål` : ''}`; }); }
  snap() { return { p: this.bodies(), q: this.balls.map((o) => [R(o.x), R(o.y)]), s: this.goals }; }
}
