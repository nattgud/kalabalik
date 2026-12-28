// Telefonens rörelsesensorer: lutning (Kulan, Servitören, Lindansaren), hur mycket mobilen rör sig (Frys!), när den dras (Vilda västern) i vilken takt den slår (Dirigenten), när den byter sida (Hebi) och kast (Bowlingen).
// Allt mäts i riktiga enheter (grader, m/s²) mot mobilens eget nolläge, så att ingen telefon är bättre än en annan.
const O = window.DeviceOrientationEvent, M = window.DeviceMotionEvent, IOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const KEY = 'kalabalik.tumme', FULL = 20, DEAD = 1.8; // grader: fullt utslag, och hur mycket man får darra utan att något händer
const ACC = 1.5, VRID = 45; // så mycket (m/s², grader/s) räknas som att röra sig. En hand som försöker stå still ligger på ungefär en femtedel
const now = () => performance.now(), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], unit = (v) => { const l = Math.hypot(...v) || 1; return v.map((x) => x / l); };
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
let thumb = false; try { thumb = localStorage.getItem(KEY) === '1'; } catch {}

class Sensor {
  constructor() { this.up = null; this.upAt = this.moveAt = -9e9; this.idx = this.nu = 0; this.floor = 0.3; this.last = []; this.said = ''; this.quiet = 0; this.subs = new Set(); this.on = false; this.g = null; this.win = [0, 0, 0]; this.vinkel = null; /* bildens läge när vändknappen har låst det */ }
  get touch() { return navigator.maxTouchPoints > 0; }
  get thumb() { return thumb; } // spelaren har valt knappar i stället för rörelse
  set thumb(v) { thumb = v; try { localStorage.setItem(KEY, v ? '1' : '0'); } catch {} }
  get tilts() { return !thumb && this.touch && now() - this.upAt < 900; } // lutningen kommer in just nu
  get moves() { return !thumb && this.touch && now() - this.moveAt < 900; }
  get works() { return this.touch && now() - this.upAt < 900; }
  // iPhone kräver ett ja från spelaren, och frågan får bara ställas när man trycker på något
  get asks() { return !this.works && this.touch && this.said !== 'nej' && typeof O?.requestPermission === 'function'; }
  get denied() { return this.said === 'nej'; }
  async ask() {
    this.start(); if (!this.asks) return this.works;
    try { const r = await Promise.all([O.requestPermission(), M?.requestPermission?.() ?? 'granted']); this.said = r.every((x) => x === 'granted') ? 'ja' : 'nej'; } catch { return false; } // inget tryck bakom frågan: försök igen vid nästa
    if (this.said === 'ja') { this.stop(); this.start(); await new Promise((r) => setTimeout(r, 350)); } return this.works;
  }
  start() { if (this.on || TVLIKE) return; this.on = true; addEventListener('deviceorientation', this.o); addEventListener('devicemotion', this.m); }
  stop() { if (!this.on) return; this.on = false; removeEventListener('deviceorientation', this.o); removeEventListener('devicemotion', this.m); this.upAt = this.moveAt = -9e9; this.up = null; this.last = []; }
  // Vilket håll som är uppåt, sett från mobilen: x = åt höger på skärmen, y = mot mobilens överkant, z = ut från skärmen
  o = (e) => { if (e.beta === null || e.gamma === null || e.beta === undefined) return; this.oAt = now(); const b = e.beta / 57.2958, g = e.gamma / 57.2958; this.put([-Math.cos(b) * Math.sin(g), Math.sin(b), Math.cos(b) * Math.cos(g)]); };
  put(u) {
    const t = now(), k = this.up && t - this.upAt < 200 ? 1 - Math.exp(-(t - this.upAt) / 22) : 1; this.up = unit(this.up ? this.up.map((v, i) => v + (u[i] - v) * k) : u); this.upAt = t;
    this.last.push([t, this.up]); while (this.last[0][0] < t - 500) this.last.shift(); for (const f of this.subs) f(t);
  }
  m = (e) => {
    const t = now(), dt = Math.min(0.1, (t - this.moveAt) / 1000), a = e.accelerationIncludingGravity, l = e.acceleration, r = e.rotationRate; let v = null;
    if (a && a.x !== null && a.x !== undefined) {
      const q = [a.x, a.y, a.z], s = IOS ? -1 : 1; this.g = this.g && t - this.moveAt < 500 ? this.g.map((x, i) => x + (q[i] - x) * (1 - Math.exp(-dt / 0.25))) : q; v = Math.hypot(...q.map((x, i) => x - this.g[i]));
      this.g2 = this.g2 && t - this.moveAt < 500 ? this.g2.map((x, i) => x + (q[i] - x) * (1 - Math.exp(-dt / 0.07))) : q;
      if (t - (this.oAt || -9e9) > 600) this.put(unit(this.g2.map((x) => x * s))); // saknas lutningen räknas den fram ur tyngdkraften. iPhone har omvända tecken
    }
    if (l && l.x !== null && l.x !== undefined) v = Math.hypot(l.x, l.y, l.z); if (v === null) return;
    // Rörelsen som sex tal: framåt, åt sidan, uppåt och vridningen åt tre håll (Dirigenten). Saknas acceleration utan tyngdkraft räknas den fram
    this.vec = [...(l && l.x !== null && l.x !== undefined ? [l.x, l.y, l.z] : a ? [a.x, a.y, a.z].map((x, i) => x - this.g[i]) : [0, 0, 0]).map((x) => x / 3), ...(r && r.alpha !== null && r.alpha !== undefined ? [r.alpha, r.beta, r.gamma].map((x) => x / 60) : [0, 0, 0])];
    const w = r && r.alpha !== null && r.alpha !== undefined ? Math.hypot(r.alpha, r.beta, r.gamma) : 0, raw = Math.max(v / ACC, w / VRID);
    this.moveAt = t; this.nu = Math.max(0, raw - this.floor); if (t < this.quiet) return; // mobilen vibrerar själv: räkna inte det
    this.idx += (raw - this.idx) * (1 - Math.exp(-dt / 0.05));
    // Mobilens eget brus: det stillaste den varit under en halv sekund
    const W = this.win; W[0] += dt; W[1] += raw * dt; if (W[0] > 0.5) { this.floor = Math.min(this.floor, W[1] / W[0]); W[0] = W[1] = 0; }
    for (const f of this.subs) f(t);
  };
  // Hur mycket mobilen rör sig: 1 = det syns att man rör sig
  get move() { return Math.max(0, this.idx - this.floor); }
  mean() { const s = [0, 0, 0]; for (const [, u] of this.last) for (let i = 0; i < 3; i++) s[i] += u[i]; return this.last.length ? unit(s) : this.up || [0, 0, 1]; }
  // Har handen hållit mobilen någorlunda still den senaste halva sekunden?
  get still() { const m = this.mean(); return this.last.length > 3 && this.last.every(([, u]) => turned(u, m) < 7); }
  // Hur mobilen hålls när nolläget tas. Hålls den på tvären eller upp och ner mot bilden (låst rotation) gäller handens höger, inte bildens.
  // Ligger man på rygg med skärmen neråt är höger kant bort från en själv fortfarande höger.
  grip(z) { const [x, y, d] = this.flat(z), side = Math.abs(x) > 0.6 && Math.abs(y) < 0.45; return { q: side ? (x > 0 ? 1 : 3) : y < -0.6 ? 2 : 0, s: d < -0.7 ? -1 : 1 }; }
  // Lutningen i skärmens riktningar (radianer). Höger kant ner = plus, närmaste kanten ner = plus.
  angles(u, { q, s } = { q: 0, s: 1 }) { let [x, y, z] = this.flat(u); if (q === 1) [x, y] = [-y, x]; else if (q === 3) [x, y] = [y, -x]; else if (q === 2) [x, y] = [-x, -y]; return [Math.atan2(-x, Math.hypot(y, z)) * s, Math.atan2(y, z)]; }
  flat(u) { const a = (this.vinkel ?? window.screen.orientation?.angle ?? window.orientation ?? 0) / 57.2958, c = Math.cos(a), s = Math.sin(a), x = u[0] * c - u[1] * s, y = u[0] * s + u[1] * c; return [x, y, u[2]]; }
  // Lutningen åt sidan i grader från nolläget
  sida(zero) { if (!this.up) return 0; const g = this.grip(zero); return wrap(this.angles(this.up, g)[0] - this.angles(zero, g)[0]) * 57.2958; }
  // Samma utslag som en styrspak: 0 i nolläget, 1 vid FULL grader, aldrig mer
  stick(zero) {
    if (!this.up) return [0, 0]; const g = this.grip(zero), [a, b] = this.angles(this.up, g), [c, d] = this.angles(zero, g); let x = (a - c) * 57.2958, y = wrap(b - d) * 57.2958; const l = Math.hypot(x, y); if (l < DEAD) return [0, 0];
    const k = Math.min(1, (l - DEAD) / (FULL - DEAD)) / l; return [x * k, y * k];
  }
}
const TVLIKE = new URLSearchParams(location.search).has('tv');
export const sens = new Sensor();
export const turned = (a, b) => Math.acos(Math.max(-1, Math.min(1, dot(a, b)))) * 57.2958; // grader mellan två lägen

// Frys!: säger till när mobilen börjar och slutar röra sig. say(rör sig, hur många ms sedan det egentligen hände)
export class Dance {
  constructor(say) { this.say = say; this.on = false; this.low = 0; this.high = 0; }
  step(t) {
    const m = sens.move; if (m > 0.6) this.low = 0; else this.low ||= t; if (m < 0.6) this.high = 0; else this.high ||= t;
    if (!this.on && m > 1) { this.on = true; this.say(true, t - (this.high || t)); } else if (this.on && this.low && t - this.low > 300) { this.on = false; this.say(false, t - this.low); }
  }
}
// Vilda västern: mobilen hänger rakt ner och rycks upp. Tiden räknas från när den lämnade hölstret, inte från när armen var uppe.
// Hänger den på något annat sätt (på tvären, i en ficka, vågrätt) duger det också, bara den hålls still en stund. Ingen ska fastna på hur man håller.
let fritt = false; // spelaren har redan visat att hen håller på sitt eget sätt
export class Draw {
  constructor(say) { this.say = say; this.ref = null; this.since = 0; this.low = 0; this.done = false; this.t0 = 0; } // say('in' | 'ut' | 'drag', ms sedan ryckets början)
  step(t) {
    const u = sens.up; if (this.done || !u) return; this.t0 ||= t;
    if (!this.ref) {
      const ner = Math.abs(u[1]) >= 0.7, duger = ner || fritt || t - this.t0 > 4000;
      if (!duger || !this.near || turned(u, this.near) > 15) { this.near = u; this.since = t; return; }
      if (t - this.since > (ner ? 450 : 1000)) { this.ref = u; this.low = t; this.egen = !ner; if (!ner) fritt = true; this.say('in'); } return;
    }
    const a = turned(u, this.ref); if (a < 12) { this.low = t; this.ref = unit(this.ref.map((v, i) => v + (u[i] - v) * 0.01)); return; }
    if (a < 45) { if (t - this.low > 1100) this.drop(); return; } // sakta uppåt är att titta på skärmen, inte att dra
    if (t - this.low > 1100 || (this.egen && u[1] < this.ref[1] - 0.3)) return this.drop(); // den som sänker armen till slut drar inte
    this.done = true; this.say('drag', t - this.low);
  }
  drop() { this.ref = this.near = null; this.say('ut'); }
}
// Dirigenten: tiden mellan slagen i ms, ur rörelsen under några sekunder. s = [[tid, sens.vec], …]
// Vi letar efter den tid efter vilken rörelsen upprepar sig bäst. Då spelar det ingen roll åt vilket håll man slår, hur stort eller hur man håller mobilen.
export function takt(s) {
  const n = s.length, H = 20; if (n < 24) return 0; const t0 = s[0][0], N = Math.floor((s[n - 1][0] - t0) / H); if (N < 110) return 0;
  const X = []; for (let i = 0, j = 0; i < N; i++) { const t = t0 + i * H; while (j < n - 2 && s[j + 1][0] < t) j++; const [a, u] = s[j], [b, v] = s[j + 1], k = b > a ? Math.min(1, (t - a) / (b - a)) : 0; X.push(u.map((x, q) => x + (v[q] - x) * k)); }
  const m = X[0].map((_, q) => X.reduce((a, x) => a + x[q], 0) / N); let e = 0; for (const x of X) for (let q = 0; q < 6; q++) { x[q] -= m[q]; e += x[q] * x[q]; } if (Math.sqrt(e / N) < 0.2) return 0; // mobilen är nästan stilla
  const L = Math.min(Math.floor(N * 0.62), 220), E = [0]; X.forEach((x, i) => E.push(E[i] + x.reduce((a, v) => a + v * v, 0)));
  const r = [1]; for (let l = 1; l <= L; l++) { let a = 0; for (let i = 0; i + l < N; i++) { const x = X[i], y = X[i + l]; for (let q = 0; q < 6; q++) a += x[q] * y[q]; } r.push(a / Math.sqrt((E[N - l] * (E[N] - E[l])) || 1)); }
  let best = -9, P = 0; for (let p = 340; p <= 1000; p++) { let a = 0, k = 1; for (; k * p / H < L; k++) { const l = k * p / H, i = Math.floor(l); a += r[i] + (r[i + 1] - r[i]) * (l - i); } a /= k - 1; if (a > best) { best = a; P = p; } } return P;
}
// Samma sak ur tryck på en knapp: en rak linje genom slagen, så att ett enda slarvigt tryck inte avgör
export function tryckTakt(t) {
  if (t.length < 4) return 0; const d = t.slice(1).map((x, i) => x - t[i]), M = [...d].sort((a, b) => a - b)[d.length >> 1]; const P = [[0, t[0]]]; let last = t[0], n = 0; for (const x of t.slice(1)) { if (x - last < M * 0.5) continue; n += Math.max(1, Math.round((x - last) / M)); last = x; P.push([n, x]); } // ett missat slag är två takter, ett dubbeltryck räknas inte
  if (P.length < 4) return 0; const a = P.reduce((s, p) => s + p[0], 0) / P.length, b = P.reduce((s, p) => s + p[1], 0) / P.length; return P.reduce((s, p) => s + (p[0] - a) * (p[1] - b), 0) / P.reduce((s, p) => s + (p[0] - a) ** 2, 0);
}

// Hebi: vaggar man mobilen åt sidorna får ormen fart, och dit man lutar svänger den. say(1 = höger, -1 = vänster) för varje tag, lut = -1 till 1
// Ett tag är varje gång mobilen vänder och vrids minst VICK grader åt andra hållet, var den än lutar just då. Då kan man få fart samtidigt som man svänger, och ingen arm är bättre än någon annan.
const VICK = 6.5, LUT = 22;
export class Sling {
  constructor(say) { this.say = say; this.nolla(); }
  nolla() { this.zero = null; this.t0 = this.o = this.x = this.hall = this.ut = this.lut = 0; }
  step(t) {
    this.t0 ||= t; if (!this.zero) { if ((sens.still && t - this.t0 > 250) || t - this.t0 > 1200) { this.zero = sens.mean(); this.at = t; } return; }
    const x = (this.x = sens.sida(this.zero)), dt = Math.min(200, t - this.at); this.at = t; this.o += (x - this.o) * dt / 40000; // mitten följer sakta med om man byter grepp
    const l = x - this.o; this.lut = Math.abs(l) < 3 ? 0 : Math.max(-1, Math.min(1, (l - Math.sign(l) * 3) / (LUT - 3)));
    if (this.hall ? (x - this.ut) * this.hall > 0 : Math.abs(x) < Math.abs(this.ut)) this.ut = x; // så långt man har vickat åt det här hållet
    if (Math.abs(x - this.ut) >= VICK) { const s = Math.sign(x - this.ut); this.hall = s; this.ut = x; this.say(s); }
  }
}
// Retromania: siktet följer lutningen direkt. Rakt fram är så som man höll mobilen när spelet började, och mitten följer mycket sakta med om man byter grepp
export class Sikte {
  constructor() { this.nolla(); }
  nolla() { this.zero = null; this.t0 = 0; this.o = 0; this.v = 0; }
  step(t) {
    this.t0 ||= t; if (!this.zero) { this.v = 0; if (t - this.t0 > 250 && (sens.still || t - this.t0 > 1500)) { this.zero = sens.mean(); this.at = t; } return; }
    const x = sens.sida(this.zero), dt = Math.min(200, t - this.at); this.at = t; if (Math.abs(x - this.o) > 32) this.o += (x - this.o - Math.sign(x - this.o) * 32) * dt / 900; // långt utanför har man vänt på handen: flytta med mitten
    const m = Math.max(-1, Math.min(1, (x - this.o) / 26)); this.v += (m - this.v) * (1 - Math.exp(-dt / (25 + 70 * Math.max(0, 1 - Math.abs(m - this.v) * 8)))); // små darrningar jämnas ut, stora rörelser går rakt igenom
  }
}
// Bowlingen: sikta lugnt genom att luta, lås siktet, svinga och släpp. Siktet tas från strax innan man tryckte, så att varken trycket eller svingen flyttar det.
export class Kast {
  constructor() { this.zero = null; this.t0 = 0; this.v = 0; this.at = 0; this.h = []; this.sv = null; }
  step(t) {
    this.t0 ||= t; if (this.sv) { if (sens.up) this.sv.push([t, sens.up]); while (this.sv.length > 2 && this.sv[0][0] < t - 1100) this.sv.shift(); return; }
    if (!this.zero) { if (t - this.t0 > 250 && (sens.still || t - this.t0 > 1500)) { this.zero = sens.mean(); this.at = t; } return; }
    const x = Math.max(-1, Math.min(1, sens.sida(this.zero) / SIKTE)); this.v += (x - this.v) * (1 - Math.exp(-(t - this.at) / 110)); this.at = t; this.h.push([t, this.v]); while (this.h[0][0] < t - 700) this.h.shift();
  }
  las(t) { const a = this.h.filter(([q]) => q > t - 330 && q < t - 70); this.v = a.length ? a.reduce((s, q) => s + q[1], 0) / a.length : this.v; this.sv = []; return this.v; }
  // Hur många grader mobilen vridits som mest under svingen. Från 45 grader är det full fart: ingen behöver slå hårt, och alla telefoner ger samma fart.
  get grader() { let m = 0; const a = this.sv || []; for (let i = 0; i < a.length; i += 2) for (let j = i + 1; j < a.length; j += 2) m = Math.max(m, turned(a[i][1], a[j][1])); return m; }
  get kraft() { return Math.max(0, Math.min(1, (this.grader - 12) / 33)); }
  slapp() { this.sv = null; this.h = []; this.at = now(); }
}
const SIKTE = 24; // graders lutning till siktets ytterkant

// Häll saften: hur mycket mobilen lutar jämfört med hur den hölls från början bestämmer hur fort det rinner. Framåt och åt sidorna häller man, bakåt mot sig själv rinner ingenting.
export const FLODE = 0.36; // glas i sekunden på full lutning (samma som i server/games/saft.js)
export const RINN = 12, FULLT = 48; // grader: där det börjar rinna, och där det rinner som fortast
export class Hall {
  constructor(key) { this.key = key; this.zero = this.fore = null; this.foreT = this.vill = 0; this.t = 0; this.v = 0; this.q = 0; this.fas = 0; this.max = 0; }
  // Grader från nolläget. Bakåt (överkanten mot en själv) blir minus
  lutning() {
    const u = sens.up || this.zero, z = this.zero, g = sens.grip(z), [a, b] = sens.angles(u, g), [c, d] = sens.angles(z, g), sida = wrap(a - c), fram = wrap(d - b), k = fram / (Math.hypot(sida, fram) || 1); // k: 1 rakt fram, 0 rakt åt sidan, -1 rakt bakåt
    return turned(u, z) * Math.max(-1, Math.min(1, (k + 0.62) / 0.2));
  }
  // Före start: kom ihåg hur mobilen hålls, så att det rinner direkt när man lutar den
  vila(t) { if (sens.up && sens.still) { this.fore = sens.mean(); this.foreT = t; } }
  // vill: 0–1 från knappen, annars läses lutningen
  step(t, vill) {
    const dt = Math.min(0.1, (t - (this.t || t)) / 1000); this.t = t; if (vill === undefined) { if (!this.zero) { if (!sens.up) return; this.zero = this.fore && t - this.foreT < 1500 ? this.fore : sens.mean(); } this.grad = this.lutning(); vill = Math.max(0, Math.min(1, (this.grad - RINN) / (FULLT - RINN))); }
    this.vill = vill; this.q += (vill - this.q) * (1 - Math.exp(-dt / 0.11)); if (this.q < 0.015) this.q = 0; this.max = Math.max(this.max, vill); this.fas += dt * 11; this.v = Math.min(1.1, this.v + this.q * FLODE * (1 + 0.28 * Math.sin(this.fas)) * dt); // det kluckar lite, precis som ur en riktig kanna
  }
}
