// Skutten: figuren studsar uppåt av sig själv. Styr från moln till moln innan lavan hinner ikapp.
// Molnen ligger på nivåer med exakt STEG emellan. Ett hopp når 1,3 nivåer och en trampolin 2,25, så man kan aldrig landa mer än en
// respektive två nivåer upp. Man landar bara på väg ner, och inget annat i spelet ger fart uppåt.
// Allt räknas i skärmens mått: molnen glider nedåt (scroll) och lavan ligger still längst ner.
import { Game, Survival, R, R1, rnd, clamp } from './base.js';
export const G = 1500, STEG = 120, HOPP = R(Math.sqrt(2 * G * STEG * 1.3)), FJADER = R(Math.sqrt(2 * G * STEG * 2.25)), FART = 470, LAVA = 850, KANT = 0.7, TOPP = 290;
// KANT: hur långt ut på molnets kant man får landa, räknat i figurens radie. TOPP: här blir molnen färdiga att landa på. Högre än så kommer ingen, så alla syns alltid.
export default class Skutten extends Survival(Game) {
  static meta = { id: 'skutten', name: 'Skutten', rule: 'Du hoppar själv, en nivå i taget. Styr till nästa moln innan lavan når dig! Landar du på en trampolin hoppar du två nivåer.', cat: 'bana', pad: 'steer', min: 2, near: true, rot: 'bredd', level: 2 };
  constructor(s) { super(s); this.limit = 100; this.botRate = [0.1, 0.2]; this.r = this.n > 16 ? 30 : this.n > 8 ? 34 : 38; this.id = 0; this.restart(); }
  restart() {
    this.t0 = this.t; this.v = 0; this.g = new Map(); this.top = 790; this.lv = 0; this.b = this.seats.map((_, i) => ({ x: 110 + (i + 0.5) * 1380 / this.n, y: 790 - this.r, vx: 0, vy: 0, m: 0, stun: 0, lv: 0, goal: 0, up: 1, ny: 1 }));
    this.g.set(++this.id, { x: 800, y: 790, w: 1500, k: 0, lv: 0, on: 1 }); this.rows(); this.padAll({ type: 'steer', soft: 1 });
  }
  // Fyll på med nivåer ovanför bilden. Varje nivå delas i lika stora fack, så att det alltid finns ett moln inom räckhåll.
  rows() {
    const c = this.t - this.t0, per = 4 + Math.floor(this.n / 11);
    while (this.top > -100) {
      this.top -= STEG; this.lv++; const w = clamp(225 - c * 1.6, 140, 225), slot = 1500 / per, s = rnd(-0.2, 0.2);
      for (let k = 0; k < per; k++) { const q = Math.random(); this.g.set(++this.id, { x: R(clamp(50 + (k + 0.5 + s) * slot + rnd(-0.14, 0.14) * slot, 40 + w / 2, 1560 - w / 2)), y: this.top, w: R(w), lv: this.lv, k: q < 0.08 ? 2 : q < 0.1 + Math.min(0.3, c * 0.01) ? 1 : 0, on: 1 }); } // 1 = spricker, 2 = trampolin
    }
  }
  // Ett moln spricker, och en trampolin fälls ut, först när nivån man ska hoppa till finns att landa på
  kind(g) { return g.k && g.y - g.k * STEG >= TOPP ? g.k : 0; }
  move(i, x) { this.b[i].m = clamp(x, -1, 1); }
  get daze() { return true; }
  // En bot styr med samma två knappar som spelaren: vänster, höger eller ingenting. Den väljer moln efter varje landning, siktar lite snett och bommar ibland.
  bot(i, sk) {
    const b = this.b[i]; if (!this.alive[i]) return; let g = this.g.get(b.goal);
    if (!g || !g.on || b.ny) {
      b.ny = 0; g = null; let best = 1e9; for (const [id, o] of this.g) { if (!o.on || o.y < TOPP || o.lv !== b.lv + b.up) continue; const d = Math.abs(o.x - b.x) + rnd(0, 260 * (1.1 - sk)); if (d < best) { best = d; g = o; b.goal = id; } }
      if (!g) for (const [id, o] of this.g) { if (!o.on || o.lv !== b.lv) continue; const d = Math.abs(o.x - b.x); if (d < best) { best = d; g = o; b.goal = id; } } // ingen nivå ovanför än: stanna kvar
      if (g) b.off = clamp(rnd(-1, 1) * (1.45 - sk * 0.75), -1.2, 1.2) * g.w * 0.5;
    }
    const dx = g ? g.x + (g.w > 1000 ? b.x - g.x : b.off) - b.x : 0; this.move(i, Math.abs(dx) < 60 - sk * 30 ? 0 : Math.sign(dx));
  }
  update(dt) {
    const c = this.t - this.t0, r = this.r;
    this.v = this.pause || c < 1.2 ? 0 : Math.min(260, 45 + c * 3.2); // lavan går fortare med tiden, lika för alla vad de andra än gör
    const s = this.v * dt; this.top += s; for (const [id, g] of this.g) { g.y += s; if (g.y > 960 || !g.on) this.g.delete(id); } this.rows();
    const spruckna = [];
    this.b.forEach((b, i) => { // samma steg finns i public/js/own.js
      if (!this.alive[i]) return; b.vx += ((b.stun > 0 ? 0 : b.m * FART) - b.vx) * Math.min(1, 10 * dt); b.stun -= dt; b.x += b.vx * dt; if (b.x < 30 + r) { b.x = 30 + r; b.vx = 0; } if (b.x > 1570 - r) { b.x = 1570 - r; b.vx = 0; }
      const y0 = b.y + s; b.y = y0 + b.vy * dt + G * dt * dt / 2; b.vy += G * dt; if (b.vy <= 0) return;
      for (const g of this.g.values()) {
        if (g.y < TOPP || Math.abs(b.x - g.x) >= g.w / 2 + r * KANT || y0 + r > g.y + 0.5 || b.y + r < g.y) continue; // bara den som kommer uppifrån landar
        const k = this.kind(g), v = k === 2 ? FJADER : HOPP, q = Math.min(dt, (b.y + r - g.y) / b.vy); b.y = g.y - r - v * q + G * q * q / 2; b.vy = G * q - v; b.lv = g.lv; b.up = k === 2 ? 2 : 1; b.ny = 1; this.ev(k === 2 ? 'boing' : 'studs', { x: R(b.x), y: R(g.y), i }); if (k === 1) spruckna.push(g); return;
      }
    });
    for (const g of spruckna) if (g.on) { g.on = 0; this.ev('sprack', { x: g.x, y: R(g.y) }); } // två som landar samtidigt får båda sitt hopp
    this.b.forEach((b, i) => { if (this.alive[i] && b.y > LAVA - r * 0.4) { this.ev('lava', { x: R(b.x), y: LAVA, i }); this.out(i, 'Aj! Lavan var varm.'); } });
    this.checkEnd();
  }
  edge(i) { return clamp(1 - this.b[i].y / 2000, 0, 1); } // högst upp
  init() { return { topp: TOPP }; }
  selfRules() { return { m: 'skutten', r: this.r, G, HOPP, FJADER, FART, KANT, TOPP }; }
  selfAt(i) { const b = this.b[i]; return this.alive[i] ? [R1(b.x), R1(b.y), R(b.vx), R(b.vy), R(this.v)] : null; }
  snap() { const g = {}; for (const [k, o] of this.g) if (o.y > TOPP - 90 && o.on) g[k] = [o.x, R1(o.y), o.w, this.kind(o)]; return { p: this.b.map((b, i) => [R(b.x), R1(b.y), 0, this.alive[i] ? 0 : 1, R(b.vy), R(b.vx)]), g, r: this.round }; }
}
