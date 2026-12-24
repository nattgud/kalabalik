import { INK, text } from '../art.js';
import { row } from '../stage.js';
import { bild, ring } from '../bild.js';
const Z = 0.84, AT = [[195, 92], [817, 92]];
export default {
  ghost: 1, bg: '#1f6f78',
  start(S) { S.pic = S.init; },
  ev(e, S) { if (e.k === 'pic') S.pic = e; if (e.k === 'go') S.sfx('go'); if (e.k === 'hit') S.sfx('good'); if (e.k === 'wrong') S.sfx('bad'); },
  draw(c, S) {
    const s = S.s, p = S.pic; c.fillStyle = '#1f6f78'; c.fillRect(0, 0, 1600, 900);
    if (p && p.r === s.r && s.st !== 'ready') {
      S.cache('bild' + p.r, (c) => { c.fillStyle = '#1f6f78'; c.fillRect(0, 0, 1600, 900); AT.forEach(([x, y], k) => { c.save(); c.translate(x, y); c.scale(Z, Z); bild(c, p.tema, k ? p.b : p.a); c.restore(); }); });
      if (s.fel) for (const f of s.fel) AT.forEach(([x, y], k) => ring(c, x + f[k * 2] * Z, y + f[k * 2 + 1] * Z, '#ffc233', 48));
    } else text(c, `Bild ${s.r} av 2`, 800, 390, 130, { fill: '#fff', stroke: INK, sw: 20 });
    text(c, s.st === 'show' ? 'Här var felen!' : 'Finn fem fel', 800, 46, 66, { fill: '#fff', stroke: INK, sw: 12 });
    row(c, S, 790, (i) => ({ mood: s.p[i] >= 3 ? 'happy' : 'ok', tag: String(s.p[i]) }), { names: S.n <= 10 });
  },
};
