import { ord, INK, text, label } from '../art.js';
import { row } from '../stage.js';
import { rorbana, tretopp } from '../klur.js';
export default {
  ghost: 1, bg: '#4aa8c9',
  ev(e, S) { if (e.k === 'hit') S.sfx('good'); if (e.k === 'snart15') S.sfx('bell'); },
  draw(c, S) {
    const s = S.s, m = s.m, y = S.n > 16 ? 795 : S.n > 10 ? 800 : 784; S.cache('bg', (c) => { c.fillStyle = '#4aa8c9'; c.fillRect(0, 0, 1600, 900); c.fillStyle = '#5cb6d5'; for (let i = 0; i < 12; i++) for (let j = 0; j < 7; j++) if ((i + j) % 2) c.fillRect(i * 134, j * 134, 134, 134); });
    text(c, s.st === 'show' ? 'Så rinner vattnet!' : 'Led vattnet till poolen!', 800, 52, 66, { fill: '#fff', stroke: INK, sw: 12 }); if (!m) return row(c, S, y, () => ({}), { names: false });
    const R = m.g.length / m.c; S.cache('ror' + s.id + s.st, (q) => { const z = 568 / (R + 1.2); q.save(); q.clearRect(0, 0, 1600, 900); rorbana(q, m.g, m.c, m.a, m.b, 800 - m.c * z / 2, 98 + z * 0.6, z); q.restore(); });
    label(c, `Bana ${s.r} av ${s.of}`, 260, 160, 54, '#ffe27a', S.px); const o = tretopp(c, S, s.tm, 1130, 230);
    row(c, S, y, (i) => { const k = o.indexOf(i); return s.tm[i] !== null ? { mood: 'happy', tag: k >= 0 ? ord(k + 1) : '✓', col: k ? '#fff' : '#ffe27a' } : { tag: S.n > 16 ? '' : `${Math.round(s.k[i] * 100)} %` }; }, { names: S.n <= 10 });
  },
};
