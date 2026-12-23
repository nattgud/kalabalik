import { INK, MUSTARD, box, char, poly, star } from '../art.js';
import { tags, me } from '../stage.js';
const L = 125, D = 215, K = 6, X = (f, k) => (f % 2 ? 1455 - k * D : 145 + k * D); // samma som på servern
export default {
  bg: '#2f7d55', follow: true, near: [860, 640], focus: (S) => [S.s.p[S.me][0] + (S.s.p[S.me][4] % 2 ? -90 : 90), S.init.fl[S.s.p[S.me][4]] + 90],
  ev(e, S) { if (e.k === 'hopp') S.sfx('swish'); if (e.k === 'tag' && (e.i === S.me || S.me < 0)) S.sfx('pop'); if (e.k === 'fall') { S.sfx('fall'); S.fx.burst(e.x, e.y, ['#7ed957', '#fff'], 10, 220); } if (e.k === 'goal') { S.sfx('goal'); S.fx.burst(e.x, e.y, [MUSTARD, '#fff', '#ff5a43'], 30, 420, { k: 'conf', l: 1.1 }); } },
  draw(c, S) {
    const fl = S.init.fl, P = S.s.p, r = S.n > 16 ? 26 : S.n > 8 ? 29 : 32;
    S.cache('bg', (c) => {
      c.fillStyle = '#2f7d55'; c.fillRect(0, 0, 1600, 900); c.fillStyle = '#296f4b'; for (let i = 0; i < 9; i++) c.fillRect(i * 190 + 30, 0, 54, 900); c.fillStyle = '#378c60'; for (let i = 0; i < 40; i++) { c.beginPath(); c.ellipse((i * 263) % 1600, (i * 157) % 900, 60, 20, (i % 5) * 0.5, 0, 7); c.fill(); }
      fl.forEach((y, f) => { box(c, -20, y - 22, 1640, 20, 10, '#8a5230', INK, 5); for (let x = 10; x < 1600; x += 74) { c.beginPath(); c.ellipse(x, y - 24 + (x % 3) * 5, 40, 15, (x % 2 ? 1 : -1) * 0.2, 0, 7); c.fillStyle = x % 148 ? '#6fcf5a' : '#58b548'; c.fill(); c.strokeStyle = INK; c.lineWidth = 3.5; c.stroke(); } for (let k = 0; k <= K; k++) { if (f === 2 && k === K) continue; const x = X(f, k); c.lineCap = 'round'; for (const [w, col] of [[11, INK], [6, '#a7d66b']]) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(x, y - 6); c.quadraticCurveTo(x + 7, y + L / 2, x, y + L); c.stroke(); } } });
      // Pilar som visar vägen, och trädkojan i mål
      c.fillStyle = 'rgba(255,255,255,.55)'; fl.forEach((y, f) => { for (let k = 0; k < K; k++) { const x = (X(f, k) + X(f, k + 1)) / 2, s = f % 2 ? -1 : 1; c.beginPath(); c.moveTo(x + 15 * s, y + 24); c.lineTo(x - 11 * s, y + 11); c.lineTo(x - 11 * s, y + 37); c.fill(); } });
      const gx = X(2, K), gy = fl[2] + L + 26; box(c, gx - 95, gy, 260, 24, 8, '#8a5230', INK, 5); box(c, gx + 105, gy - 120, 10, 120, 4, '#fff', INK, 4); poly(c, [[gx + 110, gy - 120], [gx + 50, gy - 98], [gx + 110, gy - 74]], MUSTARD, INK, 4); star(c, gx + 88, gy - 98, 11, '#fff', INK, 2);
    });
    const list = []; [...P.keys()].sort((a, b) => (a === S.me) - (b === S.me)).forEach((i) => {
      const [x, y0, , st, f, k] = P[i]; if (st === 4) { char(c, S.seats[i], X(2, K) - 62 + (i * 37) % 190, fl[2] + L + 26 - r * 0.95, r, { mood: 'happy', px: S.px }); return; }
      const px = X(f, k), py = fl[f] - 6, y = y0 + r * 0.9; if (!st) { c.lineCap = 'round'; for (const [w, col] of [[i === S.me ? 14 : 10, INK], [i === S.me ? 8 : 5, i === S.me ? '#ffe27a' : '#d7f59a']]) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(px, py); c.lineTo(x, y0); c.stroke(); } }
      char(c, S.seats[i], x, y, r, { face: f % 2 ? -1 : 1, mood: st === 2 ? 'dizzy' : st === 3 ? 'happy' : 'ok', alpha: st === 2 ? 0.5 : 1, rot: st ? 0 : Math.max(-0.6, Math.min(0.6, (px - x) / 230)), px: S.px }); if (i === S.me) me(c, S, x, y - r * 2.5); list.push([i, x, y + r * 1.6]);
    });
    tags(c, S, list);
  },
};
