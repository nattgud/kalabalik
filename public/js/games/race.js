import { perf, stamp, INK, COLORS, box, poly, circle, char, label, text, shade, MUSTARD, TOMATO, CREAM } from '../art.js';
import { tags, me } from '../stage.js';
const path = (c, t) => { c.beginPath(); t.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); };
export default {
  bg: '#79c267', follow: true, near: [800, 560],
  ev(e, S) { if (e.k === 'boost') { S.sfx('dash'); S.fx.ring(e.x, e.y, MUSTARD, 70); } if (e.k === 'pop') S.fx.burst(e.x, e.y, '#fff', 8); if (e.k === 'goal') { S.sfx('goal'); S.fx.burst(e.x, e.y, [TOMATO, MUSTARD, '#fff', '#3d8bff'], 24, 380, { k: 'conf', l: 1 }); } },
  draw(c, S) {
    const { track: t, half, boosts, laps } = S.init, P = S.s.p;
    S.cache('bg', (c) => {
      c.fillStyle = '#79c267'; c.fillRect(0, 0, 1600, 900); c.fillStyle = '#6bb55a'; for (let i = 0; i < 90; i++) { c.beginPath(); c.ellipse((i * 631) % 1600, (i * 377) % 900, 30, 12, 0, 0, 7); c.fill(); }
      const far = (x, y) => Math.min(...t.map((p) => Math.hypot(p[0] - x, p[1] - y))) > half + 48; for (let i = 0; i < 160; i++) { const x = (i * 433) % 1560 + 20, y = (i * 271) % 800 + 80; if (!far(x, y)) continue; c.fillStyle = 'rgba(29,34,51,.2)'; c.beginPath(); c.ellipse(x + 6, y + 22, 26, 10, 0, 0, 7); c.fill(); circle(c, x, y, 25, i % 3 ? '#3c9a53' : '#4fb05c', INK, 4); circle(c, x - 7, y - 8, 7, 'rgba(255,255,255,.25)'); }
      c.lineJoin = 'round'; path(c, t); c.strokeStyle = INK; c.lineWidth = half * 2 + 26; c.stroke(); path(c, t); c.strokeStyle = '#fff'; c.lineWidth = half * 2 + 16; c.stroke(); path(c, t); c.setLineDash([26, 26]); c.strokeStyle = TOMATO; c.stroke(); c.setLineDash([]); path(c, t); c.strokeStyle = '#59607a'; c.lineWidth = half * 2; c.stroke(); path(c, t); c.setLineDash([24, 30]); c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 5; c.stroke(); c.setLineDash([]);
      const a = Math.atan2(t[1][1] - t[t.length - 1][1], t[1][0] - t[t.length - 1][0]); c.save(); c.translate(t[0][0], t[0][1]); c.rotate(a); for (let i = 0; i < 10; i++) for (let j = 0; j < 2; j++) { c.fillStyle = (i + j) % 2 ? '#fff' : INK; c.fillRect(j * 14 - 14, -half + i * half / 5, 14, half / 5); } c.restore();
    });
    for (const [x, y, a] of boosts) { c.save(); c.translate(x, y); c.rotate(a / 57.3); const o = (S.t * 40) % 16; for (const d of [-18, 0, 18]) poly(c, [[d + o - 8, -19], [d + o + 6, 0], [d + o - 8, 19], [d + o - 17, 19], [d + o - 3, 0], [d + o - 17, -19]], MUSTARD); c.restore(); }
    const list = []; [...P.keys()].sort((a) => (a === S.me ? 1 : -1)).forEach((i) => {
      const [x, y, a, st] = P[i], col = COLORS[S.seats[i].c], car = (c) => {
        c.fillStyle = INK; for (const [wx, wy] of [[-13, -16], [11, -16], [-13, 10], [11, 10]]) c.fillRect(wx - 6, wy, 13, 7); box(c, -21, -12, 43, 24, 8, col, INK, 4); box(c, 5, -8, 9, 16, 3, CREAM, INK, 3); box(c, -24, -13, 7, 26, 2, shade(col, -0.3), INK, 3);
      }; c.save(); c.translate(x, y); c.rotate(a / 57.3); c.scale(1.45, 1.45); if (!perf.lite) { c.fillStyle = 'rgba(29,34,51,.25)'; c.fillRect(-19, -9, 42, 26); } if (st === 3) poly(c, [[-20, -8], [-44 - Math.random() * 16, 0], [-20, 8]], MUSTARD, TOMATO, 4);
      if (!perf.lite) car(c); c.restore(); if (perf.lite) { const d = Math.round((((a % 360) + 360) % 360) / 12) % 30; stamp(c, `bil${col}|${d}`, x, y, 88, 88, (q) => { q.rotate(d * 12 / 57.3); q.scale(1.45, 1.45); q.fillStyle = 'rgba(29,34,51,.25)'; q.fillRect(-19, -9, 42, 26); car(q); }); } char(c, S.seats[i], x, y - 10, 18, { px: S.px, face: Math.cos(a / 57.3) < 0 ? -1 : 1 }); list.push([i, x, y + 44]); if (i === S.me) me(c, S, x, y - 52);
    });
    // I trängsel skymmer namnen bilarna: visa dem bara vid starten när många kör
    tags(c, S, S.n <= 12 || S.t < 9 ? list : list.filter(([i]) => i === S.me));
    if (!S.zoom) { S.s.top.forEach((i, k) => { const x = 480 + k * 160; box(c, x - 74, 8, 148, 72, 36, 'rgba(255,241,214,.94)', INK, 4); text(c, String(k + 1), x - 42, 46, 46, { fill: TOMATO }); char(c, S.seats[i], x + 22, 52, 24, { px: S.px }); }); if (S.me >= 0) label(c, `Varv ${P[S.me][4]}/${laps}`, 150, 855, 56, '#fff', S.px); else label(c, `Varv ${Math.max(...P.map((p) => p[4]))}/${laps}`, 1450, 855, 56, '#fff', S.px); }
  },
};
