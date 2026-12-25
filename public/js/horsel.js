// Hitta kända ljud i en inspelning. Bara räknande, så att det går att testa utan mikrofon (tools/test-synktv.mjs).
// TV:n spelar ett svep uppåt och mobilen ett svep nedåt. Ett svep går att hitta på en bråkdel av en tusendel, även i ett stökigt rum.
export const LANGD = 0.08, LO = 1600, HI = 5200;
export function svep(rate, upp) {
  const n = Math.round(LANGD * rate), a = new Float32Array(n), f0 = upp ? LO : HI, f1 = upp ? HI : LO;
  for (let i = 0; i < n; i++) { const t = i / rate; a[i] = Math.sin(2 * Math.PI * (f0 * t + (f1 - f0) * t * t / 2 / LANGD)) * Math.sin(Math.PI * i / n) ** 0.5; } return a;
}
// Var i x börjar mallen? → { i, s } där s är hur tydligt den hörs över bruset. Det första tydliga svaret gäller, för ekon kommer efteråt.
export function hitta(x, mall) {
  const m = mall.length, n = x.length - m; if (n < m) return { i: 0, s: 0 }; const r = new Float32Array(n); let e = 0; for (let j = 0; j < m; j++) e += mall[j] ** 2;
  for (let i = 0; i < n; i++) { let v = 0; for (let j = 0; j < m; j++) v += x[i + j] * mall[j]; r[i] = Math.abs(v) / e; }
  let top = 0; for (const v of r) if (v > top) top = v; const brus = Math.sqrt([...r].map((v) => v * v).sort((a, b) => a - b)[Math.floor(n * 0.6)]) || 1e-9;
  let i = 0; while (r[i] < top * 0.6) i++; let b = i; for (let k = i; k < Math.min(n, i + 24); k++) if (r[k] > r[b]) b = k; return { i: b, s: top / brus };
}
// Flera mätningar → ett svar. tv och egen: sekunder mellan utsatt tid och när ljudet hördes, null = hördes inte.
const mitt = (l) => { const s = [...l].sort((a, b) => a - b); return (s[(s.length - 1) >> 1] + s[s.length >> 1]) / 2; };
const eniga = (l) => { const ok = l.filter((x) => x !== null); if (ok.length < 3) return null; const m = mitt(ok), nara = ok.filter((x) => Math.abs(x - m) < 0.015); return nara.length >= 3 && nara.length > l.length / 2 ? mitt(nara) : null; };
export function domen(tv, egen) { const e = eniga(egen), t = eniga(tv); if (e === null) return { fel: 'egen' }; if (t === null) return { fel: 'tv' }; return { ms: Math.round((t - e) * 1000) }; }
// Hela inspelningen: x börjar vid tiden 0 och har takten rate. tv och egen är de utsatta tiderna i sekunder.
export function matt(x, rate, tv, egen) {
  const q = Math.max(1, Math.round(rate / 16000)), R = rate / q, y = new Float32Array(Math.floor(x.length / q)); for (let i = 0; i < y.length; i++) { let v = 0; for (let j = 0; j < q; j++) v += x[i * q + j]; y[i] = v / q; } // färre värden räcker, och går fort på en gammal mobil
  const f = (t, m, a, b) => { const i0 = Math.max(0, Math.round((t + a) * R)), h = hitta(y.subarray(i0, Math.round((t + b) * R) + m.length), m); return h.s > 9 ? (i0 + h.i) / R - t : null; };
  const u = svep(R, true), n = svep(R, false); return domen(tv.map((t) => f(t, u, -0.1, 0.75)), egen.map((t) => f(t, n, -0.1, 0.5)));
}
