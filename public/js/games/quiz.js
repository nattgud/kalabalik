import { INK, CREAM, OPT, box, text, wrap, char, circle } from '../art.js';
import { row } from '../stage.js';
const MARK = ['A', 'B', 'C', 'D'];
export function options(c, S, { win, bg }) {
  const s = S.s; S.cache('bg', bg); box(c, 100, 92, 1400, 210, 34, CREAM, INK, 8); wrap(c, s.q, 800, 200, 1300, 180, 80);
  const show = s.st === 'show', left = Math.max(0, s.left - Math.max(0, S.t - s.T / 1000)), max = s.st === 'ask' ? left / (S.v.dur = Math.max(S.v.dur || 1, s.left)) : 0; /* servern skickar läget glest när inget händer */ if (max > 0) { box(c, 140, 316, 1320, 20, 10, 'rgba(29,34,51,.35)'); box(c, 140, 316, Math.max(20, 1320 * max), 20, 10, '#fff'); }
  s.o.forEach((o, k) => { const x = k % 2 ? 815 : 100, y = 356 + Math.floor(k / 2) * 150, ok = !show || win(k); c.globalAlpha = ok ? 1 : 0.4; box(c, x, y + 7, 685, 130, 26, INK); box(c, x, y, 685, 130, 26, OPT[k], INK, 7); text(c, MARK[k], x + 52, y + 68, 62, { fill: 'rgba(255,255,255,.75)' }); wrap(c, o, x + 375, y + 66, 530, 112, 64, { fill: '#fff' }); c.globalAlpha = 1; });
  if (show) s.o.forEach((_, k) => { // vilka som valde svaret, eller bara antalet om de är många
    const l = S.seats.map((_, i) => i).filter((i) => s.a[i] === k), x = (k % 2 ? 815 : 100) + 685, y = 356 + Math.floor(k / 2) * 150; if (!l.length) return;
    if (l.length <= 4) l.forEach((i, j) => char(c, S.seats[i], x - 40 - j * 62, y + 118, 32, { mood: win(k) ? 'happy' : 'dizzy', px: S.px, face: -1 })); else { circle(c, x - 20, y + 16, 48, CREAM, INK, 6); text(c, String(l.length), x - 20, y + 20, 56); }
  });
  row(c, S, 785, (i) => (show ? (s.a[i] !== null && win(s.a[i]) ? { mood: 'happy', up: Math.abs(Math.sin(S.t * 6 + i)) * 16 } : { mood: 'dizzy', dim: true }) : s.a[i] === null ? {} : { mood: 'happy', tag: '✓' }), { names: S.n <= 8 });
  text(c, `${s.r} av 6`, 800, 52, 58, { fill: '#fff', stroke: INK, sw: 9 });
}
export default {
  ghost: 1, bg: '#138a80', ev(e, S) { if (e.k === 'lock') S.sfx('lock'); if (e.k === 'show') S.sfx('good'); },
  draw(c, S) { options(c, S, { win: (k) => k === S.s.k, bg: (c) => { c.fillStyle = '#138a80'; c.fillRect(0, 0, 1600, 900); c.fillStyle = '#189589'; for (let i = 0; i < 14; i++) for (let j = 0; j < 8; j++) { c.beginPath(); c.arc(i * 120 + (j % 2) * 60, j * 120 + 20, 26, 0, 7); c.fill(); } } }); },
};
