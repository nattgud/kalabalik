import { INK, box, circle, poly, text, TOMATO } from '../art.js';
import { row } from '../stage.js';
// NU! tänds på den gemensamma klockan, inte när beskedet råkar komma fram
const nu = (S) => { const s = S.s; if (s?.st !== 'wait' || !(s.a > 0)) return s?.st === 'go'; const w = S.vagg(); return w !== null && w >= s.a; };
export default {
  ghost: 1, bg: (S) => (nu(S) ? '#2fb56a' : '#e9a15b'),
  ev(e, S) { if (e.k === 'snart') S.v.hord = S.vid(['go'], e.a); if (e.k === 'now') { if (!S.v.hord) S.sfx('go'); S.v.hord = false; } if (e.k === 'fake') { S.sfx('warn'); S.v.pop = 0.6; } if (e.k === 'false') S.sfx('bad'); if (e.k === 'hit') S.sfx('pop'); },
  draw(c, S) {
    const s = S.s, go = nu(S); if (go && !S.v.go) S.v.pop = 1; S.v.go = go; if (!go) S.cache('bg', (c) => { c.fillStyle = '#f3b873'; c.fillRect(0, 0, 1600, 900); circle(c, 1230, 230, 100, '#ffe2a6'); c.fillStyle = '#e08f4f'; c.beginPath(); c.moveTo(0, 620); for (const [x, y] of [[0, 430], [190, 430], [220, 520], [420, 520], [470, 360], [650, 360], [690, 560], [1040, 560], [1090, 440], [1330, 440], [1370, 540], [1600, 540], [1600, 620]]) c.lineTo(x, y); c.fill(); c.fillStyle = '#cf7a3e'; c.fillRect(0, 610, 1600, 300); for (const x of [120, 1470]) { box(c, x - 20, 400, 40, 240, 20, '#3f9b62', INK, 6); box(c, x - 74, 470, 34, 90, 17, '#3f9b62', INK, 6); box(c, x + 40, 440, 34, 90, 17, '#3f9b62', INK, 6); c.fillStyle = '#3f9b62'; c.fillRect(x - 60, 532, 50, 24); c.fillRect(x + 10, 502, 50, 24); } });
    S.v.pop = Math.max(0, (S.v.pop || 0) - S.dt * 5); const z = 1 + S.v.pop * 0.35; c.save(); c.translate(800, 330); c.scale(z, z); if (go) text(c, 'NU!', 0, 0, 330, { fill: '#fff', stroke: INK, sw: 44 }); else { box(c, -400, -135, 800, 250, 26, '#a9714b', INK, 10); box(c, -376, -112, 752, 204, 16, '#c48a5e'); text(c, s.st === 'show' ? 'Snabbast' : s.w || '. . .', 0, -4, 118, { fill: s.w ? '#fff' : '#fff1d6', stroke: INK, sw: 18, max: 700 }); } c.restore();
    text(c, s.duel ? 'Lika! Först att trycka vinner' : `${s.r} av 5`, 800, 118, 60, { fill: '#fff', stroke: INK, sw: 9 });
    const ok = s.res.filter((v) => v > 0), best = Math.min(...ok);
    row(c, S, 740, (i) => { const v = s.res[i]; return v === null ? {} : v < 0 ? { mood: 'dizzy', tag: 'Miss', col: '#ffb4a8' } : { mood: 'happy', v: s.st === 'show' ? v : undefined, tag: s.st === 'show' || go ? `${v}` : '', col: v === best ? '#ffe27a' : '#fff', up: v === best && s.st === 'show' ? 18 : 0 }; });
    void poly; void TOMATO;
  },
};
