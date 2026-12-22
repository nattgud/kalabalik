// Strömavbrott: hitta ut ur en mörk labyrint. Ett spöke jagar den som har ficklampan tänd. Tre omgångar, ny labyrint varje gång.
import { Arena, R, rnd, pick, shuffle, sec } from './base.js';
const S = 100, X0 = 50, Y0 = 88, COLS = 15, ROWS = 8, T = 8, ROUNDS = 3, TIME = 60, HINT = 28;
const ROOM = [6, 3, 8, 4]; // startrummet i mitten: x, y till x, y
const at = (x, y) => y * COLS + x, mid = (k) => [X0 + (k % COLS + 0.5) * S, Y0 + (Math.floor(k / COLS) + 0.5) * S];
export default class Stromavbrott extends Arena {
  static meta = { id: 'stromavbrott', name: 'Strömavbrott', rule: 'Kom ihåg vägen och hitta ut i mörkret! Spöket ser bara ljus. Håll inne knappen för att släcka lampan.', cat: 'bana', pad: 'stick', min: 2, near: true, rot: 'bredd', level: 2, count: 5.4 };
  constructor(s) {
    super(s); this.limit = 240; this.speed = 235; this.solo = true; this.r = 25; this.botRate = [0.05, 0.1]; this.round = 0; this.lamp = s.map(() => 1); this.inv = s.map(() => 0); this.time = s.map(() => 0); this.outs = s.map(() => 0); this.best = s.map(() => 99); this.done = s.map(() => 0); this.pts = s.map(() => 0); this.brain = s.map(() => ({})); this.next();
  }
  next() {
    this.round++; this.build(); this.revive(); this.fin = 0; this.done.fill(0); this.lamp.fill(1); this.inv.fill(0); this.from = this.t; this.until = this.t + TIME; this.pause = 0; this.bolt = this.t + rnd(6, 9); this.brain = this.brain.map(() => ({}));
    this.b.forEach((b, i) => { this.home(i); b.a = R(rnd(0, 360)); }); const far = shuffle([0, COLS - 1, at(0, ROWS - 1), at(COLS - 1, ROWS - 1)]).filter((k) => k !== this.exit);
    this.g = Array.from({ length: this.n <= 8 ? 1 : this.n <= 18 ? 2 : 3 }, (_, k) => { const [x, y] = mid(far[k]); return { x, y, rest: this.t + 2.5, tx: x, ty: y, on: -1 }; });
    this.padAll({ type: 'stick', btn: 'Släck', icon: 'lamp' }); if (this.round > 1) { this.hold = 5; this.ev('maze', { m: this.maze() }); this.ev('round', { r: this.round }); }
  }
  home(i) { const b = this.b[i], [ax, ay, bx, by] = ROOM; b.x = X0 + rnd(ax + 0.4, bx + 0.6) * S; b.y = Y0 + rnd(ay + 0.4, by + 0.6) * S; b.vx = b.vy = 0; }
  // Väggar: varje ruta har 1 = vägg till höger, 2 = vägg nedanför
  build() {
    const w = (this.w = Array(COLS * ROWS).fill(3)), seen = new Set([at(7, 3)]), st = [at(7, 3)];
    while (st.length) { const k = st[st.length - 1], o = this.around(k).filter((q) => !seen.has(q)); if (!o.length) { st.pop(); continue; } const q = pick(o); this.cut(k, q); seen.add(q); st.push(q); }
    for (let y = ROOM[1]; y <= ROOM[3]; y++) for (let x = ROOM[0]; x <= ROOM[2]; x++) { if (x < ROOM[2]) this.cut(at(x, y), at(x + 1, y)); if (y < ROOM[3]) this.cut(at(x, y), at(x, y + 1)); }
    // Få återvändsgränder: då går det att springa ifrån spöket
    for (const k of shuffle([...w.keys()])) if (this.around(k).filter((q) => this.free(k, q)).length === 1 && Math.random() < 0.7) this.cut(k, pick(this.around(k).filter((q) => !this.free(k, q))));
    const d = this.flood(at(7, 3)), edge = [...w.keys()].filter((k) => k % COLS === 0 || k % COLS === COLS - 1), max = Math.max(...edge.map((k) => d[k])); this.exit = pick(edge.filter((k) => d[k] >= Math.max(max - 5, max * 0.7))); this.dist = this.flood(this.exit);
  }
  around(k) { const x = k % COLS, y = Math.floor(k / COLS), o = []; if (x) o.push(k - 1); if (x < COLS - 1) o.push(k + 1); if (y) o.push(k - COLS); if (y < ROWS - 1) o.push(k + COLS); return o; }
  cut(a, b) { const k = Math.min(a, b); this.w[k] &= Math.abs(a - b) === 1 ? ~1 : ~2; }
  free(a, b) { return !(this.w[Math.min(a, b)] & (Math.abs(a - b) === 1 ? 1 : 2)); }
  flood(from) { const d = Array(COLS * ROWS).fill(-1), q = [from]; d[from] = 0; for (const k of q) for (const o of this.around(k)) if (d[o] < 0 && this.free(k, o)) { d[o] = d[k] + 1; q.push(o); } return d; }
  cell(b) { return at(Math.max(0, Math.min(COLS - 1, Math.floor((b.x - X0) / S))), Math.max(0, Math.min(ROWS - 1, Math.floor((b.y - Y0) / S)))); }
  maze() { return { w: this.w.join(''), x0: X0, y0: Y0, s: S, cols: COLS, rows: ROWS, t: T, exit: mid(this.exit), r: this.round }; }
  init() { return { m: this.maze() }; }
  selfRules() { return { ...super.selfRules(), maze: 1 }; }
  // Håll figuren utanför väggarna. Samma regler finns i public/js/own.js.
  push(b) {
    const r = this.r, cx = Math.floor((b.x - X0) / S), cy = Math.floor((b.y - Y0) / S);
    for (let y = cy - 1; y <= cy + 1; y++) for (let x = cx - 1; x <= cx + 1; x++) for (const k of [1, 2]) {
      if (x < -1 || y < -1 || x >= COLS || y >= ROWS || !(x < 0 ? k === 1 && y >= 0 : y < 0 ? k === 2 : this.w[at(x, y)] & k)) continue;
      const X = X0 + (x + 1) * S, Y = Y0 + (y + 1) * S, px = Math.max(k === 1 ? X - T : X - S - T, Math.min(X + T, b.x)), py = Math.max(k === 1 ? Y - S - T : Y - T, Math.min(Y + T, b.y)), dx = b.x - px, dy = b.y - py, d = Math.hypot(dx, dy); if (d >= r || d < 0.01) continue;
      b.x = px + dx / d * r; b.y = py + dy / d * r; const v = (b.vx * dx + b.vy * dy) / d; if (v < 0) { b.vx -= v * dx / d; b.vy -= v * dy / d; }
    }
  }
  btn(i, d) { this.lamp[i] = d ? 0 : 1; }
  // Boten minns vägen ungefär: ju sämre, desto oftare fel håll. Släcker när spöket är nära, om den hinner märka det.
  bot(i, sk) {
    const b = this.b[i], m = this.brain[i]; if (!b.on || b.stun > 0) return; const k = this.cell(b), near = Math.min(...this.g.map((g) => Math.hypot(g.x - b.x, g.y - b.y)));
    if (near < 240 && !m.seen) { m.seen = this.t + rnd(0.1, 1.5 - sk); } else if (near > 330) m.seen = 0;
    const dark = m.seen && this.t > m.seen; this.lamp[i] = dark ? 0 : 1; if (this.t < (m.wait || 0)) return this.move(i, 0, 0);
    if (m.to === undefined || k === m.to || !this.free(k, m.to) || this.t > m.late) {
      const o = this.around(k).filter((q) => this.free(k, q)), fwd = o.filter((q) => q !== m.was), good = o.reduce((p, q) => (this.dist[q] < this.dist[p] ? q : p)); if (k === this.exit) { m.to = k; } else m.to = Math.random() < 0.5 + sk * 0.35 - (dark ? 0.15 : 0) ? good : pick(fwd.length ? fwd : o);
      m.was = k; m.late = this.t + 2; if (o.length > 2 && Math.random() < 0.6 - sk * 0.6) m.wait = this.t + rnd(0.2, 0.9); // tvekar i korsningen
    }
    const [x, y] = mid(m.to); this.go(i, x, y, dark ? 0.6 : 0.88);
  }
  haunt(g, dt) {
    if (this.t < g.rest) return; const lit = this.b.map((b, i) => ({ b, i })).filter(({ b, i }) => b.on && this.lamp[i] && this.inv[i] <= 0 && b.stun <= 0).map((o) => ({ ...o, d: Math.hypot(o.b.x - g.x, o.b.y - g.y) })).filter((o) => o.d < 430).sort((p, q) => p.d - q.d)[0];
    g.on = lit ? lit.i : -1; if (lit) { g.tx = lit.b.x; g.ty = lit.b.y; } else if (Math.hypot(g.tx - g.x, g.ty - g.y) < 20) [g.tx, g.ty] = mid(Math.floor(rnd(0, COLS * ROWS)));
    const dx = g.tx - g.x, dy = g.ty - g.y, d = Math.hypot(dx, dy) || 1, v = (lit ? 140 : 95) + Math.min(35, (this.t - this.from) * 0.8); g.x += dx / d * Math.min(d, v * dt); g.y += dy / d * Math.min(d, v * dt);
    if (lit && lit.d < 48) { const { b, i } = lit; this.ev('bu', { x: R(b.x), y: R(b.y), i }); this.home(i); b.stun = 1.3; this.inv[i] = 4; this.brain[i] = {}; g.rest = this.t + 1.6; g.on = -1; [g.tx, g.ty] = mid(pick([0, COLS - 1, at(0, ROWS - 1), at(COLS - 1, ROWS - 1)])); }
  }
  get left() { return Math.max(0, this.pause ? 0 : this.until - this.t); }
  update(dt) {
    if (this.pause) { if (this.t > this.pause) { if (this.round >= ROUNDS) this.end(); else this.next(); } return; }
    this.physics(dt); this.g.forEach((g) => this.haunt(g, dt)); if (this.t > this.bolt) { this.bolt = this.t + rnd(7, 11); this.ev('blixt'); }
    if (!this.hinted && this.t - this.from > HINT) { this.hinted = this.round; this.ev('say', { t: 'Nödutgången lyser!' }); }
    this.b.forEach((b, i) => {
      this.inv[i] -= dt; if (!b.on) return; this.push(b); const [x, y] = mid(this.exit); if (Math.hypot(b.x - x, b.y - y) > 40) return;
      const t = this.t - this.from; b.on = false; this.done[i] = ++this.fin; this.outs[i]++; this.time[i] += t; this.best[i] = Math.min(this.best[i], t); this.pts[i] += this.n + 1 - this.fin; this.ev('ute', { x: R(x), y: R(y), i }); this.pad(i, { type: 'msg', tone: 'good', big: `${this.fin}:a ut!`, text: 'Skönt med dagsljus.' }); if (this.fin === 1) this.until = Math.min(this.until, this.t + 15);
    });
    if (this.fin < this.n && this.t < this.until) return;
    this.b.forEach((b, i) => { if (b.on) this.time[i] += TIME + this.dist[this.cell(b)]; }); this.hinted = 0; this.pause = this.t + 1.8;
  }
  finish() { this.b.forEach((_, i) => { this.scores[i] = this.pts[i]; this.tie[i] = -this.time[i]; this.notes[i] = this.outs[i] ? `Ute ${this.outs[i]} av ${ROUNDS} · snabbast ${sec(this.best[i])}` : 'Hittade aldrig ut'; }); }
  snap() { return { p: this.bodies((_, i) => [this.lamp[i]]), q: this.g.map((g) => [R(g.x), R(g.y), g.on]), h: this.hinted ? 1 : 0, r: this.round }; }
}
