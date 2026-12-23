// Fotobomben: en kamera glider över banan och tar bilder. Var med i bilden när blixten går, och knuffa ut de andra.
import { Arena, R, rnd, clamp } from './base.js';
const ANTAL = 10;
export default class Fotobomb extends Arena {
  static meta = { id: 'fotobomb', name: 'Fotobomben', rule: 'Var med i kamerans ram när blixten går! Rusa för att knuffa ut de andra. Sista bilden ger dubbelt.', cat: 'arena', pad: 'stick', min: 2, near: true, rot: 'bredd', level: 1 };
  constructor(s) {
    super(s); this.limit = 90; this.arena(); this.speed = 345; this.dashV = 680; this.dashCd = 1.4; this.fill(); this.foto = 0; this.pts = s.map(() => 0); this.mitt = s.map(() => 0); this.off = s.map(() => [rnd(-0.3, 0.3), rnd(-0.3, 0.3)]);
    this.x = this.mx; this.y = this.my; this.plats(); this.padAll({ type: 'stick', btn: 'Rusa', icon: 'dash' });
  }
  // Ramen rymmer ungefär varannan spelare, och lite färre för varje bild
  plats() { const a = Math.max(1.3, this.n * (0.62 - this.foto * 0.022)) * (this.r * 2.5) ** 2; this.w = R(Math.sqrt(a * 1.45)); this.h = R(this.w / 1.45); const [x0, y0, x1, y1] = this.box; let k = 0; do { this.tx = rnd(x0 + this.w / 2 + 15, x1 - this.w / 2 - 15); this.ty = rnd(y0 + this.h / 2 + 15, y1 - this.h / 2 - 15); } while (++k < 30 && Math.hypot(this.tx - this.x, this.ty - this.y) < this.W * 0.27); this.fx = this.x; this.fy = this.y; this.t0 = this.t; this.at = this.t + rnd(3.6, 5); }
  inne(b) { return Math.abs(b.x - this.x) < this.w / 2 && Math.abs(b.y - this.y) < this.h / 2; }
  btn(i, d) { if (d) this.doDash(i); }
  get daze() { return true; }
  bot(i, sk) {
    const b = this.b[i]; if (Math.random() < 0.06) this.off[i] = [rnd(-0.42, 0.42), rnd(-0.42, 0.42)]; const e = this.nearest(i, this.b, (o) => this.inne(o));
    if (this.inne(b) && e && e.d < 150 && Math.random() < sk * 0.3) { this.go(i, e.o.x, e.o.y); b.a = R(Math.atan2(e.o.y - b.y, e.o.x - b.x) * 57.3); this.doDash(i); return; }
    this.go(i, this.x + this.off[i][0] * this.w, this.y + this.off[i][1] * this.h, 0.65 + sk * 0.35);
  }
  update(dt) {
    this.physics(dt); this.walls(); if (this.foto >= ANTAL) { if (this.t > this.slut) this.end(); return; }
    const q = clamp((this.t - this.t0 - 0.7) / 1.9, 0, 1), e = q * q * (3 - 2 * q); this.x = this.fx + (this.tx - this.fx) * e; this.y = this.fy + (this.ty - this.fy) * e; if (this.t < this.at) return;
    this.foto++; const v = this.foto === ANTAL ? 2 : 1, med = []; this.b.forEach((b, i) => { if (!this.inne(b)) return; med.push(i); this.pts[i] += v; this.mitt[i] += v * (1 - Math.hypot((b.x - this.x) / this.w, (b.y - this.y) / this.h)); });
    this.ev('blixt', { x: R(this.x), y: R(this.y), w: this.w, h: this.h, med, v }); if (this.foto < ANTAL) this.plats(); else this.slut = this.t + 1.5;
  }
  get left() { return 500; } // ingen klocka: bilderna räknas i stället
  finish() { this.pts.forEach((p, i) => { this.scores[i] = p; this.tie[i] = this.mitt[i]; this.notes[i] = `${p} poäng på ${ANTAL} foton`; }); } // lika många: närmast mitten av bilderna
  snap() { return { p: this.bodies((b, i) => [this.pts[i]]), k: [[R(this.x), R(this.y), this.w, this.h]], f: this.foto, s: this.foto >= ANTAL ? 0 : Math.ceil(Math.max(0, this.at - this.t)) }; }
}
