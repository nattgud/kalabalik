// Gör siktet i Skjutbanan snabbt. Kamerans bild är en tiondels sekund gammal när den kommer, men mobilens gyro känner rörelsen direkt.
// Kameran säger var på TV:n man pekade när bilden togs. Gyrot lägger till hur handen har vridit sig sedan dess, och för siktet vidare när TV:n hamnar utanför bilden.
// Mobiler skiljer sig: hur sen kameran är, åt vilket håll gyrots axlar går och hur bred kamerans vy är. Därför jämförs gyrot hela tiden med vad kameran ser,
// och det används först när de två är överens. Annars gäller kameran ensam, precis som förut.
import { plats } from './sikte.js';
const STEG = 20, SENAST = 260, RAD = 1 / 57.29578, NS = 3; // ms mellan de fördröjningar som prövas, den längsta, och antal sätt att läsa av vridningen
const mul = (A, B) => { const C = new Array(9); for (let r = 0; r < 3; r++) for (let k = 0; k < 3; k++) C[r * 3 + k] = A[r * 3] * B[k] + A[r * 3 + 1] * B[k + 3] + A[r * 3 + 2] * B[k + 6]; return C; };
// Mobilens läge i rummet ur alfa, beta och gamma (grader)
export function lage(a, b, g) { const A = a * RAD, B = b * RAD, G = g * RAD, ca = Math.cos(A), sa = Math.sin(A), cb = Math.cos(B), sb = Math.sin(B), cg = Math.cos(G), sg = Math.sin(G); return [ca * cg - sa * sb * sg, -cb * sa, ca * sg + cg * sa * sb, cg * sa + ca * sb * sg, ca * cb, sa * sg - ca * cg * sb, -cb * sg, sb, cb * cg]; }
function vrid(R, x, y, z) { const t = Math.hypot(x, y, z); if (t < 1e-9) return R; const i = x / t, j = y / t, l = z / t, S = Math.sin(t), C = Math.cos(t), o = 1 - C; return mul(R, [C + i * i * o, i * j * o - l * S, i * l * o + j * S, i * j * o + l * S, C + j * j * o, j * l * o - i * S, i * l * o - j * S, j * l * o + i * S, C + l * l * o]); }
const kvart = (x, y, v) => (v === 1 ? [-y, x] : v === 2 ? [-x, -y] : v === 3 ? [y, -x] : [x, y]);
export class Snabbsikte {
  constructor() { this.H = Array.from({ length: NS }, () => []); this.K = []; for (let s = 0; s < NS; s++) for (let r = 0; r < 4; r++) for (let l = 0; l <= SENAST; l += STEG) this.K.push({ s, r, l, mm: 0, mp: 0, pp: 0 }); this.nolla(); }
  nolla() { this.fix = []; this.val = null; this.v = null; this.e = [0, 0]; this.at = 0; this.fart = [0, 0]; for (const k of this.K) k.mm = k.mp = k.pp = 0; }
  // ---------- Gyrot ----------
  put(s, t, R) { const h = this.H[s]; if (h.length && t <= h[h.length - 1][0]) return; h.push([t, R]); while (h[0][0] < t - HALL - 400) h.shift(); }
  orientering(t, a, b, g) { this.put(0, t, lage(a, b, g)); }
  hastighet(t, a, b, g) { // grader per sekund. Webbläsarna är inte överens om vilken axel som är vilken, så båda sätten räknas fram
    const dt = Math.min(0.1, (t - (this.ht ?? t)) / 1000) * RAD; this.ht = t; this.R1 = vrid(this.R1 || lage(0, 0, 0), b * dt, g * dt, a * dt); this.R2 = vrid(this.R2 || lage(0, 0, 0), a * dt, b * dt, g * dt); this.put(1, t, this.R1); this.put(2, t, this.R2);
  }
  // Läget vid tiden t, eller null om gyrot inte var igång då
  da(s, t) { const h = this.H[s], n = h.length; if (n < 2 || t < h[0][0] || t > h[n - 1][0] + 90) return null; let i = n - 1; while (i > 0 && h[i][0] > t) i--; const [t0, A] = h[i], q = h[i + 1]; if (!q) return A; const k = (t - t0) / (q[0] - t0); return A.map((x, j) => x + (q[1][j] - x) * k); }
  // Vart i den gamla bilden pekar mobilens mitt nu? A = läget när bilden togs, B = läget nu. Svar i bildpunkter från mitten, delat med brännvidden
  flytt(A, B, rull) { const x = -B[2], y = -B[5], z = -B[8], d = [A[0] * x + A[3] * y + A[6] * z, A[1] * x + A[4] * y + A[7] * z], w = -(A[2] * x + A[5] * y + A[8] * z); if (w < 0.4) return null; const c = Math.cos(this.skarm), s = Math.sin(this.skarm); return kvart((d[0] * c - d[1] * s) / w, -(d[0] * s + d[1] * c) / w, rull); }
  // ---------- Kameran ----------
  // t = när bilden kom, q = TV:ns hörn i den, mitt = bildens mitt, f = ungefärlig brännvidd, skarm = skärmens vridning i grader, varv = kvartsvarv som bilden räknas vriden
  kamera(t, q, mitt, f, skarm = 0, varv = 0) {
    this.skarm = skarm * RAD; if (varv !== this.varv || skarm !== this.sk0) { this.varv = varv; this.sk0 = skarm; this.fix = []; } const p = plats(q, ...mitt); if (!p) return; const F = { t, q: q.map(({ x, y }) => ({ x, y })), mitt, f, p }; const forr = this.v && this.rakna(this.at), e = this.e; this.jamfor(F); this.fix.push(F); if (this.fix.length > 8) this.fix.shift(); this.e = [0, 0]; if (!this.val || !forr) return;
    const n = this.rakna(this.at); if (!n) return; const x = forr[0] + e[0] - n[0], y = forr[1] + e[1] - n[1]; if (Math.hypot(x, y) < 420) this.e = [x, y]; // rättas till mjukt i stället för med ett ryck
  }
  // Stämmer gyrot med det kameran såg? Alla sätt att läsa det prövas mot varandra, men bara när handen rör sig
  jamfor(F) {
    const G = this.fix.find((g) => F.t - g.t < 240 && F.t - g.t > 60); if (!G) return; const mx = F.p[0] - G.p[0], my = F.p[1] - G.p[1], m = Math.hypot(mx, my); if (m < 12) return;
    const glom = Math.exp(-Math.min(1, m / 400) * 0.12); let b = null, bv = 0;
    for (const k of this.K) {
      k.mm *= glom; k.mp *= glom; k.pp *= glom; const A = this.da(k.s, G.t - k.l), B = A && this.da(k.s, F.t - k.l); if (!B) { k.mm += m * m; continue; } const d = this.flytt(A, B, (k.r + this.varv) % 4), p = d && plats(G.q, G.mitt[0] + d[0] * G.f, G.mitt[1] + d[1] * G.f); k.mm += m * m; if (!p) continue; const px = p[0] - G.p[0], py = p[1] - G.p[1]; k.mp += mx * px + my * py; k.pp += px * px + py * py;
      if (k.mp <= 0 || k.pp <= 0) continue; const lik = k.mp * k.mp / (k.mm * k.pp), g = k.mp / k.pp, v = (g > 0.5 && g < 2 ? lik : 0) + (k === this.val ? 0.004 : 0); if (v > bv) { bv = v; b = k; }
    }
    this.lik = bv; if (b && b.mm > 90000 && bv > (this.val ? 0.8 : 0.9)) this.val = b; else if (this.val && bv < 0.8) this.val = null;
  }
  get pa() { return !!this.val; } // gyrot och kameran är överens
  // Vad siktet pekar på vid tiden t, utan utjämning
  rakna(t) { const k = this.val, F = this.fix[this.fix.length - 1]; if (!k || !F) return null; const A = this.da(k.s, F.t - k.l), B = this.da(k.s, t); if (!A || !B) return null; const d = this.flytt(A, B, (k.r + this.varv) % 4), f = F.f * k.mp / k.pp; return d && plats(F.q, F.mitt[0] + d[0] * f, F.mitt[1] + d[1] * f); }
  // Siktet just nu, eller null när gyrot inte duger och kameran får sköta det själv
  nu(t) {
    const F = this.fix[this.fix.length - 1]; if (!F || t - F.t > HALL) { this.v = null; return null; } const p = this.rakna(t); if (!p || !Number.isFinite(p[0] + p[1])) { this.v = null; return null; }
    const dt = Math.max(0, t - this.at), k = Math.exp(-dt / 130); this.e = [this.e[0] * k, this.e[1] * k]; const n = [p[0] + this.e[0], p[1] + this.e[1]]; if (this.v && dt > 4 && dt < 120) { const a = 1 - Math.exp(-dt / 35); this.fart = this.fart.map((f, i) => f + ((n[i] - this.v[i]) / dt - f) * a); } else if (!this.v || dt >= 120) this.fart = [0, 0]; if (dt > 4 || !this.v) { this.v = n; this.at = t; } return n;
  }
  // Så mycket som hinner hända innan TV:n visar det (ms)
  fore(ms) { const l = Math.hypot(...this.fart), k = l < 0.12 ? 0 : Math.min(1, (l - 0.12) / 0.3); return this.v && this.v.map((x, i) => x + this.fart[i] * ms * k); }
}
export const HALL = 2500; // så länge klarar sig siktet utan att kameran ser TV:n
