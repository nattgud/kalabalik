import { stamp, INK, box, circle, poly, char, MUSTARD, TOMATO } from '../art.js';
import { tags } from '../stage.js';
export default {
  bg: '#5a3a26', follow: true, near: [900, 660], aim: (S) => [[S.init.goal[0] + 45, S.init.goal[1] + 100, '#3ddc84']],
  ev(e, S) {
    if (e.k === 'hål') { S.sfx('fall'); S.fx.ring(e.x, e.y, '#fff', 90, 0.4); if (S.n <= 12 || e.i === S.me) S.fx.text(e.x, e.y - 60, e.i === S.me ? 'Plopp!' : S.seats[e.i].name + ' trillade', '#ffd0c8', 40 * S.nk); if (e.i === S.me) try { navigator.vibrate?.([60, 40, 60]); } catch {} }
    if (e.k === 'goal') { S.sfx('goal'); S.fx.burst(e.x, e.y, [MUSTARD, '#fff', TOMATO], 20, 340, { k: 'conf', g: 400, l: 1 }); }
  },
  draw(c, S) {
    const { hal, vagg, box: B, goal, hr } = S.init, r = (S.n <= 8 ? 34 : 31), [x0, y0, x1, y1] = B, h = (y1 - y0) / 3;
    S.cache('bana', (c) => {
      c.fillStyle = '#5a3a26'; c.fillRect(0, 0, S.W, S.H); c.fillStyle = INK; c.fillRect(x0 - 10, y0 - 10, x1 - x0 + 20, y1 - y0 + 20); c.fillStyle = '#e9c48f'; c.fillRect(x0, y0, x1 - x0, y1 - y0);
      c.strokeStyle = '#d9b07a'; c.lineWidth = 4; for (let y = y0 + 34; y < y1; y += 34) { c.beginPath(); c.moveTo(x0, y); c.bezierCurveTo(x0 + 500, y + 14, x0 + 900, y - 14, x1, y); c.stroke(); }
      // Pilar i golvet: åt vilket håll banan går
      for (let f = 0; f < 3; f++) for (let x = x0 + 330; x < x1 - 230; x += 250) { const d = f % 2 ? -1 : 1, y = y0 + (f + 0.5) * h; poly(c, [[x - 26 * d, y - 34], [x + 16 * d, y], [x - 26 * d, y + 34], [x - 6 * d, y]], '#cf9f63'); }
      for (const [f, x] of [[0, x1 - 95], [1, x0 + 95]]) { const y = y0 + (f + 1) * h; poly(c, [[x - 34, y - 46], [x, y - 4], [x + 34, y - 46], [x, y - 26]], '#cf9f63'); }
      const gh = y1 - goal[1]; for (let i = 0; i * 22 < gh; i++) for (let j = 0; j < 4; j++) { c.fillStyle = (i + j) % 2 ? '#fff' : INK; c.fillRect(goal[0] + j * 22, goal[1] + i * 22, 22, Math.min(22, gh - i * 22)); }
      for (const [x, y] of hal) { circle(c, x, y, hr + 5, '#c0925a'); circle(c, x, y, hr, '#241710', INK, 6); c.beginPath(); c.arc(x, y + 5, hr - 9, 0.2, Math.PI - 0.2); c.strokeStyle = '#4a3120'; c.lineWidth = 7; c.stroke(); }
      for (const [a, b, d, e] of vagg) { c.fillStyle = 'rgba(29,34,51,.25)'; c.fillRect(a + 4, b + 6, d - a + 2, e - b + 4); box(c, a, b, d - a, e - b, 6, '#a9714b', INK, 5); }
    });
    const P = S.s.p, o = [...P.keys()].sort((a, b) => (a === S.me) - (b === S.me));
    for (const i of o) {
      const [x, y, , st] = P[i], v = S.v, ox = v['x' + i] ?? x, oy = v['y' + i] ?? y; v['x' + i] = x; v['y' + i] = y; const roll = (v['r' + i] = (v['r' + i] || 0) + Math.min(60, Math.hypot(x - ox, y - oy)) / r), blink = st === 2 && Math.sin(S.t * 24) > 0;
      stamp(c, 'kulskugga' + r, x + 5, y + r * 0.45, r * 2.6, r * 2.2, (q) => { q.fillStyle = 'rgba(29,34,51,.28)'; q.beginPath(); q.ellipse(0, 0, r * 1.1, r * 0.9, 0, 0, 7); q.fill(); });
      if (i === S.me) circle(c, x, y, r * 1.35, null, '#fff', 5); char(c, S.seats[i], x, y, r, { mood: st === 2 ? 'dizzy' : st === 4 ? 'happy' : 'ok', rot: Math.sin(roll * 0.8) * 0.45, alpha: blink ? 0.4 : 1, px: S.px });
    }
    tags(c, S, o.map((i) => [i, P[i][0], P[i][1] + r * 1.7]));
  },
};
