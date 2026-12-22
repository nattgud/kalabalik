import { INK, circle, heart, stamp } from '../art.js';
import { crowd } from '../stage.js';
import { rad } from './sumo.js';
export default {
  bg: '#dff0f7', follow: true, near: [700, 540], aim: (S) => { const m = S.s.p[S.me], a = S.s.p.filter((p, i) => i !== S.me && p[3] !== 1); if (!m || !a.length) return []; const d = (q) => Math.hypot(q[0] - m[0], q[1] - m[1]), n = a.reduce((p, q) => (d(q) < d(p) ? q : p)); return [[n[0], n[1], '#ff5a43']]; }, lerp: ['p', 'q'],
  ev(e, S) { if (e.k === 'throw') S.sfx('throw'); if (e.k === 'puff') { S.sfx('puff'); S.fx.burst(e.x, e.y, ['#fff', '#cfe6f2'], 8, 170); } if (e.k === 'hit') { S.sfx('hit'); S.fx.burst(e.x, e.y, ['#fff', '#9fd0ea'], 16, 280); S.fx.text(e.x, e.y - 50, 'Splash!', '#fff', 40); } },
  draw(c, S) {
    const r = rad(S);
    S.cache('bg', (c) => { c.fillStyle = '#dff0f7'; c.fillRect(0, 0, 1600, 900); c.fillStyle = '#cfe5f0'; for (let i = 0; i < 60; i++) { c.beginPath(); c.ellipse((i * 487) % 1600, (i * 331) % 900, 40 + (i % 5) * 9, 12, 0, 0, 7); c.fill(); } c.beginPath(); c.roundRect(26, 80, 1548, 804, 26); c.strokeStyle = INK; c.lineWidth = 12; c.stroke(); c.strokeStyle = '#fff'; c.lineWidth = 5; c.stroke(); for (const q of S.init.cover) { c.fillStyle = 'rgba(29,34,51,.15)'; c.beginPath(); c.ellipse(q.x + 6, q.y + q.r * 0.75, q.r * 1.1, q.r * 0.5, 0, 0, 7); c.fill(); circle(c, q.x, q.y, q.r, '#fff', INK, 6); c.fillStyle = '#cfe5f0'; c.beginPath(); c.ellipse(q.x + q.r * 0.1, q.y + q.r * 0.45, q.r * 0.7, q.r * 0.33, 0, 0, 7); c.fill(); } });
    crowd(c, S, r, { under: (i, x, y) => { const a = S.s.p[i][2] / 57.3; if (i === S.me || S.n <= 12) { c.strokeStyle = 'rgba(29,34,51,.35)'; c.lineWidth = 9; c.lineCap = 'round'; c.beginPath(); c.moveTo(x + Math.cos(a) * r * 1.5, y + Math.sin(a) * r * 1.5); c.lineTo(x + Math.cos(a) * r * 2.2, y + Math.sin(a) * r * 2.2); c.stroke(); } }, extra: (i, x, y, p) => { for (let k = 0; k < p[5]; k++) heart(c, x + (k - (p[5] - 1) / 2) * r * 0.5, y - r * 2.3, r * 0.22); } });
    for (const id in S.s.q) { const [x, y] = S.s.q[id]; stamp(c, 'boll', x, y, 40, 66, (q) => { q.fillStyle = 'rgba(29,34,51,.2)'; q.beginPath(); q.ellipse(0, 26, 13, 5, 0, 0, 7); q.fill(); circle(q, 0, 0, 16, '#fff', INK, 4); }); }
  },
};
