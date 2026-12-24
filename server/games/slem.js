// Stor äter liten: ät smulor och mindre spelare. Den som blir uppäten börjar om som liten.
import { Arena, R, rnd, grow } from './base.js';
const R0 = 34, MAX = 30, BITE = 1.12; // startradien, största massan, och hur mycket större man måste vara för att äta någon
export const radie = (m) => R0 * Math.sqrt(m);
export default class Slem extends Arena {
  static meta = { id: 'slem', name: 'Stor äter liten', rule: 'Ät smulor och väx. Är du större än någon kan du äta upp den! Störst när tiden är ute vinner.', cat: 'arena', pad: 'stick', min: 2, near: true, rot: 'bredd', level: 1 };
  constructor(s) {
    super(s); this.limit = 60; this.solo = true; this.arena(grow(this.n) * 1.2); this.r = R0; this.grip = 6; this.speed = 330; this.dashV = 430; this.dashCd = 2.6;
    this.m = s.map(() => 1); this.back = s.map(() => 0); this.safe = s.map(() => 3); this.ate = s.map(() => 0); this.fill(); this.b.forEach((_, i) => this.fit(i));
    // Smulorna skickas bara när de flyttas, inte i varje bild
    this.food = Array.from({ length: Math.min(150, 40 + this.n * 4) }, () => this.spot()); this.padAll({ type: 'stick', btn: 'Rusa', icon: 'dash' });
  }
  spot() { const [a, b, c, d] = this.box; return [R(rnd(a + 40, c - 40)), R(rnd(b + 40, d - 40))]; }
  fit(i) { const b = this.b[i]; b.r = radie(this.m[i]); b.boost = this.m[i] ** -0.17; }
  init() { return { food: this.food }; }
  selfRules() { return { ...super.selfRules(), solo: 1 }; }
  selfAt(i) { const s = super.selfAt(i); if (!s) return s; const o = this.b[i].r - this.r, [a, b, c, d] = this.box; s[11] = [R(a + o), R(b + o), R(c - o), R(d - o)]; return s; } // väggarna flyttas in lika mycket som man har vuxit
  btn(i, d) { if (d) this.doDash(i); }
  get daze() { return true; }
  eats(i, j) { return this.m[i] > this.m[j] * BITE && this.safe[j] <= this.t && this.safe[i] <= this.t; }
  bot(i, sk) {
    const b = this.b[i]; if (!b.on) return; const at = (o) => this.b.indexOf(o), gap = (o) => Math.hypot(o.x - b.x, o.y - b.y) - o.r - b.r;
    let danger = null, prey = null; for (const o of this.b) { if (o === b || !o.on) continue; const j = at(o), g = gap(o); if (this.eats(j, i) && g < 90 + sk * 200 && (!danger || g < danger.g)) danger = { o, g }; if (this.eats(i, j) && g < 260 && (!prey || g < prey.g)) prey = { o, g }; }
    if (danger && Math.random() < 0.55 + sk * 0.6) { const x = b.x * 2 - danger.o.x, y = b.y * 2 - danger.o.y; this.go(i, x + (this.mx - b.x) * 0.25, y + (this.my - b.y) * 0.25); if (danger.g < 60 && Math.random() < sk * 0.4) this.doDash(i); return; }
    if (prey && Math.random() < 0.35 + sk) { this.go(i, prey.o.x + prey.o.vx * 0.2, prey.o.y + prey.o.vy * 0.2); if (prey.g < 70 && Math.random() < sk * 0.35) this.doDash(i); return; }
    let f = null, bd = 1e9; for (const q of this.food) { const d = Math.hypot(q[0] - b.x, q[1] - b.y) * rnd(0.85, 1.4 - sk * 0.4); if (d < bd) { bd = d; f = q; } } if (f) this.go(i, f[0], f[1], 0.6 + sk * 0.4);
  }
  update(dt) {
    this.b.forEach((b, i) => { if (!b.on && this.t >= this.back[i]) { let best = null, far = -Infinity; for (let k = 0; k < 12; k++) { const p = this.spot(), d = Math.min(...this.b.map((o) => (o.on ? Math.hypot(o.x - p[0], o.y - p[1]) - o.r : 9e3))); if (d > far) { far = d; best = p; } } Object.assign(b, { on: true, x: best[0], y: best[1], vx: 0, vy: 0, cd: 0, dash: 0 }); this.safe[i] = this.t + 2; this.ev('ny', { x: best[0], y: best[1], i }); } });
    this.physics(dt); this.walls();
    this.b.forEach((b, i) => { if (!b.on) return; this.food.forEach((f, k) => { if (Math.abs(f[0] - b.x) < b.r + 8 && Math.hypot(f[0] - b.x, f[1] - b.y) < b.r + 8) { this.m[i] = Math.min(MAX, this.m[i] + 0.05); this.fit(i); this.food[k] = this.spot(); this.ev('mums', { k2: k, f: this.food[k], i }); } }); });
    const o = [...this.b.keys()].sort((a, b) => this.m[b] - this.m[a]);
    for (const i of o) for (const j of o) {
      const a = this.b[i], b = this.b[j]; if (i === j || !a.on || !b.on || !this.eats(i, j) || Math.hypot(a.x - b.x, a.y - b.y) > a.r - b.r * 0.15) continue;
      this.m[i] = Math.min(MAX, this.m[i] + this.m[j] * 0.5); this.ate[i]++; this.fit(i); this.ev('slurp', { x: R(b.x), y: R(b.y), i, j }); b.on = false; this.m[j] = 1; this.fit(j); this.back[j] = this.t + 1.5;
    }
  }
  finish() { this.m.forEach((m, i) => { this.scores[i] = R(m * 1000); this.tie[i] = this.ate[i]; this.notes[i] = `${R(m * 10)} kg · åt ${this.ate[i]}`; }); }
  snap() { return { p: this.bodies((b, i) => [R(b.r), this.safe[i] > this.t ? 1 : 0, R(this.m[i] * 10)]) }; }
}
