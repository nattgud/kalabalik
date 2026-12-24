// Skutten: figuren studsar uppåt av sig själv. Styr från moln till moln innan lavan hinner ikapp.
// Allt räknas i skärmens mått: molnen glider nedåt (scroll) och lavan ligger still längst ner.
import { Game, Survival, R, rnd, clamp } from './base.js';
export const G = 1500, HOPP = 850, FJADER = 1230, FART = 470, LAVA = 850, KANT = 0.7, TAK = 105; // TAK: högre upp än så kommer ingen, så att alla alltid syns. KANT: hur långt ut på molnets kant man får landa, räknat i figurens radie
export default class Skutten extends Survival(Game) {
  static meta = { id: 'skutten', name: 'Skutten', rule: 'Du studsar själv. Styr från moln till moln och håll dig ovanför lavan! Landa gärna på andras huvuden.', cat: 'bana', pad: 'steer', min: 2, near: true, rot: 'bredd', level: 2 };
  constructor(s) { super(s); this.limit = 100; this.botRate = [0.1, 0.2]; this.r = this.n > 16 ? 30 : this.n > 8 ? 34 : 38; this.id = 0; this.restart(); }
  restart() {
    this.t0 = this.t; this.v = 0; this.g = new Map(); this.top = 790; this.b = this.seats.map((_, i) => ({ x: 110 + (i + 0.5) * 1380 / this.n, y: rnd(560, 700), vx: 0, vy: 0, m: 0, a: 0, stun: 0, goal: 0 }));
    this.g.set(++this.id, { x: 800, y: 790, w: 1500, k: 0, on: 1 }); this.rows(); this.padAll({ type: 'steer', soft: 1 });
  }
  // Fyll på med moln ovanför bilden. Varje rad delas i lika stora fack, så att det alltid finns ett moln inom räckhåll.
  rows() {
    const c = this.t - this.t0, per = 4 + Math.floor(this.n / 11);
    while (this.top > -200) {
      this.top -= rnd(105, 130); const w = clamp(225 - c * 1.6, 140, 225), slot = 1500 / per, s = rnd(-0.5, 0.5);
      for (let k = 0; k < per; k++) { const q = Math.random(); this.g.set(++this.id, { x: R(clamp(50 + (k + 0.5 + s * 0.6) * slot + rnd(-0.18, 0.18) * slot, 40 + w / 2, 1560 - w / 2)), y: this.top, w: R(w), k: q < 0.08 ? 2 : q < 0.1 + Math.min(0.3, c * 0.01) ? 1 : 0, on: 1 }); } // 1 = spricker, 2 = fjäder
    }
  }
  move(i, x) { this.b[i].m = clamp(x, -1, 1); }
  get daze() { return true; }
  // En bot styr med samma två knappar som spelaren: vänster, höger eller ingenting. Den ser sig om då och då, och bommar ibland.
  bot(i, sk) {
    const b = this.b[i]; if (!this.alive[i]) return; let g = this.g.get(b.goal);
    if (!g || g.y < b.y - 190 || g.y > b.y + 420 || Math.random() < 0.05) {
      let best = -1e9; const up = Math.max(0, -b.vy), peak = b.y - up * up / 2 / G; g = null;
      for (const [id, o] of this.g) { if (o.y - this.r < peak + 12 || o.y > LAVA - 40 || o.y < TAK + this.r + 30) continue; const fall = up / G + Math.sqrt(Math.max(0, 2 * (o.y - this.r - peak) / G)), far = Math.max(0, Math.abs(o.x - b.x) - o.w * 0.35) - FART * 0.8 * fall; if (far > 0) continue; const q = -o.y - Math.abs(o.x - b.x) * 0.3 + rnd(0, 420 * (1.15 - sk)); if (q > best) { best = q; g = o; b.goal = id; b.off = rnd(-1, 1) * o.w * (0.85 - sk * 0.6); } }
    }
    const dx = g ? g.x + (b.off || 0) - b.x : 800 - b.x; this.move(i, Math.abs(dx) < 70 - sk * 45 ? 0 : Math.sign(dx));
  }
  update(dt) {
    const c = this.t - this.t0, r = this.r;
    this.v = this.pause || c < 1.2 ? 0 : Math.min(300, 60 + c * 5); // lavan går fortare med tiden, lika för alla vad de andra än gör
    const s = this.v * dt; this.top += s; for (const [id, g] of this.g) { g.y += s; if (g.y > 960 || !g.on) this.g.delete(id); } this.rows();
    this.b.forEach((b, i) => {
      if (!this.alive[i]) return; b.vx += ((b.stun > 0 ? 0 : b.m * FART) - b.vx) * Math.min(1, 10 * dt); b.stun -= dt; const y0 = b.y + s; b.vy += G * dt; b.x += b.vx * dt; b.y = y0 + b.vy * dt; if (b.y < TAK) { b.y = TAK; b.vy = Math.max(0, b.vy); } if (b.x < 30 + r) { b.x = 30 + r; b.vx = 0; } if (b.x > 1570 - r) { b.x = 1570 - r; b.vx = 0; }
      if (b.vy <= 0) return;
      for (const g of this.g.values()) if (g.on && Math.abs(b.x - g.x) < g.w / 2 + r * KANT && y0 + r <= g.y + 6 && b.y + r >= g.y) { const v = g.k === 2 ? FJADER : HOPP, q = Math.min(dt, (b.y + r - g.y) / b.vy); b.y = g.y - r - v * q; b.vy = G * q - v; this.ev(g.k === 2 ? 'boing' : 'studs', { x: R(b.x), y: R(g.y), i }); if (g.k === 1) { g.on = 0; this.ev('sprack', { x: g.x, y: R(g.y) }); } return; }
    });
    // Landar man på någons huvud studsar man precis som på ett moln. Den som är under märker ingenting: ingens hopp får avbrytas av någon annan.
    this.b.forEach((p, i) => { if (!this.alive[i] || p.vy < 120) return; this.b.forEach((q, j) => { if (i === j || !this.alive[j] || c < 1.5 || p.vy <= 0) return; const dy = q.y - p.y; if (dy > r * 0.8 && dy < r * 1.9 && Math.abs(q.x - p.x) < r * 1.2 && p.vy > q.vy + 80) { p.vy = -HOPP; this.ev('huvud', { x: R(q.x), y: R(q.y - r), i, j }); } }); });
    this.b.forEach((b, i) => { if (this.alive[i] && b.y > LAVA - r * 0.4) { this.ev('lava', { x: R(b.x), y: LAVA, i }); this.out(i, 'Aj! Lavan var varm.'); } });
    this.checkEnd();
  }
  edge(i) { return clamp(1 - this.b[i].y / 2000, 0, 1); } // högst upp
  selfRules() { return { m: 'skutten', r: this.r, G, HOPP, FJADER, FART, KANT, TAK }; }
  selfAt(i) { const b = this.b[i]; return this.alive[i] ? [R(b.x * 10) / 10, R(b.y * 10) / 10, R(b.vx), R(b.vy), R(this.v)] : null; }
  snap() { const g = {}; for (const [k, o] of this.g) if (o.y > -60 && o.on) g[k] = [o.x, R(o.y), o.w, o.k]; return { p: this.b.map((b, i) => [R(b.x), R(b.y), 0, this.alive[i] ? 0 : 1, R(b.vy), R(b.vx)]), g, r: this.round }; }
}
