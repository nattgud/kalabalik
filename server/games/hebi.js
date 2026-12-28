// Hebi (orm på japanska): vagga mobilen från sida till sida så slingrar sig ormen, och varje byte av sida ger mer fart. Luta mer åt ett håll för att svänga med i böjarna.
// Ormar på samma väg knuffar varandra i sidled: den som har mest fart knuffar hårdast, och den som ligger bakom får köra runt. Läget räknas längs vägens mitt: ytterkurvan är inte längre än innerkurvan.
import { Game, R, R1, clamp, gauss, rnd, pick, sec, shuffle } from './base.js';
export const TAG = 0.5; // sekunder mellan två fulla byten. Vaggar man fortare ger varje byte mindre, så det lönar sig varken att hetsa eller att vara lugn
export const SVANG = 1.25, RATA = 0.35, STEG = 10; // hur fort ormen svänger på full lutning (rad/s), hur gärna den följer vägen av sig själv, avstånd mellan vägens punkter
const KRAFT = 0.25, BROMS = 0.45, FART = 65, GRAS = 0.35, SLUT = 18, TJOCK = 38, LED = 32; // TJOCK: så nära kan två ormar vara, LED: avstånd mellan kroppens leder. SLUT: sekunder kvar efter den första i mål
// Vägen: först rakt, sedan korta, skarpa böjar som blir större och tätare. Ingen är mer än 45 grader
export const BOJAR = [20, 25, 30, 35, 40, 45, 45, 45], START = 110, BRED = 124, SMAL = 84; // START: här står alla från början. BRED, SMAL: halva vägens bredd
// Åt vilket håll: två böjar i rad åt samma håll gör att de inte tar ut varandra. Den som inte svänger ska hamna i gräset
export const HALL = ['++-+-+-+'];
export function vag() {
  const hall = pick(HALL), sida = Math.random() < 0.5 ? 1 : -1, bend = []; let s = START + 230; BOJAR.forEach((g, i) => { const l = 22 + g * 2.9; /* innerkanten får aldrig vikas dubbel: kurvans radie är alltid större än halva vägen */ bend.push([s, s + l, (hall[i] === '-' ? -1 : 1) * sida * g / 57.2958]); s += l + 135 - i * 9 + rnd(-12, 12); }); const L = Math.ceil((s + 90) / STEG) * STEG;
  // Hur mycket vägen svänger vid s. Mjukt in och ut ur böjen, och jämnt däremellan
  const k = (s) => { for (const [a, b, g] of bend) if (s > a && s < b) return g / (b - a) / 0.75 * Math.min(1, (s - a) / (b - a) * 4, (b - s) / (b - a) * 4); return 0; };
  // Halva bredden vid s: extra bred vid starten, och tre smalare partier
  const smala = [0.36, 0.6, 0.83].map((q) => { const m = L * q + rnd(-50, 50); return [m - 75, m + 75]; }), mjuk = (x) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
  const w = (s) => { let v = BRED + 32 * (1 - mjuk((s - START - 90) / 170)); for (const [a, b] of smala) v -= (BRED - SMAL) * Math.min(mjuk((s - a + 80) / 80), mjuk((b + 80 - s) / 80)); return v; };
  const p = []; let x = 0, y = 0, a = 0; for (let q = 0; q <= L + 200; q += STEG) { p.push([x, y, a]); for (let j = 0; j < 5; j++) { a += k(q + (j + 0.5) * STEG / 5) * STEG / 5; x += Math.cos(a) * STEG / 5; y += Math.sin(a) * STEG / 5; } }
  const v = -Math.atan2(y, x), C = Math.cos(v), S = Math.sin(v); return { bend, smala, L, k, w, p: p.map(([x, y, a]) => [x * C - y * S, x * S + y * C, a + v]) }; // vrids så att målet ligger rakt fram på TV:n
}
export default class Hebi extends Game {
  static meta = { id: 'hebi', name: 'Hebi', rule: 'Vagga mobilen så att ormen får fart, och luta mer för att svänga med i böjarna. Knuffa gärna undan de andra. Först i mål vinner!', cat: 'bana', pad: 'slingra', min: 2, near: true, rot: 'hojd', level: 1, aktiv: true };
  constructor(s) {
    super(s); this.limit = 80; this.botRate = [0.03, 0.06]; const n = this.n, v = (this.v = vag()), rader = (this.rader = Math.min(4, Math.ceil(n / 4))); // upp till fyra delar väg. Är man fler blir det flera likadana vägar med lika många på varje, så att alla syns
    const ys = v.p.map((q) => q[1]), lo = Math.min(...ys), hojd = Math.max(...ys) - lo, bredd = v.p[v.p.length - 1][0] + 200, topp = 190, rh = 370, hog = hojd + rh * rader; this.W = R(Math.max(bredd, (hog + topp) * 16 / 9)); this.H = R(this.W * 9 / 16); // vägarna är likadana och kan ligga tätt
    const x0 = (this.W - bredd) / 2 + 60, y0 = topp + (this.H - topp - hog) / 2; this.o = Array.from({ length: rader }, (_, i) => [R(x0), R(y0 + rh * (i + 0.5) - lo)]); // var varje väg börjar
    const lott = shuffle(s.map((_, i) => i)), plats = lott.map((q) => q % rader), antal = this.o.map((_, r) => plats.filter((q) => q === r).length);
    // Startplatserna lottas, och de yttre står en aning längre fram, eftersom de har längst till vägens mitt
    // s: hur långt ormen kommit, o: hur långt från mitten (höger är plus), a: vinkel mot vägen
    this.b = s.map((_, i) => { const m = antal[plats[i]], k = Math.floor(lott[i] / rader), o = m < 2 ? 0 : (k / (m - 1) - 0.5) * 2 * Math.min(126, (m - 1) * 22); return { r: plats[i], s: START + 40 * Math.abs(o) / 100, o, fil: rnd(-55, 55), a: 0, k: 0, krock: -9, l: 0, v: 0, last: -9e9, n: 0, sd: 0, ute: 0, done: 0, at: 0, vill: 0, sagt: 0 }; });
    this.gras = s.map(() => 0); this.go = 0; this.padAll({ type: 'slingra', key: 'slingra', go: 0 });
  }
  init() { return { v: this.v.p.map(([x, y, a]) => [R1(x), R1(y), Math.round(a * 1000) / 1000]), w: this.v.p.map((_, i) => R(this.v.w(i * STEG))), o: this.o, L: this.v.L, s0: START, steg: STEG }; }
  plats(b) { const p = this.v.p, q = clamp(b.s / STEG, 0, p.length - 1.001), i = Math.floor(q), f = q - i, A = p[i], B = p[i + 1], a = A[2] + (B[2] - A[2]) * f, [ox, oy] = this.o[b.r]; return [ox + A[0] + (B[0] - A[0]) * f - Math.sin(a) * b.o, oy + A[1] + (B[1] - A[1]) * f + Math.cos(a) * b.o, a + b.a]; }
  move(i, x) { this.b[i].l = clamp(x, -1, 1); }
  // Tiden mellan bytena mäts av mobilen när den kan, så att ett ryckigt nät inte gör dem sämre
  answer(i, v) { if (v === 1 || v === -1) this.tag(i, v, this.seats[i].hit === undefined ? this.now : this.now - Math.min(0.4, (performance.now() - this.seats[i].hit) / 1000 * (this.fart || 1))); }
  tag(i, s, T) { const b = this.b[i]; if (b.done || this.t <= 0) return; const e = T - b.last; if (e < 0.09) return; b.last = T; b.v += KRAFT * Math.min(1, e / TAG); b.n++; b.sd = s; }
  // Åt vilket håll man behöver svänga nu, med hänsyn till böjen framför, var på vägen man är och vart ormen redan pekar. 0 = rakt fram
  hall(b) { const f = b.v * FART, x = (this.v.k(b.s + f * 0.4) * f - b.o / this.v.w(b.s + f * 0.6) * 0.5 - b.a * 0.8) / SVANG; return x * b.sagt > 0.1 ? b.sagt : Math.abs(x) > 0.24 ? Math.sign(x) : 0; }
  bot(i, sk) {
    const b = this.b[i]; if (b.done) return; const e = 1.1 - sk; if (!b.at) { b.at = this.t + rnd(0.2, 0.5 + e * 0.8); b.fel = 0; return; }
    for (const q of this.b) if (q !== b && q.r === b.r && !q.done && q.s > b.s + 20 && q.s < b.s + 130 && Math.abs(q.o - b.fil) < 40 && Math.random() < 0.02 + sk * 0.12) b.fil = clamp(q.o + (q.o > 0 ? -1 : 1) * rnd(52, 80), -80, 80); // kör runt den som ligger framför
    b.fel += (gauss() * e * 1.1 - b.fel) * 0.12; const sen = b.s - b.v * FART * (e * 0.55 - 0.1), k = this.v.k(sen) * b.v * FART; // den som är sämre ser böjen senare
    b.vill = (k - (b.o - clamp(b.fil, 36 - this.v.w(b.s + 50), this.v.w(b.s + 50) - 36)) / this.v.w(b.s + 40) * 0.5 - b.a * 0.7) / SVANG + b.fel; this.move(i, clamp(b.vill + b.sd * 0.4, -1, 1)); if (this.t < b.at) return;
    this.tag(i, -b.sd || 1, this.t); b.at = this.t + Math.max(0.24, 0.5 + e * 0.13 + gauss() * (0.05 + e * 0.13)); if (Math.random() < e * 0.05) b.at += rnd(0.4, 1);
  }
  update(dt) {
    if (!this.go) { this.go = 1; this.padAll({ type: 'slingra', key: 'slingra', go: 1 }); }
    this.b.forEach((b, i) => {
      if (b.done) return; const h = this.hall(b); if (h !== b.sagt) { b.sagt = h; this.pad(i, { type: 'slingra', key: 'slingra', go: 1, h }); }
      b.v *= Math.exp(-BROMS * dt); const hw = this.v.w(b.s), ute = Math.abs(b.o) > hw - (this.t - b.krock < 0.8 ? -6 : 12); if (ute && !b.ute) { this.gras[i]++; const [x, y] = this.plats(b); this.ev('gras', { i, x: R(x), y: R(y) }); } b.ute = ute || (b.ute && Math.abs(b.o) > hw - 28);
      const f = b.v * FART * (b.ute ? GRAS : 1), s0 = b.s; b.a = clamp(b.a + (b.l * SVANG * Math.min(1, b.v * 2) - this.v.k(b.s) * f - b.a * RATA) * dt, -1.1, 1.1);
      b.s += f * Math.cos(b.a) * dt; b.o += f * Math.sin(b.a) * dt; this.putta(b, b.k * dt); b.k *= Math.exp(-5 * dt); if (Math.abs(b.o) > hw + 18) { b.o = Math.sign(b.o) * (hw + 18); if (b.a * b.o > 0) b.a *= Math.exp(-6 * dt); } // staketet är mjukt: man glider längs med och kan alltid svänga in igen
      if (b.s >= this.v.L) { b.done = this.t - dt * (b.s - this.v.L) / Math.max(1e-6, b.s - s0); const [x, y] = this.plats(b); this.ev('goal', { i, x: R(x), y: R(y) }); this.pad(i, { type: 'msg', tone: 'good', big: 'I mål!', text: sec(b.done) }); if (this.b.filter((q) => q.done).length === 1) this.limit = Math.min(this.limit, this.t + SLUT); }
    });
    this.knuff(dt); if (this.b.every((b) => b.done)) this.end();
  }
  // Huvud mot huvud: båda far isär i sidled, mest den som har lägst fart. Huvud mot kropp: den som kommer bakifrån glider åt sidan. Ingen kan stoppas helt
  knuff(dt) {
    const mjuk = clamp((this.t - 1) / 2, 0, 1); if (!mjuk) return; const B = this.b; // i starten står man tätt, så där är det snällt
    for (let i = 0; i < B.length; i++) for (let j = i + 1; j < B.length; j++) {
      let p = B[i], q = B[j]; if (p.r !== q.r || p.done || q.done) continue; if (p.s > q.s) { const x = p; p = q; q = x; } const ds = q.s - p.s; if (ds > LED * 3 + TJOCK) continue; // q ligger före
      const led = Math.min(3, Math.round(ds / LED)), rest = ds - led * LED, d = p.o - q.o, nara = Math.sqrt(Math.max(0, TJOCK * TJOCK - rest * rest)) - Math.abs(d); if (nara <= 0) continue;
      const s = d ? Math.sign(d) : p.o > 0 ? -1 : 1, del = led ? 0.75 : clamp(0.5 + (q.v - p.v) * 0.8, 0.2, 0.8), ny = this.t - Math.max(p.krock, q.krock) > 0.7; // del: hur mycket av knuffen p får ta
      const m = nara * Math.min(1, dt * 14) * mjuk, kvar = m * del - Math.abs(this.putta(p, s * m * del)); this.putta(q, -s * (m * (1 - del) + kvar)); // tar kanten emot får den andra flytta sig i stället
      if (ny && mjuk > 0.6) { p.krock = q.krock = this.t; p.k += s * 130 * del; q.k -= s * 130 * (1 - del); const [x, y] = this.plats(p); this.ev('krock', { i: this.b.indexOf(p), j: this.b.indexOf(q), x: R(x), y: R(y) }); }
    }
  }
  // En knuff ensam skickar aldrig ut någon i gräset. Svarar med hur långt det blev
  putta(b, d) { const m = this.v.w(b.s) - 60, o = b.o; b.o = d > 0 ? Math.max(o, Math.min(m, o + d)) : Math.min(o, Math.max(-m, o + d)); return b.o - o; }
  finish() { this.b.forEach((b, i) => { this.scores[i] = b.done ? 1e6 - R(b.done * 100) : R(b.s * 10); this.tie[i] = b.done ? -b.done : b.s; this.notes[i] = b.done ? `I mål på ${sec(b.done)}` : `Kom ${Math.floor((b.s - START) / (this.v.L - START) * 100)} % av vägen`; }); }
  // p: x, y, vinkel, läge (2 = i gräset, 4 = i mål), antal byten, sida, fart, väg
  snap() { return { p: this.b.map((b) => { const [x, y, a] = this.plats(b); return [R1(x), R1(y), R1(a * 57.2958), b.done ? 4 : b.ute ? 2 : 0, b.n, b.sd, R(b.v * 100), R((b.s - START) / (this.v.L - START) * 1000)]; }) }; }
}
