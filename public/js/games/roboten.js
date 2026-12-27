import { INK, text, circle, char, box, label } from '../art.js';
import { row } from '../stage.js';
import { golv, pil } from '../klur.js';
const Z = 112, X0 = 352, Y0 = 112, C = 8, R = 5; // samma som i server/games/roboten.js
export default {
  ghost: 1, bg: '#e8895a', far: 400,
  ev(e, S) { if (e.k === 'fram') { S.sfx('good'); } if (e.k === 'las') S.sfx('pop'); if (e.k === 'kor') S.sfx('go'); },
  draw(c, S) {
    const s = S.s, m = s.m, y = S.n > 16 ? 795 : S.n > 10 ? 800 : 784, kor = s.p.length > 0; S.cache('bg', (c) => { c.fillStyle = '#e8895a'; c.fillRect(0, 0, 1600, 900); c.fillStyle = '#ee986c'; for (let i = 0; i < 9; i++) c.fillRect(i * 200, 0, 100, 900); });
    text(c, s.st === 'show' ? 'Den kortaste vägen:' : kor ? 'Nu kör robotarna!' : 'Hur når roboten batteriet?', s.st === 'show' ? 560 : 800, 50, 62, { fill: '#fff', stroke: INK, sw: 12 }); if (!m) return row(c, S, y, () => ({}), { names: false });
    S.cache(`golv${s.id}${kor}`, (q) => golv(q, m, C, R, X0, Y0, Z, !kor)); label(c, `Bana ${s.r} av ${s.of}`, 172, 160, 46, '#ffe27a', S.px);
    if (m.l) m.l.forEach((q, k) => { const x = 930 + k * 84; box(c, x - 37, 12, 74, 74, 14, '#ffc233', INK, 5); pil(c, q, x, 49, 24); });
    if (kor) { // alla på samma ruta: sprid ut dem lite, och rita den här mobilens egen sist
      const sp = Math.ceil(Math.sqrt(S.n)), r = S.n <= 4 ? 27 : S.n <= 9 ? 22 : 20, g = Math.min(30, 74 / sp), o = S.seats.map((_, i) => i).sort((a, b) => (a === S.me) - (b === S.me));
      for (const i of o) { const p = s.p[i]; if (!p) continue; const x = p[0] + (i % sp - (sp - 1) / 2) * g, Y = p[1] + (Math.floor(i / sp) - (Math.ceil(S.n / sp) - 1) / 2) * g + 6; circle(c, x, Y + r * 0.9, r * 0.75, '#c9d3e2', INK, 4); char(c, S.seats[i], x, Y, r, { mood: p[3] ? 'happy' : 'ok', px: S.px }); }
    }
    row(c, S, y, (i) => (kor ? (s.res[i] ? { mood: 'happy', tag: s.res[i] === 3 ? '+3' : '+2', col: s.res[i] === 3 ? '#ffe27a' : '#fff' } : s.st === 'show' ? { mood: 'sad', tag: '0' } : {}) : s.ok[i] ? { mood: 'happy', tag: '✓' } : {}), { names: S.n <= 10 });
  },
};
