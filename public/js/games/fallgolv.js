import { INK, box } from '../art.js';
import { crowd } from '../stage.js';
import { rad } from './sumo.js';
export default {
  bg: '#3b2350', follow: true,
  ev(e, S) { if (e.k === 'jump') S.sfx('jump'); if (e.k === 'fall') { S.sfx('fall'); S.fx.burst(e.x, e.y, ['#ffb1d0', '#fff'], 14, 200); S.fx.ring(e.x, e.y, '#ffb1d0', 60); } },
  draw(c, S) {
    const { c: C, r: RW, sz, x0, y0 } = S.init, g = S.s.g;
    S.cache('bg', (c) => { const G = c.createRadialGradient(800, 480, 100, 800, 480, 950); G.addColorStop(0, '#23142f'); G.addColorStop(1, '#4b2c66'); c.fillStyle = G; c.fillRect(0, 0, 1600, 900); });
    for (let k = 0; k < g.length; k++) {
      const v = g[k]; if (v === 'x') continue; let x = x0 + (k % C) * sz, y = y0 + Math.floor(k / C) * sz; const cr = v === '0' ? 0 : 7 - v; if (cr > 1) { x += Math.sin(S.t * 60 + k) * cr * 0.7; }
      c.fillStyle = '#1a0f24'; c.fillRect(x + 3, y + sz - 8, sz - 6, 20); c.fillStyle = cr ? '#c23a5b' : (k + Math.floor(k / C)) % 2 ? '#c9708f' : '#d9809c'; c.fillRect(x + 3, y + sz - 12, sz - 6, 16);
      box(c, x + 3, y + 3, sz - 6, sz - 10, 9, cr ? (cr > 3 ? '#ff6a5c' : '#ff9d7a') : (k + Math.floor(k / C)) % 2 ? '#ffb1d0' : '#ffc6dd', INK, 4);
      if (cr) { c.strokeStyle = INK; c.lineWidth = 4; c.beginPath(); c.moveTo(x + sz * 0.2, y + sz * 0.25); c.lineTo(x + sz * 0.45, y + sz * 0.45); c.lineTo(x + sz * 0.38, y + sz * 0.75); if (cr > 2) { c.moveTo(x + sz * 0.45, y + sz * 0.45); c.lineTo(x + sz * 0.8, y + sz * 0.35); } if (cr > 3) { c.moveTo(x + sz * 0.5, y + sz * 0.5); c.lineTo(x + sz * 0.75, y + sz * 0.8); } c.stroke(); }
    }
    crowd(c, S, rad(S));
  },
};
