import { INK, circle, MUSTARD } from '../art.js';
import { crowd, bodyR } from '../stage.js';
export const rad = (S) => bodyR(S.n) * S.big; // på TV:n ritas figurerna lite större än de är när banan är stor, så att de syns från soffan
export default {
  bg: '#2f8fce', follow: true,
  ev(e, S) { if (e.k === 'bump') { S.sfx('bump'); S.fx.burst(e.x, e.y, ['#fff', MUSTARD], 6, 200); } if (e.k === 'dash') S.sfx('dash'); if (e.k === 'splash') { S.sfx('splash'); S.fx.burst(e.x, e.y, ['#fff', '#bfe9ff'], 24, 330); S.fx.ring(e.x, e.y, '#fff', 120, 0.6); } },
  draw(c, S) {
    const { cx, cy } = S.init, R = S.s.rad;
    S.cache('bg', (c) => { c.fillStyle = '#2f8fce'; c.fillRect(0, 0, S.W, S.H); c.strokeStyle = 'rgba(255,255,255,.22)'; c.lineWidth = 6; c.lineCap = 'round'; for (let i = 0; i < 70 * S.u * S.u; i++) { const x = (i * 541) % S.W, y = (i * 313) % S.H; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 18, y - 13, x + 36, y); c.quadraticCurveTo(x + 54, y + 13, x + 72, y); c.stroke(); } });
    const blob = (r, dy, f) => { c.beginPath(); for (let i = 0; i <= 48; i++) { const a = i / 48 * 6.2832, q = r + Math.sin(a * 5 + 1) * 5 + Math.sin(a * 9) * 4; c.lineTo(cx + Math.cos(a) * q, cy + dy + Math.sin(a) * q); } c.closePath(); c.fillStyle = f; c.fill(); };
    blob(R + 26 + Math.sin(S.t * 2) * 5, 14, 'rgba(255,255,255,.25)'); blob(R + 7, 24, INK); blob(R + 2, 20, '#8fc6e4'); blob(R + 7, 0, INK); blob(R, 0, '#eaf8ff');
    c.globalAlpha = 0.6; circle(c, cx, cy, Math.max(20, R * 0.62), null, '#ff8a78', 7); circle(c, cx, cy, Math.max(8, R * 0.2), null, '#7db7f5', 7); c.globalAlpha = 1;
    crowd(c, S, rad(S));
  },
};
