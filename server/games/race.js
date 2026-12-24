// Racet: tre varv, gasen är alltid i botten
import { Game, rnd, pick, R, R1, sec, ord, clamp } from './base.js';
const TRACKS = [
  [[250, 200], [650, 170], [900, 300], [1180, 180], [1430, 270], [1440, 560], [1230, 740], [930, 620], [660, 770], [300, 750], [170, 480]],
  [[230, 230], [560, 190], [700, 420], [900, 460], [1000, 210], [1370, 190], [1450, 470], [1300, 750], [900, 760], [560, 700], [240, 770], [160, 500]],
  [[300, 180], [800, 190], [1300, 180], [1450, 400], [1180, 480], [1330, 730], [950, 780], [760, 520], [540, 760], [220, 720], [330, 460], [150, 330]],
];
const LAPS = 3;
function sample(pts, n) {
  const raw = []; const L = pts.length;
  for (let i = 0; i < L; i++) for (let k = 0; k < 40; k++) {
    const [a, b, c, d] = [-1, 0, 1, 2].map((o) => pts[(i + o + L) % L]), t = k / 40, f = (j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t);
    raw.push([f(0), f(1)]);
  }
  const len = [0]; for (let i = 1; i <= raw.length; i++) { const a = raw[i - 1], b = raw[i % raw.length]; len.push(len[i - 1] + Math.hypot(a[0] - b[0], a[1] - b[1])); }
  const out = []; let j = 0;
  for (let i = 0; i < n; i++) { const s = i / n * len[raw.length]; while (len[j + 1] < s) j++; const f = (s - len[j]) / (len[j + 1] - len[j]), a = raw[j], b = raw[(j + 1) % raw.length]; out.push([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]); }
  return { pts: out, len: len[raw.length] };
}
const N = 220;
export default class Race extends Game {
  static meta = { id: 'race', name: 'Racet', rule: 'Följ de gröna pilarna i tre varv! Bilen gasar själv, du svänger.', cat: 'fart', pad: 'steer', min: 2, near: true, rot: 'bredd', level: 2 };
  constructor(s) {
    super(s);
    // Fler spelare: större bana och bredare väg, och högre fart så att loppet inte blir för långt. Med 32 får nio bilar plats i bredd.
    const k0 = clamp(1.15 * (this.n / 4) ** 0.35, 1.15, 2.4), HALF = (this.half = R(92 * k0)); this.W = R(1600 * k0); this.H = R(900 * k0); this.q = Math.sqrt(k0); this.limit = R(85 * this.q + 10);
    const tr = pick(TRACKS).map(([x, y]) => [x * k0, y * k0]), rev = Math.random() < 0.5;
    const o = sample(rev ? [...tr].reverse() : tr, N); this.tr = o.pts; this.seg = o.len / N; this.fin = 0;
    const wide = Math.max(1, Math.floor(HALF / 75)); this.boosts = [55, 120, 180].flatMap((k) => { k += R(rnd(-12, 12)); return Array.from({ length: wide }, (_, j) => ({ k, o: (wide > 1 ? ((j + 0.5) / wide * 2 - 1) * HALF * 0.8 : 0) + rnd(-18, 18) })); }).map(({ k, o: off }) => { const a = this.dir(k), p = this.tr[k]; return [R(p[0] - Math.sin(a) * off), R(p[1] + Math.cos(a) * off), R(a * 57.3)]; });
    const per = Math.max(4, Math.floor((HALF * 2 - 24) / 46)); this.c = s.map((_, i) => { const row = Math.floor(i / per), back = 3 + row * (66 / this.seg), lane = (i % per - (Math.min(per, this.n - row * per) - 1) / 2) * 46, k = R(N - back) % N, a = this.dir(k), p = this.tr[k]; return { x: p[0] - Math.sin(a) * lane, y: p[1] + Math.cos(a) * lane, a, v: 0, m: 0, k, prog: -back, done: 0, bst: 0, lane: rnd(-0.5, 0.5) * HALF, lost: 0 }; });
    this.padAll({ type: 'steer', soft: 1 });
  }
  dir(k) { const a = this.tr[(k + N) % N], b = this.tr[(k + 1) % N]; return Math.atan2(b[1] - a[1], b[0] - a[0]); }
  init() { return { track: this.tr.map((p) => p.map(R)), half: this.half, boosts: this.boosts, laps: LAPS }; }
  move(i, x) { this.c[i].m = clamp(x, -1, 1); }
  bot(i, sk) {
    const c = this.c[i], k = (c.k + 9) % N, a = this.dir(k), p = this.tr[k], ta = Math.atan2(p[1] + Math.cos(a) * c.lane - c.y, p[0] - Math.sin(a) * c.lane - c.x);
    let d = ta - c.a; d = Math.atan2(Math.sin(d), Math.cos(d)) + rnd(-1, 1) * (1 - sk) * 0.35;
    c.m = Math.abs(d) < 0.07 ? 0 : Math.sign(d) * Math.min(1, 0.4 + Math.abs(d) * 2); c.lane = clamp(c.lane + rnd(-8, 8), -0.6 * this.half, 0.6 * this.half);
  }
  update(dt) {
    const HALF = this.half, q = this.q;
    const lead = Math.max(...this.c.map((c) => c.prog));
    this.c.forEach((c, i) => {
      let bd = 1e9, bk = c.k;
      for (let j = -7; j <= 10; j++) { const k = (c.k + j + N) % N, p = this.tr[k], d = Math.hypot(p[0] - c.x, p[1] - c.y); if (d < bd) { bd = d; bk = k; } }
      let dk = bk - c.k; if (dk > N / 2) dk -= N; if (dk < -N / 2) dk += N; c.k = bk; c.prog += dk;
      const off = bd > HALF + 6;
      c.bst -= dt;
      // Bottar lättar på gasen. Lite medvind för den som halkat efter
      const max = q * (c.done ? 120 : (off ? 170 : c.bst > 0 ? 500 : this.seats[i].bot ? 258 + this.seats[i].skill * 50 : 300) + clamp((lead - c.prog) * 0.35, 0, 35));
      c.v += (max - c.v) * Math.min(1, dt * (max < c.v ? 3 : 1.6));
      if (c.done) c.m = clamp(Math.atan2(Math.sin(this.dir(c.k + 6) - c.a), Math.cos(this.dir(c.k + 6) - c.a)) * 2, -1, 1);
      c.a += c.m * 2.9 * dt * clamp(c.v / 160, 0.25, 1);
      c.x += Math.cos(c.a) * c.v * dt; c.y += Math.sin(c.a) * c.v * dt;
      if (bd > HALF + 70) c.lost += dt; else c.lost = 0;
      if (bd > HALF + 130 || c.lost > 1.6) { const p = this.tr[c.k]; c.x = p[0]; c.y = p[1]; c.a = this.dir(c.k); c.v = 60; c.lost = 0; this.ev('pop', { x: R(c.x), y: R(c.y) }); }
      if (c.bst <= 0) for (const b of this.boosts) if (Math.hypot(b[0] - c.x, b[1] - c.y) < 44) { c.bst = 0.9; this.ev('boost', { x: R(c.x), y: R(c.y) }); }
      if (!c.done && c.prog >= LAPS * N) { c.done = ++this.fin; this.scores[i] = 1e6 - this.t; this.notes[i] = sec(this.t); this.ev('goal', { x: R(c.x), y: R(c.y), i }); this.pad(i, { type: 'msg', tone: 'good', big: `${ord(c.done)} i mål!`, text: 'Hejdundrande kört.' }); if (this.fin === 1) this.limit = Math.min(this.limit, this.t + 18); if (this.fin === this.n) this.end(); }
    });
    for (let i = 0; i < this.n; i++) for (let j = i + 1; j < this.n; j++) { const p = this.c[i], q = this.c[j], dx = q.x - p.x, dy = q.y - p.y, d = Math.hypot(dx, dy); if (d > 0.1 && d < 40) { const o = (40 - d) / 2 * 0.6; p.x -= dx / d * o; p.y -= dy / d * o; q.x += dx / d * o; q.y += dy / d * o; } }
  }
  finish() { this.c.forEach((c, i) => { if (!c.done) { this.scores[i] = c.prog; this.notes[i] = `Varv ${clamp(Math.floor(c.prog / N) + 1, 1, LAPS)}`; } }); }
  snap() { return { p: this.c.map((c, i) => [R1(c.x), R1(c.y), R1(c.a * 57.3), c.done ? 4 : c.bst > 0 ? 3 : 0, clamp(Math.floor(c.prog / N) + 1, 1, LAPS), R(c.v), this.seats[i].q || 0]), top: this.c.map((c, i) => [c.done ? 1e5 - c.done : c.prog, i]).sort((a, b) => b[0] - a[0]).slice(0, 5).map((x) => x[1]) }; }
}
