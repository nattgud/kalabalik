import { perf, stamp, INK, circle, box, char, MUSTARD, TOMATO } from '../art.js';
import { tags, me } from '../stage.js';
const moln = (q, w, k) => {
  if (k === 2) { // trampolin: en röd duk i hela bredden, precis i den höjd där man landar
    q.lineCap = 'round'; for (const [lw, col] of [[18, INK], [8, '#8d99b5']]) { q.strokeStyle = col; q.lineWidth = lw; for (const d of [-1, 1]) { q.beginPath(); q.moveTo(d * (w / 2 - 14), 14); q.lineTo(d * (w / 2 - 34), 46); q.moveTo(d * (w / 2 - 54), 14); q.lineTo(d * (w / 2 - 34), 46); q.stroke(); } }
    box(q, -w / 2, 0, w, 24, 10, TOMATO, INK, 6); q.strokeStyle = MUSTARD; q.lineWidth = 6; for (const x of [-34, 0, 34]) { q.beginPath(); q.moveTo(x - 9, 17); q.lineTo(x, 8); q.lineTo(x + 9, 17); q.stroke(); } return;
  }
  const f = k === 1 ? '#b9b4c9' : '#fff', d = k === 1 ? '#8d86a3' : '#cfe3f5', n = Math.max(3, Math.round(w / 48)); for (const [g, col] of [[6, INK], [0, f]]) { q.fillStyle = col; for (let i = 0; i < n; i++) { q.beginPath(); q.arc(-w / 2 + 24 + i * (w - 48) / (n - 1), 14, 21 + g, 0, 7); q.fill(); } q.beginPath(); q.roundRect(-w / 2 - g, -g, w + g * 2, 26 + g * 2, 13 + g); q.fill(); } q.fillStyle = d; q.fillRect(-w / 2 + 16, 20, w - 32, 7);
  if (k === 1) { q.strokeStyle = INK; q.lineWidth = 4; for (const x of [-w * 0.25, 0, w * 0.25]) { q.beginPath(); q.moveTo(x - 14, 0); q.lineTo(x - 3, 12); q.lineTo(x - 9, 20); q.lineTo(x + 5, 32); q.stroke(); } }
};
export default {
  bg: '#8fd3ff', follow: true, near: [980, 860], quick: 22, focus: (S) => { const m = S.s?.p?.[S.me]; if (!m) return null; const [x, y, , , , vx] = m; return [x + (vx || 0) * 0.12, y]; }, // kameran tittar lite framåt dit man är på väg
  lerp: ['p', 'g'], far: 240,
  ev(e, S) { if (e.k === 'studs' && e.i === S.me) S.sfx('jump'); if (e.k === 'boing') { S.sfx('bump'); S.fx.ring(e.x, e.y, MUSTARD, 80, 0.3); if (e.i === S.me) S.fx.text(e.x, e.y - 110, 'Två nivåer!', '#fff', 46); } if (e.k === 'sprack') { S.sfx('puff'); S.fx.burst(e.x, e.y + 14, ['#b9b4c9', '#fff'], 10, 200, { g: 500 }); } if (e.k === 'lava') { S.sfx('splash'); S.fx.burst(e.x, e.y, [TOMATO, MUSTARD, '#ff8a1f'], 26, 460, { g: 700, r: 13 }); } },
  draw(c, S) {
    S.cache('bg', (c) => { const g = c.createLinearGradient(0, 0, 0, 900); g.addColorStop(0, '#6db9f5'); g.addColorStop(0.7, '#ffd9b0'); g.addColorStop(1, '#ff9c6b'); c.fillStyle = g; c.fillRect(0, 0, 1600, 900); circle(c, 1330, 190, 85, '#fff3c4'); c.fillStyle = 'rgba(255,255,255,.25)'; for (let i = 0; i < 9; i++) { c.beginPath(); c.ellipse((i * 277) % 1600, 120 + (i * 151) % 560, 110, 22, 0, 0, 7); c.fill(); } });
    for (const id in S.s.g) { const [x, y, w, k] = S.s.g[id]; if (y > 895) continue; const T = S.init.topp, z = Math.min(1, (y - T + 90) / 90); if (z < 1) { if (z > 0.1) { c.save(); c.globalAlpha = 0.5; c.translate(x, y); c.scale(z, z); stamp(c, `skymoln${w}|0`, 0, 0, w + 24, 100, (q) => moln(q, w, 0)); c.restore(); } continue; } // molnet är inte färdigt än
      if (w > 1000) box(c, x - w / 2, y, w, 38, 14, '#6fbf5a', INK, 6); else stamp(c, `skymoln${w}|${k}`, x, y, w + 24, 100, (q) => moln(q, w, k)); }
    const list = [], r = S.n > 16 ? 30 : S.n > 8 ? 34 : 38; // samma som på servern
    [...S.s.p.keys()].sort((a, b) => (a === S.me) - (b === S.me)).forEach((i) => { const [x, y, , st, vy, vx] = S.s.p[i]; if (st === 1) return; char(c, S.seats[i], x, y, r, { face: vx < -20 ? -1 : 1, mood: vy < -300 ? 'happy' : 'ok', rot: perf.lite ? 0 : vx / 2400, sq: vy < -600 ? 1.08 : 1, px: S.px }); list.push([i, x, y + r * 1.6]); if (i === S.me) me(c, S, x, y - r * 2.4); });
    // Lavan: en färdig bild som vaggar i sidled
    const dx = Math.round(Math.sin(S.t * 1.3) * 40); for (let k = -1; k < 5; k++) stamp(c, 'lava', k * 400 + 200 + dx, 895, 404, 130, (q) => { q.beginPath(); q.moveTo(-202, 65); for (let x = -202; x <= 202; x += 8) q.lineTo(x, -44 + Math.sin(x / 400 * Math.PI * 8) * 9); q.lineTo(202, 65); q.closePath(); q.fillStyle = '#ff5a1f'; q.fill(); q.strokeStyle = INK; q.lineWidth = 6; q.beginPath(); for (let x = -202; x <= 202; x += 8) q.lineTo(x, -44 + Math.sin(x / 400 * Math.PI * 8) * 9); q.stroke(); for (const [x, y, w] of [[-130, 0, 14], [-30, 20, 9], [70, -4, 17], [150, 24, 10]]) circle(q, x, y, w, MUSTARD); });
    tags(c, S, list);
  },
};
