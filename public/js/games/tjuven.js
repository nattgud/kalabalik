import { ord, INK, CREAM, TOMATO, BODY, box, circle, text, wrap, label } from '../art.js';
import { row } from '../stage.js';
import { person } from '../klur.js';
export default {
  ghost: 1, bg: '#4b4f86',
  ev(e, S) { if (e.k === 'hit') S.sfx('good'); if (e.k === 'wrong') S.sfx('bad'); if (e.k === 'trad') S.sfx('pop'); if (e.k === 'show') S.sfx('bell'); },
  draw(c, S) {
    const s = S.s, C = s.c, R = s.L.length / C, y = S.n > 16 ? 795 : S.n > 10 ? 800 : 784; S.cache('bg', (c) => { c.fillStyle = '#4b4f86'; c.fillRect(0, 0, 1600, 900); c.fillStyle = '#565a96'; for (let i = 0; i < 9; i++) c.fillRect(i * 200, 0, 100, 900); });
    text(c, s.st === 'show' ? 'Där är tjuven!' : 'Vem är tjuven?', 800, 52, 66, { fill: '#fff', stroke: INK, sw: 12 }); if (!s.L.length) return row(c, S, y, () => ({}), { names: false });
    const z = Math.min(560 / R, 187), x0 = 204, y0 = 100 + (560 - z * R) / 2;
    S.cache(`folk${s.r}${s.q}`, (q) => s.L.forEach((p, k) => { const x = x0 + (k % C) * z, Y = y0 + Math.floor(k / C) * z, ja = s.q === k; q.globalAlpha = s.q >= 0 && !ja ? 0.3 : 1; box(q, x + 4, Y + 4, z - 8, z - 8, 20, ja ? '#ffe27a' : '#d7e6f2', INK, 5); person(q, p, x + z / 2, Y + z / 2 + 3, z * 0.92, k); q.globalAlpha = 1; if (ja) box(q, x + 4, Y + 4, z - 8, z - 8, 20, null, TOMATO, 12); }));
    const h = 560 / s.n, b0 = x0 + z * C + 36, bw = 1550 - b0; s.tr.forEach((t, k) => { const Y = 100 + k * h, ny = k === s.tr.length - 1 && s.st === 'run'; box(c, b0, Y + 6, bw, h - 12, 24, ny ? '#ffe27a' : CREAM, INK, 6); circle(c, b0 + 52, Y + h / 2, 32, INK); text(c, String(k + 1), b0 + 52, Y + h / 2 + 2, 42, { fill: '#fff' }); wrap(c, t, b0 + 96 + (bw - 116) / 2, Y + h / 2 + 2, bw - 120, h - 22, 54, { font: BODY, weight: 800 }); });
    if (s.tr.length < s.n) label(c, 'Snart kommer en ledtråd till …', b0 + bw / 2, 100 + (s.tr.length + 0.5) * h, 42, '#fff', S.px);
    const o = s.res.map((v, i) => [v, i]).filter((x) => x[0] !== null).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
    row(c, S, y, (i) => { const k = o.indexOf(i); return k >= 0 ? { mood: 'happy', tag: k < 3 ? ord(k + 1) : '✓', col: k ? '#fff' : '#ffe27a' } : s.sp[i] ? { mood: 'sad', tag: 'Fel', col: '#ffb1a5' } : {}; }, { names: S.n <= 10 });
  },
};
