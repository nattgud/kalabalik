// Hopprepet: alla hoppar samma jätterep, som snurrar allt fortare
import { Game, Survival, rnd, R } from './base.js';
const AIR = 0.56;
export default class Hopprep extends Survival(Game) {
  static meta = { id: 'hopprep', name: 'Hopprepet', rule: 'Hoppa när repet kommer. Det går fortare och fortare! Du har tre liv.', cat: 'bana', pad: 'button', min: 2, near: true, rot: 'bredd', level: 2 };
  constructor(s) {
    super(s); this.limit = 80; this.botRate = [0.02, 0.04];
    this.restart();
  }
  restart() {
    this.ph = 0.25; this.per = 1.9; this.target = 1.9; this.count = 0; this.passes = [];
    this.p = this.seats.map(() => ({ s: -9, lives: 3, hit: 0, plan: -1 }));
    this.padAll({ type: 'button', label: 'Hoppa', icon: 'up' });
  }
  btn(i, d) { const p = this.p[i]; if (!d || !this.alive[i]) return; const s = this.now - this.lag(i); if (s < p.s + AIR) return; p.s = s; this.ev('jump', { i }); }
  bot(i, sk) {
    const p = this.p[i], left = (1 - (this.ph % 1)) * this.per;
    if (p.plan !== this.count) { p.plan = this.count; p.err = rnd(-1, 1) * (0.2 + (1 - sk) * 0.24) * (1 + this.count / 45); }
    if (left < AIR / 2 + p.err && left > 0.02) this.btn(i, true);
  }
  update(dt) {
    if (this.pause) return this.checkEnd(); // repet vilar mellan omgångarna
    this.per += (this.target - this.per) * dt * 2;
    const before = Math.floor(this.ph); this.ph += dt / this.per;
    if (Math.floor(this.ph) > before) {
      this.count++; this.passes.push(this.t); this.ev('swish');
      this.target = Math.max(0.68, 1.9 - this.count * 0.042) * (this.count > 8 ? rnd(0.85, 1.15) : 1);
    }
    while (this.passes.length && this.t > this.passes[0] + 0.45) {
      const tp = this.passes.shift();
      this.p.forEach((p, i) => {
        if (!this.alive[i] || this.pause || (p.s <= tp - 0.03 && p.s + AIR >= tp + 0.03)) return;
        p.lives--; p.hit = this.t + 0.6; this.ev('hit', { i });
        if (!p.lives) this.out(i, `Repet hann snurra ${this.count} varv.`);
      });
    }
    this.checkEnd();
  }
  edge(i) { return this.p[i].lives / 10; }
  snap() { return { p: this.p.map((p, i) => { const k = (this.t - p.s) / AIR; return [0, k > 0 && k < 1 ? R(Math.sin(k * Math.PI) * 105) : 0, 0, !this.alive[i] ? 1 : p.hit > this.t ? 2 : 0, p.lives]; }), r: this.round, h: [[R(this.ph * 1000), 0]], q: this.count }; }
}
