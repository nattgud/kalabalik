import { INK, box } from '../art.js';
import { crowd } from '../stage.js';
import { rad } from './sumo.js';
const odd = (k, C) => (k + Math.floor(k / C)) % 2;
function whole(c, x, y, sz, m) { c.fillStyle = '#1a0f24'; c.fillRect(x + 3, y + sz - 8, sz - 6, 20); c.fillStyle = m ? '#c9708f' : '#d9809c'; c.fillRect(x + 3, y + sz - 12, sz - 6, 16); box(c, x + 3, y + 3, sz - 6, sz - 10, 9, m ? '#ffb1d0' : '#ffc6dd', INK, 4); }
// Golvet kan ha nästan 700 rutor. Bakgrunden och alla hela rutor ligger därför i en färdig bild, där bara de rutor som ändrats målas om.
function floor(S) {
  const { c: C, r: RW, sz, x0, y0 } = S.init, g = S.s.g, at = (k) => [x0 + (k % C) * sz, y0 + Math.floor(k / C) * sz];
  const under = S.layer('botten', (c) => { const G = c.createRadialGradient(S.W / 2, S.H / 2, 100, S.W / 2, S.H / 2, S.W * 0.6); G.addColorStop(0, '#23142f'); G.addColorStop(1, '#4b2c66'); c.fillStyle = G; c.fillRect(0, 0, S.W, S.H); });
  const im = S.layer('golv'), c = im.c, px = im.px, old = S.v.im === im ? S.v.g : null; if (old === g) return im; S.v.g = g; S.v.im = im;
  const diff = []; if (old) for (let k = 0; k < g.length; k++) if ((old[k] === '0') !== (g[k] === '0')) diff.push(k);
  if (!old || diff.length > 80) { c.drawImage(under, 0, 0, under.w, under.h); for (let k = 0; k < g.length; k++) if (g[k] === '0') whole(c, ...at(k), sz, odd(k, C)); return im; }
  for (const k of diff) { // hela pixlar, så att det inte blir skarvar
    const [x, y] = at(k), a = Math.floor(x * px) / px, b = Math.floor(y * px) / px; c.save(); c.beginPath(); c.rect(a, b, Math.ceil(sz * px) / px, Math.ceil((sz + 13) * px) / px); c.clip(); c.drawImage(under, 0, 0, under.w, under.h);
    for (const q of [k - C, k - 1, k, k + 1, k + C]) if (q >= 0 && q < C * RW && g[q] === '0' && Math.abs((q % C) - (k % C)) < 2) whole(c, ...at(q), sz, odd(q, C)); c.restore();
  }
  return im;
}
export default {
  bg: '#3b2350', follow: true,
  ev(e, S) { if (e.k === 'jump') S.sfx('jump'); if (e.k === 'fall') { S.sfx('fall'); S.fx.burst(e.x, e.y, ['#ffb1d0', '#fff'], 14, 200); S.fx.ring(e.x, e.y, '#ffb1d0', 60); } },
  draw(c, S) {
    const { c: C, sz, x0, y0 } = S.init, g = S.s.g, im = floor(S); c.drawImage(im, 0, 0, im.w, im.h);
    for (let k = 0; k < g.length; k++) {
      const v = g[k]; if (v === 'x' || v === '0') continue; const cr = 7 - v, x = x0 + (k % C) * sz + (cr > 1 ? Math.sin(S.t * 60 + k) * cr * 0.7 : 0), y = y0 + Math.floor(k / C) * sz;
      c.fillStyle = '#1a0f24'; c.fillRect(x + 3, y + sz - 8, sz - 6, 20); c.fillStyle = '#c23a5b'; c.fillRect(x + 3, y + sz - 12, sz - 6, 16); box(c, x + 3, y + 3, sz - 6, sz - 10, 9, cr > 3 ? '#ff6a5c' : '#ff9d7a', INK, 4);
      c.strokeStyle = INK; c.lineWidth = 4; c.beginPath(); c.moveTo(x + sz * 0.2, y + sz * 0.25); c.lineTo(x + sz * 0.45, y + sz * 0.45); c.lineTo(x + sz * 0.38, y + sz * 0.75); if (cr > 2) { c.moveTo(x + sz * 0.45, y + sz * 0.45); c.lineTo(x + sz * 0.8, y + sz * 0.35); } if (cr > 3) { c.moveTo(x + sz * 0.5, y + sz * 0.5); c.lineTo(x + sz * 0.75, y + sz * 0.8); } c.stroke();
    }
    crowd(c, S, rad(S));
  },
};
