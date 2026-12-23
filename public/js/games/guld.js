import { stamp, INK, circle, poly, label, text, MUSTARD } from '../art.js';
import { crowd } from '../stage.js';
import { rad } from './sumo.js';
import { floor } from './bomb.js';
export default {
  bg: '#2a7f78', follow: true, aim: (S) => { const m = S.s.p[S.me], a = Object.values(S.s.c); if (!m || !a.length) return []; const d = (q) => Math.hypot(q[0] - m[0], q[1] - m[1]), near = a.reduce((p, q) => (d(q) < d(p) ? q : p)); return [...(d(near) > 200 ? [[near[0], near[1], MUSTARD]] : []), ...a.filter((q) => q[2] > 1).map((q) => [q[0], q[1], '#7df0ff'])]; }, lerp: ['p', 'c'],
  ev(e, S) { if (e.k === 'coin') { S.sfx('coin'); if (S.n <= 12 || e.i === S.me || e.v > 1) S.fx.text(e.x, e.y - 20, '+' + e.v, '#ffe27a', 44); } if (e.k === 'spill') { S.sfx('hit'); S.fx.burst(e.x, e.y, MUSTARD, 14, 330); } if (e.k === 'bump') S.sfx('bump'); if (e.k === 'dash') S.sfx('dash'); },
  draw(c, S) {
    floor(S, '#2a7f78', '#2f8a82', '#ffc233'); const r = rad(S);
    for (const id in S.s.c) { const [x, y, k] = S.s.c[id], w = Math.round(Math.abs(Math.cos(S.t * 3 + +id)) * 6) / 6; if (k > 1) { const s = 1.4 + Math.round(Math.sin(S.t * 6) * 3) / 30; stamp(c, 'diamant' + s, x, y, 80, 80, (q) => { q.fillStyle = 'rgba(29,34,51,.25)'; q.beginPath(); q.ellipse(0, 33, 20, 6, 0, 0, 7); q.fill(); poly(q, [[-24 * s, -8 * s], [-13 * s, -24 * s], [13 * s, -24 * s], [24 * s, -8 * s], [0, 22 * s]], '#7df0ff', INK, 5); }); } else stamp(c, 'mynt' + w, x, y, 58, 72, (q) => { q.fillStyle = 'rgba(29,34,51,.25)'; q.beginPath(); q.ellipse(0, 27, 20, 6, 0, 0, 7); q.fill(); q.scale(0.3 + 0.7 * w, 1); circle(q, 0, 0, 24, MUSTARD, INK, 5); circle(q, 0, 0, 13, null, '#e09b12', 3); }); }
    const top = Math.max(...S.s.p.map((p) => p[5]));
    crowd(c, S, r, { extra: (i, x, y, p) => { label(c, String(p[5]), x, y - r * 2.5, Math.round((S.n > 16 ? 36 : 44) * S.nk), p[5] === top && top ? '#ffe27a' : '#fff', S.px); if (p[5] === top && top) stamp(c, 'krona', x, y - r * 2.5 - 33 * S.nk, 44, 34, (q) => poly(q, [[-16, 13], [-18, -9], [-8, 1], [0, -13], [8, 1], [18, -9], [16, 13]], MUSTARD, INK, 3)); } });
    void text;
  },
};
