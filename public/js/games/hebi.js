import { stamp, INK, box, circle, poly, char, label, fade, shade, drawn, COLORS, MUSTARD, TOMATO, perf } from '../art.js';
import { tags, down, upright } from '../stage.js';
const buzz = (v) => { try { navigator.vibrate?.(v); } catch {} };
const LED = 13; // delar i kroppen
// Vägens båda kanter
const vagen = (c, v, w) => { c.beginPath(); for (let i = 0; i < v.length; i++) { const [x, y, a] = v[i]; c.lineTo(x - Math.sin(a) * w[i], y + Math.cos(a) * w[i]); } for (let i = v.length - 1; i >= 0; i--) { const [x, y, a] = v[i]; c.lineTo(x + Math.sin(a) * w[i], y - Math.cos(a) * w[i]); } c.closePath(); };
const bredd = (S, s) => S.init.w[Math.max(0, Math.min(S.init.w.length - 1, Math.round(s / S.init.steg)))];
// Var något ligger s längs vägen och o från mitten
const pa = (S, s, o) => { const { v, steg } = S.init, q = Math.max(0, Math.min(v.length - 1, Math.round(s / steg))), [x, y, a] = v[q]; return [x - Math.sin(a) * o, y + Math.cos(a) * o, a]; };
export default {
  bg: '#79c267', ghost: 0.7, follow: true, chase: 2.8, far: 400, tight: 1.8, near: [350, 500],
  styr(S, x) { S.v.lut = x; }, // den egna lutningen syns direkt, utan att vänta på servern
  sling(S) { S.v.nu = S.t; S.sfx('swish'); },
  ev(e, S) {
    if (e.k === 'gras') { S.fx.burst(e.x, e.y, ['#4fb05c', '#3c9a53', '#d9f2a0'], 9, 200); if (e.i === S.me) { S.sfx('bump'); buzz([40, 30, 40]); } }
    if (e.k === 'krock' && (S.n <= 12 || e.i === S.me || e.j === S.me)) { S.sfx('bump'); S.fx.burst(e.x, e.y, ['#fff', MUSTARD], 7, 210); if (e.i === S.me || e.j === S.me) { buzz([50, 30, 50]); S.fx.text(e.x, e.y - 50, 'Knuff!', '#ffe27a', 34 * S.nk); } }
    if (e.k === 'goal') { S.sfx('goal'); S.fx.burst(e.x, e.y, [MUSTARD, '#fff', TOMATO], 20, 340, { k: 'conf', g: 0, l: 1 }); }
  },
  draw(c, S) {
    const { v, w: B, o: O, L, s0 } = S.init, P = S.s.p, V = S.v, G = S.zoom ? 1 : 2.1 * S.W / 2700, r = 25 * G;
    S.cache('vag', (c) => {
      c.fillStyle = '#79c267'; c.fillRect(0, 0, S.W, S.H); c.fillStyle = '#6bb55a'; for (let i = 0; i < 150; i++) { c.beginPath(); c.ellipse((i * 631) % S.W, (i * 377) % S.H, 34, 14, 0, 0, 7); c.fill(); }
      for (const [ox, oy] of O) {
        c.save(); c.translate(ox, oy); c.lineCap = 'round'; c.lineJoin = 'round'; 
        vagen(c, v, B); for (const [w, f] of [[66, '#5aa84a'], [12, INK]]) { c.strokeStyle = f; c.lineWidth = w; c.stroke(); } c.fillStyle = '#f0d9a0'; c.fill();
        c.strokeStyle = '#dfc27f'; c.lineWidth = 6; for (const q of [-0.72, -0.36, 0, 0.36, 0.72]) { c.beginPath(); for (let i = 1; i < v.length - 1; i++) { const [x, y, a] = v[i]; c.lineTo(x - Math.sin(a) * q * B[i], y + Math.cos(a) * q * B[i]); } c.stroke(); } // krattad sand
        for (let s = s0 + 100; s < L - 40; s += 110) { const [x, y, a] = pa(S, s, 0); c.save(); c.translate(x, y); c.rotate(a); poly(c, [[-20, -32], [0, -32], [25, 0], [0, 32], [-20, 32], [5, 0]], 'rgba(255,255,255,.6)'); c.restore(); }
        for (const [s, m] of [[s0 + 34, 0], [L, 1]]) { const [x, y, a] = pa(S, s, 0); c.save(); c.translate(x, y); c.rotate(a); const half = bredd(S, s), z = half / 5; for (let i = 0; i < 10; i++) for (const q of m ? [0, 1] : [0]) { c.fillStyle = (i + q) % 2 ? '#fff' : m ? INK : TOMATO; c.fillRect(q * z, -half + i * z, m ? z : 12, z); } c.restore(); }
        for (let i = 0; i < 28; i++) { const s = 60 + i * (L - 40) / 28, w = i % 2 ? 1 : -1, [x, y] = pa(S, s, w * (bredd(S, s) + 62)); if (i % 3) { circle(c, x, y, 21, i % 5 ? '#3c9a53' : '#4fb05c', INK, 4); circle(c, x - 6, y - 7, 6, 'rgba(255,255,255,.25)'); } else { circle(c, x, y, 17, '#a9b0bd', INK, 4); circle(c, x + 15, y + 9, 10, '#c5cad3', INK, 4); } }
        c.restore();
      }
    });
    // Torii: en röd port står över målet
    const port = () => { for (const [ox, oy] of O) { const [x, y, a] = pa(S, L + 70, 0); c.save(); c.translate(ox + x, oy + y); c.rotate(a); const half = bredd(S, L + 70), h = half + 34; box(c, 26, -h + 20, 16, h * 2 - 40, 4, '#c93a2e', INK, 5); box(c, -8, -h - 14, 26, h * 2 + 28, 6, TOMATO, INK, 5); for (const s of [-1, 1]) circle(c, 18, s * (half + 14), 15, '#c93a2e', INK, 5); c.restore(); } };
    V.spar ||= []; let lead = -1; P.forEach((p, i) => { if (p[7] > 0 && (lead < 0 || p[7] > P[lead][7])) lead = i; });
    const list = [], order = [...P.keys()].sort((a, b) => (a === S.me) - (b === S.me)), seg = r * 0.52;
    for (const i of order) {
      const [x, y, deg, st, n, sd, fart] = P[i], min = i === S.me, col = COLORS[S.seats[i].c], w = deg / 57.2958; let T = V.spar[i];
      if (!T || Math.hypot(T.x - x, T.y - y) > 300) { T = V.spar[i] = { x, y, t: S.t, f: i, v: 0, h: [] }; for (let k = 40; k > 0; k--) T.h.push([x - Math.cos(w) * k * 8, y - Math.sin(w) * k * 8]); } // står raklång på startlinjen
      const dt = Math.max(0, Math.min(0.1, S.t - T.t)); T.t = S.t; T.x = x; T.y = y; const e = T.h[T.h.length - 1]; if (Math.hypot(e[0] - x, e[1] - y) > 8) { T.h.push([x, y]); if (T.h.length > 90) T.h.splice(0, 40); }
      T.v += ((st === 4 ? 0 : Math.min(1.4, fart / 100)) - T.v) * Math.min(1, dt * 5); T.f += dt * (1 + T.v * 7);
      // Kroppen följer samma väg som huvudet, och slingrar sig mer ju fortare det går
      const K = [[x, y]]; let px = x, py = y, k = T.h.length - 1, kvar = seg; while (K.length < LED && k >= 0) { const [qx, qy] = T.h[k], d = Math.hypot(qx - px, qy - py); if (d < kvar) { kvar -= d; px = qx; py = qy; k--; continue; } px += (qx - px) * kvar / d; py += (qy - py) * kvar / d; kvar = seg; K.push([px, py]); }
      const B = K.map(([a, b], j) => { const [q, z] = K[Math.min(K.length - 1, j + 1)], [g, h] = K[Math.max(0, j - 1)], d = Math.hypot(g - q, h - z) || 1, m = Math.sin(T.f - j * 0.75) * r * 0.62 * Math.min(1, j / 4) * (0.25 + Math.min(1, T.v) * 0.75); return [a - (h - z) / d * m, b + (g - q) / d * m]; });
      c.globalAlpha = fade(S.seats[i]); c.lineCap = 'round'; c.lineJoin = 'round'; const drag = (a, b, f, l) => { c.beginPath(); c.moveTo(B[a][0], B[a][1]); for (let j = a + 1; j < b - 1; j++) c.quadraticCurveTo(B[j][0], B[j][1], (B[j][0] + B[j + 1][0]) / 2, (B[j][1] + B[j + 1][1]) / 2); c.lineTo(B[b - 1][0], B[b - 1][1]); c.strokeStyle = f; c.lineWidth = l; c.stroke(); }, m = B.length;
      drag(0, m, INK, r * 0.62 + 10 * G); drag(0, m - 3, INK, r * 1.1 + 10 * G); drag(0, m, col, r * 0.62); drag(0, m - 3, col, r * 1.1); // smalare svans
      const mork = shade(col, -0.28); for (let j = 3; j < m - 1; j += 2) circle(c, B[j][0], B[j][1], r * (j > m - 4 ? 0.16 : 0.3), mork);
      // Huvudet: tungan pekar dit ormen är på väg, och det egna huvudet vrids direkt när man lutar
      let u = w; if (min && st !== 4) { V.vr = (V.vr || 0) + ((V.lut || 0) * 0.45 - (V.vr || 0)) * (1 - Math.exp(-S.dt * 10)); u += V.vr; } const t = 1.25 + Math.max(0, Math.sin(S.t * 9 + i)) * 0.45; c.save(); c.translate(x, y); c.rotate(u); c.beginPath(); c.moveTo(r * 0.7, 0); c.lineTo(r * t, 0); c.moveTo(r * (t + 0.35), -r * 0.24); c.lineTo(r * t, 0); c.lineTo(r * (t + 0.35), r * 0.24); c.strokeStyle = INK; c.lineWidth = r * 0.32; c.stroke(); c.strokeStyle = TOMATO; c.lineWidth = r * 0.15; c.stroke(); c.restore();
      if (min && S.zoom && V.nu !== undefined && S.t - V.nu < 0.35) { const q = (S.t - V.nu) / 0.35; c.globalAlpha = 1 - q; circle(c, x, y, r * (1.2 + q), null, '#fff', 6); }
      c.globalAlpha = 1; const hopp = st === 4 ? Math.abs(Math.sin(S.t * 8)) * r * 0.3 : 0; upright(c, S, x, y, (c) => char(c, S.seats[i], 0, -hopp, r, { mood: st === 4 ? 'happy' : st === 2 ? 'dizzy' : 'ok', rot: S.zoom ? (u + S.rot + Math.PI / 2) * 0.6 : 0, px: S.px })); drawn.at.set(S.seats[i], [x, y, r]);
      const [ox, oy] = down(S, r * 1.75); if (!min || !S.zoom) list.push([i, x + ox, y + oy]);
    }
    port(); tags(c, S, S.n <= 12 || S.t < 8 ? list : list.filter(([i]) => i === S.me || i === lead));
    if (!S.zoom) S.top(620, (c) => { box(c, 490, 6, 620, 68, 30, '#fff1d6', INK, 6); label(c, lead < 0 ? 'Vagga för fart. Luta mer för att svänga!' : `Först: ${S.seats[lead].name}`, 800, 42, lead < 0 ? 28 : 42, '#fff', S.px); });
  },
};
