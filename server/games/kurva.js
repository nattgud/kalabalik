// Kurvkampen: lämna ett spår efter dig och krocka inte med något
import { Game, rnd, R, R1, clamp, shuffle, grow } from './base.js';
const C = 4; // rutnätets steg: spåren sparas i rutor
export default class Kurva extends Game {
  static meta = { id: 'kurva', name: 'Kurvkampen', rule: 'Sväng vänster och höger. Kör inte in i väggar eller spår. Sist kvar vinner!', cat: 'fart', pad: 'steer', min: 2, near: true, rot: 'bredd', level: 3 };
  constructor(s) { super(s); this.limit = 200; const k = grow(this.n); this.W = R(1600 * k); this.H = R(900 * k); this.x0 = 20; this.y0 = R(80 * k); this.gw = Math.floor((this.W - 40) / C); this.gh = Math.floor((this.H - this.y0 - 20) / C); this.x1 = this.x0 + this.gw * C; this.y1 = this.y0 + this.gh * C; this.rounds = this.n <= 6 ? 3 : 2; this.round = 0; this.pts = Array(this.n).fill(0); this.botRate = [0.05, 0.09]; this.newRound(); }
  newRound() {
    const { x0: X0, y0: Y0, x1: X1, y1: Y1, gw: GW, gh: GH } = this; this.round++; this.own = new Uint8Array(GW * GH); this.when = new Float32Array(GW * GH); this.path = this.seats.map(() => []); this.wait = 0.4; if (this.round > 1) this.hold = 3; this.start = this.t; this.tick = 0; this.outN = 0;
    const k = shuffle([...Array(this.n).keys()]), cols = Math.ceil(Math.sqrt(this.n * 1.9)), rows = Math.ceil(this.n / cols);
    this.p = k.map((q) => { const x = X0 + ((q % cols) + 0.5) * (X1 - X0) / cols, y = Y0 + (Math.floor(q / cols) + 0.5) * (Y1 - Y0) / rows; return { x, y, a: Math.atan2(this.H / 2 - y, this.W / 2 - x) + rnd(-1, 1), m: 0, on: true, gap: rnd(1.5, 3), g: false }; });
    this.padAll({ type: 'steer' });
    this.ev('round', { r: this.round, of: this.rounds });
  }
  init() { return { box: [this.x0, this.y0, this.x1, this.y1], path: this.path, round: this.round }; }
  move(i, x) { this.p[i].m = clamp(x, -1, 1); }
  solid(x, y, i) {
    const { x0: X0, y0: Y0, gw: GW, gh: GH } = this;
    const cx = Math.floor((x - X0) / C), cy = Math.floor((y - Y0) / C);
    if (cx < 1 || cy < 1 || cx >= GW - 1 || cy >= GH - 1) return true;
    const k = cy * GW + cx, o = this.own[k];
    return o > 0 && !(o === i + 1 && this.t - this.when[k] < 0.3);
  }
  free(i, a, max) { const p = this.p[i]; for (let d = 12; d < max; d += 6) if (this.solid(p.x + Math.cos(a) * d, p.y + Math.sin(a) * d, i) || (d < 40 && this.solid(p.x + Math.cos(a + 0.35) * d, p.y + Math.sin(a + 0.35) * d, i))) return d; return max; }
  bot(i, sk) {
    const p = this.p[i]; if (!p.on) return;
    const max = 55 + sk * 170, f = this.free(i, p.a, max);
    if (f >= max && Math.random() > 0.06) { if (Math.random() < 0.3) p.m = 0; return; }
    const l = Math.max(this.free(i, p.a - 0.7, max), this.free(i, p.a - 1.4, max)), r = Math.max(this.free(i, p.a + 0.7, max), this.free(i, p.a + 1.4, max));
    p.m = l === r ? (p.m || (Math.random() < 0.5 ? -1 : 1)) : l > r ? -1 : 1;
  }
  get v() { return 128 + Math.min(60, (this.t - this.start) * 1.2); }
  update(dt) {
    if (this.wait > 0) { this.wait -= dt; return; }
    this.tick++;
    const v = this.v, dead = [], { x0: X0, y0: Y0, gw: GW } = this;
    this.p.forEach((p, i) => {
      if (!p.on) return;
      p.a += p.m * 2.7 * dt; p.x += Math.cos(p.a) * v * dt; p.y += Math.sin(p.a) * v * dt;
      p.gap -= dt; if (p.gap <= 0) { p.g = !p.g; p.gap = p.g ? 0.3 : rnd(1.8, 3.4); }
      const fram = p.tj ? 17 : 8; /* med tjockt spår är man själv lika bred */ if ((p.tj ? [-1.2, -0.7, 0, 0.7, 1.2] : [-0.7, 0, 0.7]).some((o) => this.solid(p.x + Math.cos(p.a + o) * fram, p.y + Math.sin(p.a + o) * fram, i))) { dead.push(i); return; }
      if (this.tick % 3 === 0 || p.g) this.path[i].push(p.g ? 0 : R(p.x), p.g ? 0 : R(p.y));
      if (!p.g) { const cx = Math.floor((p.x - X0) / C), cy = Math.floor((p.y - Y0) / C); const w = p.tj ? 4 : 1; /* tj: tjockt spår (sabotage) */ for (let dy = -w; dy <= w; dy++) for (let dx = -w; dx <= w; dx++) { const k = (cy + dy) * GW + cx + dx; if (k >= 0 && k < this.own.length && (!this.own[k] || this.own[k] === i + 1)) { if (!this.own[k]) this.when[k] = this.t; this.own[k] = i + 1; } } }
    });
    for (const i of dead) { this.p[i].on = false; this.pts[i] += this.outN; this.tie[i] = this.outN; this.ev('crash', { x: R(this.p[i].x), y: R(this.p[i].y), i }); this.pad(i, { type: 'msg', tone: 'bad', big: 'Krasch!', text: this.round < this.rounds ? 'Ny chans i nästa omgång.' : 'Heja på de andra.' }); }
    this.outN += dead.length;
    const left = this.p.filter((p) => p.on).length;
    if (left <= 1) { this.p.forEach((p, i) => { if (p.on) { this.pts[i] += this.outN; this.tie[i] = 99; } }); if (this.round >= this.rounds) this.end(); else this.newRound(); }
  }
  finish() { if (this.t >= this.limit) this.p.forEach((p, i) => { if (p.on) { this.pts[i] += this.outN; this.tie[i] = 99; } }); this.pts.forEach((v, i) => { this.scores[i] = v; this.notes[i] = `Överlevde ${v} krascher`; }); }
  snap() { return { p: this.p.map((p, i) => [R1(p.x), R1(p.y), R1(p.a * 57.3), p.on ? 0 : 1, p.g ? 1 : 0, this.wait > 0 || !this.tick ? 0 : R(this.v), this.seats[i].q || 0, p.tj || 0]), r: this.round, of: this.rounds }; }
}
