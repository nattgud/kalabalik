// Tornet: släpp klossen rakt ovanpå den förra
import { Game, R, clamp, rnd } from './base.js';
export default class Tornet extends Game {
  static meta = { id: 'tornet', name: 'Tornet', rule: 'Släpp klossen rakt ovanpå tornet. Det som sticker ut kapas. Högst torn vinner!', cat: 'tajming', pad: 'button', min: 2, near: true, rot: 'hojd', level: 2 };
  constructor(s) { super(s); this.limit = 45; this.botRate = [0.012, 0.02]; this.p = s.map(() => ({ b: [[0, 1]], t0: 0.3, side: 1, perf: 0, aim: 0, du: -9 })); this.best = s.map(() => 0); this.padAll({ type: 'button', label: 'Släpp', icon: 'drop' }); }
  init() { return { b: this.p.map((p) => p.b.map(([x, w]) => [R(x * 1000), R(w * 1000)])) }; }
  per(p) { return Math.max(0.95, 2.1 - p.b.length * 0.045); }
  pos(p, t) { const k = ((t - p.t0) / this.per(p)) % 1, tri = k < 0.5 ? k * 4 - 1 : 3 - k * 4; return clamp(t < p.t0 ? -1 : tri, -1, 1) * p.side * 1.15 + (t >= p.du && t < p.du + 2 ? 0.2 * Math.sin((t - p.du) * 3 * Math.PI) : 0); } // du: då satte sig duvan på klossen och började gunga den (sabotage)
  btn(i, d) {
    // seen: tiden på spelarens bild. Trycket gäller klossen som syntes då, och räknas inte om nästa kloss inte hade kommit fram än.
    const p = this.p[i], seen = this.now - this.lag(i); if (!d || seen < p.t0 - 0.002) return;
    const [cx, w] = p.b[p.b.length - 1], x = this.pos(p, seen), off = x - cx; let nx, nw;
    if (Math.abs(off) < 0.075) { p.perf++; nx = cx; nw = Math.min(1, w + (p.perf > 1 ? 0.06 : 0)); this.ev('perfect', { i }); }
    else { p.perf = 0; nw = w - Math.abs(off); nx = cx + off / 2; if (nw > 0.05) this.ev('place', { i }); }
    if (nw <= 0.05) { const drop = Math.min(3, p.b.length - 1); p.b.length -= drop; const top = p.b[p.b.length - 1]; if (top[1] < 0.55) p.b[p.b.length - 1] = [clamp(top[0], -0.2, 0.2), 0.55]; this.ev('topple', { i, b: p.b.map(([a, c]) => [R(a * 1000), R(c * 1000)]) }); p.t0 = this.t + 0.8; }
    else { p.b.push([nx, nw]); this.ev('blk', { i, n: p.b.length - 1, b: [R(nx * 1000), R(nw * 1000)] }); p.t0 = this.t + 0.12; }
    p.side *= -1; p.aim = null; this.tie[i] = -this.now; this.best[i] = Math.max(this.best[i], p.b.length - 1);
  }
  bot(i, sk) { const p = this.p[i]; if (p.aim == null) p.aim = rnd(-1, 1) * (0.15 + (1 - sk) * 0.36) * (Math.random() < 0.08 ? 2 : 1); const [cx] = p.b[p.b.length - 1]; if (Math.abs(this.pos(p, this.t) - cx - p.aim) < 0.05 && Math.random() < 0.6) this.btn(i, true); }
  finish() { this.p.forEach((p, i) => { this.scores[i] = (p.b.length - 1) * 100 + p.b[p.b.length - 1][1]; this.notes[i] = `${p.b.length - 1} våningar`; }); }
  snap() { return { p: this.p.map((p) => [R(this.pos(p, this.t) * 1000), p.b.length - 1, this.t < p.t0 ? 1 : 0]) }; }
}
