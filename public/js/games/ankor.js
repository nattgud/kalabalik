import { stamp, INK, MUSTARD, circle, label, poly, box, text } from '../art.js';
import { crowd } from '../stage.js';
import { rad } from './sumo.js';
import { kant } from './bomb.js';
const unge = (q, z, d) => { q.scale(d * z, z); q.fillStyle = 'rgba(29,34,51,.2)'; q.beginPath(); q.ellipse(0, 19, 19, 5, 0, 0, 7); q.fill(); q.beginPath(); q.ellipse(-4, 6, 18, 13, 0, 0, 7); q.fillStyle = '#ffd94a'; q.fill(); q.strokeStyle = INK; q.lineWidth = 4; q.stroke(); poly(q, [[17, -9], [29, -5], [17, 0]], '#ff8a1f', INK, 3); circle(q, 9, -8, 11, '#ffd94a', INK, 4); circle(q, 12, -10, 2.6, INK); q.beginPath(); q.ellipse(-7, 6, 8, 5, 0.3, 0, 7); q.fillStyle = '#f0b81f'; q.fill(); };
export default {
  bg: '#8ccf6a', follow: true, near: [1000, 760], lerp: ['p', 'd'], aim: (S) => (S.s.p[S.me]?.[6] ? [[S.init.x, S.init.y, '#4cb8ff']] : []),
  ev(e, S) { if (e.k === 'pip') S.sfx('pop'); if (e.k === 'sno') { S.sfx('hit'); S.fx.burst(e.x, e.y, [MUSTARD, '#fff'], 14, 300); if (S.n <= 12 || e.i === S.me || e.j === S.me) S.fx.text(e.x, e.y - 50, e.j === S.me ? 'Snodda!' : `Snodde ${e.v}!`, '#fff', 42 * S.nk); } if (e.k === 'hem') { S.sfx(e.v > 4 ? 'goal' : 'coin'); S.sfx('splash'); S.fx.burst(e.x, e.y, ['#fff', '#bfe9ff'], 20, 320); S.fx.text(e.x, e.y - 70, '+' + e.v, '#ffe27a', 64 * S.nk); } if (e.k === 'bump') S.sfx('bump'); if (e.k === 'dash') S.sfx('dash'); },
  draw(c, S) {
    const { x: cx, y: cy, r: R } = S.init, r = rad(S), z = S.big * 1.08;
    S.cache('bg', (c) => { c.fillStyle = '#8ccf6a'; c.fillRect(0, 0, S.W, S.H); for (let i = 0; i < 70 * S.u * S.u; i++) { const x = (i * 541) % S.W, y = (i * 313) % S.H; for (let k = 0; k < 4; k++) circle(c, x + Math.cos(k * 1.57) * 6, y + Math.sin(k * 1.57) * 6, 5, i % 3 ? '#a5dd86' : '#fff'); circle(c, x, y, 4, i % 3 ? '#7cbd5b' : MUSTARD); } circle(c, cx, cy, R + 16, '#e6c384', INK, 7); circle(c, cx, cy, R, '#4cb8ff', INK, 5); c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = 6; c.lineCap = 'round'; for (const [a, b] of [[-0.45, -0.35], [0.25, -0.05], [-0.2, 0.4]]) { c.beginPath(); c.arc(cx + a * R, cy + b * R, R * 0.2, 3.5, 5.9); c.stroke(); } kant(c, S, '#fff1d6'); });
    S.s.d.forEach(([x, y, own], i) => { const px = S.v['d' + i] ?? x, d = (S.v['e' + i] = x - px > 0.4 ? 1 : x - px < -0.4 ? -1 : S.v['e' + i] || (i % 2 ? 1 : -1)); S.v['d' + i] = x; if (own === S.me && own >= 0) circle(c, x, y + 4, 25 * z, 'rgba(255,255,255,.55)'); const hop = own >= 0 ? Math.round(Math.abs(Math.sin(S.t * 13 + i)) * 2) * 4 : 0; stamp(c, `unge${d}|${z}`, x, y - hop, 66 * z, 54 * z, (q) => unge(q, z, d)); });
    const top = Math.max(...S.s.p.map((p) => p[5])); crowd(c, S, r, { extra: (i, x, y, p) => label(c, String(p[5]), x, y - r * 2.5, Math.round((S.n > 16 ? 34 : 44) * S.nk), p[5] === top && top ? '#ffe27a' : '#fff', S.px) });
    const m = S.s.p[S.me]; if (S.zoom && m?.[6]) S.top(420, (c) => { box(c, 590, 8, 420, 74, 30, '#fff1d6', INK, 6); text(c, `${m[6]} i svansen`, 800, 47, 44); });
  },
};
