// Ankungarna: samla ankungar i en svans efter dig och led dem till dammen. Andra kan korsa svansen och sno dem.
import { Arena, R, rnd, grow } from './base.js';
const GAP = 40, MAX = 14, UNGE = 20;
export default class Ankor extends Arena {
  static meta = { id: 'ankor', name: 'Ankungarna', rule: 'Samla ankungar i en svans och led dem till dammen i mitten. Spring in i någon annans svans för att sno den!', cat: 'arena', pad: 'stick', min: 2, near: true, rot: 'bredd', level: 1 };
  constructor(s) {
    super(s); this.limit = 60; this.arena(grow(this.n) * 1.12); this.speed = 340; this.dashV = 560; this.dashCd = 1.8; this.pond = R(118 * this.k); this.tail = s.map(() => []); this.got = s.map(() => 0); this.last = s.map(() => 0); this.safe = s.map(() => 0); this.home = s.map(() => 0);
    this.ring(this.mx, this.my, this.pond + 90); this.d = Array.from({ length: R(10 + this.n * 1.5) }, () => ({ x: 0, y: 0, own: -1, wait: 0 })); this.d.forEach((u) => this.lay(u)); this.padAll({ type: 'stick', btn: 'Rusa', icon: 'dash' });
  }
  init() { return { x: this.mx, y: this.my, r: this.pond }; }
  lay(u) { const [a, b, c, d] = this.box; do { u.x = rnd(a + 45, c - 45); u.y = rnd(b + 45, d - 45); } while (Math.hypot(u.x - this.mx, u.y - this.my) < this.pond + 190 * this.k); u.own = -1; u.wait = this.t + 0.4; }
  btn(i, d) { if (d) this.doDash(i); }
  get daze() { return true; }
  bot(i, sk) {
    const b = this.b[i], n = this.tail[i].length; if (this.home[i] && !n) this.home[i] = 0; if (n >= 3 + Math.round(sk * 3) || (n && this.left < 7) || (n > 1 && Math.random() < 0.004)) this.home[i] = 1;
    let to = this.home[i] ? { x: this.mx, y: this.my } : null;
    if (!to || Math.random() < 0.05 + sk * 0.25) { const e = this.nearest(i, this.d, (u) => u.own >= 0 && u.own !== i && this.safe[u.own] < this.t); if (e && e.d < 60 + sk * 230) { to = e.o; if (e.d < 120 && Math.random() < sk * 0.1) this.doDash(i); } }
    if (!to) to = this.nearest(i, this.d, (u) => u.own < 0 && Math.random() < 0.85)?.o || { x: this.mx, y: this.my }; this.go(i, to.x, to.y, 0.5 + sk * 0.5);
  }
  update(dt) {
    this.b.forEach((b, i) => { b.boost = 1 - Math.min(0.24, this.tail[i].length * 0.02); }); this.physics(dt); this.walls(); // lång svans gör en lite långsammare
    const { b: bs, tail } = this;
    bs.forEach((b, i) => {
      let px = b.x, py = b.y, gap = b.r + 22; for (const u of tail[i]) { const dx = u.x - px, dy = u.y - py, l = Math.hypot(dx, dy) || 1; if (l > gap) { u.x = px + dx / l * gap; u.y = py + dy / l * gap; } px = u.x; py = u.y; gap = GAP; }
      if (tail[i].length && Math.hypot(b.x - this.mx, b.y - this.my) < this.pond) { const k = tail[i].length; this.got[i] += k; this.last[i] = this.t; this.ev('hem', { x: R(b.x), y: R(b.y), i, v: k }); for (const u of tail[i]) this.lay(u); tail[i] = []; }
    });
    for (const u of this.d) {
      if (u.wait > this.t) continue; let best = -1, bd = 1e9; bs.forEach((b, i) => { if (i === u.own || b.stun > 0) return; const l = Math.hypot(b.x - u.x, b.y - u.y); if (l < b.r + UNGE - 6 && l < bd) { bd = l; best = i; } }); if (best < 0 || tail[best].length >= MAX) continue;
      if (u.own < 0) { u.own = best; tail[best].push(u); this.ev('pip', { x: R(u.x), y: R(u.y), i: best }); continue; }
      const from = u.own; if (this.safe[from] > this.t) continue; const k = tail[from].indexOf(u), part = tail[from].splice(k), room = MAX - tail[best].length; // den träffade ungen och alla bakom den byter ledare
      part.forEach((q, m) => { if (m < room) { q.own = best; tail[best].push(q); } else q.own = -1; }); this.safe[from] = this.t + 1; this.safe[best] = this.t + 1; this.ev('sno', { x: R(u.x), y: R(u.y), i: best, j: from, v: Math.min(room, part.length) });
    }
  }
  finish() { this.got.forEach((v, i) => { this.scores[i] = v; this.tie[i] = -this.last[i]; this.notes[i] = `${v} ankungar`; }); }
  snap() { return { p: this.bodies((b, i) => [this.got[i], this.tail[i].length]), d: this.d.map((u) => [R(u.x), R(u.y), u.own]) }; }
}
