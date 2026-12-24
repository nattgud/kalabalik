// Fotboll: två lag, fler bollar när många är med. Den som når en lös boll tar den och springer med den.
// Knappen skjuter dit man springer. Springer man mot en lagkamrat blir det en passning som letar sig fram till den.
// Utan boll tacklar knappen, och en tackling stjäl bollen.
import { Arena, makeTeams, R, rnd, clamp } from './base.js';
const PAUS = 2.8;
export default class Fotboll extends Arena {
  static meta = { id: 'fotboll', name: 'Fotboll', rule: 'Två lag. Skjut dit du springer, eller passa genom att springa mot en lagkamrat. Utan boll tacklar knappen.', cat: 'lag', pad: 'stick', min: 2, near: true, rot: 'bredd', level: 1, team: true };
  constructor(s) {
    super(s); this.limit = 90; this.speed = 335; const k = Math.max(1, (this.n / 8) ** 0.27), len = R(2660 * k), wid = R(1190 * k); this.k = k; // planen växer med antalet spelare
    this.W = len + 180; this.x0 = 90; this.x1 = 90 + len; this.y0 = R(105 * this.W / 1600); this.y1 = this.y0 + wid; this.H = this.y1 + 35; this.cx = this.W / 2; this.cy = (this.y0 + this.y1) / 2; this.box = [this.x0, this.y0, this.x1, this.y1];
    this.cut = R(200 * k); // hörnen är avskurna, så att ingen fastnar där
    this.bounce = 0.3; this.team = makeTeams(s, 2); this.goals = [0, 0]; this.mine = s.map(() => 0);
    const size = [0, 1].map((t) => this.team.filter((x) => x === t).length);
    this.b.forEach((b, i) => { if (size[this.team[i]] < size[1 - this.team[i]]) b.boost = 1.1; });
    this.balls = Array.from({ length: this.n <= 10 ? 1 : this.n <= 20 ? 2 : 3 }, () => ({})); this.grab = s.map(() => 0); this.safe = s.map(() => 0); this.slow = this.b.map((b) => b.boost); this.gh = R(230 * k); this.sub = s.map(() => ''); this.subT = s.map(() => 0);
    this.lineup(); this.balls.forEach((_, k) => this.place(k));
    this.seats.forEach((_, i) => this.tell(i));
  }
  tell(i, quiet) { const has = this.ball(i), pass = has && this.mate(i); this.sub[i] = pass ? 1 : 0; this.subT[i] = this.t; this.pad(i, { type: 'stick', key: 'boll', quiet: quiet ? 1 : 0, btn: pass ? 'Passa' : has ? 'Skjut' : 'Tackla', icon: has ? 'kick' : 'dash', hot: has ? 1 : 0, team: this.team[i], hint: this.team[i] ? 'Blå · gör mål åt vänster' : 'Röd · gör mål åt höger' }); }
  ball(i) { return this.balls.find((q) => q.own === i); }
  give(q, i) { const o = q.own; q.own = i; if (o >= 0) this.tell(o); if (i >= 0) { q.last = i; q.vx = q.vy = 0; this.tell(i); } }
  init() { return { team: this.team, box: this.box, gh: this.gh, cut: this.cut }; }
  lineup() { for (const t of [0, 1]) { const m = this.b.filter((_, i) => this.team[i] === t), per = 6; m.forEach((b, k) => { const col = Math.floor(k / per), inCol = Math.min(per, m.length - col * per), dx = (this.x1 - this.x0) * 0.17 + col * 150; b.x = t ? this.x1 - dx : this.x0 + dx; b.y = this.y0 + (k % per + 0.5) * (this.y1 - this.y0) / inCol; b.vx = b.vy = 0; b.stun = b.dash = b.cd = 0; b.a = t ? 180 : 0; }); } }
  // Efter mål: med en boll står alla still en stund före avspark, och klockan med. Med flera bollar väntar bara den nya bollen.
  kickoff(k) { this.place(k); if (this.balls.length > 1) this.balls[k].wait = PAUS; else { this.lineup(); this.hold = PAUS; this.balls[k].wait = 0; } }
  place(k) { const q = this.balls[k]; q.x = this.cx; q.y = this.cy + (k - (this.balls.length - 1) / 2) * 190 * this.k; q.vx = q.vy = 0; q.last = -1; q.wait = 0.8; if (q.own >= 0) this.give(q, -1); q.own = -1; }
  btn(i, d) {
    const b = this.b[i], q = this.ball(i); if (!d || b.stun > 0 || this.hold > 0) return; if (!q) { this.doDash(i); return; }
    const m = this.mate(i), a = m ? m.a : b.a / 57.3, v = m ? m.v : 1080; this.give(q, -1); q.vx = Math.cos(a) * v; q.vy = Math.sin(a) * v; this.grab[i] = this.t + 0.4; b.cd = 0.4; this.ev(m ? 'pass' : 'kick', { x: R(q.x), y: R(q.y), ...(m && { i, j: m.j }) });
  }
  // Vem går en passning till just nu? Den lagkamrat som är närmast riktningen man springer åt. Pekar man mot målet på nära håll blir det skott.
  mate(i) {
    const b = this.b[i], t = this.team[i], a = b.a / 57.3, dx = Math.cos(a), dy = Math.sin(a), gx = (t ? this.x0 : this.x1) - b.x;
    if (gx * dx > 0 && Math.abs(gx) < 900 && Math.abs(b.y + dy * gx / dx - this.cy) < this.gh) return null;
    let best = null, top = 0.45;
    this.b.forEach((o, j) => {
      if (j === i || this.team[j] !== t || this.ball(j)) return; let d = Math.hypot(o.x - b.x, o.y - b.y); if (d < 130 || d > 1400) return;
      const e = Math.abs(Math.atan2(Math.sin(Math.atan2(o.y - b.y, o.x - b.x) - a), Math.cos(Math.atan2(o.y - b.y, o.x - b.x) - a))), cost = e + d / 6000; if (e > 0.42 || cost >= top) return;
      // Bollen bromsar in på vägen. Räkna ut farten så att den kommer fram lagom hårt, och sikta dit mottagaren är på väg.
      let v = 0, x = o.x, y = o.y; for (let k = 0; k < 3; k++) { v = 420 + 0.85 * d; const s = Math.log(v / 420) / 0.85; x = clamp(o.x + o.vx * s * 0.8, this.x0 + 40, this.x1 - 40); y = clamp(o.y + o.vy * s * 0.8, this.y0 + 40, this.y1 - 40); d = Math.hypot(x - b.x, y - b.y); }
      top = cost; best = { j, v, a: Math.atan2(y - b.y, x - b.x) };
    });
    return best;
  }
  // En rusande motståndare tar bollen, och den som blev av med den snubblar till
  touch(i, j) { for (const [a, b] of [[i, j], [j, i]]) this.steal(a, b); }
  steal(a, b) {
    const q = this.ball(b); if (!q || this.b[a].dash <= 0 || this.team[a] === this.team[b] || this.safe[b] > this.t || this.ball(a)) return;
    this.give(q, a); this.safe[a] = this.t + 0.7; this.grab[b] = this.t + 0.7; this.b[b].stun = 0.55; this.b[a].dash = 0; this.ev('steal', { x: R(this.b[b].x), y: R(this.b[b].y), i: a });
  }
  get daze() { return true; }
  bot(i, sk) {
    const { x0: X0, x1: X1, y0: Y0, y1: Y1, cy: CY } = this, b = this.b[i], t = this.team[i], gx = t ? X0 : X1, dir = t ? -1 : 1, foe = this.nearest(i, this.b, (o) => this.team[this.b.indexOf(o)] !== t);
    if (this.ball(i)) {
      const d = Math.hypot(gx - b.x, CY - b.y), near = foe && foe.d < 130, y = near ? b.y + Math.sign(b.y - foe.o.y || 1) * 160 : CY; this.go(i, gx, clamp(y, Y0 + 90, Y1 - 90), 0.75 + sk * 0.25);
      // Trängd, eller någon står bättre till: passa framåt
      if (Math.random() < (near ? 0.1 + sk * 0.25 : 0.015 + sk * 0.03)) {
        const free = this.b.map((o, j) => [o, j]).filter(([o, j]) => j !== i && this.team[j] === t && !this.ball(j) && (o.x - b.x) * dir > (near ? -150 : 120) && Math.hypot(o.x - b.x, o.y - b.y) < 1100 && !this.b.some((f, m) => this.team[m] !== t && Math.hypot(f.x - o.x, f.y - o.y) < 140)).sort((p, r) => (r[0].x - p[0].x) * dir)[0];
        if (free) { b.a = R(Math.atan2(free[0].y - b.y, free[0].x - b.x) * 57.3 + rnd(-14, 14) * (1.1 - sk)); this.btn(i, true); return; }
      }
      if ((d < 750 && Math.random() < 0.12 + sk * 0.25) || (near && Math.random() < sk * 0.2)) { b.a = R(Math.atan2(CY - b.y, gx - b.x) * 57.3 + rnd(-30, 30) * (1.1 - sk)); this.btn(i, true); } return;
    }
    const q = this.nearest(i, this.balls, (o) => o.own < 0 || this.team[o.own] !== t)?.o || this.nearest(i, this.balls).o, mine = q.own >= 0 && this.team[q.own] === t;
    const rank = this.b.map((o, j) => [Math.hypot(o.x - q.x, o.y - q.y), j]).filter(([, j]) => this.team[j] === t).sort((a, c) => a[0] - c[0]).findIndex(([, j]) => j === i);
    if (mine || rank > 1) { this.go(i, clamp(q.x + dir * (mine ? 300 : -240) + (i % 3 - 1) * 170, X0 + 80, X1 - 80), clamp(CY + Math.sin(i * 2.4) * (Y1 - Y0) * 0.4, Y0 + 70, Y1 - 70), 0.8); return; }
    const d = this.go(i, q.x + (q.own < 0 ? q.vx * 0.2 : 0), q.y + (q.own < 0 ? q.vy * 0.2 : 0), 0.7 + sk * 0.3); if (q.own >= 0 && d < 170 && Math.random() < 0.05 + sk * 0.25) { b.a = R(Math.atan2(q.y - b.y, q.x - b.x) * 57.3); this.btn(i, true); }
  }
  corner(o, r) { // håller spelare och bollar borta från hörnen
    const { x0: X0, x1: X1, y0: Y0, y1: Y1, cut: CUT } = this;
    for (const [x, y, sx, sy] of [[X0, Y0, 1, 1], [X1, Y0, -1, 1], [X0, Y1, 1, -1], [X1, Y1, -1, -1]]) { const d = ((o.x - x) * sx + (o.y - y) * sy - CUT) * 0.7071 - r; if (d < 0) { o.x -= d * 0.7071 * sx; o.y -= d * 0.7071 * sy; const v = (o.vx * sx + o.vy * sy) * 0.7071; if (v < 0) { o.vx -= 1.6 * v * 0.7071 * sx; o.vy -= 1.6 * v * 0.7071 * sy; } } }
  }
  update(dt) {
    const { x0: X0, x1: X1, y0: Y0, y1: Y1, cy: CY } = this;
    if (this.t + dt >= this.limit && !this.golden && this.goals[0] === this.goals[1]) { this.golden = true; this.limit += 25; this.ev('say', { t: 'Nästa mål vinner!' }); }
    this.b.forEach((b, i) => { b.boost = this.slow[i] * (this.ball(i) ? 0.88 : 1); }); // med bollen springer man lite långsammare, så att någon hinner ikapp
    this.physics(dt); this.walls(); this.b.forEach((b) => this.corner(b, b.r));
    this.balls.forEach((q, k) => {
      if (this.over) return;
      if (q.wait > 0) { q.wait -= dt; return; }
      const lim = () => { const goal = Math.abs(q.y - CY) < this.gh - 22; if (q.y < Y0 + 32) { q.y = Y0 + 32; q.vy = Math.abs(q.vy) * 0.8; } if (q.y > Y1 - 32) { q.y = Y1 - 32; q.vy = -Math.abs(q.vy) * 0.8; } if (!goal) { if (q.x < X0 + 32) { q.x = X0 + 32; q.vx = Math.abs(q.vx) * 0.8; } if (q.x > X1 - 32) { q.x = X1 - 32; q.vx = -Math.abs(q.vx) * 0.8; } } this.corner(q, 32); };
      if (q.own >= 0) {
        q.to = this.mate(q.own)?.j ?? -1; if ((q.to >= 0 ? 1 : 0) !== this.sub[q.own] && this.t - this.subT[q.own] > 0.2) this.tell(q.own, true); // knappen visar om det blir skott eller passning
        const b = this.b[q.own], a = b.a / 57.3; q.x += (b.x + Math.cos(a) * (b.r + 26) - q.x) * Math.min(1, dt * 22); q.y += (b.y + Math.sin(a) * (b.r + 26) - q.y) * Math.min(1, dt * 22); lim();
        this.b.forEach((o, i) => { if (q.own >= 0 && i !== q.own && o.dash > 0 && Math.hypot(o.x - q.x, o.y - q.y) < o.r + 34) this.steal(i, q.own); });
      } else {
        q.x += q.vx * dt; q.y += q.vy * dt; const f = Math.exp(-dt * 0.85); q.vx *= f; q.vy *= f; lim();
        const near = this.b.map((b, i) => [Math.hypot(b.x - q.x, b.y - q.y) - b.r, i]).filter(([d, i]) => d < 38 && this.b[i].stun <= 0 && this.grab[i] < this.t && !this.ball(i)).sort((a, b) => a[0] - b[0])[0]; if (near) { this.give(q, near[1]); this.safe[near[1]] = this.t + 0.35; this.ev('tap', { x: R(q.x), y: R(q.y) }); }
      }
      if (q.x < X0 - 12 || q.x > X1 + 12) { const t = q.x > this.cx ? 0 : 1; this.goals[t]++; const i = q.last; if (i >= 0 && this.team[i] === t) this.mine[i]++; this.ev('goal', { x: R(clamp(q.x, 60, this.W - 60)), y: R(q.y), t, i }); if (this.golden || this.goals[t] >= 5 * this.balls.length) { this.place(k); this.end(); } else this.kickoff(k); }
    });
  }
  finish() { this.team.forEach((t, i) => { this.scores[i] = this.goals[t]; this.notes[i] = `${t ? 'Blå' : 'Röd'} · ${this.goals[t]}–${this.goals[1 - t]}${this.mine[i] ? ` · ${this.mine[i]} mål` : ''}`; }); }
  snap() { return { p: this.bodies(), q: this.balls.map((o) => [R(o.x), R(o.y), o.own, this.goals[0] + this.goals[1] ? Math.ceil(Math.max(0, o.wait || 0)) : 0, o.own >= 0 ? o.to ?? -1 : -1]), s: this.goals }; }
}
