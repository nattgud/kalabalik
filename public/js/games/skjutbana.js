import { stamp, INK, box, circle, poly, star, char, text, label, COLORS, MUSTARD, TOMATO } from '../art.js';
import { RUTA, streck } from '../sikte.js';
const POANG = { 1: '+1', 2: '+2', 3: '+3', [-2]: '−2' };
// Tavlorna har aldrig vit mitt: då skulle kameran kunna ta dem för hörnrutorna
const TAVLA = [
  (q) => { circle(q, 0, 0, 65, '#ffd9a0', INK, 7); circle(q, 0, 0, 43, TOMATO, INK, 5); circle(q, 0, 0, 20, '#ffd9a0', INK, 5); circle(q, 0, 0, 7, TOMATO); },
  (q) => { q.beginPath(); q.ellipse(-4, 16, 50, 34, 0, 0, 7); q.fillStyle = MUSTARD; q.fill(); q.strokeStyle = INK; q.lineWidth = 7; q.stroke(); circle(q, 30, -20, 25, MUSTARD, INK, 7); poly(q, [[50, -24], [70, -14], [50, -6]], '#ff8a2b', INK, 5); circle(q, 36, -26, 5, INK); circle(q, -8, 16, 15, TOMATO, INK, 4); },
  (q) => { star(q, 0, 0, 54, '#ffc233', INK, 7); circle(q, 0, 2, 14, TOMATO, INK, 4); },
  (q) => { for (const s of [-1, 1]) { q.beginPath(); q.ellipse(s * 19, -46, 12, 30, s * 0.16, 0, 7); q.fillStyle = '#c9b6e8'; q.fill(); q.strokeStyle = INK; q.lineWidth = 6; q.stroke(); } circle(q, 0, 10, 46, '#c9b6e8', INK, 7); circle(q, -16, 2, 6, INK); circle(q, 16, 2, 6, INK); poly(q, [[-8, 16], [8, 16], [0, 25]], '#ff7fae', INK, 3); q.strokeStyle = TOMATO; q.lineWidth = 9; q.beginPath(); q.moveTo(-38, 48); q.lineTo(38, -28); q.moveTo(38, 48); q.lineTo(-38, -28); q.globalAlpha = 0.75; q.stroke(); q.globalAlpha = 1; },
];
export default {
  bg: '#3d6b52', ghost: 1, noOut: true, lerp: ['p'], far: 1700,
  ev(e, S) {
    if (e.k === 'go') S.sfx('go'); if (e.k === 'ner') { S.sfx(e.k === 3 ? 'bad' : 'pop'); S.fx.burst(e.x, e.y, ['#ffd9a0', TOMATO, MUSTARD], 12, 330); }
    if (e.k === 'skott') { const f = COLORS[S.seats[e.i]?.c ?? 0]; S.sfx(e.p > 0 ? 'coin' : e.p < 0 ? 'bad' : 'kick'); S.fx.ring(e.x, e.y, f, 46, 0.3); if (e.p) S.fx.text(e.x, e.y - 50, POANG[e.p], e.p > 0 ? '#ffe27a' : '#ff9d8c', 58); }
  },
  draw(c, S) {
    const s = S.s; S.cache('bod', (c) => {
      c.fillStyle = '#3d6b52'; c.fillRect(0, 0, 1600, 900); for (let i = 0; i < 16; i += 2) { c.fillStyle = '#437559'; c.fillRect(i * 100, 0, 100, 900); }
      for (const y of [390, 600]) { c.fillStyle = '#7a5134'; c.fillRect(215, y, 1170, 16); c.fillStyle = '#5c3b25'; c.fillRect(215, y + 16, 1170, 7); }
      // Hörnen: vita rutor på svarta plattor. Kameran räknar ut siktet från dem. Strecken ritas varje bild, längre ner
      for (const x of [RUTA.c, 1600 - RUTA.c]) for (const y of [RUTA.c, 900 - RUTA.c]) { c.fillStyle = '#000'; c.fillRect(x - RUTA.k, y - RUTA.k, RUTA.k * 2, RUTA.k * 2); c.fillStyle = '#fff'; c.fillRect(x - RUTA.s / 2, y - RUTA.s / 2, RUTA.s, RUTA.s); }
    });
    // Strecken byter håll i lugn takt. Så vet mobilen att det är spelets TV och inte en tavla eller en lampa
    c.fillStyle = '#000'; for (const [i, x, y] of [[0, RUTA.c, RUTA.c], [1, 1600 - RUTA.c, RUTA.c], [2, 1600 - RUTA.c, 900 - RUTA.c], [3, RUTA.c, 900 - RUTA.c]]) { const [a, b] = streck(i, performance.now() / 1000); c.fillRect(x - a / 2, y - b / 2, a, b); }
    for (const [x, y, k, id, hit, u] of s.m) { const z = Math.max(0.1, u / 10), g = S.t * 1.6 + id; if (hit) { c.globalAlpha = 0.6; } stamp(c, `tavla${k}`, x, y + (k === 1 ? Math.sin(g * 3) * 5 : 0), 156 , 170, TAVLA[k]); if (z < 1) circle(c, x, y, 82 * (1 - z * 0.4), null, '#ffe9b0', 6 * (1 - z) + 1); c.globalAlpha = 1; }
    // Siktena: spelarens färg, med figuren bredvid
    const R = S.n <= 12 ? 34 : 28; const G = (S.v.g ||= []), k = 1 - Math.exp(-S.dt / 0.03);
    for (const [i, [nx, ny, , , on]] of (S.ny || s).p.entries()) { // siktena ritas där de är nu och väntar inte på utjämningen, annars släpar de efter handen
      if (!on) { G[i] = null; continue; } const o = (G[i] ||= [nx, ny]); o[0] += (nx - o[0]) * k; o[1] += (ny - o[1]) * k; const [x, y] = o; const q = S.seats[i], col = COLORS[q.c]; stamp(c, `sikte${col}${R}`, x, y, R * 3.4, R * 3.4, (z) => { for (const [w, f] of [[13, INK], [7, col]]) { z.strokeStyle = f; z.lineWidth = w; z.beginPath(); z.arc(0, 0, R, 0, 7); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { z.moveTo(a * R * 0.5, b * R * 0.5); z.lineTo(a * R * 1.45, b * R * 1.45); } z.stroke(); } });
      char(c, q, x + R * 1.55, y + R * 1.5, S.n <= 12 ? 24 : 20, { px: S.px }); if (S.n <= 8) label(c, q.name, x + R * 1.55, y + R * 1.5 + 46, 28, '#fff', S.px);
    }
    if (s.s === 'prov') { const n = s.p.filter((p) => p[5]).length; stamp(c, 'riktaskylt', 800, 330, 1000, 190, (c) => { box(c, -490, -85, 980, 170, 40, '#fff1d6', INK, 9); text(c, 'Rikta mobilen mot TV:n', 0, -26, 72, { max: 920 }); text(c, 'Hela TV:n ska synas i kameran', 0, 42, 42, { fill: '#2f6d4c', max: 920 }); }); label(c, `${n} av ${S.n} har hittat siktet`, 800, 480, 46, '#ffe27a', S.px); return; }
    // De fem som leder, nere i mitten
    const topp = [...s.g.keys()].sort((a, b) => s.g[b] - s.g[a]).slice(0, 5), w = 228; topp.forEach((i, k) => { const x = 800 + (k - (topp.length - 1) / 2) * w; box(c, x - 104, 812, 208, 80, 24, k ? '#fff1d6' : '#ffe27a', INK, 6); char(c, S.seats[i], x - 54, 858, 27, { px: S.px }); text(c, String(s.g[i]), x + 38, 854, 56, { max: 110 }); });
  },
};
