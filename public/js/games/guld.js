import { INK, circle, poly, label, text, MUSTARD } from '../art.js';
import { crowd } from '../stage.js';
import { rad } from './sumo.js';
import { floor } from './bomb.js';
export default {
  bg: '#2a7f78', follow: true, lerp: ['p', 'c'],
  ev(e, S) { if (e.k === 'coin') { S.sfx('coin'); if (S.n <= 12 || e.i === S.me || e.v > 1) S.fx.text(e.x, e.y - 20, '+' + e.v, '#ffe27a', 44); } if (e.k === 'spill') { S.sfx('hit'); S.fx.burst(e.x, e.y, MUSTARD, 14, 330); } if (e.k === 'bump') S.sfx('bump'); if (e.k === 'dash') S.sfx('dash'); },
  draw(c, S) {
    floor(S, '#2a7f78', '#2f8a82', '#ffc233'); const r = rad(S);
    for (const id in S.s.c) { const [x, y, k] = S.s.c[id], w = Math.abs(Math.cos(S.t * 3 + +id)); c.fillStyle = 'rgba(29,34,51,.25)'; c.beginPath(); c.ellipse(x, y + 27, 20, 6, 0, 0, 7); c.fill(); if (k > 1) { const s = 1.4 + Math.sin(S.t * 6) * 0.1; poly(c, [[x - 24 * s, y - 8 * s], [x - 13 * s, y - 24 * s], [x + 13 * s, y - 24 * s], [x + 24 * s, y - 8 * s], [x, y + 22 * s]], '#7df0ff', INK, 5); } else { c.save(); c.translate(x, y); c.scale(0.3 + 0.7 * w, 1); circle(c, 0, 0, 24, MUSTARD, INK, 5); circle(c, 0, 0, 13, null, '#e09b12', 3); c.restore(); } }
    const top = Math.max(...S.s.p.map((p) => p[5]));
    crowd(c, S, r, { extra: (i, x, y, p) => { label(c, String(p[5]), x, y - r * 2.5, S.n > 16 ? 36 : 44, p[5] === top && top ? '#ffe27a' : '#fff', S.px); if (p[5] === top && top) poly(c, [[x - 16, y - r * 2.5 - 20], [x - 18, y - r * 2.5 - 42], [x - 8, y - r * 2.5 - 32], [x, y - r * 2.5 - 46], [x + 8, y - r * 2.5 - 32], [x + 18, y - r * 2.5 - 42], [x + 16, y - r * 2.5 - 20]], MUSTARD, INK, 3); } });
    void text;
  },
};
