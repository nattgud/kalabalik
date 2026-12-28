import { INK, COLORS, circle, box, char } from '../art.js';
import { me, tags } from '../stage.js';
export default {
  bg: '#1d2233', follow: true, near: [1000, 710],
  start(S) { S.v.old = S.init.path; S.v.last = []; },
  ev(e, S) { if (e.k === 'crash') { S.sfx('hit'); const col = COLORS[S.seats[e.i].c]; S.fx.burst(e.x, e.y, [col, '#fff'], 22, 320); S.fx.ring(e.x, e.y, col, 80); } if (e.k === 'round') { const l = S.layer('trail'); l.c.clearRect(0, 0, S.W, S.H); S.v.last = []; } },
  draw(c, S) {
    const [x0, y0, x1, y1] = S.init.box, l = S.layer('trail'), q = l.c, P = S.s.p; q.lineCap = 'round'; q.lineWidth = 13;
    if (S.v.old) { S.v.old.forEach((p, i) => { q.strokeStyle = COLORS[S.seats[i].c]; q.beginPath(); let on = false; for (let k = 0; k < p.length; k += 2) { if (!p[k]) on = false; else { if (on) q.lineTo(p[k], p[k + 1]); else q.moveTo(p[k], p[k + 1]); on = true; } } q.stroke(); }); S.v.old = null; }
    S.cache('bg', (c) => { c.fillStyle = '#1d2233'; c.fillRect(0, 0, S.W, S.H); box(c, x0, y0, x1 - x0, y1 - y0, 10, '#262d44', '#fff1d6', 7); c.fillStyle = '#323b58'; for (let x = x0 + 40; x < x1; x += 60) for (let y = y0 + 40; y < y1; y += 60) { c.beginPath(); c.arc(x, y, 3, 0, 7); c.fill(); } });
    P.forEach((v, i) => { const [x, y, , st, g] = i === S.me && S.raw ? S.raw : v, o = S.v.last[i]; if (st !== 1 && !g && o && !o[2] && Math.hypot(x - o[0], y - o[1]) < 70) { q.lineWidth = v[7] ? 36 : 13; q.strokeStyle = COLORS[S.seats[i].c]; q.beginPath(); q.moveTo(o[0], o[1]); q.lineTo(x, y); q.stroke(); } S.v.last[i] = [x, y, g || st === 1]; });
    c.drawImage(l, 0, 0, l.w, l.h);
    // Den egna linjen ända fram till figuren, som ligger lite före det servern hunnit visa
    if (S.raw && !S.raw[4] && S.live.length && P[S.me][5]) { c.lineCap = c.lineJoin = 'round'; c.lineWidth = S.raw[7] ? 36 : 13; c.strokeStyle = COLORS[S.seats[S.me].c]; c.beginPath(); c.moveTo(S.raw[0], S.raw[1]); for (const r of S.live) c.lineTo(r[1], r[2]); c.stroke(); }
    const list = []; P.forEach(([x, y, a, st, , , , tj], i) => { if (st === 1) return; circle(c, x, y, tj ? 22 : 13, '#fff', INK, 3); char(c, S.seats[i], x, y - 24 * S.big, 22 * S.big, { px: S.px, face: Math.cos(a / 57.3) < 0 ? -1 : 1 }); list.push([i, x, y + 34]); if (i === S.me) me(c, S, x, y - 74 * S.big); if (S.t < 5) { c.strokeStyle = '#fff'; c.lineWidth = 8; c.beginPath(); c.moveTo(x + Math.cos(a / 57.3) * 26, y + Math.sin(a / 57.3) * 26); c.lineTo(x + Math.cos(a / 57.3) * 62, y + Math.sin(a / 57.3) * 62); c.stroke(); } }); tags(c, S, list);
  },
};
