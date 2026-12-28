// Strömavbrott: hitta ut ur en mörk labyrint. Ett spöke jagar den som har ficklampan tänd. Tre omgångar, ny labyrint varje gång.
import { Arena, R, rnd, pick, shuffle, sec, ord, grow } from './base.js';
const S = 150, X0 = 50, T = 8, ROUNDS = 3;
export default class Stromavbrott extends Arena {
  static meta = { id: 'stromavbrott', name: 'Strömavbrott', rule: 'Kom ihåg vägen och hitta ut i mörkret! Spöket ser bara ljus. Knappen släcker och tänder lampan.', cat: 'bana', pad: 'stick', min: 2, near: true, rot: 'bredd', level: 2, count: 5.4 };
  constructor(s) {
    super(s); const g = grow(this.n, 1.5); this.cols = R(10 * g); this.rows = R(5 * g); this.W = 100 + this.cols * S; this.y0 = R(88 * this.W / 1600); this.H = this.y0 + this.rows * S + 12; // fler spelare: större labyrint, större startrum och mer tid
    const rw = this.n > 8 ? 3 : 2, rh = this.n > 16 ? 3 : 2, ax = Math.floor((this.cols - rw) / 2), ay = Math.floor((this.rows - rh) / 2); this.room = [ax, ay, ax + rw - 1, ay + rh - 1]; this.mid0 = this.at(ax + 1, ay + 1); this.time0 = R(60 * g); this.hint = R(18 * g); // sedan lyser utgången
    this.limit = R(260 * g); this.speed = 235; this.solo = true; this.r = 25; this.botRate = [0.05, 0.1]; this.round = 0; this.lamp = s.map(() => 1); this.inv = s.map(() => 0); this.trasig = s.map(() => 0); /* lampan har slocknat och går inte att tända förrän då (sabotage) */ this.time = s.map(() => 0); this.outs = s.map(() => 0); this.best = s.map(() => 99); this.done = s.map(() => 0); this.pts = s.map(() => 0); this.brain = s.map(() => ({})); this.next();
  }
  at(x, y) { return y * this.cols + x; }
  mid(k) { return [X0 + (k % this.cols + 0.5) * S, this.y0 + (Math.floor(k / this.cols) + 0.5) * S]; }
  next() {
    this.round++; this.build(); this.revive(); this.fin = 0; this.done.fill(0); this.lamp.fill(1); this.trasig.fill(0); this.inv.fill(0); this.from = this.t; this.until = this.t + this.time0; this.pause = 0; this.bolt = this.t + rnd(6, 9); this.brain = this.brain.map(() => ({}));
    this.b.forEach((b, i) => { this.home(i); b.a = R(rnd(0, 360)); }); const far = shuffle([0, this.cols - 1, this.at(0, this.rows - 1), this.at(this.cols - 1, this.rows - 1)]).filter((k) => k !== this.exit);
    const [x, y] = this.mid(far[0]); this.g = [{ x, y, rest: this.t + 5, tx: x, ty: y, on: -1 }]; // alltid bara ett spöke
    this.b.forEach((_, i) => this.knob(i)); if (this.round > 1) { this.hold = 5; this.ev('maze', { m: this.maze() }); this.ev('round', { r: this.round }); }
  }
  home(i) { const b = this.b[i], [ax, ay, bx, by] = this.room; b.x = X0 + rnd(ax + 0.4, bx + 0.6) * S; b.y = this.y0 + rnd(ay + 0.4, by + 0.6) * S; b.vx = b.vy = 0; }
  // Väggar: varje ruta har 1 = vägg till höger, 2 = vägg nedanför
  build() {
    const w = (this.w = Array(this.cols * this.rows).fill(3)), seen = new Set([this.mid0]), st = [this.mid0];
    while (st.length) { const k = st[st.length - 1], o = this.around(k).filter((q) => !seen.has(q)); if (!o.length) { st.pop(); continue; } const q = pick(o); this.cut(k, q); seen.add(q); st.push(q); }
    for (let y = this.room[1]; y <= this.room[3]; y++) for (let x = this.room[0]; x <= this.room[2]; x++) { if (x < this.room[2]) this.cut(this.at(x, y), this.at(x + 1, y)); if (y < this.room[3]) this.cut(this.at(x, y), this.at(x, y + 1)); }
    // Inga återvändsgränder och några extra genvägar: det finns nästan alltid flera vägar ut, och det går att springa ifrån spöket
    for (const k of shuffle([...w.keys()])) if (this.around(k).filter((q) => this.free(k, q)).length === 1) this.cut(k, pick(this.around(k).filter((q) => !this.free(k, q))));
    for (const k of w.keys()) for (const q of [k + 1, k + this.cols]) if (this.around(k).includes(q) && !this.free(k, q) && Math.random() < 0.12) this.cut(k, q);
    const d = this.flood(this.mid0), edge = [...w.keys()].filter((k) => k % this.cols === 0 || k % this.cols === this.cols - 1), max = Math.max(...edge.map((k) => d[k])); this.exit = pick(edge.filter((k) => d[k] >= Math.max(max - 5, max * 0.7))); this.dist = this.flood(this.exit);
  }
  around(k) { const x = k % this.cols, y = Math.floor(k / this.cols), o = []; if (x) o.push(k - 1); if (x < this.cols - 1) o.push(k + 1); if (y) o.push(k - this.cols); if (y < this.rows - 1) o.push(k + this.cols); return o; }
  cut(a, b) { const k = Math.min(a, b); this.w[k] &= Math.abs(a - b) === 1 ? ~1 : ~2; }
  free(a, b) { return !(this.w[Math.min(a, b)] & (Math.abs(a - b) === 1 ? 1 : 2)); }
  flood(from) { const d = Array(this.cols * this.rows).fill(-1), q = [from]; d[from] = 0; for (const k of q) for (const o of this.around(k)) if (d[o] < 0 && this.free(k, o)) { d[o] = d[k] + 1; q.push(o); } return d; }
  cell(b) { return this.at(Math.max(0, Math.min(this.cols - 1, Math.floor((b.x - X0) / S))), Math.max(0, Math.min(this.rows - 1, Math.floor((b.y - this.y0) / S)))); }
  maze() { return { w: this.w.join(''), x0: X0, y0: this.y0, s: S, cols: this.cols, rows: this.rows, t: T, exit: this.mid(this.exit), r: this.round }; }
  init() { return { m: this.maze() }; }
  selfRules() { return { ...super.selfRules(), maze: 1 }; }
  selfAt(i) { const s = super.selfAt(i); return s && [...s, this.lamp[i]]; }
  // Håll figuren utanför väggarna. Samma regler finns i public/js/own.js.
  push(b) {
    const r = this.r, cx = Math.floor((b.x - X0) / S), cy = Math.floor((b.y - this.y0) / S);
    for (let y = cy - 1; y <= cy + 1; y++) for (let x = cx - 1; x <= cx + 1; x++) for (const k of [1, 2]) {
      if (x < -1 || y < -1 || x >= this.cols || y >= this.rows || !(x < 0 ? k === 1 && y >= 0 : y < 0 ? k === 2 : this.w[this.at(x, y)] & k)) continue;
      const X = X0 + (x + 1) * S, Y = this.y0 + (y + 1) * S, px = Math.max(k === 1 ? X - T : X - S - T, Math.min(X + T, b.x)), py = Math.max(k === 1 ? Y - S - T : Y - T, Math.min(Y + T, b.y)), dx = b.x - px, dy = b.y - py, d = Math.hypot(dx, dy); if (d >= r || d < 0.01) continue;
      b.x = px + dx / d * r; b.y = py + dy / d * r; const v = (b.vx * dx + b.vy * dy) / d; if (v < 0) { b.vx -= v * dx / d; b.vy -= v * dy / d; }
    }
  }
  knob(i) { const l = this.lamp[i]; this.pad(i, { type: 'stick', btn: l ? 'Släck' : 'Tänd', icon: l ? 'lamp' : 'ljus', hot: l ? 0 : 1, quiet: 1, key: 'lamp' }); }
  btn(i, d) { if (d && this.b[i].on && this.trasig[i] <= this.t) { this.lamp[i] ^= 1; this.knob(i); } } // ett tryck släcker, nästa tänder
  // Boten minns vägen ungefär: ju sämre, desto oftare fel håll. Släcker när spöket är nära, om den hinner märka det.
  bot(i, sk) {
    const b = this.b[i], m = this.brain[i]; if (!b.on || b.stun > 0) return; const k = this.cell(b), near = Math.min(...this.g.map((g) => Math.hypot(g.x - b.x, g.y - b.y)));
    if (near < 240 && !m.seen) { m.seen = this.t + rnd(0.1, 1.5 - sk); } else if (near > 330) m.seen = 0;
    const dark = m.seen && this.t > m.seen; this.lamp[i] = dark || this.trasig[i] > this.t ? 0 : 1; if (this.t < (m.wait || 0)) return this.move(i, 0, 0);
    if (m.to === undefined || k === m.to || !this.free(k, m.to) || this.t > m.late) {
      const o = this.around(k).filter((q) => this.free(k, q)), fwd = o.filter((q) => q !== m.was), good = o.reduce((p, q) => (this.dist[q] < this.dist[p] ? q : p)); if (k === this.exit) { m.to = k; } else m.to = Math.random() < 0.22 + sk * 0.4 - (dark ? 0.1 : 0) ? good : pick(fwd.length ? fwd : o);
      m.was = k; m.late = this.t + 3; if (o.length > 2 && Math.random() < 0.6 - sk * 0.6) m.wait = this.t + rnd(0.2, 0.9); // tvekar i korsningen
    }
    const [x, y] = this.mid(m.to); this.go(i, x, y, dark ? 0.55 : 0.68 + sk * 0.2);
  }
  haunt(g, dt) {
    if (this.t < g.rest) return; const lit = this.b.map((b, i) => ({ b, i })).filter(({ b, i }) => b.on && this.lamp[i] && this.inv[i] <= 0 && b.stun <= 0).map((o) => ({ ...o, d: Math.hypot(o.b.x - g.x, o.b.y - g.y) })).filter((o) => o.d < 430).sort((p, q) => p.d - q.d)[0];
    g.on = lit ? lit.i : -1; if (lit) { g.tx = lit.b.x; g.ty = lit.b.y; } else if (Math.hypot(g.tx - g.x, g.ty - g.y) < 20) [g.tx, g.ty] = this.mid(Math.floor(rnd(0, this.cols * this.rows)));
    const dx = g.tx - g.x, dy = g.ty - g.y, d = Math.hypot(dx, dy) || 1, v = (lit ? 140 : 95) + Math.min(35, (this.t - this.from) * 0.8); g.x += dx / d * Math.min(d, v * dt); g.y += dy / d * Math.min(d, v * dt);
    if (lit && lit.d < 48) { const { b, i } = lit; this.ev('bu', { x: R(b.x), y: R(b.y), i }); this.home(i); b.stun = 1.3; this.inv[i] = 4; this.brain[i] = {}; g.rest = this.t + 1.6; g.on = -1; [g.tx, g.ty] = this.mid(pick([0, this.cols - 1, this.at(0, this.rows - 1), this.at(this.cols - 1, this.rows - 1)])); }
  }
  get left() { return Math.max(0, this.pause ? 0 : this.until - this.t); }
  update(dt) {
    if (this.pause) { if (this.t > this.pause) { if (this.round >= ROUNDS) this.end(); else this.next(); } return; }
    this.physics(dt); this.g.forEach((g) => this.haunt(g, dt)); if (this.t > this.bolt) { this.bolt = this.t + rnd(7, 11); this.ev('blixt'); }
    if (!this.hinted && this.t - this.from > this.hint) { this.hinted = this.round; this.ev('say', { t: 'Nödutgången lyser!' }); }
    this.b.forEach((b, i) => {
      this.inv[i] -= dt; if (!b.on) return; this.push(b); const [x, y] = this.mid(this.exit); if (Math.hypot(b.x - x, b.y - y) > 40) return;
      const t = this.t - this.from; b.on = false; this.done[i] = ++this.fin; this.outs[i]++; this.time[i] += t; this.best[i] = Math.min(this.best[i], t); this.pts[i] += this.n + 1 - this.fin; this.ev('ute', { x: R(x), y: R(y), i }); this.pad(i, { type: 'msg', tone: 'good', big: `${ord(this.fin)} ut!`, text: 'Skönt med dagsljus.' }); if (this.fin === 1) this.until = Math.min(this.until, this.t + 30);
    });
    if (this.fin < this.n && this.t < this.until) return;
    this.b.forEach((b, i) => { if (b.on) this.time[i] += this.time0 + this.dist[this.cell(b)]; }); this.hinted = 0; this.pause = this.t + 1.8;
  }
  finish() { this.b.forEach((_, i) => { this.scores[i] = this.pts[i]; this.tie[i] = -this.time[i]; this.notes[i] = this.outs[i] ? `Ute ${this.outs[i]} av ${ROUNDS} · snabbast ${sec(this.best[i])}` : 'Hittade aldrig ut'; }); }
  snap() { return { p: this.bodies((_, i) => [this.lamp[i]]), q: this.g.map((g) => [R(g.x), R(g.y), g.on]), h: this.hinted ? 1 : 0, r: this.round }; }
}
