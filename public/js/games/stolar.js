import { stamp, INK, box, text, MUSTARD, TOMATO, TEAL, SKY, PINK } from '../art.js';
import { crowd } from '../stage.js';
import { rad } from './sumo.js';
import { floor } from './bomb.js';
const KUL = [TOMATO, MUSTARD, TEAL, SKY, PINK];
const free = (S) => S.s.ch.filter((q) => q[2] < 0);
export default {
  bg: '#6a4c93', follow: true, far: 260,
  // Pil till den närmaste lediga stolen när den är utanför bilden
  aim: (S) => { const m = S.s.p[S.me], a = free(S); if (!m || S.s.st !== 1 || !a.length || S.s.ch.some((q) => q[2] === S.me)) return []; const d = (q) => Math.hypot(q[0] - m[0], q[1] - m[1]), q = a.reduce((p, o) => (d(o) < d(p) ? o : p)); return [[q[0], q[1], MUSTARD]]; },
  ev(e, S) { if (e.k === 'tyst') S.sfx('warn'); if (e.k === 'stolar') { S.sfx('pop'); S.v.pop = 0.25; } if (e.k === 'spring') S.sfx('go'); if (e.k === 'sitt') { S.sfx('lock'); S.fx.ring(e.x, e.y, '#fff', 90, 0.35); } if (e.k === 'ute') { S.sfx('fall'); S.fx.burst(e.x, e.y, ['#fff', TOMATO], 14, 280); } if (e.k === 'bump') { S.sfx('bump'); S.fx.burst(e.x, e.y, ['#fff', MUSTARD], 5, 180); } if (e.k === 'dash') S.sfx('dash'); },
  draw(c, S) {
    const st = S.s.st, r = rad(S), dans = st === 0; S.hush(!dans && S.run);
    if (dans) S.cache('dans', (c) => { c.fillStyle = '#5b3f86'; c.fillRect(0, 0, S.W, S.H); for (let x = 0; x < S.W / 100; x++) for (let y = 0; y < S.H / 100; y++) if ((x + y) % 2) { c.globalAlpha = 0.3; c.fillStyle = KUL[(x * 3 + y * 2) % 5]; c.fillRect(x * 100, y * 100, 100, 100); } c.globalAlpha = 1; c.beginPath(); c.roundRect(26 * S.u, 80 * S.u, 1548 * S.u, 804 * S.u, 26); c.strokeStyle = INK; c.lineWidth = 12; c.stroke(); c.strokeStyle = MUSTARD; c.lineWidth = 5; c.stroke(); }); else floor(S, '#f3e2c0', '#ecd6ab', '#6a4c93');
    // Noter som guppar i takt medan musiken spelar
    if (dans) for (let i = 0; i < 10; i++) { const x = (i * 377 + 130) % S.W, y = 200 * S.u + (i * 233) % (S.H - 300 * S.u) + Math.sin(S.t * 7 + i) * 16; stamp(c, 'not' + (i % 5), x, y, 60, 84, (q) => { q.lineCap = 'round'; for (const [w, f] of [[15, INK], [7, KUL[i % 5]]]) { q.strokeStyle = f; q.lineWidth = w; q.beginPath(); q.moveTo(6, 22); q.lineTo(6, -28); q.quadraticCurveTo(20, -24, 20, -8); q.stroke(); } q.beginPath(); q.ellipse(-4, 24, 13, 9, -0.3, 0, 7); q.fillStyle = KUL[i % 5]; q.fill(); q.strokeStyle = INK; q.lineWidth = 4; q.stroke(); }); }
    S.v.pop = Math.max(0, (S.v.pop || 0) - S.dt); const k = Math.round((1 - S.v.pop / 0.25) * 4) / 4, z = r * 1.12;
    for (const [x, y, i] of S.s.ch) { if (!k) continue; const f = i < 0 ? '#ffc233' : '#c98a4b'; stamp(c, `stol${f}|${z}|${k}`, x, y, z * 3.4, z * 3.8, (q) => { q.scale(k, k); q.fillStyle = 'rgba(29,34,51,.25)'; q.beginPath(); q.ellipse(0, z * 1.2, z * 1.15, z * 0.35, 0, 0, 7); q.fill(); for (const s of [-1, 1]) { box(q, s * z * 0.8 - z * 0.13, -z * 1.5, z * 0.26, z * 2.7, 4, '#8a5230', INK, 4); } box(q, -z * 0.95, -z * 1.5, z * 1.9, z * 0.62, 10, f, INK, 5); box(q, -z * 1.05, z * 0.05, z * 2.1, z * 0.68, 12, f, INK, 5); }); }
    crowd(c, S, r);
    // Vem har ingen stol? Efter omgången
    const left = S.s.ch.length - free(S).length; S.top(520, (c) => { const sit = st === 1; box(c, 540, 8, 520, 78, 30, dans ? '#ffe27a' : sit ? TOMATO : '#fff1d6', INK, 6); text(c, dans ? 'Spring runt!' : sit ? (S.s.w ? 'STOPP!' : 'SÄTT DIG!') : `${left} klarade sig`, 800, 48, 50, { fill: sit ? '#fff' : INK, max: 480 }); });
   
  },
};
