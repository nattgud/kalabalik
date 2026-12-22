import { INK, box, char, label, circle, MUSTARD } from '../art.js';
import { tags, me } from '../stage.js';
export default {
  bg: '#ffd9a0', follow: true, focus: (S) => [(S.s.p[S.me]?.[0] || 0) + 230, S.s.p[S.me]?.[1] || 450], lerp: ['p', 'g'],
  ev(e, S) { if (e.k === 'flap') S.sfx('flap'); if (e.k === 'hit') { S.sfx('hit'); S.fx.burst(e.x, e.y, ['#fff', MUSTARD], 12, 260); S.fx.text(e.x, e.y - 50, 'Aj!'); } },
  draw(c, S) {
    S.cache('bg', (c) => { c.fillStyle = '#ffd9a0'; c.fillRect(0, 0, 1600, 900); circle(c, 1240, 280, 130, '#ffefc4'); c.fillStyle = '#ffc583'; c.beginPath(); c.moveTo(0, 900); for (let x = 0; x <= 1600; x += 20) c.lineTo(x, 690 + Math.sin(x / 130) * 45 + Math.sin(x / 51) * 14); c.lineTo(1600, 900); c.fill(); c.fillStyle = '#f7a65c'; c.beginPath(); c.moveTo(0, 900); for (let x = 0; x <= 1600; x += 20) c.lineTo(x, 790 + Math.sin(x / 90 + 2) * 30); c.lineTo(1600, 900); c.fill(); });
    c.fillStyle = 'rgba(255,255,255,.75)'; for (let i = 0; i < 6; i++) { const x = ((i * 330 - S.t * (40 + i * 9)) % 1900 + 1900) % 1900 - 150, y = 150 + (i * 97) % 330; c.beginPath(); c.ellipse(x, y, 70, 24, 0, 0, 7); c.ellipse(x + 35, y - 18, 42, 26, 0, 0, 7); c.fill(); }
    for (const id in S.s.g) { const [x, y, h] = S.s.g[id]; for (const [a, b] of [[-40, y - h / 2], [y + h / 2, 960]]) { box(c, x - 42, a, 84, b - a, 14, '#2fb58f', INK, 6); c.fillStyle = '#5fd6b3'; c.fillRect(x - 30, a + 8, 13, b - a - 16); } box(c, x - 52, y - h / 2 - 34, 104, 34, 9, '#25997a', INK, 6); box(c, x - 52, y + h / 2, 104, 34, 9, '#25997a', INK, 6); }
    const list = [], r = S.n > 16 ? 30 : S.n > 8 ? 34 : 38;
    [...S.s.p.keys()].sort((a) => (a === S.me ? 1 : -1)).forEach((i) => { const [x, y, a, st, lives, inv] = S.s.p[i]; if (st === 1) return; const w = Math.sin(S.t * 26 + i) * 0.7; c.save(); c.translate(x, y); c.rotate(a / 57.3 * 0.5); for (const s of [-1, 1]) { c.save(); c.scale(s, 1); c.rotate(-w * 0.8); c.beginPath(); c.ellipse(r * 1.35, 0, r * 0.75, r * 0.34, -0.3, 0, 7); c.fillStyle = '#fff'; c.fill(); c.strokeStyle = INK; c.lineWidth = 3.5; c.stroke(); c.restore(); } c.restore(); char(c, S.seats[i], x, y, r, { rot: a / 57.3 * 0.5, alpha: inv && Math.sin(S.t * 28) > 0 ? 0.45 : 1, px: S.px }); list.push([i, x, y + r * 1.7]); { for (let k = 0; k < lives; k++) circle(c, x + (k - (lives - 1) / 2) * 21, y - r * 2.25, 9, '#ff5a43', INK, 3); } if (i === S.me) me(c, S, x, y - r * 2.9); });
    tags(c, S, list); void label;
  },
};
