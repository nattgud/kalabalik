import { stamp, INK, box, circle, text, poly, star, TEAM, shade } from '../art.js';
import { crowd } from '../stage.js';
import { rad } from './sumo.js';
import { kant } from './bomb.js';
function gris(q, z, dir, gold, radd) {
  const f = gold ? '#ffd23e' : '#ff9ec4', m = gold ? '#e8a800' : '#f2709f'; q.scale(dir * z, z); q.fillStyle = 'rgba(29,34,51,.22)'; q.beginPath(); q.ellipse(0, 25, 32, 8, 0, 0, 7); q.fill();
  for (const x of [-18, -6, 10, 20]) box(q, x - 4, 12, 9, 14, 3, m, INK, 3); q.strokeStyle = INK; q.lineWidth = 4; q.beginPath(); q.arc(-34, -4, 6, 0.4, 5.6); q.stroke();
  q.beginPath(); q.ellipse(-3, 0, 31, 21, 0, 0, 7); q.fillStyle = f; q.fill(); q.lineWidth = 5; q.stroke(); poly(q, [[14, -20], [20, -34], [28, -18]], m, INK, 4); circle(q, 22, -5, 17, f, INK, 5); q.beginPath(); q.ellipse(34, -2, 7, 9, 0, 0, 7); q.fillStyle = m; q.fill(); q.lineWidth = 3; q.stroke(); q.fillStyle = INK; q.fillRect(32, -5, 2.5, 6); q.fillRect(36, -5, 2.5, 6); circle(q, 21, -11, radd ? 6 : 4, '#fff', INK, 2.5); circle(q, 22, -11, 2, INK); if (gold) star(q, -6, 0, 11, '#fff', INK, 3);
}
export default {
  bg: '#79b851', ghost: 0.65, follow: true, near: [1000, 760], lerp: ['p', 'g'], aim: (S) => { const p = S.init.pen[S.init.team[S.me]]; return p ? [[p[0], p[1], TEAM[S.init.team[S.me]]]] : []; },
  ev(e, S) { if (e.k === 'bu') { S.sfx('bad', 400); S.fx.ring(e.x, e.y, '#fff', 300, 0.4); if (S.n <= 12 || e.i === S.me) S.fx.text(e.x, e.y - 70, 'BU!', '#ffe27a', 52 * S.nk); } if (e.k === 'gris') { S.sfx(e.v > 1 ? 'goal' : 'coin'); S.sfx('prutt'); S.fx.burst(e.x, e.y, ['#7a5230', '#9c6c42', TEAM[e.t]], 14, 260); S.fx.text(e.x, e.y - 40, '+' + e.v, '#fff', 56 * S.nk); } if (e.k === 'bump') S.sfx('bump'); },
  draw(c, S) {
    const { team, pen } = S.init, r = rad(S);
    S.cache('bg', (c) => { c.fillStyle = '#79b851'; c.fillRect(0, 0, S.W, S.H); c.strokeStyle = '#5f9e3b'; c.lineWidth = 6; c.lineCap = 'round'; for (let i = 0; i < 90 * S.u * S.u; i++) { const x = (i * 541) % S.W, y = (i * 313) % S.H; c.beginPath(); c.moveTo(x, y); c.lineTo(x - 7, y - 16); c.moveTo(x + 5, y); c.lineTo(x + 6, y - 20); c.moveTo(x + 10, y); c.lineTo(x + 18, y - 14); c.stroke(); }
      pen.forEach(([x, y, q], t) => { circle(c, x, y, q + 10, TEAM[t], INK, 7); circle(c, x, y, q - 8, '#8a5f3c', INK, 5); c.fillStyle = '#7a5230'; for (const [a, b, w] of [[-0.4, -0.3, 0.32], [0.35, 0.1, 0.38], [-0.2, 0.45, 0.28]]) { c.beginPath(); c.ellipse(x + a * q, y + b * q, w * q, w * q * 0.5, 0, 0, 7); c.fill(); } }); kant(c, S, shade('#79b851', 0.5)); });
    pen.forEach(([x, y], t) => text(c, String(S.s.s[t]), x, y, 120 * S.big, { fill: '#fff', stroke: INK, sw: 20 }));
    const z = S.big * 1.05; for (const id in S.s.g) { const [x, y, d, gold, fear] = S.s.g[id], hop = Math.round(Math.abs(Math.sin(S.t * (fear ? 22 : 11) + +id)) * 3) * 3; stamp(c, `gris${d}${gold}${fear}|${z}`, x, y - hop, 96 * z, 82 * z, (q) => gris(q, z, d, gold, fear)); }
    crowd(c, S, r, { team });
    const w = 130, n = pen.length, best = Math.max(...S.s.s); S.top(n * w + 20, (c) => S.s.s.forEach((v, t) => { const x = 800 + (t - (n - 1) / 2) * w; box(c, x - 58, 8, 116, 78, 26, TEAM[t], v === best && v ? '#fff' : INK, 7); text(c, String(v), x, 50, 58, { fill: '#fff', stroke: INK, sw: 10 }); }));
  },
};
