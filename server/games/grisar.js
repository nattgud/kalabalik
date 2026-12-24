// Grisrycket: grisarna springer ifrån alla som kommer nära. Mota in dem i det egna lagets lerpöl.
// Rättvisa: pölarna ligger lika långt från mitten, och nya grisar kommer alltid från mitten.
import { Arena, makeTeams, R, rnd, clamp, grow } from './base.js';
const PIG = 30, SEE = 205, BU = 330;
export default class Grisar extends Arena {
  static meta = { id: 'grisar', name: 'Grisrycket', rule: 'Grisarna flyr från dig. Jaga in dem i ditt lags lerpöl! Knappen skrämmer dem extra mycket.', cat: 'lag', pad: 'stick', min: 2, near: true, rot: 'bredd', level: 1, team: true };
  constructor(s) {
    super(s); this.limit = 60; const n = this.n; this.arena(grow(n) * 1.15); this.speed = 335;
    this.k2 = n <= 4 ? n : [4, 3, 2].find((q) => n % q === 0) || 2; this.team = makeTeams(s, this.k2); this.size = Array.from({ length: this.k2 }, (_, t) => this.team.filter((x) => x === t).length);
    const w = (this.box[2] - this.box[0]) / 2, h = (this.box[3] - this.box[1]) / 2, q = R((this.k2 === 3 ? 118 : 150) * this.k), at = { 2: [[-1, 0], [1, 0]], 3: [-90, 30, 150].map((a) => [Math.cos(a / 57.3) * (h - q - 5) / (w - q - 25), Math.sin(a / 57.3)]), 4: [[-1, -1], [1, 1], [1, -1], [-1, 1]] }[this.k2];
    // Ojämna lag (5, 7 ... spelare): det mindre laget har en större pöl. Uppmätt med bottar.
    this.pen = at.map(([x, y], t) => ({ x: R(this.mx + x * (w - q - 25)), y: R(this.my + y * (h - q - 5)), r: R(q * (n / this.k2 / this.size[t]) ** 0.8) }));
    this.got = this.pen.map(() => 0); this.last = this.pen.map(() => 0); this.mine = s.map(() => 0); this.cd = s.map(() => 0); this.aim = s.map(() => 0);
    const seen = this.pen.map(() => 0); this.b.forEach((b, i) => { const t = this.team[i], p = this.pen[t], k = seen[t]++, m = Math.atan2(this.my - p.y, this.mx - p.x), a = m + (k - (this.size[t] - 1) / 2) * Math.min(0.75, 4.6 / this.size[t]), d = p.r + b.r + 20 + (k % 2) * b.r; b.x = clamp(p.x + Math.cos(a) * d, this.box[0] + b.r, this.box[2] - b.r); b.y = clamp(p.y + Math.sin(a) * d, this.box[1] + b.r, this.box[3] - b.r); b.a = R(m * 57.3); });
    this.g = new Map(); this.id = 0; this.next = 0; this.want = Math.round(6 + n * 0.5); for (let i = 0; i < this.want; i++) this.pig(190 * this.k);
    this.padAll((i) => ({ type: 'stick', btn: 'Bu!', icon: 'bang', team: this.team[i], hint: `Till ${['röda', 'blå', 'gula', 'gröna'][this.team[i]]} pölen` }));
  }
  pig(d = 40) { const a = rnd(6.28), q = Math.sqrt(Math.random()) * d; this.g.set(++this.id, { x: this.mx + Math.cos(a) * q, y: this.my + Math.sin(a) * q, vx: 0, vy: 0, a: rnd(6.28), gold: this.id % 9 === 0 ? 1 : 0, fear: 0, fx: 0, fy: 0, by: -1 }); }
  init() { return { team: this.team, pen: this.pen.map((p) => [p.x, p.y, p.r]) }; }
  btn(i, d) {
    const b = this.b[i]; if (!d || this.cd[i] > this.t || b.stun > 0) return; this.cd[i] = this.t + 1.4; this.ev('bu', { x: R(b.x), y: R(b.y), i });
    for (const g of this.g.values()) { const dx = g.x - b.x, dy = g.y - b.y, l = Math.hypot(dx, dy) || 1; if (l < BU) { g.fear = 0.65; g.fx = dx / l; g.fy = dy / l; g.by = i; } }
  }
  get daze() { return true; }
  bot(i, sk) {
    const b = this.b[i], pen = this.pen[this.team[i]]; let g = this.g.get(this.aim[i]);
    if (!g || Math.random() < 0.03) { let best = 1e9; for (const [id, o] of this.g) { const c = Math.hypot(o.x - b.x, o.y - b.y) + Math.hypot(o.x - pen.x, o.y - pen.y) * 0.5 - o.gold * 250 + rnd(0, 260); if (c < best) { best = c; g = o; this.aim[i] = id; } } }
    if (!g) return this.go(i, this.mx, this.my, 0.5);
    // Ställ dig bakom grisen, sett från pölen, och gå runt den om du står på fel sida
    const dx = g.x - pen.x, dy = g.y - pen.y, l = Math.hypot(dx, dy) || 1, ux = dx / l, uy = dy / l, rx = b.x - g.x, ry = b.y - g.y, along = rx * ux + ry * uy, side = ry * ux - rx * uy;
    if (along < 40) { const s = side >= 0 ? 1 : -1; this.go(i, g.x + ux * 130 - uy * s * 235, g.y + uy * 130 + ux * s * 235, 0.5 + sk * 0.5); } else { this.go(i, g.x + ux * 85, g.y + uy * 85, 0.5 + sk * 0.5); if (Math.abs(side) < along * 0.5 && along < 260 && Math.random() < sk * 0.35) this.btn(i, true); }
  }
  update(dt) {
    this.physics(dt); this.walls(); const [x0, y0, x1, y1] = this.box;
    this.next -= dt; if (this.g.size < this.want && this.next <= 0) { this.next = Math.max(0.12, 6 / this.want); this.pig(); }
    for (const [id, g] of this.g) {
      let fx = 0, fy = 0; g.fear -= dt; g.a += rnd(-3, 3) * dt;
      this.b.forEach((b, i) => { const dx = g.x - b.x, dy = g.y - b.y, d = Math.hypot(dx, dy) || 1; if (d < SEE) { const k = (1 - d / SEE) * 2.4 / d; fx += dx * k; fy += dy * k; if (d < 150) g.by = i; if (d < b.r + PIG - 8) { g.x += dx / d * 4; g.y += dy / d * 4; } } });
      if (g.fear > 0) { fx += g.fx * 1.6; fy += g.fy * 1.6; }
      const run = Math.hypot(fx, fy), wall = 1.5; // väggarna knuffar bort grisen, så att den följer dem i stället för att fastna i hörnen
      if (g.x < x0 + 110) fx += wall * (1 - (g.x - x0) / 110); if (g.x > x1 - 110) fx -= wall * (1 - (x1 - g.x) / 110); if (g.y < y0 + 110) fy += wall * (1 - (g.y - y0) / 110); if (g.y > y1 - 110) fy -= wall * (1 - (y1 - g.y) / 110);
      let sp = 65; if (run > 0.12) { g.a = Math.atan2(fy, fx); sp = Math.min(g.fear > 0 ? 500 : g.gold ? 315 : 270, 110 + run * 260); } else if (Math.hypot(fx, fy) > 0.3) g.a = Math.atan2(fy, fx);
      const q = Math.min(1, dt * 7); g.vx += (Math.cos(g.a) * sp - g.vx) * q; g.vy += (Math.sin(g.a) * sp - g.vy) * q; g.x = clamp(g.x + g.vx * dt, x0 + PIG, x1 - PIG); g.y = clamp(g.y + g.vy * dt, y0 + PIG, y1 - PIG);
      const t = this.pen.findIndex((p) => Math.hypot(p.x - g.x, p.y - g.y) < p.r - 12); if (t < 0) continue;
      const v = g.gold ? 3 : 1; this.got[t] += v; this.last[t] = this.t; if (g.by >= 0 && this.team[g.by] === t) this.mine[g.by] += v; this.g.delete(id); this.ev('gris', { x: R(g.x), y: R(g.y), t, v, i: g.by });
    }
  }
  finish() { this.team.forEach((t, i) => { this.scores[i] = this.got[t]; this.tie[i] = -this.last[t]; this.notes[i] = `${['Röd', 'Blå', 'Gul', 'Grön'][t]} · ${this.got[t]} grisar${this.mine[i] ? ` · ${this.mine[i]} egna` : ''}`; }); }
  snap() { const g = {}; for (const [k, o] of this.g) g[k] = [R(o.x), R(o.y), o.vx < 0 ? -1 : 1, o.gold, o.fear > 0 ? 1 : 0]; return { p: this.bodies(), g, s: this.got }; }
}
