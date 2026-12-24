import { stamp, INK, box, circle, poly, char, label, COLORS, MUSTARD, TOMATO, perf } from '../art.js';
import { tags } from '../stage.js';
const bird = (q, z) => { q.beginPath(); q.ellipse(0, 0, z, z * 0.72, 0, 0, 7); q.fillStyle = '#fff'; q.fill(); q.strokeStyle = INK; q.lineWidth = 4; q.stroke(); circle(q, z * 0.62, -z * 0.62, z * 0.5, '#fff', INK, 4); circle(q, z * 0.74, -z * 0.7, z * 0.11, INK); poly(q, [[z * 1.05, -z * 0.7], [z * 1.6, -z * 0.5], [z * 1.02, -z * 0.35]], '#ff8a3d', INK, 3); poly(q, [[-z * 0.7, -z * 0.2], [z * 0.25, -z * 0.15], [-z * 0.3, z * 0.4]], '#c3cad9', INK, 3); };
export default {
  bg: '#7ec8e8', ghost: 0.75, follow: true, far: 400, quick: 12, tight: 1.7, near: (S) => [S.init.r * 8.6, S.init.r * 10], focus: (S) => { const p = S.s.p[S.me]; return [p[0], p[1] - S.init.r * 1.6]; },
  ev(e, S) {
    const { r } = S.init; if (e.k === 'akta') { S.v.arm = e; S.v.armT = 0.8; S.sfx('warn'); } if (e.k === 'vind') { S.v.hit = 0.6; S.v.hitS = e.s; S.sfx('swish'); if (S.me >= 0) try { navigator.vibrate?.(50); } catch {} } if (e.k === 'landar') { S.sfx('pop'); if (S.me >= 0) try { navigator.vibrate?.(30); } catch {} }
    if (e.k === 'ramlar') { S.sfx('fall'); if (S.n <= 12 || e.i === S.me) S.fx.text(e.x, e.y - r * 2.6, 'Hoppsan!', '#ffe27a', 44 * S.nk); if (e.i === S.me) try { navigator.vibrate?.([60, 40, 60]); } catch {} }
    if (e.k === 'goal') { S.sfx('goal'); S.fx.burst(e.x, e.y - r, [MUSTARD, '#fff', TOMATO], 20, 340, { k: 'conf', g: 400, l: 1 }); }
  },
  draw(c, S) {
    const { c: C, r, cw } = S.init, P = S.s.p, v = S.v, half = Math.min(cw * 0.46, r * 1.95); v.hit = Math.max(0, (v.hit || 0) - S.dt); v.armT = Math.max(0, (v.armT || 0) - S.dt);
    S.cache('dal', (c) => {
      c.fillStyle = '#7ec8e8'; c.fillRect(0, 0, S.W, S.H); c.fillStyle = '#9ad8f0'; for (let i = 0; i < 26; i++) { const x = (i * 613) % S.W, y = (i * 389) % S.H, q = 50 + (i * 37) % 60; for (const [a, b, k] of [[-0.8, 0.1, 0.6], [0, -0.1, 0.85], [0.8, 0.1, 0.6]]) { c.beginPath(); c.arc(x + a * q, y + b * q, q * k, 0, 7); c.fill(); } }
      const seen = new Set(); for (const [x, a, b] of C) { // avsatserna: start nere, mål uppe
        if (!seen.has(a)) { seen.add(a); const xs = C.filter((q) => q[1] === a).map((q) => q[0]), x0 = Math.min(...xs) - cw / 2, w = Math.max(...xs) - Math.min(...xs) + cw; box(c, x0, a + r * 0.12, w, r * 1.25, 12, '#a9714b', INK, 6); box(c, x0, b - r * 0.5, w, r * 0.62, 10, '#fff', INK, 6); const z = r * 0.28; c.fillStyle = INK; for (let i = 0; i * z < w - 8; i++) c.fillRect(x0 + 4 + i * z, b - r * 0.47 + (i % 2) * z, Math.min(z, w - 8 - i * z), z); }
      } for (const [x, a, b] of C) { c.lineCap = 'round'; c.strokeStyle = INK; c.lineWidth = 15; c.beginPath(); c.moveTo(x, a + r * 0.2); c.lineTo(x, b + r * 0.1); c.stroke(); c.strokeStyle = '#ffe9b8'; c.lineWidth = 7; c.stroke(); }
    });
    // Vinden: streck åt det håll den blåser
    const f = S.s.f / 100 + (v.hit ? v.hitS * 2 : 0), n = Math.abs(f); if (n > 0.15) { c.save(); c.strokeStyle = '#fff'; c.lineCap = 'round'; c.lineWidth = 7 * S.u; c.globalAlpha = perf.lite ? 1 : Math.min(0.8, 0.25 + n * 0.3); c.beginPath(); for (let i = 0; i < (perf.lite ? 6 : 12); i++) { const L = (90 + n * 110) * S.u, sp = (0.25 + (i % 4) * 0.05) * (v.hit ? 2 : 1), q = ((S.t * sp + i * 0.37) % 1) * (S.W + L * 2) - L, x = f > 0 ? q : S.W - q, y = S.H * ((i * 0.618) % 1) * 0.9 + S.H * 0.08; c.moveTo(x, y); c.lineTo(x - Math.sign(f) * L, y); } c.stroke(); c.restore(); }
    const list = [], order = [...P.keys()].sort((a, b) => (a === S.me) - (b === S.me)); let lead = -1; P.forEach((p, i) => { if (p[5] > 0 && (lead < 0 || p[5] > P[lead][5])) lead = i; });
    for (const i of order) {
      const [x, y, deg, st, l] = P[i], col = COLORS[S.seats[i].c], s = deg < 0 ? -1 : 1; list.push([i, x, y + r * 0.75]);
      if (st === 2) { char(c, S.seats[i], x + s * r * 0.75, y + r * 0.1 + Math.sin(S.t * 7) * r * 0.08, r, { mood: 'dizzy', rot: s * (perf.lite ? 0.79 : 1.9), px: S.px }); continue; } // hänger i linan och klättrar upp
      const a = deg / 57.3 + (st === 4 ? 0 : Math.sin(S.t * 9 + i) * 0.025), bx = x + Math.sin(a) * r, by = y - Math.cos(a) * r - (st === 4 ? Math.abs(Math.sin(S.t * 8)) * r * 0.3 : 0), bad = Math.abs(deg) > 24;
      if (i === S.me) circle(c, x, y, r * 0.4, null, '#fff', 6); char(c, S.seats[i], bx, by, r, { mood: st === 4 ? 'happy' : bad ? 'dizzy' : 'ok', rot: a, px: S.px }); if (st === 4) continue;
      // Stången visar hur spelaren lutar mobilen
      const g = i === S.me || S.me < 0 ? 1 : 0.75; c.save(); c.globalAlpha = g; c.translate(bx, by + r * 0.5); const v0 = a * 0.7 + l / 100 * 0.42, vr = Math.round(v0 * 8) / 8, red = bad && Math.sin(S.t * 22) > 0, z = half * 2 + r * 0.5; if (!perf.lite) c.rotate(v0); stamp(c, `stång${col}|${r}|${red}|${perf.lite ? vr : ''}`, 0, 0, perf.lite ? z * Math.max(0.3, Math.cos(vr)) + r * 0.5 : z, perf.lite ? z * Math.abs(Math.sin(vr)) + r * 0.6 : r * 0.5, (q) => { if (perf.lite) q.rotate(vr); q.lineCap = 'round'; q.strokeStyle = INK; q.lineWidth = r * 0.27; q.beginPath(); q.moveTo(-half, 0); q.lineTo(half, 0); q.stroke(); q.strokeStyle = red ? '#ff3b2f' : '#fff1d6'; q.lineWidth = r * 0.13; q.stroke(); for (const k of [-1, 1]) circle(q, k * half, 0, r * 0.17, col, INK, 4); });
      if (S.s.b) { const h = S.s.b * half * 0.86; if (perf.lite) c.translate(Math.cos(vr) * h + Math.sin(vr) * r * 0.42, Math.sin(vr) * h - Math.cos(vr) * r * 0.42); else c.translate(h, -r * 0.42); if (S.s.b > 0) c.scale(-1, 1); stamp(c, 'mås' + r, 0, 0, r * 1.7, r * 1.4, (q) => bird(q, r * 0.42)); } c.restore();
      if (v.armT) { const q = v.arm.s; c.save(); c.translate(x - q * r * 1.75, y - r * 2.5); if (v.arm.f) { c.translate(q * r * 3.5, Math.sin(S.t * 14) * r * 0.12); if (q > 0) c.scale(-1, 1); stamp(c, 'mås' + r, 0, 0, r * 1.7, r * 1.4, (k) => bird(k, r * 0.42)); } else { c.scale(q, 1); c.translate(Math.sin(S.t * 26) * r * 0.1, 0); stamp(c, 'pil' + r, 0, 0, r * 1.6, r * 1.3, (k) => { const w = r * 0.4; poly(k, [[-w * 1.5, -w * 0.45], [0, -w * 0.45], [0, -w], [w * 1.4, 0], [0, w], [0, w * 0.45], [-w * 1.5, w * 0.45]], MUSTARD, INK, 5); }); } c.restore(); }
    }
    tags(c, S, list);
    const t = v.armT ? (v.arm.f ? 'FÅGEL!' : 'VINDSTÖT!') : lead < 0 ? 'Håll balansen!' : `Först: ${S.seats[lead].name}`; S.top(560, (c) => { box(c, 520, 6, 560, 68, 30, v.armT ? TOMATO : '#fff1d6', INK, 6); label(c, t, 800, 42, 42, '#fff', S.px); });
  },
};
