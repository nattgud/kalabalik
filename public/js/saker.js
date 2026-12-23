// Små bilder ritade med kod, så att de ser exakt likadana ut på alla telefoner (emoji skiljer sig mellan Android och iPhone).
// En sak skrivs 'slag.färg.variant.spegelvänd', till exempel 'blomma.0' (röd blomma) eller 'fagel.1.2.1'.
import { INK, circle, box, poly, shade, canvas } from './art.js';
import { D, F, ell, path, eye } from './bild.js';
const W = '#fff', L = 4;
const mun = (c, y = 14, w = 8) => path(c, `M${-w} ${y}Q${-w / 2} ${y + 7} 0 ${y}Q${w / 2} ${y + 7} ${w} ${y}`, null, INK, 3);
// Ett djuransikte framifrån: öron, huvud, nos och ögon
function ansikte(c, { col, ear, inner = shade(col, 0.5), kind = 'rund', nos = shade(col, 0.55), nose = INK, sleep, eyes = 0 }) {
  for (const s of [-1, 1]) {
    if (kind === 'rund') { circle(c, s * 27, -26, 14, ear || col, INK, L); circle(c, s * 27, -26, 7, inner); } else if (kind === 'stor') { circle(c, s * 33, -16, 18, ear || col, INK, L); circle(c, s * 33, -16, 10, inner); } else if (kind === 'spets') { poly(c, [[s * 38, -46], [s * 6, -28], [s * 36, -6]], ear || col, INK, L); poly(c, [[s * 32, -36], [s * 17, -26], [s * 31, -16]], inner); } else if (kind === 'lang') { ell(c, s * 14, -32, 9, 24, ear || col, s * 0.15); ell(c, s * 14, -32, 4, 16, inner, s * 0.15, null); }
  }
  ell(c, 0, 6, 36, 34, col); if (eyes) for (const s of [-1, 1]) ell(c, s * 14, 0, 10, 12, eyes, s * 0.5, null);
  if (nos) ell(c, 0, 18, 18, 13, nos, 0, null);
  for (const s of [-1, 1]) if (sleep) path(c, `M${s * 14 - 6} 0Q${s * 14} 6 ${s * 14 + 6} 0`, null, INK, 3.5); else { circle(c, s * 14, 0, 5, INK); circle(c, s * 14 + 1.5, -1.5, 1.7, W); }
  if (nose) ell(c, 0, 11, 6, 4.5, nose, 0, null); mun(c, 18, 7);
}
const lov = (c, x, y, r = -0.5) => ell(c, x, y, 11, 5, '#2fa35c', r, INK);
const hjul = (c, ...xs) => xs.forEach((x) => { circle(c, x, 24, 11, INK); circle(c, x, 24, 4.5, '#cfd6e2'); });
const N = {
  // Däggdjur
  bjorn: (c, f, v) => ansikte(c, { col: '#a9714b', sleep: v === 1 }),
  panda: (c, f, v) => ansikte(c, { col: W, ear: INK, inner: INK, nos: null, eyes: v === 1 ? 0 : '#3a3f52' }),
  koala: (c) => { ansikte(c, { col: '#a7b2c2', kind: 'stor', inner: '#f3d3dc', nos: null, nose: null }); ell(c, 0, 10, 8, 12, '#3a3f52'); },
  mus: (c) => ansikte(c, { col: '#b9bfcc', kind: 'stor', inner: '#ff8fb8', nose: '#ff8fb8' }),
  rav: (c) => { ansikte(c, { col: '#ff8a1f', kind: 'spets', nos: W }); },
  varg: (c) => { ansikte(c, { col: '#8793a8', kind: 'spets', nos: W }); },
  kanin: (c) => { ansikte(c, { col: '#f3ece2', kind: 'lang', inner: '#ff8fb8', nos: null, nose: '#ff8fb8' }); box(c, -5, 22, 10, 9, 2, W, INK, 2.5); },
  hund: (c) => { ansikte(c, { col: '#e8b46a', kind: 'ingen', nos: W }); for (const s of [-1, 1]) ell(c, s * 34, 0, 10, 24, '#8a5230', s * -0.2); path(c, 'M-5 26Q0 40 5 26Z', '#ff5a7a', INK, 3); },
  gris: (c) => { ansikte(c, { col: '#ffa9c2', kind: 'spets', nos: null, nose: null }); ell(c, 0, 14, 14, 10, '#ff8fb0'); ell(c, -5, 14, 2.5, 4, INK, 0, null); ell(c, 5, 14, 2.5, 4, INK, 0, null); },
  lejon: (c) => { for (let i = 0; i < 12; i++) circle(c, Math.cos(i * 0.5236) * 33, 4 + Math.sin(i * 0.5236) * 33, 13, '#b5642a', INK, L); ell(c, 0, 4, 30, 29, '#ffc75a'); for (const s of [-1, 1]) circle(c, s * 11, -2, 4.5, INK); ell(c, 0, 8, 7, 5, INK, 0, null); mun(c, 15, 7); },
  ko: (c) => { for (const s of [-1, 1]) { poly(c, [[s * 14, -28], [s * 26, -46], [s * 28, -24]], '#fff1d6', INK, L); ell(c, s * 38, -12, 12, 7, W, s * 0.4); } ell(c, 0, 2, 31, 34, W); ell(c, -15, -8, 11, 15, '#3a3f52', 0.3, null); circle(c, -13, -4, 6, W); for (const s of [-1, 1]) circle(c, s * 13, -4, 4.5, INK); ell(c, 0, 24, 23, 15, '#ffb9c9'); for (const s of [-1, 1]) ell(c, s * 9, 22, 3, 4.5, INK, 0, null); },
  elefant: (c) => { for (const s of [-1, 1]) ell(c, s * 30, -6, 19, 26, '#8fa3bf'); ell(c, 0, -4, 25, 28, '#a9bbd4'); for (const s of [-1, 1]) { circle(c, s * 11, -8, 4, INK); path(c, `M${s * 12} 14Q${s * 15} 28 ${s * 22} 28`, null, INK, 9); path(c, `M${s * 12} 14Q${s * 15} 28 ${s * 22} 28`, null, W, 4); } path(c, 'M-8 4Q-9 30-3 44H8Q5 30 8 4', '#a9bbd4'); },
  // Fåglar
  pingvin: (c) => { ell(c, 0, 4, 28, 40, '#333b57'); ell(c, 0, 13, 19, 28, W, 0, null); for (const s of [-1, 1]) { ell(c, s * 29, 8, 6, 20, '#333b57', s * -0.25); circle(c, s * 9, -14, 7, W); circle(c, s * 9, -13, 3.5, INK); ell(c, s * 11, 43, 10, 4.5, F[6]); } poly(c, [[-7, -5], [7, -5], [0, 6]], F[2], INK, 3); },
  kyckling: (c) => { ell(c, -4, 12, 32, 27, '#ffd94a'); circle(c, 14, -16, 20, '#ffd94a', INK, L); ell(c, 2, 0, 18, 10, '#ffd94a', 0, null); poly(c, [[32, -20], [48, -13], [32, -7]], F[6], INK, L); eye(c, 19, -20, 4); path(c, 'M-20 8Q-10 24 4 10', null); path(c, 'M-10 38V47M6 38V47', null, F[6], 5); },
  hona: (c) => { path(c, 'M-34-18Q-50 40 0 38Q36 36 26-14L14-20Q4 6-34-18Z', W); circle(c, 19, -20, 14, W, INK, L); path(c, 'M12-32Q12-46 19-40Q26-48 28-33Z', F[0]); poly(c, [[32, -22], [44, -17], [32, -12]], F[2], INK, 3); ell(c, 30, -6, 4, 7, F[0], 0, INK); eye(c, 22, -22, 3.5); path(c, 'M-18 8Q-4 26 10 6', null); path(c, 'M-6 38V47M8 37V47', null, F[6], 5); },
  uggla: (c) => { poly(c, [[-30, -20], [-26, -46], [-6, -32]], '#8a5230', INK, L); poly(c, [[30, -20], [26, -46], [6, -32]], '#8a5230', INK, L); ell(c, 0, 6, 33, 38, '#8a5230'); ell(c, 0, 22, 19, 20, '#e8b46a', 0, null); for (const s of [-1, 1]) { circle(c, s * 13, -10, 13, W, INK, L); eye(c, s * 13, -10, 5); } poly(c, [[-5, -2], [5, -2], [0, 9]], F[2], INK, 3); },
  // Andra djur
  groda: (c, f, v) => { for (const s of [-1, 1]) { circle(c, s * 19, -20, 14, '#5cbf52', INK, L); } ell(c, 0, 8, 40, 28, '#5cbf52'); for (const s of [-1, 1]) { circle(c, s * 19, -21, 8, W); eye(c, s * 19, -20, 4); } path(c, v === 1 ? 'M-22 20Q0 4 22 20' : 'M-22 10Q0 30 22 10', null); },
  skoldpadda: (c) => { circle(c, 38, 4, 11, '#9bd36b', INK, L); eye(c, 41, 2, 3); for (const x of [-20, 18]) box(c, x - 7, 18, 14, 17, 5, '#9bd36b', INK, L); path(c, 'M-40 22C-40-36 32-36 32 22Z', '#3c9a53'); path(c, 'M-4-20-14 0 0 14 14 0 4-20M-14 0H-34M14 0H27M0 14V22', null, INK, 3); },
  fjaril: (c, f) => { for (const s of [-1, 1]) { ell(c, s * 23, -14, 19, 21, F[f], s * 0.5); ell(c, s * 18, 20, 14, 16, shade(F[f], 0.45), s * -0.4); circle(c, s * 24, -15, 7, W); path(c, `M${s * 2}-22Q${s * 6}-40 ${s * 15}-42`, null, INK, 3); } ell(c, 0, 2, 6, 26, INK, 0, null); },
  bi: (c) => { for (const s of [0, 1]) ell(c, -2 + s * 16, -24, 11, 19, '#dff3ff', s ? 0.5 : -0.3); ell(c, 0, 8, 36, 24, F[2]); c.save(); c.beginPath(); c.ellipse(0, 8, 36, 24, 0, 0, 7); c.clip(); c.fillStyle = INK; for (const x of [-24, -6, 11]) c.fillRect(x, -20, 9, 60); c.restore(); eye(c, 27, 3, 4); poly(c, [[-36, 4], [-48, 9], [-36, 14]], INK); },
  nyckelpiga: (c, f, v) => { circle(c, 0, -22, 17, INK); path(c, 'M-8-36-15-46M8-36 15-46', null); circle(c, 0, 8, 34, F[0], INK, L); path(c, 'M0-26V42', null); const p = [[-15, -4], [15, -4], [-17, 18], [17, 18], [-8, 32], [8, 32]]; for (const [x, y] of v === 1 ? p.slice(0, 4) : p) circle(c, x, y, 6, INK); circle(c, -7, -26, 4, W); circle(c, 7, -26, 4, W); },
  // Frukt och grönt
  apple: (c, f) => { path(c, 'M0-18Q2-34 10-42', null, INK, 5); lov(c, 17, -33); path(c, 'M0-18C-22-34-44-14-36 14C-30 38-12 46 0 38C12 46 30 38 36 14C44-14 22-34 0-18Z', F[f]); ell(c, -20, -4, 5, 10, 'rgba(255,255,255,.7)', 0.4, null); },
  tomat: (c) => { ell(c, 0, 8, 39, 33, F[0]); ell(c, -20, 0, 5, 9, 'rgba(255,255,255,.7)', 0.6, null); for (let i = 0; i < 5; i++) { c.save(); c.translate(0, -20); c.rotate(i * 1.257); ell(c, 0, -10, 5, 12, '#2fa35c', 0, INK); c.restore(); } },
  paron: (c) => { path(c, 'M0-34Q2-42 8-47', null, INK, 5); path(c, 'M0-36C16-36 14-14 22-2C38 24 24 44 0 44C-24 44-38 24-22-2C-14-14-16-36 0-36Z', '#b6d94c'); ell(c, -15, 18, 5, 10, 'rgba(255,255,255,.7)', 0.3, null); },
  banan: (c) => { path(c, 'M-34-26C-34 22 4 44 42 22L38 12C12 22-12 4-20-30Z', F[2]); path(c, 'M-35-24-33-36-22-34-20-28Z', '#8a5230'); path(c, 'M42 22 38 12', null, INK, 7); path(c, 'M-26-16C-22 12 4 28 28 22', null, '#d79a12', 3); },
  citron: (c) => { path(c, 'M-46 0Q-36-4-32-14C-18-36 18-36 32-14Q36-4 46 0Q36 4 32 14C18 36-18 36-32 14Q-36 4-46 0Z', '#ffe14a'); ell(c, -14, -12, 10, 4, 'rgba(255,255,255,.8)', -0.5, null); },
  apelsin: (c) => { circle(c, 0, 4, 36, F[6], INK, L); lov(c, 12, -34); for (const [x, y] of [[-14, 14], [4, 22], [16, 6], [-4, 2], [-18, -6], [10, -12]]) circle(c, x, y, 2, '#c9620c'); },
  druvor: (c) => { path(c, 'M0-26V-44', null, INK, 5); lov(c, 13, -36); for (const [x, y] of [[-22, -14], [0, -16], [22, -14], [-11, 4], [11, 4], [0, 23], [-22, 6], [22, 6]].slice(0, 6)) circle(c, x, y, 12.5, F[5], INK, L); },
  morot: (c) => { for (const r of [-0.5, 0, 0.5]) ell(c, Math.sin(r) * 16, -36, 5, 13, '#2fa35c', r); path(c, 'M-19-22Q0-32 19-22Q14 20 0 46Q-14 20-19-22Z', F[6]); path(c, 'M-15-8H-3M14 4H3M-9 16H0', null, INK, 3); },
  // Fordon
  bil: (c, f, v) => { path(c, 'M-26-4-14-26H16L30-4Z', '#bff0ff'); path(c, 'M2-26V-4', null); box(c, -44, -6, 88, 28, 9, F[f], INK, L); if (v === 1) { box(c, -13, -39, 28, 13, 3, W, INK, L); c.fillStyle = INK; for (let i = 0; i < 8; i++) c.fillRect(-32 + i * 8, i % 2 ? 4 : -1, 8, 5); } circle(c, 38, 5, 4, F[2], INK, 2.5); hjul(c, -23, 23); },
  buss: (c, f) => { box(c, -45, -32, 90, 55, 8, F[f], INK, L); for (const x of [-37, -15, 7]) box(c, x, -23, 17, 17, 3, '#bff0ff', INK, 3); box(c, 29, -23, 11, 38, 3, '#bff0ff', INK, 3); path(c, 'M-45 5H28', null, W, 4); hjul(c, -25, 20); },
  traktor: (c, f) => { box(c, -30, -36, 34, 34, 4, '#bff0ff', INK, L); box(c, -34, -8, 74, 24, 5, F[f], INK, L); box(c, 24, -28, 6, 20, 2, INK); circle(c, -22, 20, 21, INK); circle(c, -22, 20, 9, F[2]); circle(c, 30, 28, 13, INK); circle(c, 30, 28, 5, F[2]); },
  flygplan: (c, f) => { poly(c, [[-6, -4], [-22, -38], [-8, -38], [16, -4]], shade(F[f], -0.25), INK, L); poly(c, [[-34, -4], [-46, -26], [-36, -26], [-20, -6]], F[f], INK, L); path(c, 'M-42-8H24Q46-6 47 5Q40 13 24 13H-26Q-40 10-42-8Z', W); poly(c, [[-4, 6], [-22, 36], [-6, 36], [18, 6]], F[f], INK, L); for (const x of [-18, -4, 10]) circle(c, x, 0, 3.5, '#4cb8ff'); path(c, 'M28-6Q38-4 41 2H28Z', '#9be0ff', INK, 3); },
  // Annat
  tulpan: (c, f) => { path(c, 'M0 0V44', null, INK, 9); path(c, 'M0 0V43', null, '#2fa35c', 4); path(c, 'M0 42Q-26 34-24 6Q-6 16 0 42Z', '#2fa35c'); path(c, 'M-23-40-10-26 0-44 10-26 23-40Q30 6 0 6Q-30 6-23-40Z', F[f]); },
  nyckel: (c) => { path(c, 'M2-6 38 30M24 16 14 27M35 27 26 37', null, INK, 15); path(c, 'M2-6 38 30M24 16 14 27M35 27 26 37', null, F[2], 7); circle(c, -13, -20, 21, F[2], INK, L); circle(c, -13, -20, 8, W, INK, L); },
  klocka: (c, f, v) => { circle(c, 0, 0, 42, F[f], INK, L); circle(c, 0, 0, 32, W, INK, 3); const a = [0.5, 1.05, 2.1][v]; path(c, 'M0 0V-26', null, INK, 5); path(c, `M0 0L${Math.sin(a) * 18} ${-Math.cos(a) * 18}`, null, F[0], 7); circle(c, 0, 0, 4, INK); },
  boll: (c) => { circle(c, 0, 0, 40, W, INK, L); poly(c, [[0, -15], [14, -5], [9, 12], [-9, 12], [-14, -5]], INK); for (let i = 0; i < 5; i++) { const a = i * 1.257 - 1.571; path(c, `M${Math.cos(a) * 15} ${Math.sin(a) * 15}L${Math.cos(a) * 30} ${Math.sin(a) * 30}`, null, INK, 4); circle(c, Math.cos(a) * 35, Math.sin(a) * 35, 6, INK); } },
  paraply: (c, f) => { path(c, 'M0-30V34Q0 44-9 44Q-17 44-17 36', null, INK, 6); path(c, 'M-46 2C-44-54 44-54 46 2Q38-8 30 2Q22-8 15 2Q8-8 0 2Q-8-8-15 2Q-22-8-30 2Q-38-8-46 2Z', F[f]); },
};
export const SLAG = new Set([...Object.keys(D), ...Object.keys(N)]);
// Ritar saken med mitten i 0,0 i en ruta som är z stor
export function sak(c, s, z) {
  const [slag, f = 0, v = 0, sp = 0] = String(s).split('.').map((x, i) => (i ? +x : x)); c.save(); c.lineCap = c.lineJoin = 'round'; c.scale((sp ? -1 : 1) * z / 108, z / 108);
  if (N[slag]) N[slag](c, f, v); else D[slag]?.(c, F[f], v); c.restore();
}
const urls = new Map();
export function sakURL(s) { if (!urls.has(s)) { const m = canvas(160, 160), c = m.getContext('2d'); c.translate(80, 80); sak(c, s, 156); urls.set(s, m.toDataURL()); } return urls.get(s); }
