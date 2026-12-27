import { ord, INK, CREAM, MUSTARD, BODY, box, circle, text, label } from '../art.js';
import { row } from '../stage.js';
import { bricka, tretopp } from '../klur.js';
export default {
  ghost: 1, bg: '#7a5bb5',
  ev(e, S) { if (e.k === 'hit') S.sfx('good'); if (e.k === 'fel') S.sfx('pop'); if (e.k === 'show') S.sfx('bell'); },
  draw(c, S) {
    const s = S.s, y = S.n > 16 ? 795 : S.n > 10 ? 800 : 784;
    S.cache('bg', (c) => { // kassaskåpet
      c.fillStyle = '#7a5bb5'; c.fillRect(0, 0, 1600, 900); c.fillStyle = '#8668c1'; for (let i = 0; i < 9; i++) c.fillRect(i * 200, 0, 100, 900); for (const x of [570, 980]) box(c, x, 650, 60, 30, 8, INK);
      box(c, 510, 104, 580, 556, 40, '#5d6a80', INK, 9); box(c, 546, 140, 508, 488, 26, '#8b99b0', INK, 7); for (const q of [230, 500]) box(c, 528, q, 30, 80, 8, MUSTARD, INK, 5); circle(c, 800, 500, 86, '#5d6a80', INK, 8); for (let k = 0; k < 3; k++) { c.save(); c.translate(800, 500); c.rotate(k * Math.PI / 3); box(c, -108, -13, 216, 26, 13, MUSTARD, INK, 5); c.restore(); } circle(c, 800, 500, 36, MUSTARD, INK, 7);
      [['Rätt plats', 2], ['Fel plats', 1], ['Finns inte', 0]].forEach(([t, v], k) => { const Y = 290 + k * 124; box(c, 40, Y - 52, 420, 104, 30, CREAM, INK, 6); bricka(c, k + 1, 104, Y, 88, v); text(c, t, 166, Y + 2, 48, { align: 'left', font: BODY, weight: 800, max: 280 }); });
    });
    text(c, s.st === 'show' ? 'Det här var koden!' : 'Knäck koden!', 800, 52, 66, { fill: '#fff', stroke: INK, sw: 12 }); label(c, `Lås ${s.r} av ${s.of}`, 250, 160, 54, '#ffe27a', S.px);
    const z = Math.min(140, 470 / s.n); for (let i = 0; i < s.n; i++) { const x = 800 + (i - (s.n - 1) / 2) * z; box(c, x - z * 0.45, 270 - z * 0.45, z * 0.9, z * 0.9, 20, s.kod ? '#1f9d55' : INK, INK, 6); text(c, s.kod ? String(s.kod[i]) : '?', x, 274, z * 0.6, { fill: s.kod ? '#fff' : MUSTARD }); }
    const o = tretopp(c, S, s.tm, 1140, 230); row(c, S, y, (i) => { const k = o.indexOf(i); return s.tm[i] !== null ? { mood: 'happy', tag: k >= 0 ? ord(k + 1) : '✓', col: k ? '#fff' : '#ffe27a' } : s.f[i] && S.n <= 16 ? { tag: `${s.b[i]}/${s.n}` } : {}; }, { names: S.n <= 10 });
  },
};
