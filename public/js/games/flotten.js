import { stamp, INK, MUSTARD, TOMATO, circle } from '../art.js';
import { crowd } from '../stage.js';
import { rad } from './sumo.js';
const tunna = (q, z) => { q.scale(z, z); q.beginPath(); q.moveTo(-34, -40); q.quadraticCurveTo(-54, 0, -34, 40); q.lineTo(34, 40); q.quadraticCurveTo(54, 0, 34, -40); q.closePath(); q.fillStyle = '#b0683a'; q.fill(); q.strokeStyle = INK; q.lineWidth = 6; q.stroke(); q.fillStyle = '#4a5368'; q.fillRect(-42, -24, 84, 10); q.fillRect(-42, 14, 84, 10); q.lineWidth = 3; q.strokeRect(-42, -24, 84, 10); q.strokeRect(-42, 14, 84, 10); };
export default {
  bg: '#1f7fb8', follow: true, lerp: ['p', 'q'],
  ev(e, S) { if (e.k === 'bump') { S.sfx('bump'); S.fx.burst(e.x, e.y, ['#fff', MUSTARD], 5, 200); } if (e.k === 'dash') S.sfx('dash'); if (e.k === 'tunna') { S.sfx('warn'); S.fx.ring(e.x, e.y, TOMATO, 110, 0.7); } if (e.k === 'splash' || e.k === 'plums') { S.sfx('splash'); S.fx.burst(e.x, e.y, ['#fff', '#bfe9ff'], 22, 330); S.fx.ring(e.x, e.y, '#fff', 120, 0.6); } },
  draw(c, S) {
    const { cx, cy, rad: R } = S.init, tx = S.s.v[0] - 2, ty = S.s.v[1] - 2; S.v.tx = (S.v.tx ?? tx) + (tx - (S.v.tx ?? tx)) * Math.min(1, S.dt * 12); S.v.ty = (S.v.ty ?? ty) + (ty - (S.v.ty ?? ty)) * Math.min(1, S.dt * 12); const X = S.v.tx, Y = S.v.ty, l = Math.hypot(X, Y);
    S.cache('bg', (c) => { c.fillStyle = '#1f7fb8'; c.fillRect(0, 0, S.W, S.H); c.strokeStyle = 'rgba(255,255,255,.2)'; c.lineWidth = 6; c.lineCap = 'round'; for (let i = 0; i < 70 * S.u * S.u; i++) { const x = (i * 541) % S.W, y = (i * 313) % S.H; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 18, y - 13, x + 36, y); c.quadraticCurveTo(x + 54, y + 13, x + 72, y); c.stroke(); } });
    // Flottens kant syns mer på den sida som är upplyft, och skummet ligger på den sida som trycks ner
    const h = R * 0.13; circle(c, cx + X * h * 0.9, cy + Y * h * 0.9 + 8, R + 24, 'rgba(255,255,255,.4)'); circle(c, cx - X * h, cy - Y * h + 10, R + 5, INK); circle(c, cx - X * h, cy - Y * h + 10, R - 2, '#7d4a26');
    const k = Math.round(R * 2 + 24); stamp(c, 'flotte' + k, cx, cy, k, k, (q) => { q.save(); q.beginPath(); q.arc(0, 0, R + 4, 0, 7); q.clip(); const w = R / 5; for (let i = -5; i < 5; i++) { q.fillStyle = i % 2 ? '#d49a5b' : '#c98a4b'; q.fillRect(i * w, -R - 5, w, R * 2 + 10); q.fillStyle = 'rgba(29,34,51,.55)'; q.fillRect(i * w - 2, -R - 5, 4, R * 2 + 10); } q.fillStyle = '#a9683a'; for (const y of [-0.55, 0.5]) q.fillRect(-R, y * R, R * 2, w * 0.45); q.restore(); circle(q, 0, 0, R + 4, null, INK, 8); circle(q, 0, 0, R * 0.12, null, 'rgba(255,255,255,.6)', 6); });
    // Pilarna visar åt vilket håll det sluttar
    if (l > 0.12) { const a = Math.atan2(Y, X), n = l > 0.7 ? 3 : l > 0.4 ? 2 : 1; c.save(); c.translate(cx, cy); c.rotate(a); c.globalAlpha = Math.min(0.75, l); c.strokeStyle = l > 0.7 ? TOMATO : '#fff'; c.lineWidth = R * 0.045; c.lineCap = c.lineJoin = 'round'; c.beginPath(); for (let i = 0; i < n; i++) { const x = R * (0.52 + i * 0.13 + (S.t * 0.4 % 0.13)); c.moveTo(x, -R * 0.1); c.lineTo(x + R * 0.09, 0); c.lineTo(x, R * 0.1); } c.stroke(); c.restore(); }
    for (const [x, y, w] of S.s.q) { const z = S.big, up = w * 4; c.fillStyle = 'rgba(29,34,51,.28)'; c.beginPath(); c.ellipse(x, y + 34 * z, 44 * z, 16 * z, 0, 0, 7); c.fill(); stamp(c, 'tunna' + z, x, y - up, 110 * z, 96 * z, (q) => tunna(q, z)); }
    crowd(c, S, rad(S));
  },
};
