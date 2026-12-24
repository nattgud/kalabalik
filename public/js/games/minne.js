import { INK, OPT, box, text, circle, poly, star, shade } from '../art.js';
import { row } from '../stage.js';
const SHAPE = [(c, x, y, r) => poly(c, [[x, y - r], [x + r, y + r * 0.8], [x - r, y + r * 0.8]], '#fff', INK, 8), (c, x, y, r) => circle(c, x, y, r * 0.95, '#fff', INK, 8), (c, x, y, r) => box(c, x - r * 0.85, y - r * 0.85, r * 1.7, r * 1.7, 12, '#fff', INK, 8), (c, x, y, r) => star(c, x, y, r * 1.15, '#fff', INK, 8)];
export default {
  ghost: 1, bg: '#352a5c',
  ev(e, S) { if (e.k === 'go') S.sfx('go'); if (e.k === 'ok') S.sfx('good'); if (e.k === 'out') S.sfx('bad'); },
  draw(c, S) {
    const s = S.s; S.cache('bg', (c) => { c.fillStyle = '#352a5c'; c.fillRect(0, 0, 1600, 900); c.fillStyle = '#3e326b'; for (let i = 0; i < 14; i++) circle(c, (i * 337) % 1600, (i * 211) % 900, 60 + (i % 4) * 30, '#3e326b'); });
    if (s.lit >= 0 && S.v.s !== s.s) S.sfx('pop'); S.v.s = s.s;
    text(c, s.st === 'look' ? 'Titta noga!' : s.st === 'go' ? 'Tryck likadant!' : 'Så här var det', 800, 62, 80, { fill: '#fff', stroke: INK, sw: 14 });
    if (s.sq) { const z = Math.min(120, 1400 / s.sq.length); s.sq.forEach((k, i) => { const x = 800 + (i - (s.sq.length - 1) / 2) * z; box(c, x - z * 0.44, 330 - z * 0.44, z * 0.88, z * 0.88, z * 0.2, OPT[k], INK, 6); SHAPE[k](c, x, 330, z * 0.25); }); }
    else for (let k = 0; k < 4; k++) { const on = s.lit === k, z = on ? 1.1 : 1, x = 800 + (k % 2 ? 1 : -1) * 235, y = 240 + Math.floor(k / 2) * 262; c.save(); c.translate(x, y); c.scale(z, z); box(c, -220, -120, 440, 240, 36, on ? OPT[k] : shade(OPT[k], s.st === 'look' ? -0.62 : -0.25), on ? '#fff' : INK, on ? 14 : 8); c.globalAlpha = on ? 1 : s.st === 'look' ? 0.35 : 0.8; SHAPE[k](c, 0, 0, 66); c.restore(); }
    row(c, S, 775, (i) => (!s.on[i] ? { mood: 'dead', dim: true } : s.st === 'go' && s.a[i] >= s.n ? { mood: 'happy', tag: '✓' } : { mood: s.st === 'show' ? 'happy' : 'ok', tag: s.st === 'go' && S.n <= 10 && s.a[i] ? String(s.a[i]) : '' }), { names: S.n <= 10 });
  },
};
