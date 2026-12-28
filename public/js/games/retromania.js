import { stamp, COLORS, label, shade, drawn, perf } from '../art.js';
// Vektorgrafik som på en arkadskärm från 1979: svart, ljusa streck som glöder, och bokstäver av raka linjer
const VIT = '#dff1ff', buzz = (v) => { try { navigator.vibrate?.(v); } catch {} };
const F = { A: '06 02 20 42 46|04 44', B: '06 00 30 41 42 33 03|33 44 45 36 06', C: '40 00 06 46', D: '00 20 42 44 26 06 00', E: '40 00 06 46|03 33', F: '40 00 06|03 33', G: '42 40 00 06 46 44 24', H: '00 06|40 46|03 43', I: '00 40|20 26|06 46', J: '40 46 26 04', K: '00 06|40 03 46', L: '00 06 46', M: '06 00 22 40 46', N: '06 00 46 40', O: '00 40 46 06 00', P: '06 00 40 43 03', Q: '00 40 44 26 06 00|24 46', R: '06 00 40 43 03|13 46', S: '40 00 03 43 46 06', T: '00 40|20 26', U: '00 06 46 40', V: '00 26 40', W: '00 06 24 46 40', X: '00 46|40 06', Y: '00 22 40|22 26', Z: '00 40 06 46', Å: '06 04 22 44 46|05 45|10 30 21 10', Ä: '06 04 22 44 46|05 45|10 11|30 31', Ö: '02 42 46 06 02|10 11|30 31', 0: '00 40 46 06 00|40 06', 1: '11 20 26|06 46', 2: '00 40 43 03 06 46', 3: '00 40 46 06|03 43', 4: '00 03 43|40 46', 5: '40 00 03 43 46 06', 6: '40 00 06 46 43 03', 7: '00 40 46', 8: '00 40 46 06 00|03 43', 9: '43 03 00 40 46', '-': '03 43', '+': '03 43|21 25', '.': '25 26', '!': '20 24|25 26', '%': '06 40|00 01|45 46', ':': '21 22|24 25', '_': '06 46' };
const rena = (s) => [...s.toUpperCase()].map((q) => (F[q] || q === ' ' ? q : q.normalize ? q.normalize('NFD')[0] : q)).filter((q) => F[q] || q === ' ').join('').trim();
// Text med mitten i x. h är höjden
const skriv = (c, s, x, y, h, col, w = h * 0.13) => { const k = h / 6, W = s.length * 5.6 * k - 1.6 * k; c.beginPath(); [...s].forEach((q, i) => { if (F[q]) for (const d of F[q].split('|')) d.split(' ').forEach((p, j) => { const X = x - W / 2 + (i * 5.6 + +p[0]) * k, Y = y - h / 2 + p[1] * k; if (j) c.lineTo(X, Y); else c.moveTo(X, Y); }); }); glod(c, col, w); };
// Ett streck med sken omkring. Svaga skärmar slipper skenet
function glod(c, col, w) { c.lineJoin = c.lineCap = 'round'; c.strokeStyle = col; if (!perf.lite) { const a = c.globalAlpha; c.globalAlpha = a * 0.22; c.lineWidth = w * 3.6; c.stroke(); c.globalAlpha = a; } c.lineWidth = w; c.stroke(); }
const FORM = Array.from({ length: 8 }, (_, f) => Array.from({ length: 11 }, (_, j) => { const u = Math.sin((f + 1) * 91.7 + j * 47.3) * 43758.5, k = u - Math.floor(u), a = j / 11 * 6.2832; return [Math.cos(a) * (0.72 + k * 0.4), Math.sin(a) * (0.72 + k * 0.4)]; }));
const farg = (c) => { const h = COLORS[c], [r, g, b] = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)); return r * 0.3 + g * 0.6 + b * 0.11 < 105 ? shade(h, 0.42) : h; };
const skepp = (c, r) => { c.beginPath(); c.moveTo(0, -r); c.lineTo(r * 0.72, r * 0.82); c.lineTo(0, r * 0.46); c.lineTo(-r * 0.72, r * 0.82); c.closePath(); };
const bred = () => window.innerWidth > window.innerHeight * 1.1;
export default {
  bg: '#04060c', ghost: 0.7, follow: true, quick: 12, tight: 1.1, upp: true, lerp: ['p', 'a', 's'], near: () => (bred() ? [1150, 1330] : [600, 920]), focus: (S) => { const p = S.s.p[S.me]; return [p[0], S.H / 2]; },
  styr(S, x) { S.v.sikt = x * S.init.vrid; }, // det egna skeppet vrids direkt, utan att vänta på servern
  press(S) { // det egna skottet syns direkt
    const p = S.s?.p?.[S.me], v = S.v; if (!p || p[3] === 1 || p[3] === 2) return; v.egna ||= []; if (v.egna.length >= S.init.skott || S.t - (v.sen ?? -9) < 0.12) return; const a = (v.sikt ?? p[2]) / 57.2958; v.sen = S.t; v.egna.push([p[0] + Math.sin(a) * S.init.r, p[1] - Math.cos(a) * S.init.r, a]); S.sfx('pew');
  },
  ev(e, S) {
    const v = S.v, bit = (x, y, n, col, f, l) => { v.bit ||= []; for (let i = 0; i < (perf.lite ? n / 2 : n); i++) { const a = Math.random() * 6.28, q = f * (0.3 + Math.random()); v.bit.push([x, y, Math.cos(a) * q, Math.sin(a) * q, Math.random() * 3, (Math.random() - 0.5) * 9, l * (0.5 + Math.random()), S.t, col]); } if (v.bit.length > 160) v.bit.splice(0, v.bit.length - 160); };
    if (e.k === 'pew' && e.i !== S.me) S.sfx('pew');
    if (e.k === 'sten') {
      (v.borta ||= {})[e.id] = S.t; bit(e.x, e.y, 6 + e.s * 3, VIT, 120 + e.s * 50, 10 + e.s * 5); S.sfx(['smula', 'sten', 'bumling'][e.s]);
      if (e.i === S.me && v.egna?.length) { let b = 0, d = 1e9; v.egna.forEach((s, i) => { const q = Math.hypot(s[0] - e.x, s[1] - e.y); if (q < d) { d = q; b = i; } }); v.egna.splice(b, 1); }
    }
    if (e.k === 'smäll') { bit(e.x, e.y, e.liv ? 14 : 34, farg(S.seats[e.i].c), e.liv ? 230 : 380, 24); S.sfx('bumling'); S.sfx('off'); if (e.i === S.me) buzz(e.liv ? [90, 50, 90] : [300]); }
  },
  draw(c, S) {
    const { r, sten, fart } = S.init, { p: P, a: A, s: K } = S.s, v = S.v, T = S.t; v.borta ||= {}; for (const id in v.borta) if (T - v.borta[id] > 1) delete v.borta[id];
    S.cache('rymd', (c) => { // stjärnor och bildrörets linjer
      c.fillStyle = '#04060c'; c.fillRect(0, 0, S.W, S.H); for (let i = 0; i < 90; i++) { c.fillStyle = i % 4 ? 'rgba(160,200,255,.4)' : 'rgba(255,255,255,.75)'; const z = i % 7 ? 3 : 5; c.fillRect((i * 613.7) % S.W, (i * 367.3) % (S.H - 90), z, z); } c.fillStyle = 'rgba(120,170,255,.045)'; for (let y = 0; y < S.H; y += 8) c.fillRect(0, y, S.W, 4);
    });
    // Alla stenar i samma penndrag: det går fort även på en gammal Chromecast
    c.beginPath(); for (const id in A) { const o = A[id]; if (!o || v.borta[id] !== undefined) continue; const [x, y, k, f] = o, w = T * (f % 2 ? 0.5 : -0.4) * (1.6 - k * 0.4) + f, C = Math.cos(w) * sten[k], D = Math.sin(w) * sten[k]; FORM[f % 8].forEach(([a, b], j) => { const X = x + a * C - b * D, Y = y + a * D + b * C; if (j) c.lineTo(X, Y); else c.moveTo(X, Y); }); c.closePath(); } c.fillStyle = '#0b1220'; c.fill(); glod(c, VIT, 4.5);
    // Skott: de egna räknas på den här skärmen
    const streck = (x, y, a, col) => { c.beginPath(); c.moveTo(x, y); c.lineTo(x - Math.sin(a) * 30, y + Math.cos(a) * 30); glod(c, col, 7); }; const egen = S.me >= 0 && v.egna;
    for (const id in K) { const s = K[id]; if (s && !(egen && s[3] === S.me)) streck(s[0], s[1], s[2] / 57.2958, farg(S.seats[s[3]].c)); }
    if (egen) { const f = fart * S.dt; v.egna = v.egna.filter((s) => { s[0] += Math.sin(s[2]) * f; s[1] -= Math.cos(s[2]) * f; return s[1] > -30 && s[0] > -30 && s[0] < S.W + 30; }); for (const s of v.egna) streck(s[0], s[1], s[2], farg(S.seats[S.me].c)); }
    const z = S.zoom ? 34 : S.n > 16 ? 21 : S.n > 10 ? 24 : 30, full = S.init.liv, lz = Math.min(z, r * 0.72);
    P.forEach(([x, y, vi, st, liv], i) => {
      const col = farg(S.seats[i].c), min = i === S.me, a = (min ? v.sikt ?? vi : vi) / 57.2958; drawn.at.set(S.seats[i], [x, y, r]); const ljus = min || S.me < 0 || !S.zoom ? 1 : 0.65; c.globalAlpha = st === 1 ? 0.4 : ljus;
      if (st !== 1 && st !== 2 && !(st === 4 && Math.sin(T * 26) > 0.2)) { c.save(); c.translate(x, y); c.rotate(a); if (min) { c.beginPath(); for (let k = 0; k < 5; k++) { c.moveTo(0, -r * 1.5 - k * 34); c.lineTo(0, -r * 1.5 - k * 34 - 12); } c.globalAlpha = 0.45; c.lineWidth = 4; c.strokeStyle = col; c.stroke(); c.globalAlpha = 1; } skepp(c, r); c.globalAlpha = ljus * 0.32; c.fillStyle = col; c.fill(); c.globalAlpha = ljus; glod(c, col, min ? 7 : 5.5); c.restore(); }
      const namn = (v.namn ||= {})[i] ??= rena(S.seats[i].name).slice(0, S.n > 10 ? 6 : 8); if (st === 1) stamp(c, `ute|${z}|${col}`, x, y + r + z * 0.75, 3 * z + 24, z * 2, (q) => skriv(q, 'UTE', 0, 0, z, col)); else stamp(c, `liv${liv}|${lz}|${col}`, x, y + r + z * 0.75, full * lz * 1.1 + 24, z * 2, (q) => { for (let k = 0; k < full; k++) { q.save(); q.translate((k - (full - 1) / 2) * lz * 1.1, 0); q.globalAlpha = k < liv ? 1 : 0.28; skepp(q, lz * 0.55); if (k < liv) { q.fillStyle = col; q.fill(); } q.lineWidth = 3; q.strokeStyle = col; q.stroke(); q.restore(); } }); /* liven: ett litet skepp för varje */ if (namn.length > 1 && !(S.n > 16 && y < S.init.y - 50)) stamp(c, `na${namn}|${z}|${col}`, x, y + r + z * 1.95, namn.length * z * 0.7 + 24, z * 1.6, (q) => skriv(q, namn, 0, 0, z * 0.66, col)); else if (namn.length < 2) label(c, S.seats[i].name.slice(0, 8), x, y + r + z * 1.95, z, col, S.px); c.globalAlpha = 1;
    });
    if (v.bit) { v.bit = v.bit.filter((b) => T - b[7] < 0.8 && T >= b[7]); for (const [x, y, vx, vy, a, w, l, t0, col] of v.bit) { const t = T - t0, X = x + vx * t, Y = y + vy * t, q = a + w * t, C = Math.cos(q) * l, D = Math.sin(q) * l; c.globalAlpha = 1 - t / 0.8; c.beginPath(); c.moveTo(X - C, Y - D); c.lineTo(X + C, Y + D); c.lineCap = 'round'; c.strokeStyle = col; c.lineWidth = 4; c.stroke(); } c.globalAlpha = 1; }
  },
};
