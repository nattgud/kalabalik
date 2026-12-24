import { stamp, INK, OPT, box, circle, text } from '../art.js';
import { row } from '../stage.js';
export const kopp = (q) => { q.beginPath(); q.moveTo(-78, -120); q.lineTo(78, -120); q.lineTo(112, 105); q.quadraticCurveTo(0, 138, -112, 105); q.closePath(); q.fillStyle = '#e2503c'; q.fill(); q.save(); q.clip(); q.fillStyle = '#fff1d6'; q.fillRect(-130, -35, 260, 34); q.fillRect(-130, 20, 260, 14); q.fillStyle = 'rgba(255,255,255,.28)'; q.fillRect(-72, -130, 26, 270); q.restore(); q.strokeStyle = INK; q.lineWidth = 9; q.lineJoin = 'round'; q.stroke(); box(q, -86, -136, 172, 30, 14, '#b93c2b', INK, 8); };
export default {
  bg: '#1f6b5c', ghost: 1, lerp: ['k'], far: 400,
  ev(e, S) { if (e.k === 'byt') S.sfx('swish'); if (e.k === 'go') S.sfx('go'); if (e.k === 'svar') S.sfx('pop'); if (e.k === 'facit') { S.sfx('good'); S.fx.ring(e.x, 480, '#ffe27a', 170, 0.6); } },
  draw(c, S) {
    const s = S.s; S.cache('bg', (c) => { c.fillStyle = '#1f6b5c'; c.fillRect(0, 0, 1600, 900); c.fillStyle = '#24796a'; for (let i = 0; i < 16; i += 2) c.fillRect(i * 100, 0, 100, 560); box(c, 40, 420, 1520, 180, 40, '#a9683a', INK, 8); box(c, 52, 420, 1496, 130, 34, '#c98a4b'); });
    const up = s.up / 100 * 150, o = [...s.k.keys()].sort((a, b) => s.k[a][1] - s.k[b][1]);
    for (const id of o) { const [x, y] = s.k[id]; stamp(c, 'koppskugga', x, 512 + y * 0.6, 280, 70, (q) => { q.fillStyle = 'rgba(29,34,51,.28)'; q.beginPath(); q.ellipse(0, 0, 128, 30, 0, 0, 7); q.fill(); }); if (id === s.b) { circle(c, x, 470 + y * 0.6, 42, '#ffd23e', INK, 8); circle(c, x - 13, 457 + y * 0.6, 10, '#fff'); } stamp(c, 'kopp', x, 390 + y * 0.6 - (id === s.b || s.st === 'visa' ? up : 0), 260, 300, kopp); }
    if (S.me < 0 && (s.st === 'gissa' || s.st === 'facit')) for (const [x] of s.k) { const k = Math.round((x - Math.min(...s.k.map((q) => q[0]))) / (s.k.length > 4 ? 280 : 330)); box(c, x - 38, 556, 76, 70, 20, OPT[k] || '#8a3ffc', INK, 6); text(c, String(k + 1), x, 593, 52, { fill: '#fff' }); }
    text(c, s.st === 'visa' ? 'Här är kulan!' : s.st === 'blanda' ? 'Följ den noga!' : s.st === 'vila' ? 'Vänta …' : s.st === 'gissa' ? (S.me >= 0 && s.a[S.me] === null ? 'Tryck på rätt kopp!' : 'Var är kulan?') : S.me >= 0 ? (s.a[S.me] === s.facit ? 'Rätt!' : s.a[S.me] === null ? 'För sent!' : 'Fel kopp!') : `Kopp ${s.facit + 1}!`, 800, 62, 80, { fill: '#fff', stroke: INK, sw: 14 }); text(c, `${s.r}/6`, 1500, 62, 54, { fill: '#ffe27a', stroke: INK, sw: 10 });
    row(c, S, 775, (i) => (s.st === 'facit' ? (s.a[i] === s.facit ? { mood: 'happy', tag: '✓' } : { mood: 'dizzy', tag: s.a[i] === null ? '–' : String(s.a[i] + 1), col: '#ffb4a8' }) : s.st === 'gissa' && s.a[i] !== null ? { mood: 'happy', tag: '✓' } : { tag: s.st === 'visa' && S.n <= 16 ? String(s.ok[i]) : '' }), { names: S.n <= 10 });
  },
};
