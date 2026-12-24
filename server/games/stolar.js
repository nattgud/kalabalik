// Hela havet stormar: spring runt medan musiken spelar. När den tystnar dyker stolarna upp, men de räcker inte till alla.
import { Arena, Survival, R, rnd, clamp } from './base.js';
const SEAT = 34, GRAB = 9, FRYS = 0.8, TANK = 0.4, FORSOK = 10; // först räknas stolarna ut (TANK), sedan syns de i FRYS sekunder innan alla får springa. stolens radie, och hur länge man har på sig att hitta en stol
const dist = (a, b) => Math.sqrt((a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2);
export default class Stolar extends Survival(Arena) {
  static meta = { id: 'stolar', name: 'Hela havet stormar', rule: 'Spring runt! När musiken tystnar dyker stolarna upp. Hinner du inte sätta dig åker du ut!', cat: 'arena', pad: 'stick', min: 2, near: true, rot: 'bredd', level: 1 };
  constructor(s) { super(s); this.limit = 150; this.arena(); this.speed = 350; this.dashV = 620; this.dashCd = 1.6; this.wait = s.map(() => 0); this.dir = s.map(() => (Math.random() < 0.5 ? 1 : -1)); this.restart(); }
  restart() { this.revive(); this.fill(); this.dance(); this.padAll({ type: 'stick', btn: 'Rusa', icon: 'dash' }); }
  dance() { this.st = 'dans'; this.go0 = 0; this.sok = null; this.ch = []; this.b.forEach((b) => { b.sit = 0; b.boost = 1; }); this.until = this.t + rnd(2.8, 6); }
  // Musiken tystnar: alla fryser på fläcken medan stolarna räknas ut och dyker upp. Sedan får alla springa i samma ögonblick.
  // En stol för lite, fler när många är med så att spelet inte drar ut på tiden.
  stop() {
    const live = this.b.filter((b) => b.on), n = live.length - Math.max(1, Math.round(live.length / 4)); this.st = 'sitt'; this.go0 = this.t + TANK + FRYS; this.until = this.go0 + GRAB; this.ch = [];
    for (const b of live) Object.assign(b, { vx: 0, vy: 0, boost: 0, dash: 0, stun: 0, cd: TANK + FRYS });
    this.sok = { n, k: 0, best: null, v: 1e9 }; this.b.forEach((b, i) => { const sk = this.seats[i].skill; this.wait[i] = this.go0 + 0.1 + rnd(0.1, 0.8) * (1.15 - sk); }); this.ev('tyst');
  }
  // Ett försök per steg, så att servern aldrig hackar. Det bästa vinner.
  leta() {
    const q = this.sok, live = this.b.filter((b) => b.on), [v, c] = this.place(live, q.n); if (v < q.v) { q.v = v; q.best = c; }
    if (++q.k >= FORSOK) { this.sok = null; this.ch = q.best.map(([x, y]) => ({ x: R(x), y: R(y), i: -1 })); this.ev('stolar'); }
  }
  // Rättvisa stolar: flytta runt dem tills alla har lika långt till sin närmaste stol, och ungefär lika långt till den näst närmaste.
  place(live, n) {
    const [x0, y0, x1, y1] = this.box, X0 = x0 + 70, X1 = x1 - 70, Y0 = y0 + 80, Y1 = y1 - 70, gap = SEAT * 2 + 26, m = live.length, min = SEAT + this.r + 70, P = live.map((p) => [p.x, p.y]), steps = Math.round(5200 / Math.sqrt(m));
    const c = Array.from({ length: n }, () => [rnd(X0, X1), rnd(Y0, Y1)]), D = P.map((p) => c.map((q) => dist(p, q))), near = (i) => { let s = 0; for (let j = 0; j < n; j++) if (j !== i) s += Math.max(0, gap - dist(c[i], c[j])); return s; };
    const fair = () => {
      let a = 0, aa = 0, b = 0, bb = 0, bad = 0, lo = 1e9, hi = 0;
      for (const d of D) { let d1 = 1e9, d2 = 1e9; for (const v of d) { if (v < d1) { d2 = d1; d1 = v; } else if (v < d2) d2 = v; } if (n < 2) d2 = d1; a += d1; aa += d1 * d1; b += d2; bb += d2 * d2; if (d1 < lo) lo = d1; if (d1 > hi) hi = d1; if (d1 < min) bad += min - d1; }
      return hi - lo + Math.sqrt(Math.max(0, aa / m - (a / m) ** 2)) * 2 + Math.sqrt(Math.max(0, bb / m - (b / m) ** 2)) * 0.3 + bad * 4 + a / m * 0.04;
    };
    let v = fair();
    for (let s = 0; s < steps; s++) {
      const i = Math.floor(Math.random() * n), [ox, oy] = c[i], w = 420 * (1 - s / steps) ** 2 + 3, b0 = near(i), old = D.map((d) => d[i]);
      c[i] = Math.random() < 0.06 ? [rnd(X0, X1), rnd(Y0, Y1)] : [clamp(ox + rnd(-w, w), X0, X1), clamp(oy + rnd(-w, w), Y0, Y1)]; P.forEach((p, k) => { D[k][i] = dist(p, c[i]); });
      const u = fair(); if (u + near(i) * 12 <= v + b0 * 12) v = u; else { c[i] = [ox, oy]; old.forEach((d, k) => { D[k][i] = d; }); }
    }
    for (let i = 0; i < n; i++) v += near(i) * 6; return [v, c];
  }
  btn(i, d) { if (d && !this.b[i].sit) this.doDash(i); }
  get daze() { return true; }
  bot(i, sk) {
    const b = this.b[i]; if (!b.on || b.sit) return;
    if (this.st !== 'sitt' || this.t < this.wait[i]) { // springer runt mitten i en ring, som man gör
      if (Math.random() < 0.02) this.dir[i] *= -1; const a = Math.atan2((b.y - this.my) * 1.7, b.x - this.mx) + this.dir[i] * 0.5, q = 0.42 + (i % 5) * 0.09; this.go(i, this.mx + Math.cos(a) * this.W * 0.5 * q, this.my + Math.sin(a) * this.H * 0.46 * q, 0.5 + sk * 0.4); return;
    }
    const c = this.nearest(i, this.ch, (o) => o.i < 0 && Math.random() < 0.6 + sk * 0.35); if (!c) return; this.go(i, c.o.x, c.o.y, 0.55 + sk * 0.45); if (c.d > 150 && Math.random() < sk * 0.12) this.doDash(i);
  }
  update(dt) {
    if (this.sok) this.leta();
    if (this.st === 'sitt' && this.go0 && this.t >= this.go0) { this.go0 = 0; this.b.forEach((b) => { if (b.on) b.boost = 1; }); this.ev('spring'); }
    this.physics(dt); this.walls(); this.b.forEach((b) => { if (b.sit) { b.x = b.sx; b.y = b.sy; b.vx = b.vy = 0; b.a = 90; } });
    if (!this.pause && this.st === 'dans' && this.t >= this.until) this.stop();
    if (!this.pause && this.st === 'sitt') {
      if (!this.go0) for (const c of this.ch) { // den som är närmast stolen får den
        if (c.i >= 0) continue; let best = -1, bd = SEAT + this.r * 0.55; this.b.forEach((b, i) => { const d = Math.hypot(b.x - c.x, b.y - c.y); if (b.on && !b.sit && b.stun <= 0 && d < bd) { bd = d; best = i; } });
        if (best >= 0) { const b = this.b[best]; c.i = best; Object.assign(b, { sit: 1, sx: c.x, sy: c.y, x: c.x, y: c.y, vx: 0, vy: 0, dash: 0, boost: 0 }); this.ev('sitt', { x: c.x, y: c.y, i: best }); }
      }
      const full = !this.go0 && this.ch.every((c) => c.i >= 0);
      if (full || this.t >= this.until) {
        if (!this.b.some((b) => b.sit)) this.dance(); // ingen satte sig alls: en gång till
        else { this.b.forEach((b, i) => { if (b.on && !b.sit) { b.on = false; this.ev('ute', { x: R(b.x), y: R(b.y), i }); this.out(i, 'Ingen stol kvar.'); } }); this.st = 'klar'; this.until = this.t + 1.5; }
      }
    }
    if (this.st === 'klar' && this.t >= this.until && this.aliveCount > 1) this.dance();
    this.checkEnd();
  }
  get left() { return 500; } // ingen klocka på skärmen
  edge(i) { const b = this.b[i], d = Math.min(3000, ...this.ch.map((c) => Math.hypot(c.x - b.x, c.y - b.y))); return 1 - d / 3001; } // närmast en stol
  snap() { return { p: this.bodies(), r: this.round, w: this.go0 ? 1 : 0, st: this.st === 'dans' ? 0 : this.st === 'sitt' ? 1 : 2, ch: this.ch.map((c) => [c.x, c.y, c.i]) }; }
}
