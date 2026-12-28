// Färgkampen: måla så mycket golv som möjligt.
// Rättvisa: lagen startar på varsin plats runt en ellips, oljan ligger spegelvänt och en jättepensel landar alltid
// ungefär lika långt från alla lag, och visar i förväg var. Den som knuffas eller halkar är borta en sekund, aldrig ur spelet.
import { Arena, makeTeams, R, R2, rnd, grow } from './base.js';
const S = 48, OIL = 62, KO = 1.1, SAFE = 2.2, FALL = 1.6; // oljans radie, sekunder utslagen, skyddad efteråt, och hur länge penseln syns innan den landar
export default class Farg extends Arena {
  static meta = { id: 'farg', name: 'Färgkampen', rule: 'Spring för att måla golvet. Knuffa motståndare och akta dig för oljan. Mest färg vinner!', cat: 'lag', pad: 'stick', min: 2, near: true, rot: 'bredd', level: 1, team: true };
  constructor(s) {
    super(s); this.limit = 45; this.speed = 350; const n = this.n, k0 = grow(n), C = (this.c = R(32 * k0)), RW = (this.rw = R(16 * k0)); this.W = C * S + 64; this.H = R(92 * this.W / 1600) + RW * S + 40; this.x0 = 32; this.y0 = R(92 * this.W / 1600); this.box = [this.x0, this.y0, this.x0 + C * S, this.y0 + RW * S];
    this.k = n <= 4 ? n : [4, 3, 2].find((k) => n % k === 0) || 2; this.team = makeTeams(s, this.k); this.size = Array.from({ length: this.k }, (_, t) => this.team.filter((x) => x === t).length);
    // Ojämna lag (5, 7 ... spelare): färgen räknas upp för det mindre laget. Uppmätt: med exponenten 1,55 vinner lagen lika ofta, med 1 vann det större tre av fyra.
    this.wt = this.size.map((z) => R2((n / this.k / z) ** 1.55));
    this.g = new Int8Array(C * RW).fill(-1); this.count = Array(this.k).fill(0); this.big = s.map(() => 0); this.pw = new Map(); this.id = 0; this.nextP = 4; this.diff = []; this.safe = s.map(() => 0); this.dashCd = 2.2; this.aim = s.map(() => null);
    this.oil = this.pools(k0); for (let c = 0; c < C * RW; c++) if (this.oil.some((o) => Math.hypot(this.x0 + (c % C + 0.5) * S - o.x, this.y0 + (Math.floor(c / C) + 0.5) * S - o.y) < OIL)) this.g[c] = -2; // under oljan går det inte att måla
    this.floor = this.g.filter((v) => v === -1).length;
    this.line(); this.padAll((i) => ({ type: 'stick', btn: 'Knuffa', icon: 'dash', team: this.team[i], hint: `Du målar ${['rött', 'blått', 'gult', 'grönt'][this.team[i]]}` }));
  }
  init() { return { team: this.team, k: this.k, c: this.c, r: this.rw, s: S, x0: this.x0, y0: this.y0, g: [...this.g], wt: this.wt, floor: this.floor, oil: this.oil.map((o) => [o.x, o.y]), or: OIL }; }
  // Oljepölar: samma mönster speglat i alla fyra hörnen, så att ingen sida är farligare
  pools(k0) {
    const [a, b, c, d] = this.box, w = c - a, h = d - b, mx = (a + c) / 2, my = (b + d) / 2, dx = rnd(0.13, 0.24) * w, dy = rnd(0.15, 0.22) * h, o = [];
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) o.push({ x: R(mx + sx * dx), y: R(my + sy * dy) });
    if (k0 > 1.2) for (const s of [-1, 1]) o.push({ x: R(mx + s * w * 0.33), y: R(my) }); return o;
  }
  // Start runt en ellips med lagen varvade: alla har lika långt till mitten och till varandra
  line() {
    const [a, b, c, d] = this.box, o = [...this.b.keys()].sort((i, j) => this.rank(i) - this.rank(j)), f = this.n === 4 ? 0.5 : 0;
    o.forEach((i, k) => { const q = (k + f) / this.n * Math.PI * 2, p = this.b[i]; p.x = (a + c) / 2 + Math.cos(q) * (c - a) * 0.44; p.y = (b + d) / 2 + Math.sin(q) * (d - b) * 0.4; p.a = R(Math.atan2(-Math.sin(q), -Math.cos(q)) * 57.3); });
  }
  rank(i) { const t = this.team[i]; return this.team.slice(0, i).filter((x) => x === t).length * 10 + t; }
  // Plats för en pensel: så lika långt som möjligt för varje lags närmaste spelare, och helst inte precis bredvid någon
  drop() {
    const [a, b, c, d] = this.box; let best = 1e9, spot = null;
    for (let k = 0; k < 150; k++) {
      const x = k ? rnd(a + 90, c - 90) : (a + c) / 2, y = k ? rnd(b + 80, d - 80) : (b + d) / 2; if (this.oil.some((o) => Math.hypot(o.x - x, o.y - y) < OIL + 70) || [...this.pw.values()].some((o) => Math.hypot(o.x - x, o.y - y) < 260)) continue;
      const near = Array(this.k).fill(1e9); this.b.forEach((p, i) => { near[this.team[i]] = Math.min(near[this.team[i]], Math.hypot(p.x - x, p.y - y)); });
      const lo = Math.min(...near), v = Math.max(...near) - lo + Math.max(0, 300 - lo) * 0.5; if (v < best) { best = v; spot = { x: R(x), y: R(y) }; }
    }
    if (spot) { this.pw.set(++this.id, { ...spot, at: this.t + FALL }); this.ev('drop', { x: spot.x, y: spot.y }); }
  }
  btn(i, d) { if (d) this.doDash(i); }
  // Utslagen en kort stund: snurrar, tappar jättepenseln och är sedan skyddad, så att ingen kan hållas nere
  ko(i, by) {
    const b = this.b[i]; if (this.safe[i] > this.t) return; b.stun = KO; b.dash = 0; this.big[i] = 0; this.safe[i] = this.t + KO + SAFE;
    if (by >= 0) this.blob(this.team[by], b.x, b.y, 105); this.ev('ko', { x: R(b.x), y: R(b.y), i, t: by >= 0 ? this.team[by] : -1 });
  }
  touch(i, j, rel) {
    if (rel < 200 || this.team[i] === this.team[j]) return; const a = this.b[i].dash > 0, b = this.b[j].dash > 0; if (a && !b) this.ko(j, i); if (b && !a) this.ko(i, j);
  }
  blob(t, x, y, r) {
    const { c: C, rw: RW, x0: X0, y0: Y0 } = this, a = Math.floor((x - r - X0) / S), z = Math.floor((x + r - X0) / S);
    for (let cy = Math.floor((y - r - Y0) / S); cy <= Math.floor((y + r - Y0) / S); cy++) for (let cx = a; cx <= z; cx++) { if (cx < 0 || cy < 0 || cx >= C || cy >= RW || Math.hypot(X0 + (cx + 0.5) * S - x, Y0 + (cy + 0.5) * S - y) > r) continue; const k = cy * C + cx; if (this.g[k] === t || this.g[k] === -2) continue; if (this.g[k] >= 0) this.count[this.g[k]]--; this.g[k] = t; this.count[t]++; this.diff.push(k, t); }
  }
  // Vattenhinken (sabotage): lagets färg närmast spelaren sköljs bort
  tvatta(t, x, y, r) { const { c: C, x0: X0, y0: Y0 } = this; this.g.forEach((v, k) => { if (v !== t || Math.hypot(X0 + (k % C + 0.5) * S - x, Y0 + (Math.floor(k / C) + 0.5) * S - y) > r) return; this.g[k] = -1; this.count[t]--; this.diff.push(k, -1); }); }
  get daze() { return true; }
  bot(i, sk) {
    const b = this.b[i], e = this.nearest(i, this.b, (o) => this.team[this.b.indexOf(o)] !== this.team[i] && o.stun <= 0);
    if (e && e.d < 170 && b.cd <= 0 && Math.random() < sk * 0.3) { this.go(i, e.o.x, e.o.y); b.a = R(Math.atan2(e.o.y - b.y, e.o.x - b.x) * 57.3); this.doDash(i); return; }
    const p = this.nearest(i, [...this.pw.values()]); if (p && p.d < 80 + sk * 300) { this.walk(i, p.o.x, p.o.y, 1, sk); return; }
    const a = this.aim[i], { c: C, rw: RW, x0: X0, y0: Y0 } = this;
    if (!a || Math.hypot(a.x - b.x, a.y - b.y) < 50 || Math.random() < 0.02) { let best = -1e9; for (let k = 0; k < 6 + sk * 10; k++) { const c = Math.floor(rnd(C * RW)); if (this.g[c] === this.team[i] || this.g[c] === -2) continue; const x = X0 + (c % C + 0.5) * S, y = Y0 + (Math.floor(c / C) + 0.5) * S, v = -Math.hypot(x - b.x, y - b.y) + rnd(0, 200); if (v > best) { best = v; this.aim[i] = { x, y }; } } }
    if (this.aim[i]) this.walk(i, this.aim[i].x, this.aim[i].y, 0.5 + sk * 0.5, sk);
  }
  // Boten går runt oljan, för det mesta
  walk(i, x, y, pw, sk) {
    const b = this.b[i], d = Math.hypot(x - b.x, y - b.y) || 1, ux = (x - b.x) / d, uy = (y - b.y) / d;
    if (Math.random() < 0.55 + sk * 0.5) for (const o of this.oil) { const dx = o.x - b.x, dy = o.y - b.y, f = dx * ux + dy * uy, s = dx * uy - dy * ux; if (f > 0 && f < 190 && f < d + OIL && Math.abs(s) < OIL + 30) { const k = s > 0 ? -1 : 1; this.go(i, b.x + (ux * 0.45 + uy * k) * 100, b.y + (uy * 0.45 - ux * k) * 100, pw); return; } }
    this.go(i, x, y, pw);
  }
  update(dt) {
    this.physics(dt); this.walls();
    this.b.forEach((b, i) => {
      if (this.oil.some((o) => Math.hypot(o.x - b.x, o.y - b.y) < OIL + 8)) this.ko(i, -1);
      if (b.stun <= 0) this.blob(this.team[i], b.x, b.y, this.big[i] > this.t ? 105 : 46);
    });
    // Når flera fram samtidigt får den som är närmast penseln
    for (const [id, p] of this.pw) { if (p.at > this.t) continue; let w = -1, m = 1e9; this.b.forEach((b, i) => { const d = Math.hypot(p.x - b.x, p.y - b.y); if (b.stun <= 0 && d < b.r + 36 && d < m) { m = d; w = i; } }); if (w >= 0) { this.pw.delete(id); this.big[w] = this.t + 4.5; this.ev('power', { x: p.x, y: p.y, i: w }); } }
    if (this.diff.length) this.ev('paint', { d: this.diff.splice(0) });
    if (this.t > this.nextP) { this.nextP = this.t + Math.max(2, 7 - this.n / 6); if (this.t < this.limit - 4 && this.pw.size < 3 * this.c * this.rw / 512) this.drop(); }
  }
  finish() { const v = this.count.map((c, t) => c * this.wt[t]), tot = this.floor; this.team.forEach((t, i) => { this.scores[i] = R(v[t] * 100); this.notes[i] = `${['Röd', 'Blå', 'Gul', 'Grön'][t]} · ${R(v[t] / tot * 100)} %`; }); }
  snap() { const w = {}; for (const [k, o] of this.pw) w[k] = [o.x, o.y, Math.max(0, R2(o.at - this.t))]; return { p: this.bodies((b, i) => [this.big[i] > this.t ? 1 : 0, b.stun <= 0 && this.safe[i] > this.t ? 1 : 0]), w, n: this.count }; }
}
