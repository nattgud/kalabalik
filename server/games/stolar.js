// Hela havet stormar: spring runt medan musiken spelar. När den tystnar dyker stolarna upp, men de räcker inte till alla.
import { Arena, Survival, R, rnd } from './base.js';
const SEAT = 34, GRAB = 9; // stolens radie, och hur länge man har på sig att hitta en stol
export default class Stolar extends Survival(Arena) {
  static meta = { id: 'stolar', name: 'Hela havet stormar', rule: 'Spring runt! När musiken tystnar dyker stolarna upp. Hinner du inte sätta dig åker du ut!', cat: 'arena', pad: 'stick', min: 2, near: true, rot: 'bredd', level: 1 };
  constructor(s) { super(s); this.limit = 150; this.arena(); this.speed = 350; this.dashV = 620; this.dashCd = 1.6; this.wait = s.map(() => 0); this.dir = s.map(() => (Math.random() < 0.5 ? 1 : -1)); this.restart(); }
  restart() { this.revive(); this.fill(); this.dance(); this.padAll({ type: 'stick', btn: 'Rusa', icon: 'dash' }); }
  dance() { this.st = 'dans'; this.ch = []; this.b.forEach((b) => { b.sit = 0; b.boost = 1; }); this.until = this.t + rnd(2.8, 6); }
  // Musiken tystnar: en stol för lite, fler när många är med så att spelet inte drar ut på tiden
  stop() {
    const live = this.b.filter((b) => b.on), n = live.length - Math.max(1, Math.round(live.length / 4)), [x0, y0, x1, y1] = this.box; this.st = 'sitt'; this.until = this.t + GRAB;
    for (let k = 0, near = 190, gap = 150; this.ch.length < n && k < 6000; k++) {
      if (k % 150 === 149) { near *= 0.8; gap = Math.max(SEAT * 2 + 8, gap * 0.9); } // trångt: tillåt stolar närmare varandra och spelarna
      const x = rnd(x0 + 70, x1 - 70), y = rnd(y0 + 80, y1 - 70); if (this.ch.some((c) => Math.hypot(c.x - x, c.y - y) < gap) || live.some((b) => Math.hypot(b.x - x, b.y - y) < near)) continue; this.ch.push({ x: R(x), y: R(y), i: -1 });
    }
    this.b.forEach((b, i) => { const sk = this.seats[i].skill; this.wait[i] = this.t + 0.28 + rnd(0.1, 0.75) * (1.15 - sk); }); this.ev('tyst');
  }
  btn(i, d) { if (d && !this.b[i].sit) this.doDash(i); }
  get daze() { return true; }
  bot(i, sk) {
    const b = this.b[i]; if (!b.on || b.sit) return;
    if (this.st !== 'sitt' || this.t < this.wait[i]) { // springer runt mitten i en ring, som man gör
      if (Math.random() < 0.02) this.dir[i] *= -1; const a = Math.atan2((b.y - this.my) * 1.7, b.x - this.mx) + this.dir[i] * 0.5, q = 0.42 + (i % 5) * 0.09; this.go(i, this.mx + Math.cos(a) * this.W * 0.5 * q, this.my + Math.sin(a) * this.H * 0.46 * q, 0.65 + sk * 0.3); return;
    }
    const c = this.nearest(i, this.ch, (o) => o.i < 0 && Math.random() < 0.8 + sk * 0.2); if (!c) return; this.go(i, c.o.x, c.o.y, 0.7 + sk * 0.3); if (c.d > 150 && Math.random() < sk * 0.12) this.doDash(i);
  }
  update(dt) {
    this.physics(dt); this.walls(); this.b.forEach((b) => { if (b.sit) { b.x = b.sx; b.y = b.sy; b.vx = b.vy = 0; b.a = 90; } });
    if (!this.pause && this.st === 'dans' && this.t >= this.until) this.stop();
    if (!this.pause && this.st === 'sitt') {
      for (const c of this.ch) { // den som är närmast stolen får den
        if (c.i >= 0) continue; let best = -1, bd = SEAT + this.r * 0.55; this.b.forEach((b, i) => { const d = Math.hypot(b.x - c.x, b.y - c.y); if (b.on && !b.sit && b.stun <= 0 && d < bd) { bd = d; best = i; } });
        if (best >= 0) { const b = this.b[best]; c.i = best; Object.assign(b, { sit: 1, sx: c.x, sy: c.y, x: c.x, y: c.y, vx: 0, vy: 0, dash: 0, boost: 0 }); this.ev('sitt', { x: c.x, y: c.y, i: best }); }
      }
      const full = this.ch.every((c) => c.i >= 0);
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
  snap() { return { p: this.bodies(), r: this.round, st: this.st === 'dans' ? 0 : this.st === 'sitt' ? 1 : 2, ch: this.ch.map((c) => [c.x, c.y, c.i]) }; }
}
