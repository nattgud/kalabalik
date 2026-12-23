// Inkognito: alla ser likadana ut och de flesta styrs av datorn. Hitta dig själv, smält in och knuffa ut de andra spelarna.
// this.b är först spelarna (0 till n-1) och sedan datorfigurerna.
import { Arena, Survival, R, rnd, int, shuffle, grow } from './base.js';
const CALM = 4;
export default class Inkognito extends Survival(Arena) {
  static meta = { id: 'inkognito', name: 'Inkognito', rule: 'Alla ser likadana ut! Lista ut vem du är, smält in i mängden och knuffa ut de andra spelarna.', cat: 'arena', pad: 'stick', min: 2, rot: 'bredd', level: 2 };
  constructor(s) {
    super(s); this.limit = 100; this.speed = 135; this.grip = 12; this.dashV = 640; this.dashCd = 1.6; this.botRate = [0.1, 0.2]; this.hits = s.map(() => 0); this.look = [];
    this.r = this.n <= 8 ? 42 : this.n <= 18 ? 38 : 36; this.total = Math.max(this.n <= 4 ? 24 : 28, R(this.n * 1.6)); this.arena(grow(this.n, 1.5)); // alla ser hela banan, så den får inte bli för stor
    while (this.b.length < this.total) this.b.push({ ...this.b[0] }); for (const b of this.b) b.r = this.r;
    this.restart();
  }
  restart() {
    this.revive(); const [X0, Y0, X1, Y1] = this.box, cols = Math.max(8, Math.ceil(Math.sqrt(this.total * 1.6))), rows = Math.ceil(this.total / cols), cell = shuffle([...Array(cols * rows).keys()]);
    this.b.forEach((b, k) => { b.x = X0 + ((cell[k] % cols) + rnd(0.3, 0.7)) * (X1 - X0) / cols; b.y = Y0 + (Math.floor(cell[k] / cols) + rnd(0.3, 0.7)) * (Y1 - Y0) / rows; b.a = int(0, 1) * 180; b.mx = b.my = 0; b.cd = CALM; b.next = this.t + rnd(0, 1.2); b.walk = false; b.sus = null; });
    let l; do l = [int(0, 7), int(1, 15)]; while (this.look.some((o) => o[0] === l[0])); this.look.push(l); this.leave = this.t + 14; this.from = this.t; this.lunge = [];
    this.padAll({ type: 'stick', btn: 'Knuffa', icon: 'dash' }); this.ev('say', { t: 'Vem är du?' });
  }
  init() { return { r: this.r }; }
  selfRules() { return { ...super.selfRules(), full: 1 }; }
  // Alla går lika fort, annars avslöjar tummen vem som är människa
  move(i, x, y) { const l = Math.hypot(x, y), b = this.b[i]; if (l < 0.3) b.mx = b.my = 0; else { b.mx = x / l; b.my = y / l; } }
  btn(i, d) { if (d && this.doDash(i)) this.lunge.push([this.t, i]); }
  // Så går en datorfigur: några steg åt ett håll, en paus, en ny riktning. Bottarna låtsas gå likadant.
  stroll(k) {
    const b = this.b[k], [X0, Y0, X1, Y1] = this.box; if (this.t < b.next) { if (b.walk && (b.x < X0 + b.r + 6 || b.x > X1 - b.r - 6 || b.y < Y0 + b.r + 6 || b.y > Y1 - b.r - 6)) { const a = Math.atan2(this.my - b.y, this.mx - b.x) + rnd(-0.9, 0.9); this.move(k, Math.cos(a), Math.sin(a)); } return; }
    b.walk = !b.walk || Math.random() < 0.35; b.next = this.t + (b.walk ? rnd(0.4, 2.6) : rnd(0.3, 2.2)); const a = Math.random() < 0.6 ? int(0, 7) * 0.7854 : rnd(0, 6.283); this.move(k, b.walk ? Math.cos(a) : 0, b.walk ? Math.sin(a) : 0);
  }
  bot(i, sk) {
    const b = this.b[i]; if (!b.on) return; const few = this.b.length - this.n - this.gone < 5;
    // Såg någon knuffas? Då är det en spelare. Annars gissar boten på någon då och då.
    if (!b.sus) {
      const seen = this.lunge.find(([t, j]) => j !== i && t > (b.saw || 0) && this.b[j].on && Math.hypot(this.b[j].x - b.x, this.b[j].y - b.y) < 520);
      if (seen) { b.saw = seen[0]; if (Math.random() < 0.15 + sk * 0.75) b.sus = { k: seen[1], from: this.t + rnd(0.4, 1.4 - sk), to: this.t + rnd(3, 6) }; } else if (this.t > this.from + CALM && Math.random() < (few ? 0.09 : 0.006)) { const e = this.nearest(i, this.b, (o) => o.on); if (e && e.d < 480) b.sus = { k: this.b.indexOf(e.o), from: this.t, to: this.t + 4 }; }
    }
    const s = b.sus; if (!s || this.t < s.from) return this.stroll(i); const o = this.b[s.k]; if (!o.on || this.t > s.to) { b.sus = null; return; }
    const e = (1 - sk) * 0.5, a = Math.atan2(o.y - b.y, o.x - b.x) + rnd(-e, e), d = Math.hypot(o.x - b.x, o.y - b.y); this.move(i, Math.cos(a), Math.sin(a)); if (d < b.r * 2 + 75 && b.cd <= 0) { b.a = R(a * 57.3); this.btn(i, true); b.sus = null; }
  }
  touch(i, j) {
    const p = this.b[i], q = this.b[j]; if ((p.dash > 0) === (q.dash > 0) || this.pause) return; const [k, m] = p.dash > 0 ? [i, j] : [j, i], v = this.b[m]; if (v.stun > 0) return;
    if (m >= this.n) { v.stun = 2.2; this.ev('oj', { x: R(v.x), y: R(v.y) }); return; }
    v.on = false; this.hits[k]++; this.ev('ut', { x: R(v.x), y: R(v.y), i: m }); this.out(m, `${this.seats[k].name} avslöjade dig!`);
  }
  get gone() { return this.b.filter((b, k) => k >= this.n && !b.on).length; }
  update(dt) {
    for (let k = this.n; k < this.total; k++) if (this.b[k].on) this.stroll(k);
    if (this.t > this.leave) { this.leave = this.t + Math.max(1.4, 40 / this.total); const k = this.b.findIndex((b, j) => j >= this.n && b.on && b.stun <= 0); if (k > 0) { const b = this.b[k]; b.on = false; this.ev('hem', { x: R(b.x), y: R(b.y) }); } }
    this.physics(dt); this.walls(); this.lunge = this.lunge.filter(([t]) => t > this.t - 1); this.checkEnd();
  }
  edge(i) { return this.hits[i]; }
  finish() { super.finish(); this.notes.forEach((v, i) => { this.notes[i] = `${v} · ${this.hits[i]} avslöjade`; }); }
  snap() { return { p: this.b.map((_, i) => this.body(i)), k: this.look[this.look.length - 1], e: this.pause || this.over ? 1 : 0 }; }
}
