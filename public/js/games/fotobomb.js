import { INK, MUSTARD, TOMATO, box, circle, label, text } from '../art.js';
import { crowd } from '../stage.js';
import { rad } from './sumo.js';
import { floor } from './bomb.js';
const horn = (c, x, y, w, h, z, col, lw) => { c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); for (const [a, b, s, t] of [[x, y, 1, 1], [x + w, y, -1, 1], [x, y + h, 1, -1], [x + w, y + h, -1, -1]]) { c.moveTo(a + s * z, b); c.lineTo(a, b); c.lineTo(a, b + t * z); } c.stroke(); };
export default {
  bg: '#3c8d93', follow: true, near: [1000, 760], lerp: ['p', 'k'], aim: (S) => [[S.s.k[0][0], S.s.k[0][1], '#fff']],
  ev(e, S) {
    if (e.k === 'blixt') { S.sfx('lock'); S.sfx('puff'); S.v.flash = 0.35; S.v.shot = e; for (const i of e.med) { const p = S.s.p[i]; if (p && (S.n <= 16 || i === S.me)) S.fx.text(p[0], p[1] - 80, '+' + e.v, '#ffe27a', 56 * S.nk); } if (e.med.includes(S.me)) S.sfx('good'); }
    if (e.k === 'bump') { S.sfx('bump'); S.fx.burst(e.x, e.y, ['#fff', MUSTARD], 5, 180); } if (e.k === 'dash') S.sfx('dash');
  },
  draw(c, S) {
    floor(S, '#3c8d93', '#46999f', '#fff1d6'); const [x, y, w, h] = S.s.k[0], s = S.s.s, r = rad(S), hot = s === 1, X = x - w / 2, Y = y - h / 2;
    c.fillStyle = hot ? 'rgba(255,226,122,.42)' : 'rgba(255,255,255,.24)'; c.fillRect(X, Y, w, h); c.lineCap = 'round'; c.lineJoin = 'round'; horn(c, X, Y, w, h, 60, INK, 18); horn(c, X, Y, w, h, 60, hot ? MUSTARD : '#fff', 9); circle(c, X + w - 26, Y + 26, 11, Math.sin(S.t * 8) > 0 ? TOMATO : '#7c1f2b', INK, 4);
    if (s && s <= 3 && S.run) { c.globalAlpha = 0.55; text(c, String(s), x, y, Math.min(h * 0.75, 260), { fill: '#fff' }); c.globalAlpha = 1; if (S.v.last !== s) S.sfx('tick'); } S.v.last = s;
    const top = Math.max(...S.s.p.map((p) => p[5])); crowd(c, S, r, { extra: (i, a, b, p) => label(c, String(p[5]), a, b - r * 2.5, Math.round((S.n > 16 ? 34 : 42) * S.nk), p[5] === top && top ? '#ffe27a' : '#fff', S.px) });
    if (S.v.flash > 0) { S.v.flash -= S.dt; const q = S.v.shot; c.globalAlpha = Math.max(0, S.v.flash / 0.35); c.fillStyle = '#fff'; c.fillRect(q.x - q.w / 2, q.y - q.h / 2, q.w, q.h); c.globalAlpha = 1; }
    S.top(440, (c) => { const n = Math.min(10, S.s.f + 1); box(c, 580, 8, 440, 74, 30, n === 10 ? MUSTARD : '#fff1d6', INK, 6); text(c, n === 10 ? 'Sista: dubbelt!' : `Bild ${n} av 10`, 800, 47, 44, { max: 400 }); });
  },
};
