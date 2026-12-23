import { stamp, INK, box, text, CREAM } from '../art.js';
import { crowd } from '../stage.js';
import { sak } from '../saker.js';
import { rad } from './sumo.js';
export default {
  bg: '#24506b',
  ev(e, S) { if (e.k === 'call') { S.sfx('bell'); S.v.call = S.t; } if (e.k === 'drop') S.sfx('swish'); if (e.k === 'fall') { S.sfx('fall'); S.fx.ring(e.x, e.y, '#fff', 60); } },
  draw(c, S) {
    const { c: C, r: RW, sx, sy, x0, y0 } = S.init, { g, st, ok, q: t } = S.s;
    for (let i = 0; i < C * RW; i++) {
      const x = x0 + (i % C) * sx, y = y0 + Math.floor(i / C) * sy, v = g[i]; if (st === 'drop' && ok && !ok[i]) { stamp(c, 'hal' + sx, x + sx / 2, y + sy / 2, sx, sy, (q) => box(q, 12 - sx / 2, 12 - sy / 2, sx - 24, sy - 24, 14, '#1b3d53')); continue; }
      const col = st === 'drop' ? '#c9f7d4' : (i + Math.floor(i / C)) % 2 ? '#fff1d6' : '#fbe4bd';
      stamp(c, `platta${v}|${col}|${sx}`, x + sx / 2, y + sy / 2, sx, sy + 4, (q) => {
        const a = -sx / 2, b = -sy / 2; box(q, a + 5, b + 12, sx - 10, sy - 14, 14, '#c9a978', INK, 4); box(q, a + 5, b + 5, sx - 10, sy - 16, 14, col, INK, 4); q.translate(0, -4); sak(q, v, sy * 0.82);
      });
    }
    crowd(c, S, rad(S));
    S.top(1300, (c) => { // skylten håller sig ovanför rutorna (y0 på servern), även medan den växer fram
      if (st === 'look' || !t) { box(c, 540, 10, 520, 90, 45, CREAM, INK, 6); text(c, 'Titta på bilderna!', 800, 58, 52); return; }
      const a = Math.max(0, 1 - (S.t - (S.v.call || 0)) / 0.5), z = 1 + a * a * 0.15; c.save(); c.translate(800, 56); c.scale(z, z); box(c, -640, -48, 1280, 98, 49, CREAM, INK, 7); text(c, `Ställ dig på ${t}!`, 0, 4, 66, { max: 1200 }); c.restore();
    });
  },
};
