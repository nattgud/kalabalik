// Hinderbanan: fyra våningar uppifrån och ner. Figuren springer själv, spelaren hoppar.
import { Game, rnd, pick, R, sec, ord, clamp, grow } from './base.js';
const X0 = 50, G = 1900, RUN = 235, RAD = 26, FART = 200; // FART: så lång ansats har man alltid före ett hål (0,85 s)
export default class Hinderbana extends Game {
  static meta = { id: 'hinderbana', name: 'Hinderbanan', rule: 'Du springer själv. Hoppa över allt som är i vägen och kom först i mål!', cat: 'bana', pad: 'button', min: 2, near: true, rot: 'bredd', level: 2 };
  constructor(s) {
    super(s);
    const k0 = grow(this.n, 1.5); this.W = R(1600 * k0); this.H = R(900 * k0); this.fl = [250, 455, 660, 865].map((y) => R(y * k0)); this.x1 = this.W - 50; const LEN = (this.len = this.x1 - X0); // fler spelare: längre våningar
    this.limit = R(85 * k0);
    this.botRate = [0.03, 0.05];
    // Hinder i sträcka längs våningen. Högre våning (senare) är svårare.
    this.obs = [];
    this.fl.forEach((y, f) => {
      const k = Math.floor((3 + Math.min(1, f)) * k0), gap = (LEN - 420) / k; let prev = '', last = 100; // last: förra hindret, eller där man landar när våningen börjar
      for (let j = 0; j < k; j++) {
        const s0 = 270 + gap * j + rnd(0, gap - 200);
        const type = pick(['spik', 'grop', 'mur', ...(f > 0 ? ['boll', 'såg'] : [])].filter((t) => t !== prev && (t !== 'grop' || s0 - last >= 250))); prev = type; last = s0; // hål bara där man hinner landa och ta sats
        this.obs.push({ f, s: R(s0), type, w: type === 'grop' ? R(rnd(80, 105 + f * 8)) : type === 'mur' ? 40 : 34, ph: rnd(0, 6), v: rnd(1.5, 2.1) });
      }
    });
    this.p = s.map((_, i) => ({ f: 0, s: -(i % 8) * 16 - (i % 3) * 5, h: 0, vh: 0, st: 0, tm: 0, inv: 0, hold: false, done: 0, cp: 0, q: 0 }));
    this.finished = 0;
    this.skillErr = s.map(() => 0);
    this.padAll({ type: 'button', label: 'Hoppa', sub: 'Håll inne för att hoppa högre', icon: 'up' });
  }
  init() { return { floors: this.fl, x0: X0, x1: this.x1, obs: this.obs.map((o) => ({ f: o.f, x: this.wx(o.f, o.s), w: o.w, type: o.type })) }; }
  wx(f, s) { return R(f % 2 ? this.x1 - s : X0 + s); }
  pos(o) { // läge för rörliga hinder: [sträcka, höjd]
    if (o.type === 'boll') return [o.s + Math.sin(this.t * o.v + o.ph) * 65, 24];
    if (o.type === 'såg') return [o.s, 26 + 66 * (1 + Math.sin(this.t * o.v * 1.2 + o.ph))];
    return [o.s, 0];
  }
  btn(i, d) { const p = this.p[i]; p.hold = d; if (d) p.q = this.t + 0.12; }
  bot(i, skill) {
    const p = this.p[i], miss = () => { this.skillErr[i] = rnd(-34, 26) * (1.15 - skill); }; if (p.done) return;
    if (p.st) { miss(); p.wall = 0; return; } // nytt försök, ny tajming: annars görs samma miss om och om igen
    let want = false, wall = false;
    for (const o of this.skal ? [...this.obs, ...this.skal] : this.obs) { // skal: bananskal från sabotage
      if (o.f !== p.f) continue;
      const [s, h] = this.pos(o), d = s - o.w / 2 - p.s;
      if (o.type === 'såg' && h > 92) continue;
      if (d > 8 && d < 42 + this.skillErr[i]) want = true;
      if (o.type === 'mur' && d > 0 && d < RAD + 11) wall = true;
    }
    // Står still mot en låda: kommer på det efter en stund och hoppar
    if (!wall) p.wall = 0; else if (!p.wall) p.wall = this.t + rnd(0.2, 0.8 - skill * 0.6); else if (this.t > p.wall) { want = true; p.wall = 0; }
    if (want && p.h <= 0) { this.btn(i, true); miss(); } else if (p.vh < 0) p.hold = false;
  }
  // Närmaste plats bakåt där man kan börja om: med full ansats före hål, och inte inuti en låda
  safe(f, s) {
    for (let again = true; again;) { again = false; for (const o of this.obs) { if (o.f !== f || (o.type !== 'grop' && o.type !== 'mur')) continue; const pit = o.type === 'grop', a = o.s - o.w / 2 - (pit ? FART : 90), b = o.s + o.w / 2 + (pit ? 6 : RAD + 6); if (s > a && s < b) { s = a; again = true; } } }
    return Math.max(0, s);
  }
  // Efter en krock: en bit bakåt, men inte tillbaka över ett hål man redan klarat
  back(p, d) { let s = Math.max(0, p.s - d); for (const o of this.obs) if (o.f === p.f && o.type === 'grop') { const b = o.s + o.w / 2 + 6; if (b > s && b <= p.s) s = b; } return this.safe(p.f, s); }
  hit(i, back = 70) { const p = this.p[i]; if (p.inv > 0) return; p.st = 1; p.tm = 0.65; p.inv = 1.7; p.s = this.back(p, back); p.h = 0; p.vh = 0; this.ev('hit', { x: this.wx(p.f, p.s), y: this.fl[p.f] - 26, i }); }
  update(dt) { this.spring(dt / 2); this.spring(dt / 2); } // samma steg (1/60 s) som mobilen i public/js/own.js, så att hoppen blir lika höga
  spring(dt) {
    const LEN = this.len;
    this.p.forEach((p, i) => {
      if (p.done) return;
      p.inv -= dt;
      if (p.st) { p.tm -= dt; if (p.st === 2) p.h -= 620 * dt; if (p.tm <= 0) { if (p.st === 2) { p.s = this.safe(p.f, p.cp); p.h = 0; p.inv = 1.2; } p.st = 0; p.vh = 0; } return; }
      const ground = this.ground(p);
      if (p.h <= ground + 1 && p.q > this.t && p.vh <= 0) { p.vh = 670; p.q = 0; p.h = ground + 1; this.ev('jump', { x: this.wx(p.f, p.s), y: this.fl[p.f] - p.h, i }); }
      p.vh -= G * (p.vh > 0 && !p.hold ? 1.9 : 1) * dt;
      p.h += p.vh * dt;
      let ns = p.s + RUN * dt;
      for (const o of this.obs) if (o.f === p.f && o.type === 'mur' && p.h < 50 && ns + RAD > o.s - o.w / 2 && p.s + RAD <= o.s - o.w / 2 + 3) ns = p.s;
      p.s = ns;
      const g = this.ground(p);
      if (g === -999) { if (p.h < -14) { p.st = 2; p.tm = 0.55; this.ev('fall', { x: this.wx(p.f, p.s), y: this.fl[p.f], i }); return; } } else if (p.h <= g) { p.h = g; p.vh = Math.max(0, p.vh); if (g === 0) p.cp = p.s; }
      if (p.inv <= 0) for (const o of this.obs) {
        if (o.f !== p.f || o.type === 'grop' || o.type === 'mur') continue;
        const [s, h] = this.pos(o), d = Math.abs(s - p.s);
        if (o.type === 'spik' ? d < 28 && p.h < 30 : Math.hypot(d, p.h + RAD - h) < RAD + 18) { this.hit(i); break; }
      }
      if (p.s >= LEN) {
        if (p.f === 3) { p.done = ++this.finished; this.tie[i] = p.s - LEN; p.s = LEN; p.h = 0; this.scores[i] = 1e6 - this.t; this.notes[i] = sec(this.t); this.ev('goal', { x: this.wx(3, LEN), y: this.fl[3] - 65, i }); this.pad(i, { type: 'msg', tone: 'good', big: `${ord(p.done)} i mål!`, text: 'Snyggt sprunget.' }); if (this.finished === 1) this.limit = Math.min(this.limit, this.t + 22); if (this.finished === this.n) this.end(); }
        else { p.f++; p.s = 0; p.h = 150; p.vh = 0; p.cp = 0; }
      }
    });
  }
  selfRules() { return { m: 'hinderbana' }; }
  selfAt(i) { const p = this.p[i]; return p.done ? null : [p.f, Math.round(p.s * 10) / 10, R(p.h), R(p.vh), Math.max(0, p.q - this.t), p.st, p.tm]; }
  ground(p) {
    for (const o of this.obs) {
      if (o.f !== p.f) continue;
      const d = Math.abs(p.s - o.s);
      if (o.type === 'grop' && d < o.w / 2 - 5) return -999;
      if (o.type === 'mur' && d < o.w / 2 + 12 && p.h >= 48) return 54;
    }
    return 0;
  }
  finish() { const LEN = this.len; this.p.forEach((p, i) => { if (!p.done) { this.scores[i] = p.f * LEN + p.s; this.notes[i] = `${R(clamp((p.f * LEN + p.s) / (4 * LEN), 0, 1) * 100)} % av banan`; } }); }
  snap() {
    return { p: this.p.map((p) => [this.wx(p.f, p.s), R(this.fl[p.f] - p.h), p.f % 2 ? 180 : 0, p.done ? 4 : p.st, p.inv > 0 ? 1 : 0]),
      o: this.obs.map((o) => { const [s, h] = this.pos(o); return [this.wx(o.f, s), R(this.fl[o.f] - h)]; }) };
  }
}
