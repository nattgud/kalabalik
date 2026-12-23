// Färgkampen: måla så mycket golv som möjligt
import { Arena, makeTeams, R, rnd, grow } from './base.js';
const S = 48;
export default class Farg extends Arena {
  static meta = { id: 'farg', name: 'Färgkampen', rule: 'Måla golvet genom att springa. Laget med mest färg vinner!', cat: 'lag', pad: 'stick', min: 2, near: true, rot: 'bredd', level: 1, team: true };
  constructor(s) {
    super(s); this.limit = 45; this.speed = 350; const n = this.n, k0 = grow(n), C = (this.c = R(32 * k0)), RW = (this.rw = R(16 * k0)); this.W = C * S + 64; this.H = R(92 * this.W / 1600) + RW * S + 40; this.x0 = 32; this.y0 = R(92 * this.W / 1600); this.box = [this.x0, this.y0, this.x0 + C * S, this.y0 + RW * S];
    this.k = n <= 4 ? n : [4, 3, 2].find((k) => n % k === 0) || 2; this.team = makeTeams(s, this.k); this.size = Array.from({ length: this.k }, (_, t) => this.team.filter((x) => x === t).length);
    this.g = new Int8Array(C * RW).fill(-1); this.count = Array(this.k).fill(0); this.big = s.map(() => 0); this.pw = new Map(); this.id = 0; this.nextP = 5; this.diff = []; this.aim = s.map(() => null);
    this.fill(); this.padAll((i) => ({ type: 'stick', team: this.team[i], hint: `Du målar ${['rött', 'blått', 'gult', 'grönt'][this.team[i]]}` }));
  }
  init() { return { team: this.team, k: this.k, c: this.c, r: this.rw, s: S, x0: this.x0, y0: this.y0, g: [...this.g] }; }
  get daze() { return true; }
  bot(i, sk) {
    const p = this.nearest(i, [...this.pw.values()]); if (p && p.d < 80 + sk * 300) { this.go(i, p.o.x, p.o.y); return; }
    const a = this.aim[i], b = this.b[i], { c: C, rw: RW, x0: X0, y0: Y0 } = this;
    if (!a || Math.hypot(a.x - b.x, a.y - b.y) < 50 || Math.random() < 0.02) { let best = -1e9; for (let k = 0; k < 6 + sk * 10; k++) { const c = Math.floor(rnd(C * RW)); if (this.g[c] === this.team[i]) continue; const x = X0 + (c % C + 0.5) * S, y = Y0 + (Math.floor(c / C) + 0.5) * S, v = -Math.hypot(x - b.x, y - b.y) + rnd(0, 200); if (v > best) { best = v; this.aim[i] = { x, y }; } } }
    if (this.aim[i]) this.go(i, this.aim[i].x, this.aim[i].y, 0.5 + sk * 0.5);
  }
  update(dt) {
    const { c: C, rw: RW, x0: X0, y0: Y0 } = this; this.physics(dt); this.walls();
    this.b.forEach((b, i) => {
      const t = this.team[i], r = (this.big[i] > this.t ? 105 : 46), a = Math.floor((b.x - r - X0) / S), z = Math.floor((b.x + r - X0) / S);
      for (let cy = Math.floor((b.y - r - Y0) / S); cy <= Math.floor((b.y + r - Y0) / S); cy++) for (let cx = a; cx <= z; cx++) { if (cx < 0 || cy < 0 || cx >= C || cy >= RW || Math.hypot(X0 + (cx + 0.5) * S - b.x, Y0 + (cy + 0.5) * S - b.y) > r) continue; const k = cy * C + cx; if (this.g[k] === t) continue; if (this.g[k] >= 0) this.count[this.g[k]]--; this.g[k] = t; this.count[t]++; this.diff.push(k, t); }
      for (const [id, p] of this.pw) if (Math.hypot(p.x - b.x, p.y - b.y) < b.r + 36) { this.pw.delete(id); this.big[i] = this.t + 4.5; this.ev('power', { x: p.x, y: p.y, i }); }
    });
    if (this.diff.length) this.ev('paint', { d: this.diff.splice(0) });
    if (this.t > this.nextP) { this.nextP = this.t + Math.max(2, 7 - this.n / 6); if (this.pw.size < 3 * C * RW / 512) this.pw.set(++this.id, { x: R(rnd(X0 + 90, this.box[2] - 90)), y: R(rnd(Y0 + 80, this.box[3] - 80)) }); }
  }
  finish() { const v = this.count.map((c, t) => c / this.size[t]), tot = this.c * this.rw; this.team.forEach((t, i) => { this.scores[i] = R(v[t] * 100); this.notes[i] = `${['Röd', 'Blå', 'Gul', 'Grön'][t]} · ${R(this.count[t] / tot * 100)} %`; }); }
  snap() { const w = {}; for (const [k, o] of this.pw) w[k] = [o.x, o.y]; return { p: this.bodies((b, i) => [this.big[i] > this.t ? 1 : 0]), w, n: this.count }; }
}
