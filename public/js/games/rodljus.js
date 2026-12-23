import { INK, box, circle, poly, char, label, text, TOMATO, MUSTARD } from '../art.js';
import { tags, me } from '../stage.js';
const ly = (S, i) => S.H * 0.256 + (S.n > 1 ? i / (S.n - 1) : 0.5) * (S.H * 0.744 - 80);
export default {
  bg: '#8fcf6b', follow: true, near: [850, 640], focus: (S) => [(S.s.p[S.me]?.[0] || 0) + 170, ly(S, S.me)],
  ev(e, S) { if (e.k === 'turn') S.sfx('warn'); if (e.k === 'red') { S.sfx('bell'); S.v.flash = 0.3; } if (e.k === 'green') S.sfx('good'); if (e.k === 'caught') { S.sfx('hit'); S.fx.text(e.x, ly(S, e.i) - 50, 'Sedd!', '#ffd0c8', 34); } if (e.k === 'goal') { S.sfx('goal'); S.fx.burst(S.init.x1 + 50, ly(S, e.i), [MUSTARD, '#fff', TOMATO], 18, 340, { k: 'conf', g: 400, l: 1 }); } },
  draw(c, S) {
    const { x0, x1 } = S.init, q = S.s.q, r = (S.n <= 8 ? 44 : S.n <= 16 ? 36 : 32) * S.big, ox = x1 + 120, oy = S.H - 460;
    S.cache('bg', (c) => {
      c.fillStyle = '#8fcf6b'; c.fillRect(0, 0, S.W, S.H); for (let i = 0; i * 132 < x1 - 60; i++) { c.fillStyle = i % 2 ? '#9ad877' : '#8fcf6b'; c.fillRect(60 + i * 132, 0, 132, S.H); }
      c.fillStyle = '#5fa845'; for (let i = 0; i < 60 * S.u * S.u; i++) { const x = (i * 397) % (x1 - 40) + 60, y = (i * 211) % (S.H - 160) + 140; poly(c, [[x, y], [x + 5, y - 15], [x + 10, y]], '#79bb57'); }
      for (let i = 0; i < S.H / 15; i++) { c.fillStyle = i % 2 ? '#fff' : INK; c.fillRect(x1 + (i % 2 ? 0 : 0), i * 15, 15, 15); c.fillStyle = i % 2 ? INK : '#fff'; c.fillRect(x1 + 15, i * 15, 15, 15); }
      box(c, ox - 75, oy + 120, 150, 420, 24, '#a9714b', INK, 7); c.strokeStyle = '#7d5031'; c.lineWidth = 6; for (const x of [ox - 40, ox, ox + 40]) { c.beginPath(); c.moveTo(x, oy + 170); c.lineTo(x, S.H); c.stroke(); }
    });
    // Ugglan: ryggen mot oss vid grönt, stirrar vid rött
    const red = q === 'r', yel = q === 'y', wob = yel ? Math.sin(S.t * 40) * 5 : 0; c.save(); c.translate(ox + wob, oy);
    if (red) { c.fillStyle = 'rgba(255,70,50,.17)'; poly(c, [[-40, -30], [-ox, -oy * 0.75], [-ox, 460], [-40, 0]], 'rgba(255,60,40,.16)'); }
    c.beginPath(); c.ellipse(0, 30, 82, 112, 0, 0, 7); c.fillStyle = '#7a5a86'; c.fill(); c.strokeStyle = INK; c.lineWidth = 7; c.stroke();
    if (red || yel) { c.beginPath(); c.ellipse(-8, 62, 50, 66, 0, 0, 7); c.fillStyle = '#d9c3dc'; c.fill(); }
    poly(c, [[-76, -60], [-70, -138], [-30, -96]], '#7a5a86', INK, 7); poly(c, [[76, -60], [70, -138], [30, -96]], '#7a5a86', INK, 7);
    circle(c, 0, -46, 76, '#8f6c9b', INK, 7);
    if (red) { for (const x of [-34, 30]) { circle(c, x, -48, 32, '#fff', INK, 6); circle(c, x - 8, -46, 15, TOMATO, INK, 4); } poly(c, [[-14, -30], [10, -30], [-3, -6]], MUSTARD, INK, 5); } else if (yel) { circle(c, -44, -48, 25, '#fff', INK, 6); circle(c, -56, -46, 9, INK); poly(c, [[-66, -32], [-50, -36], [-62, -12]], MUSTARD, INK, 5); } else { c.strokeStyle = '#6c4f78'; c.lineWidth = 6; for (const y of [-70, -46, -22]) { c.beginPath(); c.moveTo(-34, y); c.quadraticCurveTo(0, y + 16, 34, y); c.stroke(); } }
    c.restore();
    const drawSign = () => { if (S.zoom && red) { c.fillStyle = 'rgba(255,60,40,.22)'; c.fillRect(0, 0, S.W, S.H); } c.save(); if (S.zoom) c.translate(S.view[0], Math.max(0, S.view[1] - S.vh2)); else { c.scale(S.u, S.u); c.translate(800, 6); } c.translate(0, 66); const bx = 0, by = 0; box(c, bx - 235, by - 56, 470, 112, 56, red ? TOMATO : yel ? MUSTARD : '#2fb56a', INK, 7); text(c, red ? 'STOPP!' : yel ? 'Akta …' : 'SPRING!', bx, by + 4, 74, { fill: '#fff', stroke: INK, sw: 13 }); c.restore(); };
    const list = []; S.s.p.forEach(([x, , , st], i) => { const y = ly(S, i), run = st === 3 ? Math.sin(S.t * 18 + i) : 0; if (i === S.me) box(c, x0 - 60, y - r * 0.9, x1 - x0 + 60, r * 2, r, 'rgba(255,255,255,.28)'); c.fillStyle = 'rgba(29,34,51,.2)'; c.beginPath(); c.ellipse(x, y + r, r, r * 0.3, 0, 0, 7); c.fill(); char(c, S.seats[i], x, y - Math.abs(run) * 7, r, { mood: st === 2 ? 'dizzy' : st === 4 ? 'happy' : 'ok', rot: st === 2 ? -S.t * 12 : run * 0.14, px: S.px }); list.push([i, x - r * 2.1 - S.seats[i].name.length * 6, y + 4]); if (i === S.me) me(c, S, x, y - r * 2.2); });
    tags(c, S, list.map(([i, x, y]) => [i, Math.max(90, x), y])); drawSign();
    void label;
  },
};
