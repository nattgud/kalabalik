import { INK, box, circle, star, label, MUSTARD, TOMATO } from '../art.js';
import { crowd } from '../stage.js';
import { rad } from './sumo.js';
export function floor(S, a, b, line) { S.cache('bg', (c) => { c.fillStyle = a; c.fillRect(0, 0, S.W, S.H); c.fillStyle = b; for (let x = 0; x < S.W / 100; x++) for (let y = 0; y < S.H / 100; y++) if ((x + y) % 2) c.fillRect(x * 100, y * 100, 100, 100); if (line) kant(c, S, line); }); }
// Ramen runt banan. Växer med den, precis som väggarna på servern (Arena.arena).
export function kant(c, S, line) { c.beginPath(); c.roundRect(26 * S.u, 80 * S.u, 1548 * S.u, 804 * S.u, 26); c.strokeStyle = INK; c.lineWidth = 12; c.stroke(); c.strokeStyle = line; c.lineWidth = 5; c.stroke(); }
export default {
  bg: '#f4a261', follow: true, aim: (S) => S.s.p.filter((p, i) => p[5] && p[3] !== 1 && i !== S.me).map((p) => [p[0], p[1], TOMATO]),
  ev(e, S) { if (e.k === 'pass') { S.sfx('pop'); S.fx.ring(e.x, e.y, TOMATO, 80); } if (e.k === 'dash') S.sfx('dash'); if (e.k === 'arm') S.sfx('warn'); if (e.k === 'boom') { S.sfx('boom'); S.v.shake = 0.5; S.fx.burst(e.x, e.y, [TOMATO, MUSTARD, INK, '#fff'], 34, 520, { r: 17, l: 0.8 }); S.fx.ring(e.x, e.y, '#fff', 210, 0.5); } },
  draw(c, S) {
    const f = S.s.f, hot = f >= 0 && f < 25; if (S.v.shake > 0) { S.v.shake -= S.dt; c.translate((Math.random() - 0.5) * 30 * S.v.shake, (Math.random() - 0.5) * 30 * S.v.shake); }
    floor(S, '#f4a261', '#f6ae74', '#fff1d6');
    const r = rad(S); if (f >= 0) { S.v.tk = (S.v.tk || 0) - S.dt; if (S.v.tk <= 0) { S.sfx('tick'); S.v.tk = f < 25 ? 0.16 : f < 50 ? 0.4 : 0.8; } }
    crowd(c, S, r, { under: (i, x, y) => { if (S.s.p[i][5]) { c.globalAlpha = 0.35 + 0.25 * Math.sin(S.t * (hot ? 30 : 12)); circle(c, x, y, r * 1.9, TOMATO); c.globalAlpha = 1; } }, extra: (i, x, y, p) => { if (!p[5]) return; const b = 1 + Math.sin(S.t * (hot ? 34 : 14)) * 0.1, by = y - r * 2.7; circle(c, x, by, r * 0.72 * b, hot && Math.sin(S.t * 34) > 0 ? TOMATO : '#2b3146', INK, 5); circle(c, x - r * 0.25, by - r * 0.25, r * 0.15, '#fff'); star(c, x + r * 0.6, by - r * 0.85, r * 0.42 * (0.8 + Math.random() * 0.4), MUSTARD, TOMATO, 3, 7); if (i === S.me) label(c, 'BLI AV MED DEN!', x, by - r * 1.6, 40 * S.nk, '#ffe27a', S.px); } });
    void box;
  },
};
