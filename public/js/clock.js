// Uppspelningsklockan: vilken servertid bilden ska visa just nu.
// Nätet är ojämnt, framför allt wifi och 4G. Marginalen växer när bilder kommer sent och krymper sakta igen,
// och tiden går aldrig baklänges eller hoppar: den dras bara ut eller trycks ihop lite.
export class Clock {
  constructor() { this.reset(); }
  reset() { this.w = []; this.base = null; this.delay = 80; this.T = null; this.last = 0; }
  push(T, now) {
    const w = this.w; w.push([now, now - T]); while (w.length > 90 || w[0][0] < now - 4000) w.shift();
    const o = w.map((x) => x[1]).sort((a, b) => a - b); this.base = o[0];
    const want = Math.max(60, Math.min(280, 42 + o[Math.floor((o.length - 1) * 0.96)] - o[0]));
    if (w.length > 8) this.delay += (want - this.delay) * (want > this.delay ? 0.12 : 0.012);
  }
  time(now) {
    if (this.base === null) return 0; const to = now - this.base - this.delay, d = now - this.last; this.last = now;
    if (this.T === null || Math.abs(to - this.T - d) > 400) return (this.T = to);
    const e = to - this.T - d, m = d * 0.12; return (this.T += d + Math.max(-m, Math.min(m, e * 0.1)));
  }
  set(T, now) { this.T = T; this.last = now; this.base = now - T - this.delay; } // stillbilder
}
// Läget vid tiden T. mix(p, q, k) glider mellan två lägen. Är nästa bild sen fortsätter rörelsen en kort stund i stället för att frysa.
export function between(b, T, keys, mix) {
  let i = b.length - 1; while (i > 0 && b[i].T > T) i--; let a = b[i], z = b[i + 1], k, out;
  if (a.T >= T) return a;
  if (z) { k = (T - a.T) / (z.T - a.T); out = { ...a }; } else { if (!i || a.T - b[i - 1].T > 150) return a; z = a; a = b[i - 1]; k = 1 + Math.min(110, T - z.T) / (z.T - a.T); out = { ...z }; }
  for (const key of keys) {
    const A = a[key], Z = z[key]; if (!A || !Z || (Array.isArray(A) && typeof A[0] === 'number')) continue; // bara tal: inga figurer att flytta
    const f = (p, q) => (!p || !q ? (k > 1 ? q : p) : mix(p, q, k, key));
    if (Array.isArray(A)) out[key] = (k > 1 ? Z : A).map((_, j) => f(A[j], Z[j])); else { out[key] = {}; for (const id in k > 1 ? Z : A) out[key][id] = f(A[id], Z[id]); }
  }
  return out;
}
