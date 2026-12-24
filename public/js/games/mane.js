import { stamp, INK, COLORS, MUSTARD, TOMATO, circle, box, char, poly, label, text, shade } from '../art.js';
import { tags } from '../stage.js';
export default {
  bg: '#191a3a', ghost: 1, follow: true, near: [760, 900], focus: (S) => [S.s.p[S.me]?.[0] || 800, (S.s.p[S.me]?.[1] || 0) + 330], far: 400,
  ev(e, S) { if (e.k === 'landat') { if (e.i === S.me || S.me < 0) S.sfx('good'); S.fx.burst(e.x, e.y + S.init.r, ['#cfd3e6', '#fff'], 10, 200); if (S.n <= 12 || e.i === S.me) S.fx.text(e.x, e.y - 120, e.s, '#9dffb0', 44 * S.nk); } if (e.k === 'krasch') { S.sfx('boom'); S.fx.burst(e.x, e.y, [TOMATO, MUSTARD, '#fff', INK], 22, 420, { r: 14 }); S.fx.ring(e.x, e.y, '#fff', 130, 0.4); } },
  draw(c, S) {
    const { y1, r, lane, max } = S.init, P = S.s.p, list = [], z = r;
    S.cache('bg', (c) => { const g = c.createLinearGradient(0, 0, 0, S.H); g.addColorStop(0, '#14142e'); g.addColorStop(1, '#3a3270'); c.fillStyle = g; c.fillRect(0, 0, S.W, S.H); c.fillStyle = '#fff'; for (let i = 0; i < 110; i++) { const q = 2 + (i % 3) * 1.5; c.fillRect((i * 547) % S.W, (i * 331) % (y1 - 60), q, q); } circle(c, S.W * 0.86, S.H * 0.26, 90 * S.u, '#4c9be8', INK, 6); c.fillStyle = '#5fc37a'; for (const [x, y, w] of [[-30, -25, 38], [35, 20, 30], [-10, 45, 22]]) { c.beginPath(); c.ellipse(S.W * 0.86 + x * S.u, S.H * 0.26 + y * S.u, w * S.u, w * 0.6 * S.u, 0.4, 0, 7); c.fill(); } c.fillStyle = '#b9bdd1'; c.fillRect(0, y1, S.W, S.H - y1); c.fillStyle = INK; c.fillRect(0, y1 - 4, S.W, 8); c.fillStyle = '#9a9fb8'; for (let i = 0; i < 22; i++) { c.beginPath(); c.ellipse((i * 283) % S.W, y1 + 22 + (i * 17) % 46, 34, 9, 0, 0, 7); c.fill(); } });
    const w = Math.min(lane * 0.8, r * 2.8); P.forEach(([x], i) => { box(c, x - w / 2, y1 - 8, w, 16, 8, i === S.me ? '#ffe27a' : COLORS[S.seats[i].c], INK, 4); });
    P.forEach(([x, y, , st, v, fu, burn, got], i) => {
      const col = COLORS[S.seats[i].c]; if (st === 2) { char(c, S.seats[i], x, y1 - r * 0.95, r * 0.85, { mood: 'dead', px: S.px }); } else {
        if (burn && !st) { const k = Math.floor(S.t * 18 + i) % 2; stamp(c, `eld${k}|${z}`, x, y + z * 1.75, z * 1.8, z * 2.4, (q) => { const h = z * (k ? 1.05 : 0.8); poly(q, [[-z * 0.5, -z], [z * 0.5, -z], [0, h]], TOMATO, INK, 4); poly(q, [[-z * 0.25, -z], [z * 0.25, -z], [0, h * 0.35]], MUSTARD); }); }
        // Raketen: figuren tittar ut genom det runda fönstret
        stamp(c, `raket${col}|${z}`, x, y - z * 0.55, z * 2.7, z * 4, (q) => { const o = z * 0.55; for (const s of [-1, 1]) poly(q, [[s * z * 0.6, o - z * 0.1], [s * z * 1.2, o + z * 0.95], [s * z * 0.5, o + z * 0.7]], shade(col, -0.3), INK, 4); q.beginPath(); q.moveTo(0, -z * 1.9); q.quadraticCurveTo(z * 1.05, -z * 0.75, z * 0.72, o + z * 0.75); q.lineTo(-z * 0.72, o + z * 0.75); q.quadraticCurveTo(-z * 1.05, -z * 0.75, 0, -z * 1.9); q.closePath(); q.fillStyle = '#f1f3fa'; q.fill(); q.strokeStyle = INK; q.lineWidth = 5; q.stroke(); q.save(); q.clip(); q.fillStyle = col; q.fillRect(-z * 1.2, -z * 2, z * 2.4, z * 0.85); q.restore(); q.stroke(); circle(q, 0, -z * 0.1, z * 0.62, '#bfe6ff', INK, 4); });
        char(c, S.seats[i], x, y - z * 0.5, z * 0.42, { mood: st === 3 ? 'happy' : 'ok', px: S.px });
        // Grön = tillräckligt långsamt för att landa. Stapeln är bränslet.
        if (!st) { const b = Math.min(lane * 0.8, r * 2), g = v <= max; box(c, x - b / 2, y - z * 3.15, b, 13, 6, INK); if (fu > 4) box(c, x - b / 2 + 2, y - z * 3.15 + 2, (b - 4) * fu / 100, 9, 4, fu < 30 ? TOMATO : MUSTARD); circle(c, x, y - z * 3.75, z * 0.3, g ? '#3ddc68' : '#ff3b2f', INK, 4); }
      }
      if (S.s.v) label(c, got ? '+' + got : '0', x, y1 - r * 4.6, Math.round(Math.min(56, lane * 0.6)), got === S.n ? '#ffe27a' : got ? '#fff' : '#ff8a78', S.px); list.push([i, x, y1 + 34 * S.u]);
    });
    if (lane > 110 * S.u || S.zoom) tags(c, S, list); S.top(330, (c) => { box(c, 635, 8, 330, 72, 30, '#fff1d6', INK, 6); text(c, `Omgång ${S.s.r}/5`, 800, 46, 44); });
  },
};
