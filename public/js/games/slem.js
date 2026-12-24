import { perf, stamp, INK, COLORS, circle, char, shade, text, box, MUSTARD, TOMATO, TEAL, SKY, PINK, fade } from '../art.js';
import { tags, short } from '../stage.js';
import { floor } from './bomb.js';
const MAT = [TOMATO, MUSTARD, TEAL, SKY, PINK, '#b6ea2a'];
export default {
  bg: '#e9f4ec', ghost: 0.7, follow: true, far: 260, near: (S) => { const r = S.s.p[S.me]?.[5] || 34, k = Math.max(1, r / 60); return [900 * k, 740 * k]; }, // zooma ut när man blir stor
  start(S) { S.v.food = S.init.food.map((f) => f.slice()); },
  ev(e, S) { if (e.k === 'mums') { S.v.food[e.k2] = e.f; if (e.i === S.me) S.sfx('pop', 90); } if (e.k === 'slurp') { S.sfx('prutt'); S.fx.burst(e.x, e.y, [COLORS[S.seats[e.j].c], '#fff'], 22, 380, { r: 13 }); S.fx.text(e.x, e.y - 50, 'Slurp!', '#ffe27a', 52 * S.nk); if (e.j === S.me) S.fx.text(e.x, e.y + 40, `${short(S, e.i)} åt dig!`, '#fff', 44 * S.nk); } if (e.k === 'dash') S.sfx('dash'); if (e.k === 'ny') S.fx.ring(e.x, e.y, '#fff', 110, 0.5); },
  draw(c, S) {
    floor(S, '#dff0e4', '#e9f6ec', TEAL); S.v.food.forEach(([x, y], k) => stamp(c, 'mat' + (k % 6), x, y, 34, 34, (q) => circle(q, 0, 0, 12, MAT[k % 6], INK, 4)));
    const P = S.s.p, o = [...P.keys()].filter((i) => P[i][3] !== 1).sort((a, b) => P[a][5] - P[b][5]), top = o[o.length - 1], mine = S.me >= 0 && P[S.me][3] !== 1 ? P[S.me][7] : 0, list = [];
    for (const i of o) {
      const [x, y, a, st, , r1, safe] = P[i], k = 'r' + i, r = (S.v[k] = (S.v[k] || r1) + (r1 - (S.v[k] || r1)) * Math.min(1, S.dt * 9)), col = COLORS[S.seats[i].c], wob = 1 + Math.sin(S.t * 5 + i * 2) * 0.03; const blink = safe && Math.sin(S.t * 22) > 0.2 ? 0.5 : 1; c.globalAlpha = blink * fade(S.seats[i]);
      // Lättläge: klumpen som färdig bild i några få storlekar. Annars dallrar den.
      if (perf.lite) { const q = Math.round(r / 5) * 5, own = i === S.me; stamp(c, `slem${col}|${q}|${own}`, x, y, q * 2 + 16, q * 2 + 16, (g) => { circle(g, 0, 0, q, shade(col, 0.35), own ? '#fff' : INK, own ? 9 : 6); if (own) circle(g, 0, 0, q, null, INK, 4); circle(g, -q * 0.5, -q * 0.5, q * 0.13, '#fff'); }); } else {
        c.fillStyle = 'rgba(29,34,51,.18)'; c.beginPath(); c.ellipse(x, y + r * 0.18, r * 1.04, r, 0, 0, 7); c.fill(); c.beginPath(); c.ellipse(x, y, r * wob, r * (2 - wob), 0, 0, 7); c.fillStyle = shade(col, 0.35); c.fill(); c.lineWidth = i === S.me ? 9 : 6; c.strokeStyle = i === S.me ? '#fff' : INK; c.stroke(); if (i === S.me) { c.lineWidth = 4; c.strokeStyle = INK; c.stroke(); } circle(c, x - r * 0.5, y - r * 0.5, r * 0.13, 'rgba(255,255,255,.75)');
      }
      const z = Math.max(22, Math.round(r * 0.56 / 8) * 8); c.globalAlpha = blink; char(c, S.seats[i], x, y + z * 0.28, z, { face: Math.abs(((a % 360) + 360) % 360 - 180) < 90 ? -1 : 1, mood: st === 3 ? 'happy' : 'ok', px: S.px }); c.globalAlpha = 1;
      // På den egna mobilen: röd ring runt dem som kan äta dig, grön runt dem du kan äta
      if (mine && i !== S.me && S.zoom) { const m = P[i][7]; if (m > mine * 1.12 || mine > m * 1.12) circle(c, x, y, r + 10, null, m > mine ? '#ff3b2f' : '#24b35a', 7); }
      list.push([i, x, y + r + 24 * S.nk]);
    }
    tags(c, S, list); if (top !== undefined) S.top(560, (c) => { box(c, 540, 8, 520, 74, 30, '#fff1d6', INK, 6); text(c, `Störst: ${short(S, top, 12)} ${P[top][7]} kg`, 800, 47, 42, { max: 480 }); });
  },
};
