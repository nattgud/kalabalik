// Lianen: gunga och släpp i rätt ögonblick, så flyger du till nästa lian. Tre våningar, först fram vinner.
import { Game, R, R1, R2, rnd, sec, ord } from './base.js';
export const L = 125, D = 215, PER = 1.8, G = 850, A = 1.15, K = 6, W0 = 6.28318 / PER, GREPP = 0.2; // lianens längd, avståndet mellan dem, gungtiden, tyngden, utslaget och antalet hopp per våning, och var i svingen man börjar när man greppat
const FL = [112, 378, 644];
export default class Lianen extends Game {
  static meta = { id: 'lianen', name: 'Lianen', rule: 'Tryck för att släppa lianen när du svingar framåt och uppåt, så flyger du till nästa. Först fram vinner!', cat: 'bana', pad: 'button', min: 2, near: true, rot: 'bredd', level: 2 };
  constructor(s) { super(s); this.limit = 75; this.botRate = [0.01, 0.02]; this.done = 0; this.p = s.map((_, i) => ({ f: 0, k: 0, md: 0, t: -i * 0.6 / s.length, x: 0, y: 0, vx: 0, vy: 0, ox: 0, oy: 0, end: 0, aim: null })); this.p.forEach((p) => this.sving(p)); this.padAll({ type: 'button', label: 'Släpp', icon: 'up' }); }
  init() { return { fl: FL }; }
  px(f, k) { return f % 2 ? 1455 - k * D : 145 + k * D; }
  sving(p) { const t = Math.max(0, p.t), th = -A * Math.cos(W0 * t); p.x = Math.sin(th) * L; p.y = Math.cos(th) * L; return th; } // x och y räknas från lianens fäste, x framåt
  slapp(p, back = 0) { const t = Math.max(0, p.t - back), th = -A * Math.cos(W0 * t), om = A * W0 * Math.sin(W0 * t); p.md = 1; p.x = Math.sin(th) * L; p.y = Math.cos(th) * L; p.vx = L * om * Math.cos(th); p.vy = -L * om * Math.sin(th); if (back) this.flyg(p, p.vx > 0 ? Math.min(back, Math.max(0, (D - 1 - p.x) / p.vx)) : back); } // aldrig förbi nästa lian: då hinner man inte greppa den
  flyg(p, dt) { p.vy += G * dt; p.x += p.vx * dt; p.y += p.vy * dt; }
  btn(i, d) { const p = this.p[i], q = this.seats[i].p; if (!d || p.md || p.end || p.t < 0.08) return; this.slapp(p, q && !q.watching ? Math.min(p.t, this.lag(i)) : 0); this.ev('hopp', { x: R(this.wx(p)), y: R(FL[p.f] + p.y), i }); } // den som bara ser TV:n får tillbaka fördröjningen
  wx(p) { return this.px(p.f, p.k) + (p.f % 2 ? -1 : 1) * (p.x + p.ox); }
  wy(p) { return FL[p.f] + p.y + p.oy; } // ox, oy: glidningen från där man greppade lianen till själva svingen
  bot(i, sk) { const p = this.p[i]; if (p.md || p.end) return; if (p.aim === null) p.aim = rnd(0.47, 0.68) + rnd(-1, 1) * 0.17 * (1.25 - sk) + (Math.random() < 0.6 * (1.1 - sk) ? PER : 0); if (p.t % PER >= p.aim % PER && p.t >= p.aim) { p.aim = null; this.btn(i, true); } }
  update(dt) {
    this.p.forEach((p, i) => {
      if (p.end) return; const q = Math.exp(-dt * 8); p.ox *= q; p.oy *= q; if (p.md === 0) { p.t += dt; this.sving(p); return; } if (p.md === 2) { p.t -= dt; if (p.t <= 0) { p.md = 0; p.t = 0; this.sving(p); } return; }
      const x0 = p.x, y0 = p.y; this.flyg(p, dt);
      if (x0 < D && p.x >= D) { const q = (D - x0) / (p.x - x0), gx = p.x + p.ox - D, gy = p.y + p.oy, y = y0 + (p.y - y0) * q; if (y > 15 && y < L + 62) {
        p.k++; p.md = 0; p.t = GREPP; p.aim = null; this.ev('tag', { x: R(this.px(p.f, p.k)), y: R(FL[p.f] + 90), i }); if (p.k < K) { this.sving(p); p.ox = gx - p.x; p.oy = gy - p.y; return; }
        if (p.f < 2) { p.f++; p.k = 0; p.t = 0; p.ox = p.oy = 0; this.sving(p); return; } p.x = p.ox = p.oy = 0; p.y = L; p.end = ++this.done; const at = this.t - dt * (1 - q); this.scores[i] = 1e6 - at; this.tie[i] = -at; this.notes[i] = sec(at); this.ev('goal', { x: R(this.wx(p)), y: FL[2] + 60, i }); this.pad(i, { type: 'msg', tone: 'good', big: `${ord(p.end)} i mål!`, text: 'Snyggt svingat.' }); if (this.done === 1) this.limit = Math.min(this.limit, this.t + 20); if (this.done === this.n) this.end(); return;
      } }
      if (p.y > L + 105 || p.x < -D) { this.ev('fall', { x: R(this.wx(p)), y: R(FL[p.f] + p.y), i }); p.md = 2; p.t = 0.8; p.ox = p.oy = 0; p.x = -Math.sin(A) * L; p.y = Math.cos(A) * L; } // tillbaka på samma lian
    });
  }
  selfRules() { return { m: 'lian', L, D, G, A, K, W0, GREPP }; }
  selfAt(i) { const p = this.p[i]; return p.end ? null : [p.f, p.k, p.md, R2(p.t), R1(p.x), R1(p.y), R1(p.vx), R1(p.vy), R1(p.ox), R1(p.oy)]; }
  finish() { this.p.forEach((p, i) => { if (!p.end) { this.scores[i] = p.f * K + p.k; this.notes[i] = `${R((p.f * K + p.k) / (3 * K) * 100)} % av vägen`; } }); }
  snap() { return { p: this.p.map((p) => [R(this.wx(p)), R(this.wy(p)), 0, p.end ? 4 : p.md === 2 ? 2 : p.md ? 3 : 0, p.f, p.k]) }; }
}
