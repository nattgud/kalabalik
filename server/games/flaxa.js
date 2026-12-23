// Flaxa: alla flyger samtidigt genom luckorna
import { Game, Survival, rnd, R, clamp } from './base.js';
export default class Flaxa extends Survival(Game) {
  static meta = { id: 'flaxa', name: 'Flaxa', rule: 'Tryck för att flaxa uppåt. Flyg genom luckorna. Du har tre liv.', cat: 'bana', pad: 'button', min: 2, near: true, rot: 'bredd', level: 2 };
  constructor(s) {
    super(s); this.limit = 75; this.botRate = [0.03, 0.06];
    this.p = s.map((_, i) => ({ x: 420 + (i / Math.max(1, this.n - 1) - 0.5) * (this.n > 8 ? Math.min(460, 170 + this.n * 11) : 260), y: rnd(380, 520), v: 0, inv: 2.5, lives: 3, aim: 0 }));
    this.g = new Map(); this.gid = 0; this.nextX = 1750; this.lastY = 450;
    this.padAll({ type: 'button', label: 'Flaxa', icon: 'up' });
  }
  btn(i, d) { if (d && this.alive[i]) { this.p[i].v = -470; this.ev('flap', { x: R(this.p[i].x), y: R(this.p[i].y), i }); } }
  bot(i, sk) {
    const p = this.p[i]; if (!this.alive[i]) return;
    let g = null; for (const o of this.g.values()) if (o.x + 60 > p.x && (!g || o.x < g.x)) g = o;
    const ty = (g ? g.y : 450) + 34 + p.aim;
    if (Math.random() < 0.05) p.aim = rnd(-1, 1) * (1.1 - sk) * (Math.random() < 0.12 ? 190 : 105);
    if (p.y > ty && p.v > -60) this.btn(i, true);
  }
  update(dt) {
    const v = 250 + this.t * 3.4;
    this.nextX -= v * dt;
    if (this.nextX < 1660) { const y = clamp(this.lastY + rnd(-250, 250), 230, 690); this.lastY = y; this.g.set(++this.gid, { x: this.nextX, y, h: Math.max(185, 290 - this.t * 1.6) + Math.min(60, Math.max(0, this.n - 8) * 3) }); this.nextX += Math.max(380, 470 - this.t); }
    for (const [id, g] of this.g) { g.x -= v * dt; if (g.x < -80) this.g.delete(id); }
    this.p.forEach((p, i) => {
      if (!this.alive[i]) return;
      p.inv -= dt;
      if (this.t > 1) p.v += 1450 * dt;
      p.y += p.v * dt;
      let bad = false;
      if (p.y < 95) { p.y = 95; p.v = 0; }
      if (p.y > 845) { p.y = 845; p.v = -560; bad = true; }
      for (const g of this.g.values()) if (Math.abs(g.x - p.x) < 42 + 22 && Math.abs(g.y - p.y) > g.h / 2 - 24) bad = true;
      if (bad && p.inv <= 0) { p.lives--; p.inv = 1.8; this.ev('hit', { x: R(p.x), y: R(p.y), i }); if (!p.lives) { this.out(i); this.outT[i] += R((p.x - 420) / v * 30); } } // den som flyger längre bak möter samma lucka lite senare: räkna sträckan, inte tiden
    });
    this.checkEnd();
  }
  selfRules() { return { m: 'flaxa' }; }
  selfAt(i) { const p = this.p[i]; return this.alive[i] ? [R(p.x), R(p.y), R(p.v), this.t] : null; }
  edge(i) { return this.p[i].lives / 10; }
  snap() { const g = {}; for (const [k, o] of this.g) g[k] = [R(o.x), R(o.y), R(o.h)]; return { p: this.p.map((p, i) => [R(p.x), R(p.y), R(clamp(p.v / 14, -35, 60)), this.alive[i] ? 0 : 1, p.lives, p.inv > 0 ? 1 : 0]), g }; }
}
