import { INK, canvas, circle, label, stamp, perf } from '../art.js';
import { crowd, tags } from '../stage.js';
const Z = 5, REACH = 330; // mörkret målas i en femtedels storlek och dras sedan ut: mjuka kanter, och billigt även för en gammal Chromecast
const wall = (m, x, y, k) => (x < 0 ? k === 1 && y >= 0 : y < 0 ? k === 2 : x >= m.cols || y >= m.rows || +m.w[y * m.cols + x] & k);
// Hur långt ljuset når från x,y åt hållet a innan det tar i en vägg
function ray(m, x, y, a, max) {
  const dx = Math.cos(a) * 16, dy = Math.sin(a) * 16; let cx = Math.floor((x - m.x0) / m.s), cy = Math.floor((y - m.y0) / m.s);
  for (let d = 16; d < max; d += 16) { x += dx; y += dy; const nx = Math.floor((x - m.x0) / m.s), ny = Math.floor((y - m.y0) / m.s); if (nx !== cx && wall(m, Math.min(nx, cx), cy, 1)) return d + 8; if (ny !== cy && wall(m, nx, Math.min(ny, cy), 2)) return d + 8; cx = nx; cy = ny; }
  return max;
}
const ghost = (c, x, y, w, hunt) => stamp(c, 'spok' + hunt, x, y + w, 150, 170, (q) => {
  q.globalAlpha = 0.5; q.beginPath(); q.moveTo(-46, 62); q.lineTo(-46, -8); q.arc(0, -8, 46, Math.PI, 0); q.lineTo(46, 62); for (let i = 0; i < 4; i++) q.quadraticCurveTo(46 - i * 23 - 11, i % 2 ? 76 : 40, 46 - (i + 1) * 23, 62); q.closePath(); q.fillStyle = hunt ? '#ffb3a6' : '#bcd0ff'; q.fill(); q.globalAlpha = 1;
  for (const s of [-18, 18]) { circle(q, s, -10, 14, '#fff', INK, 4); circle(q, s + 2, -7, 6, hunt ? '#e0231c' : INK); } if (hunt) { q.beginPath(); q.ellipse(0, 22, 13, 17, 0, 0, 7); q.fillStyle = INK; q.fill(); }
});
export default {
  ghost: 0.65, bg: '#060916', follow: true, near: [850, 640], lerp: ['p', 'q'], wide: (S) => !S.run || S.s?.W > 0, aim: (S) => (S.s.h ? [[...S.init.m.exit, '#3ddc84']] : []),
  ev(e, S) {
    if (e.k === 'maze') { S.init.m = e.m; S.v.dark = 0; } if (e.k === 'blixt') { S.v.bolt = 0.75; S.sfx('thunder'); }
    if (e.k === 'bu') { S.sfx('boo'); S.fx.text(e.x, e.y - 40, 'BU!', '#ff8a78', 80); S.fx.ring(e.x, e.y, '#ff8a78', 170, 0.6); if (e.i === S.me) try { navigator.vibrate?.([80, 40, 160]); } catch {} }
    if (e.k === 'ute') { S.sfx('good'); S.fx.burst(e.x, e.y, ['#3ddc84', '#fff', '#ffe27a'], 18, 300); S.fx.text(Math.max(170 * S.nk, Math.min(S.W - 170 * S.nk, e.x)), e.y - 50, S.seats[e.i].name + ' är ute!', '#8dffb5', 44); }
  },
  draw(c, S) {
    const m = S.init.m, P = S.s.p, [ex, ey] = m.exit, lit = !S.run || S.s.W > 0, r = (S.n <= 12 ? 33 : 29) * S.big, NX = Math.ceil(S.W / 100), NY = Math.ceil(S.H / 100);
    S.cache('golv' + m.r, (c) => {
      c.fillStyle = '#060916'; c.fillRect(0, 0, S.W, S.H); for (let y = 0; y < m.rows; y++) for (let x = 0; x < m.cols; x++) { c.fillStyle = (x + y) % 2 ? '#c9b48c' : '#bfa87d'; c.fillRect(m.x0 + x * m.s, m.y0 + y * m.s, m.s, m.s); }
      c.fillStyle = '#1f9d57'; c.fillRect(ex - 42, ey - 42, 84, 84); c.lineCap = 'round'; for (const [w, f, d] of [[m.t * 2 + 8, INK, 4], [m.t * 2, '#6c5b8f', 0], [m.t, '#8d79b5', -3]]) { c.strokeStyle = f; c.lineWidth = w; c.beginPath(); for (let y = -1; y < m.rows; y++) for (let x = -1; x < m.cols; x++) { const X = m.x0 + (x + 1) * m.s, Y = m.y0 + (y + 1) * m.s + d; if (wall(m, x, y, 1)) { c.moveTo(X, Y - m.s); c.lineTo(X, Y); } if (x >= 0 && wall(m, x, y, 2)) { c.moveTo(X - m.s, Y); c.lineTo(X, Y); } } c.stroke(); }
    });
    const sign = (g) => stamp(c, 'exit' + g, ex, ey, 100, 60, (q) => { q.beginPath(); q.roundRect(-42, -22, 84, 44, 9); q.fillStyle = g ? '#3ddc84' : '#1f9d57'; q.fill(); q.strokeStyle = '#fff'; q.lineWidth = 5; q.stroke(); label(q, 'UT', 0, 1, 34, '#fff', S.px); });
    sign(0); crowd(c, S, r, { names: false });
    // Mörkret
    const v = S.v; v.dark = lit ? 0 : Math.min(1, (v.dark || 0) + S.dt * 3.5); if (!lit && !v.was) S.sfx('off'); v.was = !lit; v.bolt = Math.max(0, (v.bolt || 0) - S.dt);
    const flash = v.bolt > 0.6 || (v.bolt > 0.1 && v.bolt < 0.45) ? 0.75 * Math.min(1, v.bolt * 4) : 0, dark = v.dark * (1 - flash) * 0.988;
    if (dark > 0.02) {
      v.odd = !v.odd; const paint = !perf.lite || v.odd || !v.cv, d = v.cv || (v.cv = canvas(NX * 100 / Z, NY * 100 / Z)), q = v.q || (v.q = d.getContext('2d')); if (paint) { q.setTransform(1, 0, 0, 1, 0, 0); q.globalCompositeOperation = 'copy'; q.fillStyle = '#060916'; q.fillRect(0, 0, d.width, d.height); q.globalCompositeOperation = 'destination-out'; q.scale(1 / Z, 1 / Z); } const N = S.n > 20 ? 9 : S.n > 12 || perf.lite ? 12 : 22, on = v.on || (v.on = new Uint8Array(NX * NY)); if (paint) on.fill(0);
      const hit = (x, y) => { const X = Math.floor(x / 100), Y = Math.floor(y / 100); if (X >= 0 && Y >= 0 && X < NX && Y < NY) on[Y * NX + X] = 1; };
      if (paint) P.forEach((p, i) => {
        if (p[3] === 1) return; const [x, y, a0] = p, R = p[5] ? 92 : i === S.me ? 74 : 52; let g = q.createRadialGradient(x, y, 0, x, y, R); g.addColorStop(0, `rgba(0,0,0,${p[5] ? 0.95 : 0.6})`); g.addColorStop(1, 'rgba(0,0,0,0)'); q.fillStyle = g; q.fillRect(x - R, y - R, R * 2, R * 2); for (const X of [-R, 0, R]) for (const Y of [-R, 0, R]) hit(x + X, y + Y); if (!p[5] || p[3] === 2) return;
        // Ljuskäglan vrids mjukt
        const o = v['a' + i] ?? a0, a1 = (v['a' + i] = o + ((((a0 - o) % 360) + 540) % 360 - 180) * Math.min(1, S.dt * 14)), a = a1 / 57.3; g = q.createRadialGradient(x, y, 10, x, y, REACH); g.addColorStop(0, 'rgba(0,0,0,.95)'); g.addColorStop(0.55, 'rgba(0,0,0,.8)'); g.addColorStop(1, 'rgba(0,0,0,0)'); q.fillStyle = g; q.beginPath(); q.moveTo(x, y); for (let k = 0; k <= N; k++) { const b = a + (k / N - 0.5) * 1.25, l = ray(m, x, y, b, REACH); q.lineTo(x + Math.cos(b) * l, y + Math.sin(b) * l); for (let e = 50; e < l + 45; e += 45) hit(x + Math.cos(b) * Math.min(e, l), y + Math.sin(b) * Math.min(e, l)); } q.closePath(); q.fill();
      });
      // Att dra ut hela bilden mjukt är dyrt utan grafikkort. Helt mörka rutor fylls därför direkt, bara rutor med ljus kopieras.
      const [cx, cy, z] = S.view, k = S.px, W = c.canvas.width, H = c.canvas.height, sx = (x) => Math.round(W / 2 + (x - cx) * k), sy = (y) => Math.round(H / 2 + (y - cy) * k); void z; c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = dark; c.fillStyle = '#060916'; c.imageSmoothingEnabled = !perf.lite || S.zoom;
      for (let y = 0; y < NY; y++) { const t = sy(y * 100), h = sy(y * 100 + 100) - t; if (t > H || t + h < 0) continue; for (let x = 0; x < NX;) { const l = on[y * NX + x], x0 = x; while (x < NX && on[y * NX + x] === l) x++; const a = sx(x0 * 100), w = sx(x * 100) - a; if (l) c.drawImage(d, x0 * 100 / Z, y * 100 / Z, (x - x0) * 100 / Z, 100 / Z, a, t, w, h); else c.fillRect(a, t, w, h); } }
      c.restore();
    }
    if (S.s.h && Math.sin(S.t * 7) > -0.4) sign(1);
    if (!lit) { S.s.q.forEach(([x, y, on], k) => ghost(c, x, y, Math.sin(S.t * 3 + k * 2) * 7, on >= 0 ? 1 : 0)); const u = P[S.me]; if (u && u[3] !== 1) { const d = Math.min(...S.s.q.map((g) => Math.hypot(g[0] - u[0], g[1] - u[1]))); if (d < 380 && S.t > (v.beat || 0)) { v.beat = S.t + 0.35 + d / 420; S.sfx('heart'); } } }
    tags(c, S, [...P.keys()].filter((i) => P[i][3] !== 1 && (P[i][5] || i === S.me)).map((i) => [i, P[i][0], P[i][1] + r * 1.55]));
  },
};
