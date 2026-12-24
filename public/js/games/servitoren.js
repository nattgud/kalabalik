import { stamp, INK, box, circle, char, label, COLORS, MUSTARD, TOMATO } from '../art.js';
import { tags } from '../stage.js';
// Det som ska hållas kvar, ett nytt per omgång: tårta, gelé, kaffe och spaghetti. z = halva bredden
const SAK = [
  (q, z) => { box(q, -z, -z * 0.35, z * 2, z * 1.05, z * 0.2, '#f7b2c4', INK, 4); box(q, -z * 0.68, -z, z * 1.36, z * 0.8, z * 0.18, '#fff1d6', INK, 4); circle(q, 0, -z * 1.12, z * 0.24, TOMATO, INK, 4); q.fillStyle = '#fff'; for (const x of [-0.6, -0.2, 0.2, 0.6]) { q.beginPath(); q.arc(x * z, -z * 0.28, z * 0.19, 0, 7); q.fill(); } },
  (q, z) => { q.beginPath(); q.moveTo(-z * 0.95, z * 0.7); q.quadraticCurveTo(-z * 0.9, -z, 0, -z); q.quadraticCurveTo(z * 0.9, -z, z * 0.95, z * 0.7); q.closePath(); q.fillStyle = '#5fd07a'; q.fill(); q.strokeStyle = INK; q.lineWidth = 4; q.stroke(); for (const x of [-0.3, 0.3]) { circle(q, x * z, -z * 0.15, z * 0.2, '#fff', INK, 3); circle(q, x * z, -z * 0.1, z * 0.08, INK); } },
  (q, z) => { q.beginPath(); q.arc(z * 0.8, 0, z * 0.38, 0, 7); q.strokeStyle = INK; q.lineWidth = 13; q.stroke(); q.strokeStyle = '#fff'; q.lineWidth = 6; q.stroke(); box(q, -z * 0.8, -z * 0.7, z * 1.6, z * 1.4, z * 0.3, '#fff', INK, 4); q.beginPath(); q.ellipse(0, -z * 0.62, z * 0.68, z * 0.26, 0, 0, 7); q.fillStyle = '#6b3f22'; q.fill(); q.strokeStyle = INK; q.lineWidth = 3; q.stroke(); },
  (q, z) => { q.beginPath(); q.ellipse(0, z * 0.25, z, z * 0.55, 0, 0, 7); q.fillStyle = '#fff'; q.fill(); q.strokeStyle = INK; q.lineWidth = 4; q.stroke(); q.strokeStyle = '#f0c04a'; q.lineWidth = z * 0.15; for (let i = 0; i < 5; i++) { q.beginPath(); q.arc((i - 2) * z * 0.24, -z * 0.02, z * 0.32, 0, 7); q.stroke(); } circle(q, -z * 0.2, -z * 0.42, z * 0.26, '#9c4a2c', INK, 3); circle(q, z * 0.28, -z * 0.34, z * 0.24, '#9c4a2c', INK, 3); },
];
export default {
  bg: '#1f6f78', ghost: 0.75, follow: true, far: 400, quick: 14, tight: 2.4, near: (S) => [S.init.rad * 5.2, S.init.rad * 4.1], focus: (S) => [S.init.c[S.me][0], S.init.c[S.me][1] - S.init.rad * 0.42],
  ev(e, S) {
    if (e.k === 'akta') { S.v.arm = e.a / 57.3; S.v.armT = 1; S.sfx('warn'); }
    if (e.k === 'knuff') { S.v.hit = 0.35; S.v.hitA = e.a / 57.3; S.sfx('bump'); if (S.me >= 0) try { navigator.vibrate?.(50); } catch {} }
    if (e.k === 'tappad') { S.sfx('fall'); S.sfx('splash'); S.fx.burst(e.x, e.y, ['#f7b2c4', '#fff1d6', TOMATO], 16, 320); if (S.n <= 12 || e.i === S.me) S.fx.text(e.x, e.y - 40, 'KRASCH!', '#ffe27a', 46 * S.nk); }
  },
  draw(c, S) {
    const { c: C, rad } = S.init, P = S.s.p, v = S.v, z = rad * 0.27, k = S.s.k, [fx, fy] = S.s.f, fa = Math.atan2(fy, fx), fl = Math.hypot(fx, fy) / 100; v.hit = Math.max(0, (v.hit || 0) - S.dt); v.armT = Math.max(0, (v.armT || 0) - S.dt);
    S.cache('golv', (c) => { for (let x = 0; x < 16; x++) for (let y = 0; y < 9; y++) { c.fillStyle = (x + y) % 2 ? '#23808a' : '#1f6f78'; c.fillRect(x * 100, y * 100, 100, 100); } });
    const sx = v.hit ? Math.cos(v.hitA) * v.hit * rad * 0.5 : 0, sy = v.hit ? Math.sin(v.hitA) * v.hit * rad * 0.5 : 0;
    P.forEach(([, , , st, tx, ty], i) => {
      const [x, y] = C[i], out = st === 1, X = x + sx, Y = y + sy, col = COLORS[S.seats[i].c]; char(c, S.seats[i], X, Y - rad * 1.02, rad * 0.44, { mood: out ? 'dead' : 'ok', alpha: out ? 0.45 : 1, px: S.px });
      if (out) return;
      // Brickan lutar: kanten syns på den sida som är uppe
      stamp(c, `under${col}|${rad}`, X - tx / 100 * rad * 0.13, Y - ty / 100 * rad * 0.13 + rad * 0.05, rad * 2.2, rad * 2.2, (q) => circle(q, 0, 0, rad, '#7b8194', INK, 5));
      stamp(c, `bricka${col}|${rad}`, X, Y, rad * 2.2, rad * 2.2, (q) => { circle(q, 0, 0, rad, col, INK, 5); circle(q, 0, 0, rad * 0.86, '#dfe4ef', INK, 3); circle(q, 0, 0, rad * 0.5, null, '#c3cad9', 4); circle(q, 0, 0, rad * 0.14, '#c3cad9'); });
    });
    tags(c, S, [...P.keys()].map((i) => [i, C[i][0], C[i][1] + rad * 1.02]));
    P.forEach(([x, y, , st], i) => {
      if (st === 1) return; const [cx, cy] = C[i], d = Math.hypot(x - cx, y - cy) / rad, X = x + sx, Y = y + sy; if (d > 0.62) circle(c, cx + sx, cy + sy, rad * 0.93, null, Math.sin(S.t * 22) > 0 ? '#ff3b2f' : '#fff', rad * 0.09);
      stamp(c, `sak${k}|${z}`, X, Y - z * 0.25, z * 3.2, z * 3.2, (q) => { q.fillStyle = 'rgba(29,34,51,.25)'; q.beginPath(); q.ellipse(0, z * 0.72, z * 1.05, z * 0.35, 0, 0, 7); q.fill(); SAK[k](q, z); });
      // Boxhandsken syns en sekund i förväg på den sida den slår ifrån. Den drar sig bakåt, och slår sedan tvärs in på brickan
      if (v.armT || v.hit) { const a = v.armT ? v.arm : v.hitA, q = v.armT ? 1.12 + (1 - v.armT) * 0.22 + Math.sin(S.t * 40) * 0.02 : 1.3 - Math.sin(Math.min(1, (0.35 - v.hit) / 0.3) * 3.14) * 0.75, w = rad * 0.3, r = Math.round(a * 3.8197) / 3.8197, ut = q * rad + w * 0.9; stamp(c, `handske${w}|${r.toFixed(2)}`, cx - Math.cos(a) * ut, cy - Math.sin(a) * ut, w * 5.7, w * 5.7, (q) => { q.rotate(r); if (Math.cos(r) < 0) q.scale(1, -1); q.translate(w * 0.9, 0); q.strokeStyle = INK; q.lineCap = q.lineJoin = 'round'; for (const [l, k] of [[w * 0.42, INK], [w * 0.2, '#c3cad9']]) { q.strokeStyle = k; q.lineWidth = l; q.beginPath(); for (let i = 0; i < 6; i++) q.lineTo(-w * 1.2 - i * w * 0.36, i % 2 ? -w * 0.38 : w * 0.38); q.stroke(); } box(q, -w * 1.2, -w * 0.62, w * 0.6, w * 1.24, w * 0.16, '#fff', INK, 5); box(q, -w * 0.72, -w * 0.95, w * 1.75, w * 1.9, w * 0.8, TOMATO, INK, 5); box(q, -w * 0.45, -w * 1.12, w * 0.95, w * 0.62, w * 0.3, TOMATO, INK, 5); }); }
    });
    // Vinden: vita strimmor, lika för alla och därför ett enda drag
    if (fl > 0.2) { const q = (S.t * 1.6) % 1, X = Math.cos(fa) * rad, Y = Math.sin(fa) * rad, a = q * 1.4 - 1, b = a + Math.min(0.7, 0.2 + fl * 0.25); c.globalAlpha = 0.75 * Math.sin(q * 3.14); c.strokeStyle = '#fff'; c.lineCap = 'round'; c.lineWidth = rad * 0.06; c.beginPath(); P.forEach((p, i) => { if (p[3] !== 1) for (const w of [-0.62, 0.62]) { c.moveTo(C[i][0] + a * X - w * Y, C[i][1] + a * Y + w * X); c.lineTo(C[i][0] + b * X - w * Y, C[i][1] + b * Y + w * X); } }); c.stroke(); c.globalAlpha = 1; }
    const left = P.filter((p) => p[3] !== 1).length; S.top(420, (c) => { box(c, 590, 6, 420, 66, 30, v.armT ? TOMATO : '#fff1d6', INK, 6); label(c, v.armT ? (S.me >= 0 ? 'Luta mot handsken!' : 'Handsken slår!') : `${left} kvar`, 800, 41, 44, '#fff', S.px); });
  },
};
