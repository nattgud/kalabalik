// Fotboll: två lag, fler bollar när många är med. Den som når en lös boll tar den och springer med den.
// Knappen skjuter dit man springer, eller tacklar när man inte har bollen. En tackling stjäl bollen.
import { Arena, makeTeams, R, rnd, clamp } from './base.js';
const X0 = 90, X1 = 1510, Y0 = 105, Y1 = 865, CY = 485, GH = 150, CUT = 130, PAUS = 2.8; // CUT: hörnen är avskurna, så att ingen fastnar där
export default class Fotboll extends Arena {
  static meta = { id: 'fotboll', name: 'Fotboll', rule: 'Två lag. Ta bollen och skjut dit du springer! Har du inte bollen tacklar knappen, så att du stjäl den.', cat: 'lag', pad: 'stick', min: 2, near: true, rot: 'bredd', level: 1, team: true };
  constructor(s) {
    super(s); this.limit = 75; this.speed = 310; this.bounce = 0.3; this.team = makeTeams(s, 2); this.goals = [0, 0]; this.mine = s.map(() => 0);
    const size = [0, 1].map((t) => this.team.filter((x) => x === t).length);
    this.b.forEach((b, i) => { if (size[this.team[i]] < size[1 - this.team[i]]) b.boost = 1.1; });
    this.balls = Array.from({ length: this.n <= 10 ? 1 : this.n <= 20 ? 2 : 3 }, () => ({})); this.grab = s.map(() => 0); this.safe = s.map(() => 0); this.slow = this.b.map((b) => b.boost); this.gh = GH + (this.n > 10 ? 25 : 0);
    this.lineup(); this.balls.forEach((_, k) => this.place(k));
    this.seats.forEach((_, i) => this.tell(i));
  }
  tell(i) { const has = this.ball(i); this.pad(i, { type: 'stick', key: 'boll', btn: has ? 'Skjut' : 'Tackla', icon: has ? 'kick' : 'dash', hot: has ? 1 : 0, team: this.team[i], hint: this.team[i] ? 'Blå · gör mål åt vänster' : 'Röd · gör mål åt höger' }); }
  ball(i) { return this.balls.find((q) => q.own === i); }
  give(q, i) { const o = q.own; q.own = i; if (o >= 0) this.tell(o); if (i >= 0) { q.last = i; q.vx = q.vy = 0; this.tell(i); } }
  init() { return { team: this.team, box: [X0, Y0, X1, Y1], gh: this.gh, cut: CUT }; }
  lineup() { for (const t of [0, 1]) { const m = this.b.filter((_, i) => this.team[i] === t), c = Math.ceil(m.length / 6); m.forEach((b, k) => { const col = Math.floor(k / 6), inCol = Math.min(6, m.length - col * 6); b.x = t ? X1 - 230 - col * 90 : X0 + 230 + col * 90; b.y = Y0 + (k % 6 + 0.5) * (Y1 - Y0) / inCol; b.vx = b.vy = 0; b.stun = b.dash = b.cd = 0; b.a = t ? 180 : 0; }); void c; } }
  // Efter mål: med en boll står alla still en stund före avspark, och klockan med. Med flera bollar väntar bara den nya bollen.
  kickoff(k) { this.place(k); if (this.balls.length > 1) this.balls[k].wait = PAUS; else { this.lineup(); this.hold = PAUS; this.limit += PAUS; this.balls[k].wait = 0; } }
  get left() { return Math.max(0, this.limit - this.t - (this.hold || 0)); }
  place(k) { const q = this.balls[k]; q.x = 800; q.y = CY + (k - (this.balls.length - 1) / 2) * 190; q.vx = q.vy = 0; q.last = -1; q.wait = 0.8; if (q.own >= 0) this.give(q, -1); q.own = -1; }
  btn(i, d) {
    const b = this.b[i], q = this.ball(i); if (!d || b.stun > 0 || this.hold > 0) return; if (!q) { this.doDash(i); return; }
    const a = b.a / 57.3; this.give(q, -1); q.vx = Math.cos(a) * 980; q.vy = Math.sin(a) * 980; this.grab[i] = this.t + 0.4; b.cd = 0.4; this.ev('kick', { x: R(q.x), y: R(q.y) });
  }
  // En rusande motståndare tar bollen, och den som blev av med den snubblar till
  touch(i, j) { for (const [a, b] of [[i, j], [j, i]]) this.steal(a, b); }
  steal(a, b) {
    const q = this.ball(b); if (!q || this.b[a].dash <= 0 || this.team[a] === this.team[b] || this.safe[b] > this.t || this.ball(a)) return;
    this.give(q, a); this.safe[a] = this.t + 0.7; this.grab[b] = this.t + 0.7; this.b[b].stun = 0.55; this.b[a].dash = 0; this.ev('steal', { x: R(this.b[b].x), y: R(this.b[b].y), i: a });
  }
  get daze() { return true; }
  bot(i, sk) {
    const b = this.b[i], t = this.team[i], gx = t ? X0 : X1, dir = t ? -1 : 1, foe = this.nearest(i, this.b, (o) => this.team[this.b.indexOf(o)] !== t);
    if (this.ball(i)) {
      const d = Math.hypot(gx - b.x, CY - b.y), near = foe && foe.d < 130, y = near ? b.y + Math.sign(b.y - foe.o.y || 1) * 160 : CY; this.go(i, gx, clamp(y, Y0 + 90, Y1 - 90), 0.75 + sk * 0.25);
      if ((d < 480 && Math.random() < 0.12 + sk * 0.25) || (near && Math.random() < sk * 0.2)) { b.a = R(Math.atan2(CY - b.y, gx - b.x) * 57.3 + rnd(-30, 30) * (1.1 - sk)); this.btn(i, true); } return;
    }
    const q = this.nearest(i, this.balls, (o) => o.own < 0 || this.team[o.own] !== t)?.o || this.nearest(i, this.balls).o, mine = q.own >= 0 && this.team[q.own] === t;
    const rank = this.b.map((o, j) => [Math.hypot(o.x - q.x, o.y - q.y), j]).filter(([, j]) => this.team[j] === t).sort((a, c) => a[0] - c[0]).findIndex(([, j]) => j === i);
    if (mine || rank > 1) { this.go(i, clamp(q.x + dir * (mine ? 210 : -190) + (i % 3 - 1) * 120, X0 + 80, X1 - 80), clamp(CY + Math.sin(i * 2.4) * 300, Y0 + 70, Y1 - 70), 0.8); return; }
    const d = this.go(i, q.x + (q.own < 0 ? q.vx * 0.2 : 0), q.y + (q.own < 0 ? q.vy * 0.2 : 0), 0.7 + sk * 0.3); if (q.own >= 0 && d < 170 && Math.random() < 0.05 + sk * 0.25) { b.a = R(Math.atan2(q.y - b.y, q.x - b.x) * 57.3); this.btn(i, true); }
  }
  corner(o, r) { // håller spelare och bollar borta från hörnen
    for (const [x, y, sx, sy] of [[X0, Y0, 1, 1], [X1, Y0, -1, 1], [X0, Y1, 1, -1], [X1, Y1, -1, -1]]) { const d = ((o.x - x) * sx + (o.y - y) * sy - CUT) * 0.7071 - r; if (d < 0) { o.x -= d * 0.7071 * sx; o.y -= d * 0.7071 * sy; const v = (o.vx * sx + o.vy * sy) * 0.7071; if (v < 0) { o.vx -= 1.6 * v * 0.7071 * sx; o.vy -= 1.6 * v * 0.7071 * sy; } } }
  }
  update(dt) {
    if (this.hold > 0) { this.hold -= dt; return; }
    if (this.t + dt >= this.limit && !this.golden && this.goals[0] === this.goals[1]) { this.golden = true; this.limit += 25; this.ev('say', { t: 'Nästa mål vinner!' }); }
    this.b.forEach((b, i) => { b.boost = this.slow[i] * (this.ball(i) ? 0.88 : 1); }); // med bollen springer man lite långsammare, så att någon hinner ikapp
    this.physics(dt); this.walls(X0, Y0, X1, Y1); this.b.forEach((b) => this.corner(b, b.r));
    this.balls.forEach((q, k) => {
      if (this.over) return;
      if (q.wait > 0) { q.wait -= dt; return; }
      const lim = () => { const goal = Math.abs(q.y - CY) < this.gh - 22; if (q.y < Y0 + 32) { q.y = Y0 + 32; q.vy = Math.abs(q.vy) * 0.8; } if (q.y > Y1 - 32) { q.y = Y1 - 32; q.vy = -Math.abs(q.vy) * 0.8; } if (!goal) { if (q.x < X0 + 32) { q.x = X0 + 32; q.vx = Math.abs(q.vx) * 0.8; } if (q.x > X1 - 32) { q.x = X1 - 32; q.vx = -Math.abs(q.vx) * 0.8; } } this.corner(q, 32); };
      if (q.own >= 0) {
        const b = this.b[q.own], a = b.a / 57.3; q.x += (b.x + Math.cos(a) * (b.r + 26) - q.x) * Math.min(1, dt * 22); q.y += (b.y + Math.sin(a) * (b.r + 26) - q.y) * Math.min(1, dt * 22); lim();
        this.b.forEach((o, i) => { if (q.own >= 0 && i !== q.own && o.dash > 0 && Math.hypot(o.x - q.x, o.y - q.y) < o.r + 34) this.steal(i, q.own); });
      } else {
        q.x += q.vx * dt; q.y += q.vy * dt; const f = Math.exp(-dt * 0.85); q.vx *= f; q.vy *= f; lim();
        const near = this.b.map((b, i) => [Math.hypot(b.x - q.x, b.y - q.y) - b.r, i]).filter(([d, i]) => d < 38 && this.b[i].stun <= 0 && this.grab[i] < this.t && !this.ball(i)).sort((a, b) => a[0] - b[0])[0]; if (near) { this.give(q, near[1]); this.safe[near[1]] = this.t + 0.35; this.ev('tap', { x: R(q.x), y: R(q.y) }); }
      }
      if (q.x < X0 - 12 || q.x > X1 + 12) { const t = q.x > 800 ? 0 : 1; this.goals[t]++; const i = q.last; if (i >= 0 && this.team[i] === t) this.mine[i]++; this.ev('goal', { x: R(clamp(q.x, 60, 1540)), y: R(q.y), t, i }); if (this.golden || this.goals[t] >= 5 * this.balls.length) { this.place(k); this.end(); } else this.kickoff(k); }
    });
  }
  finish() { this.team.forEach((t, i) => { this.scores[i] = this.goals[t]; this.notes[i] = `${t ? 'Blå' : 'Röd'} · ${this.goals[t]}–${this.goals[1 - t]}${this.mine[i] ? ` · ${this.mine[i]} mål` : ''}`; }); }
  snap() { return { p: this.bodies(), q: this.balls.map((o) => [R(o.x), R(o.y), o.own, this.goals[0] + this.goals[1] ? Math.ceil(Math.max(0, this.hold || 0, o.wait || 0)) : 0]), s: this.goals }; }
}
