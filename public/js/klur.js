// Figurerna i de fyra pusselspelen: rör, misstänkta, robot och kodbrickor. Samma bilder på TV:n och på mobilen.
import { INK, CREAM, MUSTARD, TOMATO, TEAL, box, circle, poly, text, ord, char, label } from './art.js';
import { short } from './stage.js';

// ---------- Rörmokaren ----------
const DX = [0, 1, 0, -1], DY = [-1, 0, 1, 0]; // upp, höger, ner, vänster
export const vrid = (m) => ((m << 1) & 15) | (m >> 3);
/** Vilka bitar vattnet når (samma räkning som vatten() i server/games/rormokaren.js) */
export function blota(g, c, a) {
  const d = g.map(() => -1), r = g.length / c, ko = []; if (g[a] & 1) { d[a] = 0; ko.push(a); }
  for (const k of ko) for (let q = 0; q < 4; q++) { if (!(g[k] & (1 << q))) continue; const x = k % c + DX[q], y = Math.floor(k / c) + DY[q], n = y * c + x; if (x < 0 || y < 0 || x >= c || y >= r || d[n] >= 0 || !(g[n] & (1 << ((q + 2) % 4)))) continue; d[n] = d[k] + 1; ko.push(n); }
  return d;
}
/** Ett rör i en ruta med sidan z och mitten i 0, 0. */
export function ror(c, m, z, vat) {
  const h = z / 2; c.lineCap = 'butt'; c.lineJoin = 'round';
  for (const [w, f] of [[0.42, INK], [0.3, vat ? '#2f9bff' : '#aeb9c9']]) { c.strokeStyle = f; c.lineWidth = z * w; c.beginPath(); for (let q = 0; q < 4; q++) if (m & (1 << q)) { c.moveTo(0, 0); c.lineTo(DX[q] * h, DY[q] * h); } c.stroke(); circle(c, 0, 0, z * w / 2, f); }
  c.strokeStyle = vat ? '#a9dcff' : '#e6ecf4'; c.lineWidth = z * 0.05; for (let q = 0; q < 4; q++) if (m & (1 << q)) { const nx = q % 2 ? 0 : -0.07, ny = q % 2 ? -0.07 : 0; c.beginPath(); c.moveTo(DX[q] * h * 0.3 + nx * z, DY[q] * h * 0.3 + ny * z); c.lineTo(DX[q] * h * 0.92 + nx * z, DY[q] * h * 0.92 + ny * z); c.stroke(); }
}
export function kran(c, x, y, z) { // kranens mynning slutar i x, y
  c.save(); c.translate(x, y); box(c, -z * 0.27, -z * 0.2, z * 0.54, z * 0.2, z * 0.04, '#d9a21b', INK, z * 0.05); box(c, -z * 0.18, -z * 0.42, z * 0.36, z * 0.24, z * 0.04, MUSTARD, INK, z * 0.05); box(c, -z * 0.36, -z * 0.56, z * 0.72, z * 0.15, z * 0.07, TOMATO, INK, z * 0.05); c.restore();
}
export function pol(c, x, y, z, vat) { // poolens överkant ligger i y
  c.save(); c.translate(x, y); c.beginPath(); c.moveTo(-z * 0.62, z * 0.06); c.lineTo(z * 0.62, z * 0.06); c.lineTo(z * 0.48, z * 0.56); c.lineTo(-z * 0.48, z * 0.56); c.closePath(); c.fillStyle = vat ? '#2f9bff' : CREAM; c.fill(); c.lineJoin = 'round'; c.lineWidth = z * 0.05; c.strokeStyle = INK; c.stroke();
  if (vat) { c.strokeStyle = '#a9dcff'; c.lineWidth = z * 0.05; c.beginPath(); for (let k = 0; k <= 12; k++) c.lineTo((k / 12 - 0.5) * z, z * (0.2 + Math.sin(k * 1.6) * 0.03)); c.stroke(); } else text(c, 'POOL', 0, z * 0.32, z * 0.24, { fill: INK }); c.restore();
}
/** Hela rörbanan. Den börjar i x, y och behöver 0,6 z ovanför och nedanför rutorna. vinkel(k) = hur mycket av en vridning som återstår. */
export function rorbana(c, g, C, a, b, x, y, z, vinkel) {
  const d = blota(g, C, a), R = g.length / C, m = (R - 1) * C + b, ur = d[m] >= 0 && !!(g[m] & 4);
  kran(c, x + (a + 0.5) * z, y, z); pol(c, x + (b + 0.5) * z, y + R * z, z, ur); box(c, x, y, C * z, R * z, z * 0.08, '#26546b', INK, Math.max(3, z * 0.05));
  g.forEach((q, k) => { const X = x + (k % C + 0.5) * z, Y = y + (Math.floor(k / C) + 0.5) * z; box(c, X - z * 0.47, Y - z * 0.47, z * 0.94, z * 0.94, z * 0.1, '#35728f'); c.save(); c.translate(X, Y); const v = vinkel ? vinkel(k) : 0; if (v) c.rotate(-v * Math.PI / 2); ror(c, q, z * 0.985, d[k] >= 0 && !v); c.restore(); });
  return ur;
}

// ---------- Tjuven ----------
const TROJA = ['#f0322f', '#2f7bff', '#ffd21f', '#1fa64a'], HY = ['#ffd9b5', '#e8b083', '#b97a4c', '#8a5230'], HAR = ['#3a2a20', '#7a4a21', '#d9a441', '#c9552b'];
/** En misstänkt: p = [huvudbonad, glasögon, skägg, tröja], mitt i en ruta med sidan z. nr ger hud och hår, så att alla ser olika ut utan att det betyder något. */
export function person(c, p, x, y, z, nr) {
  const [h, g, s, t] = p, hy = HY[(nr * 7 + 1) % 4], har = HAR[(nr * 5 + 2) % 4], w = z * 0.028; c.save(); c.translate(x, y); c.lineJoin = 'round'; c.lineCap = 'round';
  c.beginPath(); c.moveTo(-z * 0.36, z * 0.46); c.quadraticCurveTo(-z * 0.36, z * 0.2, -z * 0.12, z * 0.19); c.lineTo(z * 0.12, z * 0.19); c.quadraticCurveTo(z * 0.36, z * 0.2, z * 0.36, z * 0.46); c.closePath(); c.fillStyle = TROJA[t]; c.fill(); c.strokeStyle = INK; c.lineWidth = w; c.stroke();
  box(c, -z * 0.075, z * 0.1, z * 0.15, z * 0.14, z * 0.04, hy, INK, w); circle(c, 0, -z * 0.06, z * 0.215, hy, INK, w); // hals och huvud
  if (!h) { c.beginPath(); c.arc(0, -z * 0.06, z * 0.225, Math.PI * 1.03, Math.PI * 1.97); c.quadraticCurveTo(z * 0.05, -z * 0.12, -z * 0.03, -z * 0.17); c.quadraticCurveTo(-z * 0.12, -z * 0.12, -z * 0.224, -z * 0.08); c.closePath(); c.fillStyle = har; c.fill(); c.stroke(); }
  if (s) { c.beginPath(); c.moveTo(-z * 0.21, -z * 0.04); c.quadraticCurveTo(-z * 0.23, z * 0.24, 0, z * 0.25); c.quadraticCurveTo(z * 0.23, z * 0.24, z * 0.21, -z * 0.04); c.quadraticCurveTo(z * 0.13, z * 0.03, 0, z * 0.02); c.quadraticCurveTo(-z * 0.13, z * 0.03, -z * 0.21, -z * 0.04); c.closePath(); c.fillStyle = '#5b3520'; c.fill(); c.strokeStyle = INK; c.lineWidth = w; c.stroke(); }
  c.beginPath(); c.arc(0, z * 0.055, z * 0.055, 0.15, Math.PI - 0.15); c.strokeStyle = s ? '#ffd9d0' : INK; c.lineWidth = w * 1.1; c.stroke();
  for (const q of [-1, 1]) circle(c, q * z * 0.085, -z * 0.06, z * 0.022, INK);
  if (g) { for (const q of [-1, 1]) circle(c, q * z * 0.092, -z * 0.06, z * 0.072, 'rgba(255,255,255,.55)', INK, w * 1.4); for (const q of [-1, 1]) circle(c, q * z * 0.085, -z * 0.06, z * 0.022, INK); c.beginPath(); c.moveTo(-z * 0.02, -z * 0.065); c.lineTo(z * 0.02, -z * 0.065); c.strokeStyle = INK; c.lineWidth = w * 1.4; c.stroke(); }
  if (h === 1) { box(c, -z * 0.17, -z * 0.46, z * 0.34, z * 0.28, z * 0.04, '#3a3f52', INK, w); c.fillStyle = TOMATO; c.fillRect(-z * 0.156, -z * 0.27, z * 0.312, z * 0.06); box(c, -z * 0.31, -z * 0.215, z * 0.62, z * 0.065, z * 0.03, '#3a3f52', INK, w); }
  if (h === 2) { c.beginPath(); c.moveTo(-z * 0.225, -z * 0.14); c.quadraticCurveTo(-z * 0.22, -z * 0.35, 0, -z * 0.35); c.quadraticCurveTo(z * 0.22, -z * 0.35, z * 0.225, -z * 0.14); c.closePath(); c.fillStyle = '#ff8a1f'; c.fill(); c.strokeStyle = INK; c.lineWidth = w; c.stroke(); box(c, z * 0.03, -z * 0.175, z * 0.34, z * 0.065, z * 0.03, '#d96a08', INK, w); }
  c.restore();
}

// ---------- Roboten ----------
export function pil(c, q, x, y, r, col = CREAM, kant = INK) { c.save(); c.translate(x, y); c.rotate(q * Math.PI / 2); poly(c, [[0, -r], [r * 0.85, -r * 0.05], [r * 0.34, -r * 0.05], [r * 0.34, r * 0.9], [-r * 0.34, r * 0.9], [-r * 0.34, -r * 0.05], [-r * 0.85, -r * 0.05]], col, kant, Math.max(2, r * 0.16)); c.restore(); }
export function robot(c, x, y, z) {
  c.save(); c.translate(x, y); const w = z * 0.045; c.strokeStyle = INK; c.lineWidth = w; c.beginPath(); c.moveTo(0, -z * 0.3); c.lineTo(0, -z * 0.42); c.stroke(); circle(c, 0, -z * 0.42, z * 0.06, TOMATO, INK, w); for (const q of [-1, 1]) box(c, q * z * 0.25 - z * 0.1, z * 0.22, z * 0.2, z * 0.17, z * 0.05, '#3a3f52', INK, w);
  box(c, -z * 0.34, -z * 0.3, z * 0.68, z * 0.58, z * 0.12, '#c9d3e2', INK, w); box(c, -z * 0.25, -z * 0.2, z * 0.5, z * 0.28, z * 0.07, '#1d3a4a'); for (const q of [-1, 1]) circle(c, q * z * 0.12, -z * 0.06, z * 0.06, '#7df0ff'); for (const q of [-1, 0, 1]) box(c, q * z * 0.13 - z * 0.045, z * 0.14, z * 0.09, z * 0.07, z * 0.02, q ? TEAL : MUSTARD); c.restore();
}
export function batteri(c, x, y, z) { c.save(); c.translate(x, y); const w = z * 0.05; box(c, -z * 0.09, -z * 0.42, z * 0.18, z * 0.14, z * 0.03, INK); box(c, -z * 0.22, -z * 0.32, z * 0.44, z * 0.72, z * 0.08, '#4bd07a', INK, w); poly(c, [[z * 0.05, -z * 0.2], [-z * 0.13, z * 0.08], [-z * 0.01, z * 0.08], [-z * 0.05, z * 0.3], [z * 0.13, 0], [z * 0.01, 0]], '#fff', INK, w * 0.7); c.restore(); }
/** Robotens golv med lådor, batteri och (om start är med) roboten. */
export function golv(c, m, C, R, x, y, z, start = true) {
  box(c, x - z * 0.1, y - z * 0.1, C * z + z * 0.2, R * z + z * 0.2, z * 0.14, INK); for (let k = 0; k < C * R; k++) { c.fillStyle = (k % C + Math.floor(k / C)) % 2 ? '#8fd6c4' : '#a5e2d2'; c.fillRect(x + (k % C) * z, y + Math.floor(k / C) * z, z + 0.5, z + 0.5); }
  const at = (k) => [x + (k % C + 0.5) * z, y + (Math.floor(k / C) + 0.5) * z];
  for (const k of m.bl) { const [X, Y] = at(k); box(c, X - z * 0.45, Y - z * 0.45, z * 0.9, z * 0.9, z * 0.08, '#b9773f', INK, z * 0.05); c.strokeStyle = '#8a5230'; c.lineWidth = z * 0.07; c.beginPath(); c.moveTo(X - z * 0.3, Y - z * 0.3); c.lineTo(X + z * 0.3, Y + z * 0.3); c.moveTo(X + z * 0.3, Y - z * 0.3); c.lineTo(X - z * 0.3, Y + z * 0.3); c.stroke(); box(c, X - z * 0.34, Y - z * 0.34, z * 0.68, z * 0.68, z * 0.03, null, '#8a5230', z * 0.07); }
  const [bx, by] = at(m.b); circle(c, bx, by, z * 0.46, '#fff6b8'); batteri(c, bx, by, z * 0.92); const [sx, sy] = at(m.s); if (start) robot(c, sx, sy, z * 0.95); else circle(c, sx, sy, z * 0.3, null, 'rgba(29,34,51,.4)', z * 0.06);
}

// ---------- Kodlåset ----------
const SVAR = ['#77809a', '#e0a100', '#1f9d55'];
/** En bricka med en siffra. s: 2 rätt plats, 1 fel plats, 0 finns inte, null = inte provad. Tecknet i hörnet gör att man inte behöver se färgen. */
export function bricka(c, v, x, y, z, s = null) {
  box(c, x - z * 0.45, y - z * 0.45, z * 0.9, z * 0.9, z * 0.16, s === null ? (v ? CREAM : 'rgba(255,255,255,.16)') : SVAR[s], INK, Math.max(2, z * 0.05)); if (v) text(c, String(v), x - (s === null ? 0 : z * 0.1), y + z * 0.03, z * 0.58, { fill: s === null ? INK : '#fff' }); if (s === null || !v) return;
  c.save(); c.translate(x + z * 0.24, y + z * 0.2); c.strokeStyle = '#fff'; c.lineCap = 'round'; c.lineJoin = 'round'; c.lineWidth = z * 0.07; c.beginPath(); const r = z * 0.11;
  if (s === 2) { c.moveTo(-r, 0); c.lineTo(-r * 0.2, r * 0.8); c.lineTo(r, -r * 0.8); } else if (s === 1) { c.moveTo(-r * 1.2, 0); c.lineTo(r * 1.2, 0); c.moveTo(-r * 0.6, -r * 0.6); c.lineTo(-r * 1.2, 0); c.lineTo(-r * 0.6, r * 0.6); c.moveTo(r * 0.6, -r * 0.6); c.lineTo(r * 1.2, 0); c.lineTo(r * 0.6, r * 0.6); } else { c.moveTo(-r * 0.8, -r * 0.8); c.lineTo(r * 0.8, r * 0.8); c.moveTo(r * 0.8, -r * 0.8); c.lineTo(-r * 0.8, r * 0.8); } c.stroke(); c.restore();
}

/** De tre första med tid, i en ruta på TV:n. Tiderna: null = inte klar. */
export function tretopp(c, S, tm, x, y) {
  const o = tm.map((v, i) => [v, i]).filter((v) => v[0] !== null).sort((a, b) => a[0] - b[0]).slice(0, 3);
  o.forEach(([v, i], k) => { const Y = y + k * 118; box(c, x, Y - 48, 440, 96, 48, k ? CREAM : '#ffe27a', INK, 6); char(c, S.seats[i], x + 52, Y + 8, 30, { mood: 'happy', px: S.px }); text(c, ord(k + 1), x + 122, Y + 2, 40, { max: 52 }); label(c, short(S, i, 7), x + 232, Y, 34, '#fff', S.px); text(c, `${v.toFixed(1).replace('.', ',')} s`, x + 420, Y + 2, 38, { align: 'right', fill: '#c23a26', max: 100 }); });
  return o.map((v) => v[1]);
}
