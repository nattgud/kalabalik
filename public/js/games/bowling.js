import { stamp, INK, box, circle, poly, char, text, label, COLORS, MUSTARD, TOMATO, perf } from '../art.js';
import { tags } from '../stage.js';
const LANG = 3.05, FRAM = 2.3, BRED = 0.64, PIN = [[0, 0], [-0.105, 1], [0.105, 1], [-0.21, 2], [0, 2], [0.21, 2], [-0.315, 3], [-0.105, 3], [0.105, 3], [0.315, 3]].map(([x, r]) => [x, FRAM + r * 0.18]); // samma mått som i server/games/bowling.js
const pin = (q, h, f) => { const w = h * 0.2; q.beginPath(); q.moveTo(-w * 0.72, h * 0.5); q.bezierCurveTo(-w * 1.6, h * 0.1, -w * 0.5, -h * 0.08, -w * 0.5, -h * 0.2); q.arc(0, -h * 0.32, w * 0.75, 2.4, 0.74); q.bezierCurveTo(w * 0.5, -h * 0.08, w * 1.6, h * 0.1, w * 0.72, h * 0.5); q.closePath(); q.fillStyle = f || '#fff'; q.fill(); q.strokeStyle = INK; q.lineWidth = Math.max(2.5, h * 0.06); q.lineJoin = 'round'; q.stroke(); q.fillStyle = TOMATO; q.fillRect(-w * 0.55, -h * 0.17, w * 1.1, h * 0.09); };
const antal = (m) => { let n = 0; for (; m; m &= m - 1) n++; return n; };
export default {
  bg: '#4b2a63', ghost: 0.85, follow: true, far: 400, quick: 9, tight: 2.2, near: (S) => [S.init.b * 1.5, S.init.b * (LANG + 1.05)], focus: (S) => { const [x, y] = S.init.c[S.me]; return [x, y - S.init.b * (LANG / 2 - 0.3)]; },
  ev(e, S) { if (e.k === 'rull') (S.v.nya ||= {})[e.i] = { v: e.v, f: e.f }; if (e.k === 'rull' && (S.n <= 8 || e.i === S.me)) S.sfx('dash');  },
  draw(c, S) {
    const { c: C, b, r, sp } = S.init, P = S.s.p, v = S.v, hp = b * 0.32, list = []; v.kul ||= {};
    S.cache('hall', (c) => {
      c.fillStyle = '#4b2a63'; c.fillRect(0, 0, S.W, S.H); c.fillStyle = '#573272'; for (let i = 0; i < 40; i++) circle(c, (i * 613) % S.W, (i * 389) % S.H, 16 + (i % 4) * 9, '#573272');
      for (const [x, y] of C) { const t = y - b * LANG; box(c, x - b * 0.62, t - b * 0.1, b * 1.24, y - t + b * 0.5, 12, '#2b1a3a', INK, 5); c.fillStyle = '#e9b872'; c.fillRect(x - b / 2, t - b * 0.07, b, y - t + b * 0.54); c.strokeStyle = '#d39c55'; c.lineWidth = 2.5; c.beginPath(); for (let i = 1; i < 6; i++) { c.moveTo(x - b / 2 + i * b / 6, t - b * 0.07); c.lineTo(x - b / 2 + i * b / 6, y + b * 0.47); } c.stroke(); c.fillStyle = INK; c.fillRect(x - b / 2, y - 3, b, 6); for (const k of [-0.3, -0.15, 0, 0.15, 0.3]) poly(c, [[x + k * b - b * 0.035, y - b * (1 - Math.abs(k))], [x + k * b, y - b * (1.12 - Math.abs(k))], [x + k * b + b * 0.035, y - b * (1 - Math.abs(k))]], '#a8652c'); }
    });
    const order = [...P.keys()].sort((a, q) => (a === S.me) - (q === S.me));
    for (const i of order) {
      const [x, y, a0, st, mask, sum, fall, sen] = P[i], k = sen < 0 ? null : v.nya?.[i] || S.init.k[i], min = i === S.me, col = COLORS[S.seats[i].c]; if (S.zoom && Math.abs(x - C[S.me][0]) > sp * 1.3) continue;
      // Kastet: servern har räknat ut hela banan, vi spelar upp den
      let q = v.kul[i]; if (!k) { if (q) { delete v.kul[i]; if (v.nya) delete v.nya[i]; } q = null; } else if (!q || Math.abs(S.t - sen / 100 - q.t0) > 0.6) q = v.kul[i] = { t0: S.t - sen / 100, jubel: q?.jubel, n: 0, s: k.f[0]?.[1] ?? 9 }; const T = q ? S.t - q.t0 : -1;
      let ner = 0; if (k) { for (const f of k.f) if (T >= f[1]) ner |= 1 << f[0]; const m = k.f.reduce((n, f) => n + (T >= f[1]), 0); if (m > q.n) { if (min || (S.me < 0 && q.n === 0 && (S.n <= 8 || i < 4))) S.sfx('kick'); q.n = m; } }
      // Siktet: på den egna mobilen följer pilen handen direkt
      if (!k && st !== 6 && S.s.st === 0) { const s = ((min ? S.sikt?.() : null) ?? a0 / 100), L = Math.hypot(s * BRED, FRAM), dx = s * BRED / L, dy = -FRAM / L, l0 = b * 0.28, l1 = b * (min || S.me < 0 ? 1.75 : 1.2), w = b * 0.055, las = st === 5, bx = x, by = y; const pt = (l, o) => [bx + dx * l - dy * o, by + dy * l + dx * o]; poly(c, [pt(l0, -w), pt(l1, -w), pt(l1, -w * 2.6), pt(l1 + w * 4.6, 0), pt(l1, w * 2.6), pt(l1, w), pt(l0, w)], las ? '#7be08a' : MUSTARD, INK, 4); if (min) { c.setLineDash([b * 0.05, b * 0.06]); c.strokeStyle = las ? '#2a9d5c' : TOMATO; c.lineWidth = b * 0.022; c.beginPath(); c.moveTo(...pt(l1 + w * 5, 0)); c.lineTo(...pt(b * L * 0.97, 0)); c.stroke(); c.setLineDash([]); } }
      // Käglorna: de som står kvar, bakre raden först
      const kvar = mask & ~ner; if (kvar) stamp(c, `rack${kvar}|${b}`, x, y - b * (FRAM + 0.27), b * 0.95, b * 1.05, (z) => { for (let j = 9; j >= 0; j--) if (kvar & (1 << j)) { z.save(); z.translate(PIN[j][0] * b, -(PIN[j][1] - FRAM - 0.27) * b - hp * 0.3); pin(z, hp); z.restore(); } });
      const boll = () => { if (T < 0) return; const V = k.v; let j = 0; while (j < V.length - 2 && V[j + 1][0] < T) j++; const [t0, x0, y0] = V[j], [t1, x1, y1] = V[j + 1], g = t1 > t0 ? (T - t0) / (t1 - t0) : 0; if (y0 + (y1 - y0) * g > LANG + 0.02) return; const px = x + (x0 + (x1 - x0) * g) * b, py = y - (y0 + (y1 - y0) * g) * b, R = b * 0.13; stamp(c, `klot${col}|${b}`, px, py, R * 2.6, R * 2.6, (z) => { circle(z, 0, 0, R, col, INK, 5); circle(z, -R * 0.35, -R * 0.35, R * 0.22, 'rgba(255,255,255,.75)'); }); const u = (T * 7) % 6.28, h = Math.cos(u); if (h > -0.2) circle(c, px + Math.sin(T * 2) * R * 0.2, py - Math.sin(u) * R * 0.6, R * 0.2 * Math.max(0.3, h), INK); };
      boll(); if (k) for (const [j, t, vx, vy] of k.f) { const e = T - t; if (e < 0 || e > 0.75) continue; const g = (1 - Math.exp(-3 * e)) / 3, px = x + (PIN[j][0] + vx * g) * b, py = y - (PIN[j][1] + vy * g) * b - Math.sin(Math.min(1, e / 0.5) * 3.14) * b * 0.12, ro = Math.sign(vx || 1) * Math.min(1.5, e * 7) + vx * e * 2, ra = Math.round(ro * 5) / 5; c.globalAlpha = Math.min(1, (0.75 - e) * 5); stamp(c, `kägla${ra}|${b}`, px, py, hp * 1.3, hp * 1.3, (z) => { z.rotate(ra); pin(z, hp); }); c.globalAlpha = 1; }
      // Figuren vid sin bana
      const sv = q ? Math.min(1, T / 0.35) : 0, glad = S.s.st && fall >= 7; char(c, S.seats[i], x - b * 0.3 * (st === 5 ? 1 : 0.9), y + b * 0.27 - (glad ? Math.abs(Math.sin(S.t * 9)) * r * 0.4 : 0), r, { mood: glad ? 'happy' : S.s.st && st !== 6 && fall < 2 ? 'dizzy' : 'ok', rot: q ? Math.sin(sv * 3.14) * 0.4 : st === 5 ? -0.25 : 0, px: S.px });
      if (!k && st !== 6 && S.s.st === 0) stamp(c, `klot${col}|${b}`, x + (st === 5 ? Math.sin(S.t * 5) * b * 0.03 : 0), y - b * 0.06, b * 0.34, b * 0.34, (z) => { const R = b * 0.13; circle(z, 0, 0, R, col, INK, 5); circle(z, -R * 0.35, -R * 0.35, R * 0.22, 'rgba(255,255,255,.75)'); });
      stamp(c, `poäng${sum}|${b}`, x + b * 0.31, y + b * 0.27, b * 0.62, b * 0.5, (z) => { box(z, -b * 0.25, -b * 0.19, b * 0.5, b * 0.38, b * 0.09, '#fff1d6', INK, 4); text(z, String(sum), 0, b * 0.01, b * 0.34, {}); });
      const klart = k && T > (k.v.at(-1)?.[0] ?? 0) + 0.1; if (klart || (st === 6 && S.s.st === 0)) { const alla = !kvar, first = S.s.nr === 1; label(c, alla ? (first || st === 6 ? 'STRIKE!' : 'SPÄRR!') : `+${antal(ner)}`, x, y - b * 1.55, Math.min(b * (alla ? 0.31 : 0.5), 90 * S.u), alla ? '#ffe27a' : '#fff', S.px); if (klart && alla && !q.jubel) { q.jubel = 1; if (min || S.me < 0) S.sfx('goal'); S.fx.burst(x, y - b * FRAM, [MUSTARD, '#fff', TOMATO], S.n > 12 ? 8 : 20, 320, { k: 'conf', g: 400, l: 1 }); } }
      list.push([i, x, y + b * 0.56]);
    }
    tags(c, S, list);
    S.top(700, (c) => { box(c, 450, 6, 700, 68, 30, S.s.left && S.s.left < 4 ? TOMATO : '#fff1d6', INK, 6); label(c, `Omgång ${S.s.r}/3 · Kast ${S.s.nr}${S.s.left && S.run ? ` · ${S.s.left}` : ''}`, 800, 42, 42, '#fff', S.px); });
  },
};
