import { stamp, INK, box, circle, poly, star, text, CREAM } from '../art.js';
import { crowd } from '../stage.js';
import { rad } from './sumo.js';
const COL = ['#ffc233', '#ff5a7a', '#8f6bff', '#3d9bff', '#2fb56a', '#ff9838'];
const NAME = ['STJÄRNA', 'HJÄRTA', 'MÅNE', 'DROPPE', 'KLÖVER', 'BLIXT'];
function sym(c, k, x, y, r) {
  const f = COL[k]; c.lineJoin = 'round'; const S = () => { c.fillStyle = f; c.fill(); c.strokeStyle = INK; c.lineWidth = r * 0.12; c.stroke(); };
  if (k === 0) star(c, x, y, r, f, INK, r * 0.12); else if (k === 1) { c.beginPath(); c.moveTo(x, y + r * 0.85); c.bezierCurveTo(x - r * 1.5, y - r * 0.15, x - r * 0.75, y - r * 1.15, x, y - r * 0.4); c.bezierCurveTo(x + r * 0.75, y - r * 1.15, x + r * 1.5, y - r * 0.15, x, y + r * 0.85); c.closePath(); S(); } else if (k === 2) { c.beginPath(); c.arc(x, y, r * 0.9, 0.9, 5.4); c.arc(x + r * 0.42, y - r * 0.05, r * 0.68, 5.0, 1.25, true); c.closePath(); S(); } else if (k === 3) { c.beginPath(); c.moveTo(x, y - r); c.bezierCurveTo(x + r * 0.3, y - r * 0.4, x + r * 0.8, y, x + r * 0.7, y + r * 0.4); c.arc(x, y + r * 0.3, r * 0.7, 0.1, Math.PI - 0.1); c.bezierCurveTo(x - r * 0.8, y, x - r * 0.3, y - r * 0.4, x, y - r); c.closePath(); S(); } else if (k === 4) { c.beginPath(); c.rect(x - r * 0.1, y, r * 0.2, r * 0.95); S(); for (const [a, b] of [[0, -0.5], [-0.48, 0.18], [0.48, 0.18]]) circle(c, x + a * r, y + b * r, r * 0.44, f, INK, r * 0.12); } else poly(c, [[x + r * 0.25, y - r], [x - r * 0.65, y + r * 0.15], [x - r * 0.05, y + r * 0.15], [x - r * 0.25, y + r], [x + r * 0.65, y - r * 0.2], [x + r * 0.08, y - r * 0.2]], f, INK, r * 0.12);
}
export default {
  bg: '#24506b',
  ev(e, S) { if (e.k === 'call') { S.sfx('bell'); S.v.call = S.t; } if (e.k === 'drop') S.sfx('swish'); if (e.k === 'fall') { S.sfx('fall'); S.fx.ring(e.x, e.y, '#fff', 60); } },
  draw(c, S) {
    const { c: C, r: RW, sx, sy, x0, y0 } = S.init, { g, st, k } = S.s;
    for (let i = 0; i < C * RW; i++) {
      const x = x0 + (i % C) * sx, y = y0 + Math.floor(i / C) * sy, v = g ? g[i] : -1; if (st === 'drop' && v !== k) { stamp(c, 'hal' + sx, x + sx / 2, y + sy / 2, sx, sy, (q) => box(q, 12 - sx / 2, 12 - sy / 2, sx - 24, sy - 24, 14, '#1b3d53')); continue; }
      const col = st === 'drop' ? '#fff' : (i + Math.floor(i / C)) % 2 ? '#fff1d6' : '#fbe4bd';
      stamp(c, `platta${v}|${col}|${sx}`, x + sx / 2, y + sy / 2, sx, sy + 4, (q) => {
        const a = -sx / 2, b = -sy / 2; box(q, a + 5, b + 12, sx - 10, sy - 14, 14, '#c9a978', INK, 4); box(q, a + 5, b + 5, sx - 10, sy - 16, 14, col, INK, 4);
        if (v >= 0) sym(q, v, 0, -4, sy * 0.34); else text(q, '?', 0, 0, sy * 0.46, { fill: '#e3c792' });
      });
    }
    crowd(c, S, rad(S));
    if (st === 'look') { box(c, 510, 10, 580, 90, 45, CREAM, INK, 6); text(c, 'Minns symbolerna!', 800, 58, 56); } else if (k >= 0) { const a = Math.max(0, 1 - (S.t - (S.v.call || 0)) / 0.7), z = 1 + a * a * 1.6; c.save(); c.translate(800, 56 + a * a * 330); c.scale(z, z); box(c, -250, -48, 500, 98, 49, CREAM, INK, 7); sym(c, k, -180, 1, 40); text(c, NAME[k], 40, 4, 62); c.restore(); }
  },
};
