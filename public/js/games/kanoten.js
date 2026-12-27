import { stamp, INK, box, circle, poly, char, label, COLORS, MUSTARD, TOMATO, perf } from '../art.js';
import { tags } from '../stage.js';
const buzz = (v) => { try { navigator.vibrate?.(v); } catch {} };
export default {
  bg: '#3f9a5a', ghost: 0.8, follow: true, far: 400, quick: 10, tight: 1.7, near: (S) => [S.init.r * 7.4, S.init.r * 10], focus: (S) => { const p = S.s.p[S.me]; return [S.init.c[S.me][0], p[1] - S.init.r * 1.8]; },
  styr(S, x) { S.v.lut = x; }, // den egna lutningen syns direkt, utan att vänta på servern
  paddel(S, s) { S.v.mitt = [S.t, s]; S.sfx('swish'); }, // det egna taget syns direkt
  ev(e, S) {
    const { r } = S.init; 
    if (e.k === 'bonk') { if (S.n <= 12 || e.i === S.me) { S.sfx('bump'); S.fx.burst(e.x, e.y, ['#fff', '#bfe9ff', '#8a5230'], 10, 240); S.fx.text(e.x, e.y - r * 2, 'Bonk!', '#ffe27a', 44 * S.nk); } if (e.i === S.me) buzz([60, 40, 60]); }
    if (e.k === 'goal') { S.sfx('goal'); S.fx.burst(e.x, e.y - r, [MUSTARD, '#fff', TOMATO], 20, 340, { k: 'conf', g: 400, l: 1 }); }
  },
  draw(c, S) {
    const { c: C, r, cw, w } = S.init, P = S.s.p, v = S.v, half = cw * 0.44;
    S.cache('fors', (c) => {
      c.fillStyle = '#3f9a5a'; c.fillRect(0, 0, S.W, S.H); c.fillStyle = '#37894f'; for (let i = 0; i < 60; i++) { c.beginPath(); c.ellipse((i * 613) % S.W, (i * 389) % S.H, 26, 12, 0, 0, 7); c.fill(); }
      for (const [x, a, b] of C) {
        box(c, x - half, b - r * 1.9, half * 2, a - b + r * 3.6, r * 0.5, '#46b4e6', INK, 5); c.save(); c.beginPath(); c.roundRect(x - half + 3, b - r * 1.9 + 3, half * 2 - 6, a - b + r * 3.6 - 6, r * 0.45); c.clip(); c.fillStyle = '#d9b77a'; for (const s of [-1, 1]) c.fillRect(s < 0 ? x - half : x + half - r * 0.24, b - r * 2, r * 0.24, a - b + r * 4);
        const z = r * 0.3; for (let i = 0; i * z < half * 2; i++) for (const q of [0, 1]) { c.fillStyle = (i + q) % 2 ? '#fff' : INK; c.fillRect(x - half + i * z, b - r * 1.1 + q * z, z, z); } c.restore();
        for (const [d, s] of w) { const y = a + (b - a) * d, e = x + s * r * 0.55, u = x + s * (half + r * 0.12), h = r * 0.62; box(c, Math.min(e, u), y - h / 2, Math.abs(u - e), h, h / 2, '#8a5230', INK, 5); circle(c, e + s * h * 0.5, y, h * 0.3, '#d9a066', INK, 3); c.strokeStyle = '#6b3d20'; c.lineWidth = 4; c.beginPath(); c.moveTo(e + s * h * 1.1, y - h * 0.12); c.lineTo(u - s * h * 0.4, y - h * 0.12); c.stroke(); }
      }
    });
    // Vattnet rinner förbi. Med många i bild räcker det med strecken i den egna forsen
    c.strokeStyle = '#a5defa'; c.lineWidth = 5; c.lineCap = 'round'; c.beginPath(); C.forEach(([x, a, b], i) => { if (S.zoom ? Math.abs(x - C[S.me][0]) > cw * 1.2 : perf.lite && S.n > 12) return; const L = a - b + r * 2.6; for (let k = 0; k < 7; k++) { const y = b - r * 1.4 + ((S.t * r * 2.2 + k * L / 7 + i * 31) % L), q = x + ((k * 0.618 + i * 0.3) % 1 - 0.5) * half * 1.5; c.moveTo(q, y); c.lineTo(q, y + r * 0.5); } }); c.stroke();
    // Pilen visar öppningen bredvid varje stock. Den som är näst på tur för en själv blinkar
    for (let i = 0; i < C.length; i++) { const [x, a, b] = C[i], d = P[i][8] / 1000, k = w.findIndex(([q]) => q > d - 0.02); w.forEach(([q, s], j) => { if (S.zoom && i !== S.me) return; const z = r * (j === k ? 0.62 + Math.sin(S.t * 7) * 0.07 : 0.5); c.globalAlpha = j === k ? 1 : 0.55; stamp(c, 'opp' + r, x - s * half * 0.42, a + (b - a) * q, z * 2.4, z * 2.4, (o) => poly(o, [[0, -r * 0.6], [r * 0.6, r * 0.05], [r * 0.26, r * 0.05], [r * 0.26, r * 0.6], [-r * 0.26, r * 0.6], [-r * 0.26, r * 0.05], [-r * 0.6, r * 0.05]], '#ffe27a', INK, 4)); }); } c.globalAlpha = 1;
    v.tag ||= P.map(() => [0, 0, 0]); const list = [], order = [...P.keys()].sort((a, b) => (a === S.me) - (b === S.me)); let lead = -1; P.forEach((p, i) => { if (p[8] > 0 && (lead < 0 || p[8] > P[lead][8])) lead = i; });
    for (const i of order) {
      const [x, y, vinkel, st, n, side] = P[i], deg = i === S.me && v.lut !== undefined && st !== 4 ? (v.egen = (v.egen ?? vinkel) + (v.lut * 45 - (v.egen ?? vinkel)) * (1 - Math.exp(-Math.min(0.1, S.t - (v.egenT ?? S.t)) / 0.25))) : vinkel, col = COLORS[S.seats[i].c], g = v.tag[i], min = i === S.me; list.push([i, x, y + r * 2.05]); if (min) v.egenT = S.t;
      if (n !== g[0]) { if (!(min && v.mitt && S.t - v.mitt[0] < 0.6)) { g[1] = S.t; g[2] = side; } g[0] = n; }
      if (min && v.mitt) { g[1] = v.mitt[0]; g[2] = v.mitt[1]; }
      const a = perf.lite ? Math.round(deg / 5) * 5 / 57.3 : deg / 57.3, k = Math.max(0, 1 - (S.t - g[1]) / 0.42), s = g[2] || 1, fade = min || S.me < 0 || !S.zoom ? 1 : 0.8;
      if (k > 0.35 && st !== 4) { c.globalAlpha = fade; circle(c, x + s * r * 1.05, y + r * (0.9 - k), r * 0.3 * (1.6 - k), null, '#fff', 5); }
      c.globalAlpha = fade; stamp(c, `kanot${col}|${r}|${perf.lite ? a : ''}`, x, y, r * 4, r * 4.6, (z) => { z.rotate(a); z.beginPath(); z.moveTo(0, -r * 1.6); z.quadraticCurveTo(r * 1.35, -r * 0.3, 0, r * 1.6); z.quadraticCurveTo(-r * 1.35, -r * 0.3, 0, -r * 1.6); z.fillStyle = col; z.fill(); z.strokeStyle = INK; z.lineWidth = 5; z.stroke(); z.beginPath(); z.ellipse(0, 0, r * 0.4, r * 1.15, 0, 0, 7); z.fillStyle = '#6b4226'; z.fill(); z.lineWidth = 3; z.stroke(); });
      c.globalAlpha = 1; char(c, S.seats[i], x, y - (st === 4 ? Math.abs(Math.sin(S.t * 8)) * r * 0.35 : 0), r * 0.86, { mood: st === 4 ? 'happy' : st === 2 ? 'dizzy' : 'ok', rot: a * 0.6, px: S.px }); if (st === 4) continue;
      // Paddeln: bladet åker bakåt på den sida man tog taget
      const u = s * (0.5 + 0.35 * k), px = x + Math.cos(u) * s * r * 1.25, py = y + r * (0.55 - k * 1.1), qx = x - s * r * 0.85, qy = y - r * 0.35; c.globalAlpha = fade; c.lineCap = 'round'; c.beginPath(); c.moveTo(qx, qy); c.lineTo(px, py); c.strokeStyle = INK; c.lineWidth = r * 0.24; c.stroke(); c.strokeStyle = '#ffe9b8'; c.lineWidth = r * 0.11; c.stroke(); stamp(c, 'blad' + r, px, py, r * 0.7, r * 0.9, (z) => { z.beginPath(); z.ellipse(0, 0, r * 0.22, r * 0.36, 0, 0, 7); z.fillStyle = MUSTARD; z.fill(); z.strokeStyle = INK; z.lineWidth = 4; z.stroke(); }); c.globalAlpha = 1;
    }
    tags(c, S, list);
    S.top(620, (c) => { box(c, 490, 6, 620, 68, 30, '#fff1d6', INK, 6); label(c, lead < 0 ? (S.me >= 0 && document.querySelector('#pad .steer') ? 'Tryck på pilarna: varje tryck är ett tag!' : 'Vagga för fart. Luta mer för att svänga!') : `Först: ${S.seats[lead].name}`, 800, 42, lead < 0 ? 28 : 42, '#fff', S.px); });
  },
};
