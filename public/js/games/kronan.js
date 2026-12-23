import { stamp, INK, MUSTARD, TOMATO, circle, poly, label } from '../art.js';
import { crowd } from '../stage.js';
import { rad } from './sumo.js';
import { floor } from './bomb.js';
const krona = (c, x, y, z) => stamp(c, 'kunga' + z, x, y, z * 2.6, z * 2.1, (q) => { poly(q, [[-z, z * 0.7], [-z * 1.12, -z * 0.55], [-z * 0.5, 0], [0, -z * 0.85], [z * 0.5, 0], [z * 1.12, -z * 0.55], [z, z * 0.7]], '#ffd23e', INK, 5); for (const [a, f] of [[-0.5, TOMATO], [0, '#4cb8ff'], [0.5, TOMATO]]) circle(q, a * z, z * 0.36, z * 0.15, f, INK, 2.5); });
export default {
  bg: '#8e3b52', follow: true, aim: (S) => (S.s.p[S.me]?.[5] ? [] : [...S.s.k, ...S.s.p.filter((p) => p[5])].map((q) => [q[0], q[1], MUSTARD])),
  ev(e, S) { if (e.k === 'ta') { S.sfx(e.i === S.me ? 'good' : 'coin'); S.fx.ring(e.x, e.y, MUSTARD, 120, 0.4); S.fx.burst(e.x, e.y, [MUSTARD, '#fff'], 12, 280); } if (e.k === 'bump') S.sfx('bump'); if (e.k === 'dash') S.sfx('dash'); },
  draw(c, S) {
    floor(S, '#8e3b52', '#98455d', '#ffd23e'); const r = rad(S), z = Math.round(r * 0.8); for (const [x, y] of S.s.k) { circle(c, x, y, r * 1.5, 'rgba(255,210,62,.3)'); krona(c, x, y + Math.round(Math.sin(S.t * 5) * 5), z); }
    const top = Math.max(...S.s.p.map((p) => p[6]));
    crowd(c, S, r, { under: (i, x, y) => { const h = S.s.p[i][5]; if (h) circle(c, x, y + r * 0.2, r * 1.6, 'rgba(255,210,62,.4)', h === 2 ? '#fff' : MUSTARD, 6); }, extra: (i, x, y, p) => { if (p[5]) krona(c, x, y - r * 2.15, z); label(c, (p[6] / 10).toFixed(p[6] < 100 ? 1 : 0).replace('.', ','), x, y - r * (p[5] ? 3.6 : 2.5), Math.round((S.n > 16 ? 32 : 40) * S.nk), p[6] === top && top ? '#ffe27a' : '#fff', S.px); if (i === S.me && p[5] === 2) label(c, 'SPRING!', x, y - r * 4.8, 44 * S.nk, '#ffe27a', S.px); } });
  },
};
