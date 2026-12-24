// Kulan: luta mobilen och rulla sin kula genom banan. Den som trillar ner i ett hål får börja om en bit bakåt. Först i mål vinner.
import { Arena, R, rnd, pick, gauss, sec, ord, clamp, grow } from './base.js';
const ROWS = 3, WALL = 16, GAP = 190, HOLE = 46, FALL = 0.82, STEP = 250; // hålens radie, hur långt in i hålet kulans mitt måste vara, och avståndet mellan hindren
export default class Kulan extends Arena {
  static meta = { id: 'kulan', name: 'Kulan', rule: 'Luta mobilen och rulla din kula i mål. Akta hålen! Först fram vinner.', cat: 'bana', pad: 'luta', min: 2, near: true, rot: 'bredd', level: 2, aktiv: true };
  constructor(s) {
    super(s); this.arena(grow(this.n, 1.4)); this.limit = R(100 * this.k); this.botRate = [0.08, 0.14]; this.solo = true; this.bounce = 0; this.grip = 2.2; this.speed = 400; this.r = this.n <= 8 ? 34 : 31; this.b.forEach((b) => { b.r = this.r; });
    const [x0, y0, x1, y1] = this.box; this.len = x1 - x0; this.h = (y1 - y0) / ROWS; this.build(); this.fin = 0; this.done = s.map(() => 0); this.falls = s.map(() => 0); this.cp = s.map(() => 0); this.wp = s.map(() => ({ k: -1 }));
    const [sx] = this.cps[0]; this.b.forEach((b, i) => { b.x = sx; b.y = y0 + this.r + 14 + (this.h - 2 * this.r - 36) * (this.n > 1 ? i / (this.n - 1) : 0.5); }); // alla på samma startlinje
    this.tilt(0);
  }
  // Banan: tre våningar i en orm. s = sträckan längs våningen, u = 0–1 från övre till nedre väggen.
  at(f, s, u) { const [x0, y0, x1] = this.box; return [R(f % 2 ? x1 - s : x0 + s), R(y0 + f * this.h + (f ? WALL / 2 : 0) + u * this.room(f))]; }
  room(f) { return this.h - (f && f < ROWS - 1 ? WALL : WALL / 2); }
  build() {
    const [x0, y0, x1] = this.box; this.vagg = []; this.hal = []; this.way = []; this.cps = [[x0 + 80, R(y0 + this.h / 2), 0]];
    for (let f = 1; f < ROWS; f++) { const y = R(y0 + f * this.h - WALL / 2); this.vagg.push(f % 2 ? [x0, y, x1 - GAP, y + WALL] : [x0 + GAP, y, x1, y + WALL]); }
    let side = pick([0, 1]), last = '';
    for (let f = 0; f < ROWS; f++) {
      const n = Math.floor((this.len - 480) / STEP) + 1, gap = (this.len - 480) / Math.max(1, n - 1), rm = this.room(f), kinds = f ? ['hål', 'par', 'port', 'krok'] : ['hål', 'par', 'port'];
      for (let j = 0; j < n; j++) {
        const s = 270 + gap * j, k = pick(kinds.filter((q) => q !== last)); last = k; side = Math.random() < 0.75 ? 1 - side : side; const u = (d) => (side ? 1 - d / rm : d / rm); // d = avståndet från den sida där man kommer fram
        this.cps.push([...this.at(f, s - 100, u(rm - 70 > 150 ? 125 : rm / 2)), f * this.len + s - 100]);
        const hole = (S, d) => this.hal.push(this.at(f, S, u(d))), wall = (S, d) => { const [X, a] = this.at(f, S, u(d)), [, b] = this.at(f, S, side ? 0 : 1); this.vagg.push([X - 8, Math.min(a, b), X + 8, Math.max(a, b)]); }, go = (S, d) => this.way.push([...this.at(f, S, u(d)), f * this.len + S]);
        if (k === 'hål') { hole(s, rm - 80); go(s, (rm - 80 - HOLE * FALL + this.r) / 2); } // fritt på ena sidan
        if (k === 'par') { hole(s, 32); hole(s, rm - 32); go(s, rm / 2); }
        if (k === 'port') { wall(s, 128); go(s, 64); }
        if (k === 'krok') { wall(s - 20, 128); hole(s + 118, 62); go(s - 20, 64); go(s + 34, 118); go(s + 118, rm - 62); } // genom öppningen och genast åt andra hållet
      }
      if (f < ROWS - 1) { this.way.push([...this.at(f, this.len - GAP / 2, 0.6), f * this.len + this.len - GAP / 2]); this.way.push([...this.at(f + 1, GAP / 2, 0.4), (f + 1) * this.len + GAP / 2]); } else this.way.push([...this.at(f, this.len - 40, 0.5), (f + 1) * this.len]);
    }
    const f = ROWS - 1; this.goal = [this.at(f, this.len - 90, 0)[0], R(y0 + f * this.h)];
  }
  init() { return { hal: this.hal, vagg: this.vagg, box: this.box, goal: this.goal, hr: HOLE }; }
  selfRules() { return { ...super.selfRules(), solo: 1, rects: 1 }; }
  selfAt(i) { return this.done[i] ? null : super.selfAt(i); }
  get daze() { return true; }
  prog(b) { const [x0, y0, x1] = this.box, f = clamp(Math.floor((b.y - y0) / this.h), 0, ROWS - 1); return f * this.len + (f % 2 ? x1 - b.x : b.x - x0); }
  // Boten siktar på nästa öppning, mer eller mindre rätt, och bromsar mer eller mindre i tid
  bot(i, sk) {
    const b = this.b[i], w = this.wp[i]; if (this.done[i] || b.stun > 0) return; const p = this.prog(b), k = this.way.findIndex((q) => q[2] > p + 6); if (k < 0) return this.move(i, 0, 0);
    if (w.k !== k || this.t > w.late) { w.k = k; w.late = this.t + 3.5; w.ex = gauss() * 34 * (1.15 - sk); w.ey = gauss() * 34 * (1.15 - sk); w.v = (185 + 130 * sk) * rnd(0.8, 1.15); }
    const q = this.way[k], dx = q[0] + w.ex * 0.4 - b.x, dy = q[1] + w.ey - b.y, d = Math.hypot(dx, dy) || 1, v = Math.min(w.v, 60 + d * 1.5), gx = dx / d * v, gy = dy / d * v; this.move(i, (gx + (gx - b.vx) * 0.9) / this.speed, (gy + (gy - b.vy) * 0.9) / this.speed);
  }
  push(b) { // väggarna. Samma regler finns i public/js/own.js
    for (const [x0, y0, x1, y1] of this.vagg) { const px = clamp(b.x, x0, x1), py = clamp(b.y, y0, y1), dx = b.x - px, dy = b.y - py, d = Math.hypot(dx, dy); if (d >= b.r || d < 0.01) continue; b.x = px + dx / d * b.r; b.y = py + dy / d * b.r; const v = (b.vx * dx + b.vy * dy) / d; if (v < 0) { b.vx -= v * dx / d; b.vy -= v * dy / d; } }
  }
  update(dt) {
    if (!this.zeroed) this.tilt(1); this.physics(dt); this.walls();
    this.b.forEach((b, i) => {
      if (this.done[i]) { b.vx = b.vy = 0; return; } this.push(b); const p = this.prog(b); if (b.stun > 0) return;
      while (this.cp[i] < this.cps.length - 1 && p >= this.cps[this.cp[i] + 1][2] && p - this.cps[this.cp[i] + 1][2] < this.len) this.cp[i]++;
      const h = this.hal.find(([x, y]) => (x - b.x) ** 2 + (y - b.y) ** 2 < (HOLE * FALL) ** 2);
      if (h) { this.ev('hål', { x: h[0], y: h[1], i }); this.falls[i]++; const [x, y] = this.cps[this.cp[i]]; Object.assign(b, { x, y, vx: 0, vy: 0, stun: 1 }); this.wp[i].k = -1; return; }
      if (p >= ROWS * this.len - 90) { // i mål. Hur långt över linjen avgör vid samma steg
        this.done[i] = ++this.fin; this.tie[i] = p; this.scores[i] = 1e6 - this.t; this.notes[i] = `${sec(this.t)}${this.falls[i] ? ` · ${this.falls[i]} hål` : ' · inga hål!'}`; this.ev('goal', { x: R(b.x), y: R(b.y), i }); this.pad(i, { type: 'msg', tone: 'good', big: `${ord(this.fin)} i mål!`, text: 'Stadig hand!' });
        if (this.fin === 1) this.limit = Math.min(this.limit, this.t + 25); if (this.fin === this.n) this.end();
      }
    });
  }
  finish() { this.b.forEach((b, i) => { if (!this.done[i]) { this.scores[i] = this.prog(b); this.notes[i] = `${R(clamp(this.prog(b) / (ROWS * this.len), 0, 1) * 100)} % av banan`; } }); }
  snap() { return { p: this.b.map((b, i) => { const q = this.body(i); if (this.done[i]) q[3] = 4; return q; }) }; }
}
