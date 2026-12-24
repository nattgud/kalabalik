import { ord, INK, CREAM, MUSTARD, box, text, char, label } from '../art.js';
import { short } from '../stage.js';
export default {
  bg: '#2d8fd0',
  ev(e, S) { if (e.k === 'done') S.sfx('good'); },
  draw(c, S) { // en klättring: varje rätt tal tar figuren närmare toppen
    const s = S.s, n = S.n, two = n > 12, st = Math.min(190, 1500 / n), r = Math.min(46, two ? 36 : st * 0.36), top = 235, bot = two ? 790 : 770, y = S.v.y || (S.v.y = S.seats.map(() => 0));
    S.cache('bg', (c) => { c.fillStyle = '#2d8fd0'; c.fillRect(0, 0, 1600, 900); c.fillStyle = '#3799da'; for (let k = 0; k < 6; k++) c.fillRect(0, 170 + k * 120, 1600, 60); for (let k = 0; k < 50; k++) { c.fillStyle = k % 2 ? INK : '#fff'; c.fillRect(k * 32, 150, 32, 18); c.fillStyle = k % 2 ? '#fff' : INK; c.fillRect(k * 32, 168, 32, 18); } });
    text(c, 'Tryck 1, 2, 3 … i ordning!', 860, 70, 76, { fill: '#fff', stroke: INK, sw: 14 }); label(c, `${s.r} av ${s.of}`, 1500, 70, 50, '#ffe27a', S.px);
    const o = s.tm.map((v, i) => [v, i]).filter((v) => v[0] !== null).sort((a, b) => a[0] - b[0]).map((v) => v[1]);
    S.seats.forEach((q, i) => {
      y[i] += (s.k[i] / s.m - y[i]) * Math.min(1, S.dt * 9); const x = 800 + (i - (n - 1) / 2) * st, py = bot - (bot - top) * y[i], pl = o.indexOf(i);
      c.fillStyle = 'rgba(29,34,51,.28)'; c.beginPath(); c.roundRect(x - 6, top, 12, bot - top + r, 6); c.fill(); char(c, q, x, py, r, { mood: pl >= 0 ? 'happy' : 'ok', px: S.px, up: 0 });
      if (pl >= 0 && pl < 3) label(c, ord(pl + 1), x, py + r * 1.7, 44, pl ? '#fff' : '#ffe27a', S.px); else if (pl < 0 && !two) label(c, String(s.k[i]), x, py - r * 2.3, 44, '#fff', S.px);
      if (st >= 120 || i === S.me) label(c, st >= 120 ? short(S, i, 9) : 'Du', x, 868, 34, i === S.me ? '#ffe27a' : '#fff', S.px);
    }); void box; void CREAM; void MUSTARD;
  },
};
