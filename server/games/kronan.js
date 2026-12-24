// Kungakronan: ta kronan och behåll den medan alla jagar dig. Längst tid med krona vinner.
import { Arena, R, R1, rnd, sec } from './base.js';
export default class Kronan extends Arena {
  static meta = { id: 'kronan', name: 'Kungakronan', rule: 'Ta kronan och spring! Den som rör dig tar den. Längst tid med kronan vinner.', cat: 'arena', pad: 'stick', min: 2, near: true, rot: 'bredd', level: 1 };
  constructor(s) { super(s); this.limit = 60; this.arena(); this.speed = 335; this.dashV = 640; this.dashCd = 1.7; this.has = s.map(() => 0); this.time = s.map(() => 0); this.safe = s.map(() => 0); this.ban = s.map(() => 0); this.fill(); this.krona = []; const m = this.n <= 7 ? 1 : this.n <= 15 ? 2 : this.n <= 24 ? 3 : 4; for (let k = 0; k < m; k++) { const a = k / m * 6.28; this.krona.push(m === 1 ? { x: this.mx, y: this.my } : { x: this.mx + Math.cos(a) * this.W * 0.16, y: this.my + Math.sin(a) * this.H * 0.18 }); } this.padAll({ type: 'stick', btn: 'Rusa', icon: 'dash' }); }
  btn(i, d) { if (d) this.doDash(i); }
  get daze() { return true; }
  bot(i, sk) {
    const b = this.b[i];
    if (this.has[i]) { // fly från alla i närheten, och håll dig borta från hörnen
      let x = (this.mx - b.x) / this.W * 1.3, y = (this.my - b.y) / this.H * 1.3; for (const o of this.b) { if (o === b) continue; const dx = b.x - o.x, dy = b.y - o.y, d = Math.hypot(dx, dy) || 1; if (d < 420) { x += dx / d * (1 - d / 420) * 1.6; y += dy / d * (1 - d / 420) * 1.6; } } const l = Math.hypot(x, y) || 1; this.move(i, x / l * (0.55 + sk * 0.45), y / l * (0.55 + sk * 0.45)); const e = this.nearest(i, this.b); if (e && e.d < 135 && Math.random() < sk * 0.3) this.doDash(i); return;
    }
    const e = this.nearest(i, this.krona.concat(this.b.filter((_, j) => this.has[j]))); if (!e) return; const o = e.o, f = Math.min(0.5, e.d / 700) * sk; this.go(i, o.x + (o.vx || 0) * f + rnd(-15, 15), o.y + (o.vy || 0) * f + rnd(-15, 15), 0.5 + sk * 0.5); if (e.d < 210 && Math.random() < sk * 0.14) this.doDash(i);
  }
  ta(i, x, y, j) { this.has[i] = 1; this.safe[i] = this.t + 1.1; this.ev('ta', { x: R(x), y: R(y), i, ...(j >= 0 && { j }) }); }
  touch(i, j) { for (const [a, b] of [[i, j], [j, i]]) if (this.has[b] && !this.has[a] && this.safe[b] <= this.t && this.ban[a] <= this.t && this.b[a].stun <= 0) { this.has[b] = 0; this.ban[b] = this.t + 0.9; this.ta(a, this.b[b].x, this.b[b].y, b); return; } } // den som blev av med kronan får vänta lite innan den kan ta tillbaka den
  update(dt) {
    this.b.forEach((b, i) => { b.boost = this.has[i] ? 0.93 : 1; }); this.physics(dt); this.walls(); this.has.forEach((h, i) => { if (h) this.time[i] += dt; });
    this.krona = this.krona.filter((k) => { let best = -1, bd = this.r + 34; this.b.forEach((b, i) => { const d = Math.hypot(b.x - k.x, b.y - k.y); if (!this.has[i] && d < bd) { bd = d; best = i; } }); if (best < 0) return true; this.ta(best, k.x, k.y); return false; });
  }
  finish() { this.time.forEach((v, i) => { this.scores[i] = R1(v); this.tie[i] = v + this.has[i] * 1e-3; this.notes[i] = `${sec(v)} med krona`; }); }
  snap() { return { p: this.bodies((b, i) => [this.has[i] ? (this.safe[i] > this.t ? 2 : 1) : 0, R(this.time[i] * 10)]), k: this.krona.map((k) => [R(k.x), R(k.y)]) }; }
}
