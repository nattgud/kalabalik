import { stamp, INK, box, poly, char, label, MUSTARD, TOMATO, PINK } from '../art.js';
import { tags } from '../stage.js';
// Glasens form: halva bredden på olika höjder. Därför stiger saften olika fort i olika glas
const FORM = [[[0, 0.62], [1, 0.72]], [[0, 0.3], [0.35, 0.42], [1, 0.95]], [[0, 0.75], [0.3, 0.82], [0.55, 0.42], [0.78, 0.4], [1, 0.62]], [[0, 0.68], [1, 0.72]]], SAFT = ['#e8453c', '#ff9d2b', '#a64fc4', '#e8453c'], N = 40;
const bred = (F, h) => { let i = 0; while (i < F.length - 2 && F[i + 1][0] < h) i++; const [a, u] = F[i], [b, v] = F[i + 1]; return u + (v - u) * Math.max(0, Math.min(1, (h - a) / (b - a))); };
const NIVA = FORM.map((F) => { const s = [0]; for (let i = 0; i < N; i++) s.push(s[i] + bred(F, (i + 0.5) / N) ** 2); return s.map((x) => x / s[N]); }); // hur mycket som ryms upp till varje höjd
const hojd = (k, v) => { const t = NIVA[k]; if (v >= 1) return 1; let i = 0; while (i < N - 1 && t[i + 1] < v) i++; return (i + (v - t[i]) / (t[i + 1] - t[i])) / N; };
const form = (F, w, h, a = 0, b = 1) => { const L = [], R = []; for (const y of [a, ...F.map((p) => p[0]).filter((y) => y > a && y < b), b]) { const x = bred(F, y) * w; L.unshift([-x, -y * h]); R.push([x, -y * h]); } return [...R, ...L]; };
export default {
  bg: '#ffe9c4', ghost: 0.8, noOut: true, follow: true, near: (S) => [Math.max(420, S.init.gh * 1.9), S.init.gh * 1.45 + S.init.r * 3.6], focus: (S) => { const p = S.s.p[S.me] || [800, 450]; return [p[0], p[1] - S.init.gh * 0.62 - S.init.r * 0.2]; },
  ev(e, S) { if (e.k === 'stopp') S.sfx('bell'); if (e.k === 'visa') { S.sfx(e.b === S.me ? 'goal' : 'good'); if (e.b >= 0) { const p = S.s.p[e.b]; S.fx.burst(p[0], p[1] - S.init.gh, [MUSTARD, '#fff', PINK], 20, 340, { k: 'conf', g: 400, l: 1 }); } for (const i of e.sp.slice(0, 6)) { const p = S.s.p[i]; S.fx.text(p[0], p[1] - S.init.gh * 0.7, 'Spill!', '#ff9d8c', S.n <= 8 ? 52 : 36); } } },
  draw(c, S) {
    const s = S.s, { r, gh } = S.init, sp = S.n > 1 && s.p[0][1] === s.p[1][1] ? Math.abs(s.p[1][0] - s.p[0][0]) : 900, gw = Math.min(gh * 0.42, sp * 0.5), kg = Math.min(gh, sp * 1.45), F = FORM[s.k], mugg = s.k === 3, list = [], v = (S.v.niva ||= {}), dolt = mugg && s.s < 2, my = -hojd(s.k, s.m) * gh;
    if (S.v.r !== s.r) { S.v.r = s.r; S.v.niva = {}; S.v.q = {}; } S.v.q ||= {};
    S.cache('kok', (c) => { c.fillStyle = '#ffe9c4'; c.fillRect(0, 0, 1600, 900); for (let x = 0; x < 16; x++) for (let y = 0; y < 9; y++) if ((x + y) % 2) { c.fillStyle = '#ffdfae'; c.fillRect(x * 100, y * 100, 100, 100); } });
    for (const y of [...new Set(s.p.map((p) => p[1]))]) stamp(c, 'hylla' + r, 800, y - r * 1.05, 1600, 26, (q) => { q.fillStyle = '#a9714b'; q.fillRect(-800, -11, 1600, 18); q.fillStyle = INK; q.fillRect(-800, 7, 1600, 5); });
    for (const [i, [x, y, , st, vol, fl0, fi]] of s.p.entries()) {
      if (S.zoom && Math.abs(x - S.view[0]) > gw * 6) continue; const eg = i === S.me && s.s < 2 ? S.hall?.() || null : null; if (eg?.sen && s.s === 0) { eg.v = Math.max(eg.v, vol / 1000); eg.sen = false; } const mal = eg ? eg.v : vol / 1000, fl = eg ? eg.q * 10 : fl0; /* det egna glaset, strålen och kannan följer mobilen direkt, aldrig servern */ v[i] = v[i] === undefined || eg || mal < v[i] ? mal : v[i] + (mal - v[i]) * Math.min(1, S.dt * 14); const n = v[i], by = y - r * 1.12, h = hojd(s.k, n) * gh, hall = fl > 0 && s.s < 2;
      if (hall) { const w = gw * (0.05 + fl * 0.009); c.fillStyle = SAFT[s.k]; c.fillRect(x - w, by - gh * 1.17, w * 2, gh * 1.17 - (dolt ? gh * 0.97 : h)); }
      if (n > 0.005 && !dolt) { c.save(); c.translate(x, by); poly(c, form(F, gw, gh, 0, Math.max(0.01, h / gh)), SAFT[s.k]); if (n > 1) { c.fillStyle = SAFT[s.k]; c.fillRect(-gw * 0.82, -gh * 0.98, gw * 0.12, gh * 0.98); c.fillRect(gw * 0.68, -gh * 0.98, gw * 0.12, gh * 0.98); } c.restore(); }
      stamp(c, `glas${s.k}|${s.m}|${gh}|${dolt ? 1 : 0}`, x, by - gh / 2, gw * 3, gh * 1.12, (q) => {
        q.translate(0, gh / 2); if (mugg) { q.lineWidth = gh * 0.07; q.strokeStyle = INK; q.beginPath(); q.arc(gw * 0.68, -gh * 0.5, Math.min(gh * 0.2, gw * 0.36), -1.4, 1.4); q.stroke(); } poly(q, form(F, gw, gh), dolt ? '#4a90c4' : 'rgba(255,255,255,.28)', INK, Math.max(4, gh * 0.022)); q.setLineDash([gh * 0.06, gh * 0.035]); q.lineWidth = Math.max(5, gh * 0.03); q.strokeStyle = dolt ? '#fff' : INK; const w = bred(F, -my / gh) * gw; q.beginPath(); q.moveTo(-w, my); q.lineTo(w, my); q.stroke(); q.setLineDash([]); for (const k of [-1, 1]) poly(q, [[k * (w + gh * 0.02), my], [k * (w + gh * 0.11), my - gh * 0.055], [k * (w + gh * 0.11), my + gh * 0.055]], TOMATO, INK, 3);
      });
      // Kannan
      const lut = (S.v.q[i] = (S.v.q[i] || 0) + ((eg ? (eg.grad === undefined ? eg.vill : Math.max(-0.4, Math.min(1, eg.grad / 48))) : hall ? 0.25 + fl * 0.075 : 0) - (S.v.q[i] || 0)) * Math.min(1, S.dt * (eg ? 28 : 12))); if (s.s < 2) { const a = Math.round(lut * 12) / 12; stamp(c, `kanna${a}|${kg}`, x + kg * 0.2, by - gh * 1.22, kg * 0.62, kg * 0.5, (q) => { const gh = kg; q.rotate(-0.15 - a * 0.95); q.lineWidth = gh * 0.035; q.strokeStyle = INK; q.beginPath(); q.arc(gh * 0.14, 0, gh * 0.08, -1.5, 1.5); q.stroke(); poly(q, [[-gh * 0.18, -gh * 0.13], [gh * 0.13, -gh * 0.11], [gh * 0.12, gh * 0.12], [-gh * 0.1, gh * 0.12]], '#cfe9f2', INK, Math.max(3, gh * 0.018)); }); }
      char(c, S.seats[i], x, y, r, { mood: s.s === 2 ? (st === 2 || fi < 40 ? 'dizzy' : 'happy') : 'ok', px: S.px }); if (s.s === 2 && fi >= 0) label(c, fi ? `+${fi}` : '0', x, by - gh * (S.n <= 8 ? 1.12 : 0.45), S.n <= 8 ? 62 : 44, fi ? '#ffe27a' : '#ff9d8c', S.px); list.push([i, x, y + r * 1.14 + 14 * S.nk]);
    }
    tags(c, S, list);
    S.top(560, (c) => { box(c, 530, 8, 540, 96, 36, '#fff1d6', INK, 7); label(c, s.s === 2 ? 'Närmast vinner!' : `Glas ${s.r} av 4`, 800, 57, 60, '#fff', S.px); });
  },
};
