import { stamp, INK, box, circle, poly, char, label, MUSTARD, TOMATO, PINK } from '../art.js';
import { tags } from '../stage.js';
const bomb = (q, R, f = '#2b3150') => { circle(q, 0, 0, R, f, INK, Math.max(4, R * 0.1)); circle(q, -R * 0.35, -R * 0.35, R * 0.2, 'rgba(255,255,255,.7)'); box(q, -R * 0.28, -R * 1.22, R * 0.56, R * 0.34, 4, '#8a8f9d', INK, 4); q.strokeStyle = '#d9b382'; q.lineWidth = R * 0.14; q.beginPath(); q.moveTo(0, -R * 1.2); q.quadraticCurveTo(R * 0.2, -R * 1.65, R * 0.6, -R * 1.5); q.stroke(); };
export default {
  bg: '#3a4a63', ghost: 0.85, noOut: true, follow: true, near: [760, 700],
  ev(e, S) {
    const p = S.s.p[e.i], r = S.init.r; if (e.k === 'tick') S.sfx('warn'); if (e.k === 'lagd') { S.sfx('lock'); if (p) S.fx.ring(p[0], p[1], '#7be08a', r * 2, 0.4); }
    if (e.k === 'pang') { S.sfx('boom'); if (p) { S.fx.burst(p[0], p[1], [TOMATO, MUSTARD, '#fff', INK], S.n > 16 ? 10 : 24, 460); S.fx.ring(p[0], p[1], MUSTARD, r * 3); } }
    if (e.k === 'klar') { S.sfx('good'); for (const i of e.b.slice(0, 4)) { const q = S.s.p[i]; S.fx.burst(q[0], q[1] - r, [MUSTARD, '#fff', PINK], 16, 320, { k: 'conf', g: 400, l: 1 }); } }
  },
  draw(c, S) {
    const s = S.s, { r } = S.init, list = [], u = s.u / 10, brt = u > 0 && u < 3; S.cache('bunker', (c) => { c.fillStyle = '#3a4a63'; c.fillRect(0, 0, 1600, 900); c.fillStyle = '#42536e'; for (let y = 0; y < 9; y++) for (let x = 0; x < 9; x++) c.fillRect(x * 200 + (y % 2) * 100 - 100, y * 100, 192, 92); for (let i = -1; i < 40; i++) poly(c, [[i * 60, 900], [i * 60 + 30, 900], [i * 60 + 60, 868], [i * 60 + 30, 868]], i % 1 ? INK : MUSTARD); });
    for (const [i, [x, y, , , st, v, fi]] of s.p.entries()) {
      const R = r * 0.42, bx = x + r * 1.05, bord = y + r * 0.95, dar = !st && u > 0 ? Math.sin(S.t * (brt ? 60 : 30) + i) * (brt ? 4 : 1.5) : 0;
      stamp(c, 'bord' + r, bx, bord + r * 0.2, r * 1.6, r * 0.7, (q) => { box(q, -r * 0.68, -r * 0.2, r * 1.36, r * 0.24, 6, '#a9714b', INK, 4); for (const k of [-0.5, 0.42]) box(q, k * r, r * 0.04, r * 0.12, r * 0.26, 2, '#7d5031', INK, 3); });
      char(c, S.seats[i], x - r * 0.25, y, r, { mood: st === 2 ? 'dead' : s.k && fi === S.n ? 'happy' : brt && !st ? 'dizzy' : 'ok', rot: st === 2 ? -0.3 : 0, px: S.px });
      if (st === 2) stamp(c, 'sot' + r, bx, bord - r * 0.1, r * 1.5, r * 0.8, (q) => { for (let k = 0; k < 7; k++) circle(q, (k - 3) * r * 0.17, -Math.abs(Math.sin(k * 2)) * r * 0.2, r * 0.15, '#2b2f3c'); }); else { const by = st ? bord - R : y - r * 0.35; stamp(c, `bomb${st}|${r}`, bx + dar, by, R * 3.4, R * 3.8, (q) => bomb(q, R, st ? '#3f8f5f' : undefined)); if (!st && u > 0) circle(c, bx + dar + R * 0.6, by - R * 1.5, R * (0.16 + 0.12 * Math.abs(Math.sin(S.t * 20 + i))), MUSTARD, TOMATO, 3); }
      const sz = S.n <= 8 ? 46 : S.n <= 18 ? 38 : 32; if (st) label(c, st === 2 ? 'PANG!' : `${v}`, x + r * 0.2, y - r * 1.75, sz, st === 2 ? '#ff9d8c' : v < 20 ? '#8dffa9' : v < 40 ? '#ffe27a' : '#ffb27a', S.px); if (s.k && fi > 0 && S.n <= 18) label(c, `+${fi}`, x + r * 0.2, y - r * 1.75 - sz, sz * 0.9, '#fff', S.px); list.push([i, x, y + r * 1.14 + 20 * S.nk]);
    }
    tags(c, S, list);
    S.top(900, (c) => { box(c, 400, 10, 800, 150, 44, brt ? TOMATO : '#fff1d6', INK, 8); label(c, s.k ? 'Minst stöt vinner' : u > 0 ? 'Lägg ner bomben – mjukt!' : `Bomb ${s.r} av 3`, 800, 50, 44, '#fff', S.px); label(c, s.k ? 'cm/s i bordet' : u > 0 ? u.toFixed(1).replace('.', ',') : 'Lyft upp mobilen', 800, 114, u > 0 ? 74 : 46, u > 0 ? '#ffe27a' : '#fff', S.px); });
  },
};
