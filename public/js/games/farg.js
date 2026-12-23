import { INK, box, circle, poly, star, label, TEAM, shade, canvas } from '../art.js';
import { crowd } from '../stage.js';
import { rad } from './sumo.js';
void canvas;
function cell(S, k, t) { const { c: C, s, x0, y0 } = S.init, q = S.layer('paint').c; q.fillStyle = shade(TEAM[t], k * 7 % 5 / 5 * 0.12); q.fillRect(x0 + (k % C) * s, y0 + Math.floor(k / C) * s, s, s); }
export default {
  bg: '#fff1d6', follow: true, aim: (S) => Object.values(S.s.w).map((w) => [w[0], w[1], '#ff8fb8']),
  start(S) { // golvet och färgen är samma bild
    const { x0, y0, c: C, r: RW, s } = S.init; S.layer('paint', (c) => { c.fillStyle = '#e9d5ac'; c.fillRect(0, 0, S.W, S.H); c.fillStyle = '#fff8e8'; c.fillRect(x0, y0, C * s, RW * s); c.fillStyle = '#f4e6c8'; for (let x = 0; x < C; x++) for (let y = 0; y < RW; y++) if ((x + y) % 2) c.fillRect(x0 + x * s, y0 + y * s, s, s); });
    S.init.g.forEach((t, k) => { if (t >= 0) cell(S, k, t); }); },
  ev(e, S) { if (e.k === 'paint') { for (let i = 0; i < e.d.length; i += 2) cell(S, e.d[i], e.d[i + 1]); S.v.sp = (S.v.sp || 0) + 1; if (S.v.sp % 9 === 0) S.sfx('puff'); } if (e.k === 'power') { S.sfx('good'); S.fx.burst(e.x, e.y, TEAM[S.init.team[e.i]], 26, 420, { r: 15 }); S.fx.text(e.x, e.y - 40, 'JÄTTEPENSEL!', '#fff', 44); } },
  draw(c, S) {
    const { team, k: K, x0, y0, c: C, r: RW, s } = S.init, r = rad(S);
    const im = S.layer('paint'); c.drawImage(im, 0, 0, im.w, im.h); c.strokeStyle = INK; c.lineWidth = 7; c.strokeRect(x0, y0, C * s, RW * s);
    for (const id in S.s.w) { const [x, y] = S.s.w[id], b = 1 + Math.sin(S.t * 6) * 0.1; circle(c, x, y, 44 * b, '#fff', INK, 5); c.save(); c.translate(x, y); c.rotate(-0.6); c.scale(1.35, 1.35); box(c, -6, -4, 12, 28, 4, '#a9714b', INK, 3); poly(c, [[-12, -4], [12, -4], [8, -24], [-8, -24]], '#ff8fb8', INK, 3); c.restore(); }
    crowd(c, S, r, { team, extra: (i, x, y, p) => { if (p[5]) star(c, x, y - r * 2.3, 22, '#fff', INK, 4, 5, 0.5, S.t * 4); } });
    const tot = Math.max(1, S.s.n.reduce((a, b) => a + b, 0)); S.top(830, (c) => { let x = 401; box(c, 395, 10, 810, 72, 36, INK); c.save(); c.beginPath(); c.roundRect(401, 16, 798, 60, 30); c.clip(); for (let t = 0; t < K; t++) { const w = 798 * S.s.n[t] / tot; c.fillStyle = TEAM[t]; c.fillRect(x, 16, w + 1, 60); if (w > 90) label(c, Math.round(S.s.n[t] / (C * RW) * 100) + '%', x + w / 2, 48, 44, '#fff', S.px * (S.zoom ? 1 : S.u)); x += w; } c.restore(); });
  },
};
