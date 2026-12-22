import { INK, box, circle, text, star, TEAM, MUSTARD } from '../art.js';
import { crowd } from '../stage.js';
import { rad } from './sumo.js';
export default {
  bg: '#3fa35b', follow: true, near: [780, 560], aim: (S) => (S.s.q.some((q) => q[2] === S.me) ? [[S.init.team[S.me] ? 60 : 1540, 485, TEAM[S.init.team[S.me]]]] : S.s.q.map(([x, y]) => [x, y, '#fff'])), lerp: ['p', 'q'],
  ev(e, S) { if (e.k === 'kick') { S.sfx('kick'); S.fx.ring(e.x, e.y, '#fff', 60, 0.25); } if (e.k === 'tap') S.sfx('bump'); if (e.k === 'steal') { S.sfx('hit'); S.fx.ring(e.x, e.y, MUSTARD, 90, 0.35); S.fx.burst(e.x, e.y, ['#fff', MUSTARD], 14, 300); } if (e.k === 'dash') S.sfx('dash'); if (e.k === 'goal') { S.sfx('goal'); S.v.goal = 1.3; S.v.gt = e.t; S.fx.burst(e.x, e.y, [TEAM[e.t], '#fff', MUSTARD], 50, 620, { k: 'conf', l: 1.3, r: 12 }); } },
  draw(c, S) {
    const { team, box: [x0, y0, x1, y1], gh, cut } = S.init, cy = (y0 + y1) / 2;
    // Den egna figuren ligger före servern: bollen vid fötterna måste följa med
    const own = S.raw ? S.s.q.findIndex((q) => q[2] === S.me) : -1; if (own >= 0) { const [x, y, a] = S.s.p[S.me], q = S.s.q[own], r = rad(S) + 26, k = Math.min(1, S.dt * 22), v = (S.v.own ||= [q[0], q[1]]); v[0] += (x + Math.cos(a / 57.3) * r - v[0]) * k; v[1] += (y + Math.sin(a / 57.3) * r - v[1]) * k; S.s = { ...S.s, q: S.s.q.map((o, i) => (i === own ? [v[0], v[1], ...o.slice(2)] : o)) }; } else S.v.own = null;
    S.cache('bg', (c) => { c.fillStyle = '#3fa35b'; c.fillRect(0, 0, 1600, 900); for (let i = 0; i < 10; i++) { c.fillStyle = i % 2 ? '#4bb268' : '#45aa61'; c.fillRect(x0 + i * 142, y0, 142, y1 - y0); } for (const [x, t] of [[x0 - 62, 0], [x1, 1]]) { box(c, x, cy - gh, 62, gh * 2, 8, 'rgba(255,255,255,.3)', INK, 7); c.strokeStyle = '#fff'; c.lineWidth = 2; for (let y = cy - gh + 14; y < cy + gh; y += 20) { c.beginPath(); c.moveTo(x, y); c.lineTo(x + 62, y); c.stroke(); } c.fillStyle = TEAM[t]; c.fillRect(t ? x1 - 5 : x0 - 5, cy - gh, 11, gh * 2); } c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 7; c.strokeRect(x0, y0, x1 - x0, y1 - y0); for (const [x, y, sx, sy] of [[x0, y0, 1, 1], [x1, y0, -1, 1], [x0, y1, 1, -1], [x1, y1, -1, -1]]) { c.beginPath(); c.moveTo(x, y); c.lineTo(x + cut * sx, y); c.lineTo(x, y + cut * sy); c.closePath(); c.fillStyle = '#2f8247'; c.fill(); c.stroke(); } c.beginPath(); c.moveTo(800, y0); c.lineTo(800, y1); c.stroke(); circle(c, 800, cy, 115, null, 'rgba(255,255,255,.85)', 7); });
    // Den som har bollen får en gul ring, och den egna figuren en pil dit skottet går
    for (const [, , i] of S.s.q) if (i >= 0) { const [x, y, a] = S.s.p[i], r = rad(S); circle(c, x, y + r * 0.2, r * 1.45, 'rgba(255,194,51,.35)', MUSTARD, 6); if (i === S.me) { c.save(); c.translate(x, y); c.rotate(a / 57.3); c.beginPath(); c.moveTo(r + 160, 0); c.lineTo(r + 112, -26); c.lineTo(r + 112, -9); c.lineTo(r + 66, -9); c.lineTo(r + 66, 9); c.lineTo(r + 112, 9); c.lineTo(r + 112, 26); c.closePath(); c.fillStyle = 'rgba(255,255,255,.75)'; c.fill(); c.restore(); } }
    crowd(c, S, rad(S), { team });
    S.s.q.forEach(([x, y], i) => { const k = 'r' + i; S.v[k] = (S.v[k] || 0) + (x - (S.v[k + 'x'] ?? x)) / 32; S.v[k + 'x'] = x; c.fillStyle = 'rgba(29,34,51,.25)'; c.beginPath(); c.ellipse(x + 3, y + 29, 30, 10, 0, 0, 7); c.fill(); circle(c, x, y, 32, '#fff', INK, 6); c.save(); c.translate(x, y); c.rotate(S.v[k]); star(c, 0, 0, 16, INK, null, 0, 5, 0.75); for (let a = 0; a < 5; a++) { c.rotate(1.2566); c.fillStyle = INK; c.fillRect(-2.5, -27, 5, 12); } c.restore(); });
    S.top(380, (c) => { box(c, 620, 6, 360, 92, 30, '#fff1d6', INK, 7); text(c, String(S.s.s[0]), 705, 56, 84, { fill: TEAM[0] }); text(c, '–', 800, 50, 60); text(c, String(S.s.s[1]), 895, 56, 84, { fill: TEAM[1] }); });
    if (S.v.goal > 0) { S.v.goal -= S.dt; const [vx, vy, z] = S.view, k = S.zoom ? 0.45 / z * 0.9 : 1; text(c, 'MÅÅÅL!', vx, vy, 210 * k * (1 + 0.1 * Math.sin(S.t * 20)), { fill: TEAM[S.v.gt], stroke: '#fff', sw: 34 * k }); }
    // Flera bollar: den nya bollen räknar ner medan de andra spelar vidare
    S.s.q.forEach(([x, y, , w = 0]) => { if (w) text(c, String(w), x, y - 82, 90, { fill: MUSTARD, stroke: INK, sw: 18 }); });
  },
};
