import { INK, box, circle, poly, stamp, char, text, TOMATO, MUSTARD, PINK } from '../art.js';
import { tags, me } from '../stage.js';
const ly = (S, i) => S.H * 0.3 + (S.n > 1 ? i / (S.n - 1) : 0.5) * (S.H * 0.7 - 85);
export default {
  bg: '#1b1f45', follow: true, near: [820, 700], focus: (S) => [(S.s.p[S.me]?.[0] || 0) + 150, ly(S, S.me)],
  ev(e, S) {
    if (e.k === 'snart') S.v.gal = S.vid(['warn', 'boo'], e.a); if (e.k === 'gal') { if (!S.v.gal) S.sfx('boo'); S.v.gal = false; } if (e.k === 'sol') { S.sfx('bell'); S.v.fl = 0.4; } if (e.k === 'natt') S.sfx('swish');
    if (e.k === 'aska') { const y = ly(S, e.i); S.sfx('puff'); S.fx.burst(e.x, y, ['#8a8f9d', '#c9ccd6', '#ff9d3b'], 16, 260); S.fx.text(e.x, y - 60, 'PUFF!', '#ffd0a8', 40); }
    if (e.k === 'hem') { S.sfx('goal'); S.fx.burst(S.init.x1 + 60, ly(S, e.i), [MUSTARD, '#fff', PINK], 18, 340, { k: 'conf', g: 400, l: 1 }); }
  },
  draw(c, S) {
    const { x0, x1 } = S.init, s = S.s, W = s.a > 0 && s.s === 'n' ? S.vagg() : null, fara = s.s !== 'n' || (W !== null && W >= s.a), dag = s.s === 'd', r = (S.n <= 8 ? 46 : S.n <= 16 ? 38 : 33) * S.big, v = S.v; v.fl = Math.max(0, (v.fl || 0) - S.dt); v.gt = fara ? (v.gt || 0) + S.dt : 0;
    S.cache(dag ? 'dag' : fara ? 'gry' : 'natt', (c) => {
      const [him, mark, gr] = dag ? ['#ffd98a', '#8ab85a', '#7aa84c'] : fara ? ['#c4566b', '#4d5a4e', '#445045'] : ['#1b1f45', '#27385a', '#22314f']; c.fillStyle = him; c.fillRect(0, 0, S.W, S.H); const h = S.H * 0.22; if (!dag) for (let i = 0; i < 60; i++) circle(c, (i * 397) % S.W, (i * 71) % (h - 20), 2 + i % 3, fara ? '#ffd0c8' : '#fff6cf');
      c.fillStyle = dag ? '#d99d5c' : '#12152f'; for (let i = 0; i * 190 < S.W; i++) { const y = h - 40 - (i * 53) % 70; c.fillRect(i * 190 + 20, y, 120, h - y + 6); poly(c, [[i * 190 + 6, y], [i * 190 + 80, y - 54], [i * 190 + 154, y]], c.fillStyle); }
      c.fillStyle = mark; c.fillRect(0, h, S.W, S.H - h); for (let i = 0; i < 60 * S.u * S.u; i++) { const x = (i * 397) % S.W, y = h + 20 + (i * 211) % (S.H - h - 40); if (i % 5) poly(c, [[x, y], [x + 6, y - 14], [x + 12, y]], gr); else { box(c, x - 16, y - 34, 32, 40, 14, dag ? '#b9bcc4' : '#4b5273', dag ? '#8a8f9d' : '#2c3355', 4); } }
      box(c, x1 - 12, h - 26, S.W - x1 + 40, S.H - h + 60, 20, dag ? '#8f7a8f' : '#3a2b4d', INK, 8); text(c, 'HEM', x1 + (S.W - x1) / 2, h + 18, 50, { fill: '#ffe27a', stroke: INK, sw: 10, max: S.W - x1 - 30 });
    });
    const list = []; for (const [i, [x, , , st, tk]] of s.p.entries()) {
      const y = ly(S, i), gar = !tk && !st ? 1 : 0; if (i === S.me) box(c, x0 - 60, y - r * 0.95, x1 - x0 + 60, r * 2.05, r, 'rgba(255,255,255,.2)');
      if (S.zoom && (Math.abs(x - S.view[0]) > 900 || Math.abs(y - S.view[1]) > S.vh2 + 90)) continue;
      stamp(c, 'kista' + r, x1 + 40, y + r * 0.35, r * 2.8, r * 1.7, (q) => { poly(q, [[-r * 1.2, -r * 0.35], [-r * 0.7, -r * 0.62], [r * 1.2, -r * 0.4], [r * 1.2, r * 0.4], [-r * 0.7, r * 0.62], [-r * 1.2, r * 0.35]], '#6b3f2a', INK, 5); });
      if (st === 2) { stamp(c, 'aska' + r, x, y + r * 0.55, r * 2.4, r * 1.3, (q) => { poly(q, [[-r, r * 0.4], [-r * 0.5, -r * 0.2], [0, -r * 0.5], [r * 0.5, -r * 0.15], [r, r * 0.4]], '#8a8f9d', INK, 5); circle(q, -r * 0.2, 0, r * 0.1, INK); circle(q, r * 0.2, 0, r * 0.1, INK); }); list.push([i, x - r * 2.1 - S.seats[i].name.length * 6, y + 4]); continue; }
      const f = S.t * 11 + i; char(c, S.seats[i], x, y - gar * Math.abs(Math.sin(f)) * r * 0.16, r, { mood: st === 4 ? 'happy' : tk ? 'ok' : 'ok', rot: gar * Math.sin(f) * 0.1, px: S.px });
      // Kappan: hängande på ryggen när man smyger, som ett tält framför när man är gömd
      if (tk && st !== 4) stamp(c, 'kappa' + r, x, y - r * 0.05, r * 2.9, r * 2.9, (q) => { poly(q, [[-r * 1.2, r * 1.1], [-r * 0.75, -r * 0.5], [-r * 0.95, -r * 1.1], [0, -r * 0.75], [r * 0.95, -r * 1.1], [r * 0.75, -r * 0.5], [r * 1.2, r * 1.1], [r * 0.6, r * 0.85], [0, r * 1.15], [-r * 0.6, r * 0.85]], '#241833', INK, 5); for (const k of [-1, 1]) circle(q, k * r * 0.26, -r * 0.2, r * 0.13, '#ffe27a'); }); else if (st !== 4) stamp(c, 'krage' + r, x - r * 0.75, y + r * 0.3, r * 1.6, r * 2, (q) => poly(q, [[r * 0.4, -r * 0.8], [-r * 0.65, r * 0.6], [-r * 0.1, r * 0.5], [r * 0.2, r * 0.8], [r * 0.5, r * 0.3]], '#7a1f3d', INK, 5));
      list.push([i, x - r * 2.1 - S.seats[i].name.length * 6, y + 4]); if (i === S.me) me(c, S, x, y - r * 2);
    }
    tags(c, S, list);
    S.top(760, (c) => { // solen kryper upp bakom skylten, så att man ser hur bråttom det är
      const k = dag ? 1 : fara ? Math.min(1, v.gt / (s.g / 100)) : 0; if (fara) { circle(c, 800, 210 - k * 95, 92, '#ffc233', INK, 7); if (dag) for (let i = 0; i < 10; i++) { const a = i * 0.63 + S.t * 0.5; poly(c, [[800 + Math.cos(a) * 112, 115 + Math.sin(a) * 112], [800 + Math.cos(a + 0.14) * 112, 115 + Math.sin(a + 0.14) * 112], [800 + Math.cos(a + 0.07) * 150, 115 + Math.sin(a + 0.07) * 150]], '#ffc233'); } } else circle(c, 1110, 70, 44, '#fff6cf', INK, 6);
      const l = dag ? 'd' : fara ? 'g' : 'n'; stamp(c, 'vskylt' + l, 800, 76, 780, 140, (c) => { box(c, -370, -58, 740, 116, 52, l === 'n' ? '#35246b' : TOMATO, INK, 8); text(c, l === 'n' ? 'SMYG!' : l === 'g' ? 'KUCKELIKU!' : 'SOL! GÖM DIG!', 0, 4, 76, { fill: '#fff', stroke: INK, sw: 13, max: 680 }); });
    });
    if (v.fl) { c.globalAlpha = v.fl; c.fillStyle = '#fff3c4'; c.fillRect(0, 0, S.W, S.H); c.globalAlpha = 1; }
  },
};
