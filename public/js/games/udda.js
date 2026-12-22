import { INK, CREAM, box, circle, text, TOMATO } from '../art.js';
import { row } from '../stage.js';
export default {
  bg: '#6f8fe8',
  ev(e, S) { if (e.k === 'hit') S.sfx('good'); if (e.k === 'wrong') S.sfx('bad'); },
  draw(c, S) {
    const s = S.s, C = s.c, R = s.g.length / C; S.cache('bg', (c) => { c.fillStyle = '#6f8fe8'; c.fillRect(0, 0, 1600, 900); c.fillStyle = '#7d9bec'; for (let i = 0; i < 9; i++) c.fillRect(i * 200, 0, 100, 900); });
    text(c, 'Vilken är udda?', 800, 58, 70, { fill: '#fff', stroke: INK, sw: 12 });
    const hh = 560, z = Math.min(hh / R, 1400 / C), x0 = 800 - z * C / 2, y0 = 108; box(c, x0 - 14, y0 - 6, z * C + 28, z * R + 14, 24, CREAM, INK, 7); c.font = `${z * 0.7}px "Noto Color Emoji", "Segoe UI Emoji", "Apple Color Emoji", sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = INK;
    s.g.forEach((e, k) => { const x = x0 + (k % C + 0.5) * z, y = y0 + (Math.floor(k / C) + 0.5) * z; if (k === s.k) circle(c, x, y, z * 0.48, '#ffe27a', TOMATO, 8); c.fillStyle = INK; c.fillText(e, x, y + z * 0.05); });
    const o = s.res.map((v, i) => [v, i]).filter((x) => x[0] !== null).sort((a, b) => a[0] - b[0]).map((x) => x[1]); row(c, S, S.n > 16 ? 795 : 800, (i) => { const k = o.indexOf(i); return k < 0 ? {} : { mood: 'happy', tag: k < 3 ? `${k + 1}:a` : '✓', col: k ? '#fff' : '#ffe27a' }; }, { names: false });
  },
};
