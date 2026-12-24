// Telefonens rörelsesensorer: lutning (Kulan, Servitören), hur mycket mobilen rör sig (Frys!) och när den dras (Vilda västern).
// Allt mäts i riktiga enheter (grader, m/s²) mot mobilens eget nolläge, så att ingen telefon är bättre än en annan.
const O = window.DeviceOrientationEvent, M = window.DeviceMotionEvent, IOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const KEY = 'kalabalik.tumme', FULL = 20, DEAD = 1.8; // grader: fullt utslag, och hur mycket man får darra utan att något händer
const ACC = 1.5, VRID = 45; // så mycket (m/s², grader/s) räknas som att röra sig. En hand som försöker stå still ligger på ungefär en femtedel
const now = () => performance.now(), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], unit = (v) => { const l = Math.hypot(...v) || 1; return v.map((x) => x / l); };
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
let thumb = false; try { thumb = localStorage.getItem(KEY) === '1'; } catch {}

class Sensor {
  constructor() { this.up = null; this.upAt = this.moveAt = -9e9; this.idx = 0; this.floor = 0.3; this.last = []; this.said = ''; this.quiet = 0; this.subs = new Set(); this.on = false; this.g = null; this.win = [0, 0, 0]; }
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
    const w = r && r.alpha !== null && r.alpha !== undefined ? Math.hypot(r.alpha, r.beta, r.gamma) : 0, raw = Math.max(v / ACC, w / VRID);
    this.moveAt = t; if (t < this.quiet) return; // mobilen vibrerar själv: räkna inte det
    this.idx += (raw - this.idx) * (1 - Math.exp(-dt / 0.05));
    // Mobilens eget brus: det stillaste den varit under en halv sekund
    const W = this.win; W[0] += dt; W[1] += raw * dt; if (W[0] > 0.5) { this.floor = Math.min(this.floor, W[1] / W[0]); W[0] = W[1] = 0; }
    for (const f of this.subs) f(t);
  };
  // Hur mycket mobilen rör sig: 1 = det syns att man rör sig
  get move() { return Math.max(0, this.idx - this.floor); }
  mean() { const s = [0, 0, 0]; for (const [, u] of this.last) for (let i = 0; i < 3; i++) s[i] += u[i]; return this.last.length ? unit(s) : this.up || [0, 0, 1]; }
  // Lutningen i skärmens riktningar (radianer). Höger kant ner = plus, närmaste kanten ner = plus.
  angles(u) { const a = (window.screen.orientation?.angle ?? window.orientation ?? 0) / 57.2958, c = Math.cos(a), s = Math.sin(a), x = u[0] * c - u[1] * s, y = u[0] * s + u[1] * c; return [Math.atan2(-x, Math.hypot(y, u[2])), Math.atan2(y, u[2])]; }
  // Samma utslag som en styrspak: 0 i nolläget, 1 vid FULL grader, aldrig mer
  stick(zero) {
    if (!this.up) return [0, 0]; const [a, b] = this.angles(this.up), [c, d] = this.angles(zero); let x = (a - c) * 57.2958, y = wrap(b - d) * 57.2958; const l = Math.hypot(x, y); if (l < DEAD) return [0, 0];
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
export class Draw {
  constructor(say) { this.say = say; this.ref = null; this.since = 0; this.low = 0; this.done = false; } // say('in' | 'ut' | 'drag', ms sedan ryckets början)
  step(t) {
    const u = sens.up; if (this.done || !u) return;
    if (!this.ref) { if (Math.abs(u[1]) < 0.7 || !this.near || turned(u, this.near) > 12) { this.near = u; this.since = t; if (Math.abs(u[1]) < 0.7) return; } if (t - this.since > 450) { this.ref = u; this.low = t; this.say('in'); } return; }
    const a = turned(u, this.ref); if (a < 12) { this.low = t; this.ref = unit(this.ref.map((v, i) => v + (u[i] - v) * 0.01)); this.was = a; return; }
    if (a < 45) { if (t - this.low > 1100) this.drop(); return; } // sakta uppåt är att titta på skärmen, inte att dra
    if (t - this.low > 1100) return this.drop(); this.done = true; this.say('drag', t - this.low);
  }
  drop() { this.ref = this.near = null; this.say('ut'); }
}
