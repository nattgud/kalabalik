// Retromania: överlev asteroiderna. Skeppen står bredvid varandra och har tre liv var. Den som är kvar sist vinner, och att skjuta sönder stenar ger inga poäng: det är så man skyddar sig.
// Stora stenar delas i två mellanstora, mellanstora i två små, och små försvinner.
import { Game, Survival, R, R1, clamp, gauss, rnd, shuffle } from './base.js';
export const VRID = 62; // så många grader åt sidan kan man sikta som mest
export const SKOTT = 3, FART = 900; // skott i luften samtidigt, och hur fort de går. Den som träffar får skjuta igen direkt, den som missar får vänta
export const STEN = [[24, 88, 128], [42, 72, 102], [68, 55, 78]], LIV = 3; // liten, mellan, stor: radie och fallfart
const UTE = 1, FRED = 1.6, MARG = 8; // sekunder utslagen, och sekunder skyddad efteråt. MARG: stenarna är lite lättare att träffa än de ser ut
export default class Retromania extends Survival(Game) {
  static meta = { id: 'retromania', name: 'Retromania', rule: 'Bli inte träffad! Luta mobilen för att sikta och skjut bort asteroiderna som är på väg mot dig. Du har tre liv. Sist kvar vinner!', cat: 'arena', pad: 'sikta', min: 2, near: true, rot: 'hojd', level: 1, aktiv: true };
  constructor(s) {
    super(s); this.limit = 100; this.botRate = [0.05, 0.08]; const n = this.n, rader = n > 16 ? 2 : 1, per = Math.ceil(n / rader), steg = Math.min(240, (this.W - 90) / per); this.r = R(clamp(steg * 0.4, 36, 46));
    this.p = s.map((_, i) => { const q = Math.floor(i / per), m = q ? n - per : per; return { x: R(this.W / 2 + (i % per - (m - 1) / 2 + (rader > 1 && n % 2 === 0 ? (q ? 0.25 : -0.25) : 0)) * steg), y: this.H - 124 - q * 100, v: 0, ute: 0, fred: 0, liv: LIV, last: -9, mal: 0, nasta: rnd(0.3, 1) }; });
    this.a = new Map(); this.s = new Map(); this.nr = 1; this.fack = []; this.kommer = 0; this.takt = 0.24 * n * Math.min(1, (8 / n) ** 0.45); for (let i = 0; i < Math.min(9, 3 + n / 2); i++) this.ny(rnd(20, 330)); this.go = 0; this.padAll({ type: 'sikta', key: 'sikta', go: 0 });
  }
  init() { return { r: this.r, vrid: VRID, skott: SKOTT, fart: FART, liv: LIV, sten: STEN.map((q) => q[0]), y: Math.max(...this.p.map((p) => p.y)) }; }
  // Nya stenar delas ut i tur och ordning över alla fack, så att de faller lika tätt framför alla
  ny(y = -80) { if (!this.fack.length) this.fack = shuffle([...Array(Math.max(6, this.n)).keys()]); const m = Math.max(6, this.n), x = 60 + (this.fack.pop() + rnd(0.1, 0.9)) / m * (this.W - 120), q = Math.random(); this.sten(q < 0.25 ? 0 : q < 0.6 ? 1 : 2, x, y, rnd(-18, 18)); }
  sten(k, x, y, vx) { this.a.set(this.nr, { k, x: clamp(x, STEN[k][0], this.W - STEN[k][0]), y, vx, vy: rnd(STEN[k][1], STEN[k][2]) * (1 + this.t / 42), f: this.nr % 64 }); this.nr++; }
  move(i, x) { this.p[i].v = clamp(x, -1, 1) * VRID; }
  btn(i, d) { if (d) this.skjut(i, SKOTT + 1); } // ett extra: skotten på mobilen kan ha hunnit försvinna strax innan de gör det här
  skjut(i, max = SKOTT) {
    const p = this.p[i]; if (!this.alive[i] || p.ute > 0 || this.t <= 0 || this.t - p.last < 0.1) return false; let k = 0; for (const s of this.s.values()) if (s.i === i) k++; if (k >= max) return false;
    const a = p.v / 57.2958; p.last = this.t; this.s.set(this.nr++, { i, x: p.x + Math.sin(a) * this.r, y: p.y - Math.cos(a) * this.r, vx: Math.sin(a) * FART, vy: -Math.cos(a) * FART, a: p.v }); this.ev('pew', { i }); return true;
  }
  spricker(id, i, vx = 0) { // sant när någon sköt den: två mindre åt var sitt håll
    const o = this.a.get(id); this.a.delete(id); this.ev('sten', { i, id, x: R(o.x), y: R(o.y), s: o.k }); if (o.k) for (const q of [-1, 1]) this.sten(o.k - 1, o.x + q * STEN[o.k - 1][0] * 0.8, o.y, o.vx * 0.5 + vx + q * rnd(28, 62));
  }
  bot(i, sk) {
    const p = this.p[i], e = 1.1 - sk; if (!this.alive[i] || p.ute > 0) return; let o = this.a.get(p.mal);
    if (!o || o.y > p.y - 60) { p.mal = 0; let b = 1e9; for (const [id, q] of this.a) { const dx = q.x - p.x, dy = p.y - q.y; if (dy < 90 || q.y < 0 || Math.abs(Math.atan2(dx, dy)) * 57.3 > VRID - 3) continue; const v = Math.hypot(dx, dy) * rnd(1, 1.15 + e * 0.5) + Math.abs(dx) * 0.7 - (Math.abs(q.x + q.vx * dy / q.vy - p.x) < STEN[q.k][0] + this.r ? 260 : 0); if (v < b) { b = v; p.mal = id; } } o = this.a.get(p.mal); p.fel = gauss() * e * 7; if (!o) return; p.nasta = Math.max(p.nasta, this.t + 0.12 + e * rnd(0.3, 0.7)); } // det tar en stund att få syn på nästa
    const d = Math.hypot(o.x - p.x, o.y - p.y) / FART, a = Math.atan2(o.x + o.vx * d - p.x, p.y - o.y - o.vy * d) * 57.2958 + p.fel; p.v += (clamp(a, -VRID, VRID) - p.v) * (0.3 + sk * 0.25);
    if (this.t > p.nasta && Math.abs(a - p.v) < 4) { this.skjut(i); p.nasta = this.t + 0.3 + e * rnd(0.25, 0.75); p.fel = p.fel * 0.6 + gauss() * e * 4; if (Math.random() < e * 0.3) p.mal = 0; }
  }
  // Stenarna kommer allt tätare och faller allt fortare, tills bara en är kvar
  update(dt) {
    if (!this.go) { this.go = 1; this.padAll({ type: 'sikta', key: 'sikta', go: 1 }); }
    this.kommer += dt * this.takt * (0.55 + 1.75 * (Math.min(this.t, 60) / 50) ** 1.5); while (this.kommer >= 1) { this.kommer--; this.ny(); }
    for (const [id, o] of this.a) { o.x += o.vx * dt; o.y += o.vy * dt; const r = STEN[o.k][0]; if (o.x < r) { o.x = r; o.vx = Math.abs(o.vx); } if (o.x > this.W - r) { o.x = this.W - r; o.vx = -Math.abs(o.vx); } if (o.y > this.H + r + 10) this.a.delete(id); }
    for (const [id, s] of this.s) {
      let b = 0, bd = 2; const ox = s.x, oy = s.y, dx = s.vx * dt, dy = s.vy * dt, l = dx * dx + dy * dy; s.x += dx; s.y += dy;
      for (const [q, o] of this.a) { const k = clamp(((o.x - ox) * dx + (o.y - oy) * dy) / l, 0, 1); if (k < bd && Math.hypot(ox + dx * k - o.x, oy + dy * k - o.y) < STEN[o.k][0] + MARG) { bd = k; b = q; } }
      if (b) { this.s.delete(id); this.spricker(b, s.i); } else if (s.y < -20 || s.x < -20 || s.x > this.W + 20) this.s.delete(id);
    }
    this.p.forEach((p, i) => {
      if (!this.alive[i]) return; if (p.ute > 0) { p.ute -= dt; if (p.ute <= 0) p.fred = FRED; return; } if (p.fred > 0) { p.fred -= dt; return; }
      for (const [id, o] of this.a) if (Math.hypot(o.x - p.x, o.y - p.y) < STEN[o.k][0] * 0.88 + this.r * 0.55) { p.liv--; p.ute = UTE; this.ev('smäll', { i, x: p.x, y: p.y, liv: p.liv }); this.spricker(id, -1); if (!p.liv) this.out(i, 'Skeppet är borta. Heja på de andra!'); break; }
    });
    this.checkEnd();
  }
  edge(i) { return this.p[i].liv / 10; } // klarar sig flera ända till slutet vinner den med flest liv kvar
  // p: x, y, vinkel, läge (1 = borta, 2 = träffad, 4 = skyddad), liv. a: x, y, storlek, form. s: x, y, vinkel, vem
  snap() { const a = {}, s = {}; for (const [id, o] of this.a) a[id] = [R1(o.x), R1(o.y), o.k, o.f]; for (const [id, o] of this.s) s[id] = [R(o.x), R(o.y), R(o.a), o.i]; return { p: this.p.map((p, i) => [p.x, p.y, R1(p.v), !this.alive[i] ? 1 : p.ute > 0 ? 2 : p.fred > 0 ? 4 : 0, p.liv]), a, s }; }
}
