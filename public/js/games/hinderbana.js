import { INK, CREAM, box, poly, circle, star, char, label, text, TOMATO, MUSTARD } from '../art.js';
import { tags, me } from '../stage.js';
const R0 = 28;
export default {
  noOut: true, bg: '#7fd6cf', follow: true, lerp: ['p', 'o'],
  // Kameran följer våningen, inte hoppet: annars guppar hela banan varje gång man hoppar
  focus(S) {
    const m = S.s?.p?.[S.me]; if (!m) return null; const { floors } = S.init;
    if (m[3] !== 2 || S.golv === undefined) { let b = m[2] ? 1 : 0; for (let f = b; f < floors.length; f += 2) if (Math.abs(floors[f] - m[1]) < Math.abs(floors[b] - m[1])) b = f; S.golv = b; }
    return [m[0], floors[S.golv] - 60];
  },
  ev(e, S) {
    if (e.k === 'jump') S.sfx('jump');
    if (e.k === 'hit') { S.sfx('hit'); S.fx.burst(e.x, e.y, ['#fff', MUSTARD], 9, 240); }
    if (e.k === 'fall') S.sfx('fall');
    if (e.k === 'goal') { S.sfx('goal'); S.fx.burst(e.x, e.y, [TOMATO, MUSTARD, '#3d8bff', '#fff'], 26, 420, { k: 'conf', g: 500, l: 1.1 }); }
  },
  draw(c, S) {
    const { floors, x0, x1, obs } = S.init, s = S.s, R = R0 * S.big, high = floors[1] - floors[0] - 20;
    S.cache('bg', (c) => {
      c.fillStyle = '#7fd6cf'; c.fillRect(0, 0, S.W, S.H);
      floors.forEach((y, f) => {
        c.fillStyle = f % 2 ? '#8fdfd3' : '#a7e8d8'; c.fillRect(0, y - high, S.W, high);
        c.fillStyle = 'rgba(255,255,255,.5)'; for (let i = 0; i < 6 * S.u; i++) { const x = (i * 290 + f * 130) % (S.W - 40); c.beginPath(); c.ellipse(x, y - 135 + (i % 3) * 20, 46, 17, 0, 0, 7); c.ellipse(x + 30, y - 147 + (i % 3) * 20, 30, 17, 0, 0, 7); c.fill(); }
        // Golvet, med hål där groparna är
        const holes = obs.filter((o) => o.f === f && o.type === 'grop').map((o) => [o.x - o.w / 2, o.x + o.w / 2]).sort((a, b) => a[0] - b[0]);
        let x = f % 2 ? (f < 3 ? 60 : 0) : 0; const end = f % 2 === 0 && f < 3 ? S.W - 60 : S.W;
        for (const [a, b] of [...holes, [end, 0]]) { box(c, x - 4, y, a - x + 4, 22, 6, '#f6a94a', INK, 4); c.fillStyle = '#5fbf5a'; c.fillRect(x - 1, y - 1, a - x - 2, 7); x = b; }
        c.globalAlpha = 0.3; for (let i = 0; i < 4 * S.u - 0.5; i++) text(c, f % 2 ? '‹‹' : '››', 330 + i * 330, y - 60, 54, { fill: '#0c6f69' }); c.globalAlpha = 1;
      });
      for (const o of obs) {
        const y = floors[o.f];
        if (o.type === 'spik') for (const d of [-17, 0, 17]) poly(c, [[o.x + d - 11, y + 2], [o.x + d, y - 36 - (d ? 0 : 9)], [o.x + d + 11, y + 2]], '#e8ecf4', INK, 4);
        if (o.type === 'mur') { box(c, o.x - 21, y - 54, 42, 56, 5, '#c97b3d', INK, 4); c.strokeStyle = 'rgba(29,34,51,.45)'; c.lineWidth = 3; c.beginPath(); c.moveTo(o.x - 17, y - 50); c.lineTo(o.x + 17, y - 2); c.moveTo(o.x + 17, y - 50); c.lineTo(o.x - 17, y - 2); c.stroke(); }
        if (o.type === 'såg') { c.strokeStyle = INK; c.lineWidth = 5; c.beginPath(); c.moveTo(o.x, y - Math.min(high, 185) + 17); c.lineTo(o.x, y); c.stroke(); }
      }
      const g = floors[3], gx = x0; for (let i = 0; i < 6; i++) for (let j = 0; j < 2; j++) { c.fillStyle = (i + j) % 2 ? '#fff' : INK; c.fillRect(gx - 26 + j * 13, g - 150 + i * 13, 13, 13); } box(c, gx - 32, g - 154, 7, 155, 2, CREAM, INK, 3); label(c, 'MÅL', gx + 18, g - 168, 40 * S.u);
      label(c, 'START', x0 + 60, floors[0] - 150, 40 * S.u);
    });
    s.o.forEach(([x, y], i) => { const t = obs[i].type; if (t === 'boll') { circle(c, x, y, 24, TOMATO, INK, 4); c.save(); c.translate(x, y); c.rotate(x / 24); c.fillStyle = '#fff'; c.fillRect(-23, -5, 46, 10); c.restore(); } if (t === 'såg') { star(c, x, y, 34, '#dfe5ee', INK, 4, 10, 0.75, S.t * 6); circle(c, x, y, 7, INK); } });
    const list = [], deep = (i) => (S.n > 12 ? (i % 6) * 6 : S.n > 6 ? (i % 4) * 5 : 0);
    [...s.p.keys()].sort((a) => (a === S.me ? 1 : -1)).forEach((i) => { const [x, y, a, st, inv] = s.p[i], run = st === 0 ? Math.sin(S.t * 17 + i) : 0; if (st === 4) { char(c, S.seats[i], x + 34 + (i % 12) * 13, y - R, R, { mood: 'happy', px: S.px }); return; } char(c, S.seats[i], x, y - R + deep(i), R, { face: a ? -1 : 1, mood: st ? 'dizzy' : 'ok', rot: st ? S.t * 9 : run * 0.13, alpha: inv && Math.sin(S.t * 30) > 0.2 ? 0.45 : 1, px: S.px }); list.push([i, x, y - R * 3.3]); if (i === S.me) me(c, S, x, y - R * 4.3); });
    tags(c, S, list);
  },
};
