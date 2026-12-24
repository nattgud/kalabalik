// Fallande golv: rutan du står på spricker och försvinner
import { Arena, Survival, R, rnd, pick, clamp } from './base.js';
const HOPP = 620; // räcker drygt en ruta i den lugna farten
export default class Fallgolv extends Survival(Arena) {
  static meta = { id: 'fallgolv', name: 'Fallande golv', rule: 'Rutorna spricker när du står på dem. Fortsätt springa och hoppa över hålen!', cat: 'arena', pad: 'stick', min: 2, near: true, rot: 'bredd', level: 2 };
  constructor(s) {
    super(s); this.limit = 110; this.speed = 200; this.grip = 18; this.bounce = 0.2; // lugnt och stadigt: man stannar och svänger nästan direkt
    // Lika många rutor per spelare oavsett hur många som är med (drygt 20), och rutor som är lagom stora för figurerna
    const cells = Math.max(98, this.n * 21), r = R(Math.sqrt(cells * 0.54)), c = Math.ceil(cells / r), sz = (this.sz = R(this.r * 2.2));
    this.c = c; this.rw = r; this.W = Math.max(c * sz + 120, R((r * sz + 60) * 1.98)); this.y0 = R(this.W * 0.057); this.H = this.y0 + r * sz + 50; this.x0 = R((this.W - c * sz) / 2);
    this.restart();
  }
  restart() {
    this.revive(); this.t0 = this.t;
    this.tl = Array(this.c * this.rw).fill(0); // 0 hel, annars tid tills den faller. -1 borta
    this.nextR = 6;
    this.spread(this.x0, this.y0, this.x0 + this.c * this.sz, this.y0 + this.rw * this.sz);
    this.padAll({ type: 'stick', btn: 'Hoppa', icon: 'up' });
  }
  init() { return { c: this.c, r: this.rw, sz: this.sz, x0: this.x0, y0: this.y0 }; }
  btn(i, d) { if (d) this.jump(i, HOPP); }
  selfRules() { return { ...super.selfRules(), jumpV: HOPP }; }
  at(x, y) { const cx = Math.floor((x - this.x0) / this.sz), cy = Math.floor((y - this.y0) / this.sz); return cx < 0 || cy < 0 || cx >= this.c || cy >= this.rw ? -1 : cy * this.c + cx; }
  // Rutan man står på. Hamnar man lite utanför kanten håller närmaste hela ruta en kvar.
  under(b) {
    const ok = (q) => q >= 0 && this.tl[q] >= 0, q = this.at(b.x, b.y), e = b.r * 0.4; if (ok(q)) return q;
    for (const [x, y] of [[e, 0], [-e, 0], [0, e], [0, -e]]) { const k = this.at(b.x + x, b.y + y); if (ok(k)) return k; } return -1;
  }
  bot(i, sk) {
    const b = this.b[i]; if (!b.on) return;
    let best = -1e9, bx = 0, by = 0;
    for (let k = 0; k < 12; k++) {
      const a = k / 12 * 6.283 + rnd(-0.2, 0.2); let sc = rnd(0, 2.6 - sk * 2.2);
      for (const d of [0.7, 1.4, 2.2, 3]) { const q = this.at(b.x + Math.cos(a) * d * this.sz, b.y + Math.sin(a) * d * this.sz); if (q < 0 || this.tl[q] < 0) sc -= 2.2 / d; else sc += this.tl[q] > 0 ? 0.1 : 0.9 / d; }
      if (sc > best) { best = sc; bx = Math.cos(a); by = Math.sin(a); }
    }
    this.move(i, bx, by);
    const f = this.at(b.x + bx * this.sz * 0.6, b.y + by * this.sz * 0.6);
    if ((f < 0 || this.tl[f] < 0) && Math.random() < 0.3 + sk * 0.6) this.jump(i, HOPP);
  }
  update(dt) {
    this.physics(dt);
    const life = Math.max(0.8, 1.6 - (this.t - this.t0) * 0.016);
    this.b.forEach((b, i) => {
      if (!b.on || b.z > 0) return;
      const q = this.under(b);
      if (q < 0) { b.on = false; this.ev('fall', { x: R(b.x), y: R(b.y), i }); this.out(i, 'Golvet tog slut.'); } else if (!this.tl[q] && this.t - this.t0 > 1) this.tl[q] = life;
    });
    this.nextR -= dt;
    if (this.nextR <= 0) { this.nextR = Math.max(0.12, 1.1 - (this.t - this.t0) * 0.02) * 98 / this.tl.length; const w = this.tl.map((v, k) => (v === 0 ? k : -1)).filter((k) => k >= 0); if (w.length) this.tl[pick(w)] = life + 0.3; }
    for (let k = 0; k < this.tl.length; k++) if (this.tl[k] > 0) { this.tl[k] -= dt; if (this.tl[k] <= 0) this.tl[k] = -1; }
    this.checkEnd();
  }
  snap() { return { p: this.bodies(), r: this.round, g: this.tl.map((v) => (v < 0 ? 'x' : v === 0 ? '0' : clamp(Math.ceil(v * 6), 1, 6))).join('') }; }
}
