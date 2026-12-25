import { INK, CREAM, box, circle, text, TOMATO } from '../art.js';
import { row } from '../stage.js';
const f = (v, d = 1) => v.toFixed(d).replace('.', ',');
export default {
  ghost: 1, bg: '#e8604c',
  ev(e, S) { if (e.k === 'snart') S.v.hord = S.vid(['go'], e.a); if (e.k === 'go') { if (!S.v.hord) S.sfx('go'); S.v.hord = false; } if (e.k === 'stop') S.sfx('lock'); if (e.k === 'show') S.sfx('good'); },
  draw(c, S) {
    const s = S.s, W = s.a > 0 ? S.vagg() : null, t = W === null ? null : (W - s.a) / 1000, run = s.st === 'run' || (s.st === 'ready' && t !== null && t >= 0), vis = t === null ? s.c : t < 3 ? Math.max(0, t) : null; S.cache('bg', (c) => { c.fillStyle = '#e8604c'; c.fillRect(0, 0, 1600, 900); c.fillStyle = '#ee7261'; for (let i = 0; i < 12; i++) { c.beginPath(); c.moveTo(800, 330); c.arc(800, 330, 1300, i * 0.5236, i * 0.5236 + 0.26); c.fill(); } });
    box(c, 770, 62, 60, 50, 10, '#ffc233', INK, 7); circle(c, 800, 340, 235, CREAM, INK, 12); for (let i = 0; i < 12; i++) { c.save(); c.translate(800, 340); c.rotate(i * 0.5236); c.fillStyle = INK; c.fillRect(-4, -218, 8, i % 3 ? 18 : 34); c.restore(); }
    if (s.st === 'ready' && !run) { text(c, 'Stoppa på', 800, 252, 60); text(c, f(s.goal), 800, 365, 150, { fill: TOMATO }); } else if (run) { text(c, `Mål ${f(s.goal)}`, 800, 225, 62, { fill: TOMATO }); text(c, vis === null ? '?' : f(vis), 800, 360, vis === null ? 190 : 140); } else { text(c, 'Rätt tid', 800, 252, 60); text(c, f(s.goal), 800, 365, 150, { fill: '#2a9d5c' }); }
    const er = s.res.map((v) => (v === null ? 99 : Math.abs(v - s.goal))), best = Math.min(...er);
    row(c, S, 745, (i) => { const v = s.res[i]; if (s.st !== 'show') return v !== null ? { mood: 'happy', tag: '✓' } : {}; return v === null ? { mood: 'dizzy', tag: '–', v: 1e9 } : { v: er[i], mood: er[i] === best ? 'happy' : 'ok', tag: f(v, 2), col: er[i] === best ? '#ffe27a' : '#fff', up: er[i] === best ? 16 : 0 }; });
  },
};
