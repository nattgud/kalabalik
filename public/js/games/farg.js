import { INK, box, circle, poly, star, label, TEAM, shade, canvas, stamp } from '../art.js';
import { crowd } from '../stage.js';
import { rad } from './sumo.js';
void canvas;
const OLJA = '#2b2140';
// Oljepöl: mörk och blank, med samma varning som en skylt
function pool(c, x, y, r) {
  const blob = (q, f) => { c.beginPath(); for (let i = 0; i <= 40; i++) { const a = i / 40 * 6.2832, d = q + Math.sin(a * 4 + x) * 5 + Math.sin(a * 7 + y) * 3; c.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d); } c.closePath(); c.fillStyle = f; c.fill(); };
  blob(r + 13, INK); blob(r + 7, OLJA); c.lineCap = 'round'; c.lineWidth = 6; for (const [q, f] of [[0.72, '#ff7ad9'], [0.54, '#59d7ff'], [0.36, '#ffe27a']]) { c.strokeStyle = f; c.globalAlpha = 0.6; c.beginPath(); c.arc(x, y, r * q, 3.4, 5.2); c.stroke(); } c.globalAlpha = 1;
  poly(c, [[x, y - 24], [x + 30, y + 27], [x - 30, y + 27]], '#ffc233', INK, 5); box(c, x - 3.5, y - 7, 7, 17, 3, INK); circle(c, x, y + 18, 4, INK);
}
function cell(S, k, t) { const { c: C, s, x0, y0 } = S.init, q = S.layer('paint').c; q.fillStyle = t < 0 ? ((k % C + Math.floor(k / C)) % 2 ? '#f4e6c8' : '#fff8e8') : shade(TEAM[t], k * 7 % 5 / 5 * 0.12); q.fillRect(x0 + (k % C) * s, y0 + Math.floor(k / C) * s, s, s); }
export default {
  bg: '#fff1d6', follow: true, aim: (S) => Object.values(S.s.w).map((w) => [w[0], w[1], '#ff8fb8']),
  start(S) { // golvet och färgen är samma bild
    const { x0, y0, c: C, r: RW, s } = S.init; S.layer('paint', (c) => { c.fillStyle = '#e9d5ac'; c.fillRect(0, 0, S.W, S.H); c.fillStyle = '#fff8e8'; c.fillRect(x0, y0, C * s, RW * s); c.fillStyle = '#f4e6c8'; for (let x = 0; x < C; x++) for (let y = 0; y < RW; y++) if ((x + y) % 2) c.fillRect(x0 + x * s, y0 + y * s, s, s); });
    S.init.g.forEach((t, k) => { if (t >= 0) cell(S, k, t); }); },
  ev(e, S) { if (e.k === 'paint') { for (let i = 0; i < e.d.length; i += 2) cell(S, e.d[i], e.d[i + 1]); S.v.sp = (S.v.sp || 0) + 1; if (S.v.sp % 9 === 0) S.sfx('puff'); } if (e.k === 'power') { S.sfx('good'); S.fx.burst(e.x, e.y, TEAM[S.init.team[e.i]], 26, 420, { r: 15 }); S.fx.text(e.x, e.y - 40, 'JÄTTEPENSEL!', '#fff', 44); }
    if (e.k === 'dash') S.sfx('dash'); if (e.k === 'bump') S.sfx('bump');
    if (e.k === 'ko') { S.sfx(e.t < 0 ? 'boo' : 'splash'); S.fx.burst(e.x, e.y, e.t < 0 ? [OLJA, '#59d7ff'] : [TEAM[e.t], '#fff'], 22, 380, { r: 13 }); S.fx.text(e.x, e.y - 60, e.t < 0 ? 'HALT!' : 'PANG!', '#fff', 44); } },
  draw(c, S) {
    const { team, k: K, x0, y0, c: C, r: RW, s } = S.init, r = rad(S);
    const im = S.layer('paint'); c.drawImage(im, 0, 0, im.w, im.h); c.strokeStyle = INK; c.lineWidth = 7; c.strokeRect(x0, y0, C * s, RW * s);
    for (const [x, y] of S.init.oil) stamp(c, 'olja', x, y, S.init.or * 2 + 44, S.init.or * 2 + 44, (q) => pool(q, 0, 0, S.init.or));
    for (const id in S.s.w) { const [x, y0, left] = S.s.w[id], b = left ? 1 : 1 + Math.sin(S.t * 6) * 0.1, y = y0 - left * 190;
      if (left) { circle(c, x, y0, 46, 'rgba(29,34,51,.28)'); circle(c, x, y0, 46 + left * 60, null, INK, 13); circle(c, x, y0, 46 + left * 60, null, '#ff8fb8', 7); } // här landar den snart
      circle(c, x, y, 44 * b, '#fff', INK, 5); c.save(); c.translate(x, y); c.rotate(-0.6); c.scale(1.35, 1.35); box(c, -6, -4, 12, 28, 4, '#a9714b', INK, 3); poly(c, [[-12, -4], [12, -4], [8, -24], [-8, -24]], '#ff8fb8', INK, 3); c.restore(); }
    crowd(c, S, r, { team, extra: (i, x, y, p) => { if (p[6]) { c.globalAlpha = 0.5 + Math.sin(S.t * 14) * 0.3; circle(c, x, y - r * 0.1, r * 1.35, null, '#fff', 6); c.globalAlpha = 1; } if (p[5]) star(c, x, y - r * 2.3, 22, '#fff', INK, 4, 5, 0.5, S.t * 4); } });
    const N = S.s.n.map((v, t) => v * S.init.wt[t]), tot = Math.max(1, N.reduce((a, b) => a + b, 0)); // lag med färre spelare räknas upp
     S.top(830, (c) => { let x = 401; box(c, 395, 10, 810, 72, 36, INK); c.save(); c.beginPath(); c.roundRect(401, 16, 798, 60, 30); c.clip(); for (let t = 0; t < K; t++) { const w = 798 * N[t] / tot; c.fillStyle = TEAM[t]; c.fillRect(x, 16, w + 1, 60); if (w > 90) label(c, Math.round(N[t] / S.init.floor * 100) + '%', x + w / 2, 48, 44, '#fff', S.px * (S.zoom ? 1 : S.u)); x += w; } c.restore(); });
  },
};
