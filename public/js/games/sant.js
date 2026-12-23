import { INK, CREAM, box, heart, text, wrap } from '../art.js';
import { crowd, bodyR } from '../stage.js';
export default {
  bg: '#33415f',
  ev(e, S) { if (e.k === 'ask') { S.sfx('go'); S.v.dur = 0; } if (e.k === 'show') S.sfx('good'); if (e.k === 'fall') { S.sfx('bad'); S.fx.ring(e.x, e.y, '#fff'); } },
  draw(c, S) {
    const s = S.s, show = s.st === 'show', r = bodyR(S.n) * S.big; c.save(); c.scale(S.u, S.u); // golv och text i grundmåttet, figurerna i banans
    for (const [k, x, col, dark, t] of [[1, 30, '#35b872', '#2ea566', 'SANT'], [0, 800, '#ff6b56', '#ee5a46', 'BLUFF']]) {
      const pit = show && s.k !== k; box(c, x, 250, 770, 630, 0, pit ? '#141826' : col); if (!pit) { c.fillStyle = dark; for (let i = 0; i < 7; i++) for (let j = 0; j < 6; j++) if ((i + j) % 2) c.fillRect(x + i * 110, 250 + j * 105, 110, 105); }
      text(c, t, x + 385, 565, 170, { fill: pit ? 'rgba(255,255,255,.18)' : 'rgba(255,255,255,.55)' });
    }
    c.strokeStyle = INK; c.lineWidth = 10; c.strokeRect(30, 250, 1540, 630); c.fillStyle = INK; c.fillRect(794, 250, 12, 630); c.restore();
    crowd(c, S, r, { extra: (i, x, y, p) => { for (let k = 0; k < p[5]; k++) heart(c, x + (k - (p[5] - 1) / 2) * 20, y - r * 2.25, 8); } });
    c.save(); c.scale(S.u, S.u); box(c, 230, 12, 1340, 218, 34, CREAM, INK, 8); wrap(c, s.q, 900, 112, 1240, 170, 74);
    if (show) { box(c, 700, 178, 400, 104, 52, s.k ? '#1f9d58' : '#e5432e', '#fff', 8); text(c, s.k ? 'SANT!' : 'BLUFF!', 900, 232, 78, { fill: '#fff' }); }
    S.v.dur = Math.max(S.v.dur || 1, S.s.l); if (!show) { box(c, 270, 200, 1260, 18, 9, 'rgba(29,34,51,.2)'); box(c, 270, 200, Math.max(18, 1260 * S.s.l / S.v.dur), 18, 9, '#ff5a43'); } c.restore();
  },
};
