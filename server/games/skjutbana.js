// Skjutbanan: mobilens kamera är siktet. Mobilen räknar själv ut var på TV:n den pekar (public/js/sikte.js) och skickar platsen.
// Finns bara när man spelar på en TV (meta.tv). Rutorna i TV:ns hörn är det kameran letar efter, så där får inget annat ritas.
import { Game, R, rnd, clamp, pick, gauss } from './base.js';
const TID = 45, PROV = 14, LADDA = 0.32, DELAT = 0.15, HJALP = 26; // sekunder: speltid, längsta tid att hitta TV:n, mellan två skott, och hur länge en träffad tavla räknas även för den som sköt nästan samtidigt. HJALP: så nära räcker det att träffa. Kaninen måste man träffa mitt på
const SORT = [{ r: 68, p: 1, d: [4, 6] }, { r: 60, p: 2, d: [4.5, 6.5], v: 105 }, { r: 50, p: 3, d: [2.4, 3.4] }, { r: 64, p: -2, d: [3, 4.5] }]; // burk, anka som åker, guldstjärna, kanin (skjut inte!)
export default class Skjutbana extends Game {
  static meta = { id: 'skjutbana', name: 'Skjutbanan', rule: 'Sikta på TV:n genom mobilens kamera och tryck för att skjuta. Skjut inte kaninen! Flest poäng vinner.', cat: 'tajming', pad: 'sikta', min: 2, rot: 'bredd', level: 2, aktiv: true, kamera: true, tv: true };
  constructor(s) {
    super(s); this.limit = 999; this.st = 'prov'; this.botRate = [0.05, 0.1]; this.T = []; this.nr = 0; this.fyll = 0; this.skott = s.map(() => 0); this.traff = s.map(() => 0); this.sist = s.map(() => -9);
    this.a_ = s.map((q, i) => ({ x: 400 + 800 * ((i + 0.5) / this.n), y: 450, on: !!q.bot, sett: !!q.bot })); this.brain = s.map(() => ({ t: 0 })); this.antal = Math.min(9, 4 + Math.floor(this.n / 4)); this.visa();
  }
  visa(i) { const f = (j) => ({ type: 'sikta', key: 'sikta', go: this.st === 'spel' ? 1 : 0, p: this.scores[j] }); if (i === undefined) this.padAll(f); else this.pad(i, f(i)); }
  // Mobilen skickar siktet i -1…1. (-1, -1) betyder att den inte ser TV:n
  move(i, x, y) { const a = this.a_[i]; if (x <= -1 && y <= -1) { a.on = false; return; } a.on = a.sett = true; a.x = R(800 + x * 800); a.y = R(450 + y * 450); }
  answer(i, v) { if (!Array.isArray(v) || !Number.isFinite(v[0]) || !Number.isFinite(v[1])) return; const x = clamp(v[0], 0, 1600), y = clamp(v[1], 0, 900); Object.assign(this.a_[i], { x: R(x), y: R(y), sett: true }); this.skjut(i, x, y); }
  plats(m, t) { return [m.v ? clamp(m.x + m.v * (t - m.t0), 280, 1320) : m.x, m.y]; }
  skjut(i, x, y) {
    if (this.over || this.now < this.sist[i] + LADDA - 0.15) return; this.sist[i] = Math.max(this.now, this.sist[i] + LADDA); /* nätet kan hacka: ett skott får komma lite tidigt, men inte fler än LADDA tillåter i längden */ if (this.st !== 'spel') return this.ev('skott', { i, x: R(x), y: R(y), p: 0 });
    this.skott[i]++; const t = this.t - this.lag(i); let best = null, bd = 1;
    for (const m of this.T) { if (m.by.includes(i) || t < m.t0 - 0.05) continue; const [mx, my] = this.plats(m, m.hit ? Math.min(t, m.hit) : t), d = Math.hypot(x - mx, y - my) / (m.k === 3 ? m.r - 6 : m.r + HJALP); if (d < bd) { bd = d; best = m; } }
    const p = best ? SORT[best.k].p : 0; if (best) { best.hit ||= this.t; best.by.push(i); this.scores[i] += p; if (p > 0) this.traff[i]++; this.visa(i); } this.ev('skott', { i, x: R(x), y: R(y), p });
  }
  ny() {
    const s = this.t - this.t0, u = Math.random(), k = u < 0.13 && s > 4 ? 3 : u < 0.28 ? 2 : u < 0.55 ? 1 : 0, S = SORT[k];
    for (let f = 0; f < 40; f++) { const x = k === 1 ? pick([285, 1315]) : R(rnd(310, 1290)), y = R(rnd(250, 770)); if (this.T.some((m) => { const [a, b] = this.plats(m, this.t); return Math.hypot(a - x, b - y) < m.r + S.r + 26 || (k === 1 && m.k === 1 && Math.abs(m.y - y) < 150); })) continue; const v = k === 1 ? (x < 800 ? S.v : -S.v) : 0; this.T.push({ id: ++this.nr, x, y, r: S.r, k, v, t0: this.t, slut: this.t + (v ? 1030 / S.v : rnd(...S.d)), hit: 0, by: [] }); return; }
  }
  bot(i, sk) {
    const b = this.brain[i], a = this.a_[i]; if (this.st !== 'spel') { a.x = clamp(a.x + rnd(-30, 30), 300, 1300); a.y = clamp(a.y + rnd(-30, 30), 250, 780); return; }
    let m = this.T.find((q) => q.id === b.id && !q.hit); if (!m) { const l = this.T.filter((q) => !q.hit && (q.k !== 3 || Math.random() < 0.06)); if (!l.length || this.t < b.t) return; m = pick(l); b.id = m.id; b.t = this.t + rnd(0.9, 2.3 - sk); b.e = [gauss(), gauss()].map((g) => g * (94 - sk * 54)); }
    const [x, y] = this.plats(m, this.t), k = 0.22; a.x = R(a.x + (x + b.e[0] - a.x) * k); a.y = R(a.y + (y + b.e[1] - a.y) * k);
    if (this.t > b.t) { b.id = 0; b.t = this.t + rnd(0.35, 1.1 - sk * 0.4); this.skjut(i, x + b.e[0], y + b.e[1]); }
  }
  update() {
    if (this.st === 'prov') { if (this.t > 2.6 && (this.a_.every((a) => a.sett) || this.t > PROV)) { this.st = 'spel'; this.t0 = this.t; this.limit = this.t + TID; this.visa(); this.ev('go'); } return; }
    this.T = this.T.filter((m) => { if (m.hit) { if (this.t - m.hit < DELAT) return true; this.ev('ner', { x: R(this.plats(m, m.hit)[0]), y: m.y, k: m.k }); return false; } return this.t < m.slut; });
    if (this.T.length < this.antal && this.t > this.fyll && this.left > 1.5) { this.ny(); this.fyll = this.t + (this.T.length < this.antal / 2 ? 0.12 : 0.4); }
  }
  get left() { return this.st === 'prov' ? 500 : Math.max(0, this.limit - this.t); }
  finish() { this.scores.forEach((p, i) => { const s = this.skott[i]; this.tie[i] = s ? this.traff[i] / s : 0; this.notes[i] = `${p} poäng, ${this.traff[i]} träffar på ${s} skott`; }); }
  snap() { return { p: this.a_.map((a) => [a.x, a.y, 0, 0, a.on ? 1 : 0, a.sett ? 1 : 0]), s: this.st, g: this.scores, m: this.T.map((m) => { const [x, y] = this.plats(m, m.hit || this.t); return [R(x), y, m.k, m.id, m.hit ? 1 : 0, R(Math.min(1, (this.t - m.t0) / 0.2, (m.slut - this.t) / 0.2) * 10)]; }) }; }
}
