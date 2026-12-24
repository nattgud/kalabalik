import { perf, stamp, drawn, ghost, fade, INK, COLORS, box, poly, circle, char, label, text, shade, MUSTARD, TOMATO, CREAM } from '../art.js';
import { tags, down, upright } from '../stage.js';
const path = (c, t) => { c.beginPath(); t.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); };
// Åt vilket håll banan går vid punkt k, och en bred pil tvärs över vägen
const dirAt = (t, k) => { const n = t.length, a = t[(k + n) % n], b = t[(k + 2) % n]; return Math.atan2(b[1] - a[1], b[0] - a[0]); };
const chev = (c, w, fill, line) => poly(c, [[-w * 0.5, -w], [w * 0.05, -w], [w * 0.7, 0], [w * 0.05, w], [-w * 0.5, w], [w * 0.15, 0]], fill, line, 6);
const GUIDE = '#7dff5a', STEP = 9;
// Var på banan bilen är: sök nära förra stället, så att den inte hoppar till en annan del av banan
function where(S, t, i, x, y) { const n = t.length, key = 'k' + i, o = S.v[key]; let b = 0, d = 1e9; for (let j = o === undefined ? 0 : -14; j < (o === undefined ? n : 15); j++) { const k = ((o ?? 0) + j + n) % n, e = Math.hypot(t[k][0] - x, t[k][1] - y); if (e < d) { d = e; b = k; } } if (d > S.init.half + 150) { delete S.v[key]; } else S.v[key] = b; return b; }
export default {
  bg: '#79c267', follow: true, chase: true, near: [900, 760],
  ev(e, S) { if (e.k === 'boost') { S.sfx('dash'); S.fx.ring(e.x, e.y, MUSTARD, 70); } if (e.k === 'pop') S.fx.burst(e.x, e.y, '#fff', 8); if (e.k === 'goal') { S.sfx('goal'); S.fx.burst(e.x, e.y, [TOMATO, MUSTARD, '#fff', '#3d8bff'], 24, 380, { k: 'conf', l: 1 }); } },
  draw(c, S) {
    const { track: t, half, boosts, laps } = S.init, P = S.s.p, big = S.big;
    S.cache('bg', (c) => {
      c.fillStyle = '#79c267'; c.fillRect(0, 0, S.W, S.H); c.fillStyle = '#6bb55a'; for (let i = 0; i < 90 * S.u * S.u; i++) { c.beginPath(); c.ellipse((i * 631) % S.W, (i * 377) % S.H, 30, 12, 0, 0, 7); c.fill(); }
      const far = (x, y) => Math.min(...t.map((p) => Math.hypot(p[0] - x, p[1] - y))) > half + 48; for (let i = 0; i < 160 * S.u * S.u; i++) { const x = (i * 433) % (S.W - 40) + 20, y = (i * 271) % (S.H - 100) + 80; if (!far(x, y)) continue; c.fillStyle = 'rgba(29,34,51,.2)'; c.beginPath(); c.ellipse(x + 6, y + 22, 26, 10, 0, 0, 7); c.fill(); circle(c, x, y, 25, i % 3 ? '#3c9a53' : '#4fb05c', INK, 4); circle(c, x - 7, y - 8, 7, 'rgba(255,255,255,.25)'); }
      c.lineJoin = 'round'; path(c, t); c.strokeStyle = INK; c.lineWidth = half * 2 + 26; c.stroke(); path(c, t); c.strokeStyle = '#fff'; c.lineWidth = half * 2 + 16; c.stroke(); path(c, t); c.setLineDash([26, 26]); c.strokeStyle = TOMATO; c.stroke(); c.setLineDash([]); path(c, t); c.strokeStyle = '#59607a'; c.lineWidth = half * 2; c.stroke(); path(c, t); c.setLineDash([24, 30]); c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 5; c.stroke(); c.setLineDash([]);
      for (let k = STEP; k < t.length - 3; k += STEP) { c.save(); c.translate(t[k][0], t[k][1]); c.rotate(dirAt(t, k)); chev(c, half * 0.62, 'rgba(255,255,255,.34)'); c.restore(); }
      const a = Math.atan2(t[1][1] - t[t.length - 1][1], t[1][0] - t[t.length - 1][0]); c.save(); c.translate(t[0][0], t[0][1]); c.rotate(a); for (let i = 0; i < 10; i++) for (let j = 0; j < 2; j++) { c.fillStyle = (i + j) % 2 ? '#fff' : INK; c.fillRect(j * 14 - 14, -half + i * half / 5, 14, half / 5); } c.restore();
    });
    for (const [x, y, a] of boosts) { c.save(); c.translate(x, y); c.rotate(a / 57.3); c.scale(1.3, 1.3); const o = (S.t * 40) % 16; for (const d of [-18, 0, 18]) poly(c, [[d + o - 8, -19], [d + o + 6, 0], [d + o - 8, 19], [d + o - 17, 19], [d + o - 3, 0], [d + o - 17, -19]], MUSTARD); c.restore(); }
    // Gröna pilar rullar i körriktningen: framför den egna bilen, eller runt hela banan på TV:n och före start
    const mine = S.me >= 0 && P[S.me][3] !== 4 ? P[S.me] : null, at = mine ? where(S, t, S.me, mine[0], mine[1]) : 0, n = t.length, wait = !S.run || S.t < 5;
    const arrow = (k, al, z = 1) => { const d = Math.round(((dirAt(t, k) * 57.3 + 360) % 360) / 10) % 36; c.globalAlpha = al; stamp(c, `pil${half}|${d}|${z}`, t[k][0], t[k][1], half * 2.4 * z, half * 2.4 * z, (q) => { q.rotate(d * 10 / 57.3); chev(q, half * 0.74 * z, GUIDE, INK); }); c.globalAlpha = 1; };
    if (mine) for (let j = 1; j <= 4; j++) { const k = (Math.floor(at / STEP) + j) * STEP % n; if (k < n - 3) arrow(k, 0.45 + 0.55 * Math.max(0, Math.cos((S.t * 2.2 - j * 0.25) * 6.283))); }
    if (wait || !mine) { const m = Math.floor((n - 3) / STEP), head = S.t * 9; for (let j = 0; j < (wait ? 5 : 3); j++) for (const o of wait ? [0, m / 3, m * 2 / 3] : [0, m / 2]) { const k = (Math.floor(head + o) - j + m * 9) % m + 1; arrow(k * STEP, 1 - j * 0.2); } }
    const list = []; [...P.keys()].sort((a) => (a === S.me ? 1 : -1)).forEach((i) => {
      const [x, y, a, st] = P[i], col = COLORS[S.seats[i].c], car = (c) => {
        c.fillStyle = INK; for (const [wx, wy] of [[-13, -16], [11, -16], [-13, 10], [11, 10]]) c.fillRect(wx - 6, wy, 13, 7); box(c, -21, -12, 43, 24, 8, col, INK, 4); box(c, 5, -8, 9, 16, 3, CREAM, INK, 3); box(c, -24, -13, 7, 26, 2, shade(col, -0.3), INK, 3);
      }; c.globalAlpha = fade(S.seats[i]); c.save(); c.translate(x, y); c.rotate(a / 57.3); c.save(); c.scale(1.45 * big, 1.45 * big); if (!perf.lite) { c.fillStyle = 'rgba(29,34,51,.25)'; c.fillRect(-19, -9, 42, 26); } if (st === 3) poly(c, [[-20, -8], [-44 - Math.random() * 16, 0], [-20, 8]], MUSTARD, TOMATO, 4);
      c.restore(); if (!perf.lite) stamp(c, `bil${col}|${big}`, 0, 0, 88 * big, 88 * big, (q) => { q.scale(1.45 * big, 1.45 * big); car(q); }); c.restore(); if (perf.lite) { const d = Math.round((((a % 360) + 360) % 360) / 12) % 30; stamp(c, `bil${col}|${d}|${big}`, x, y, 88 * big, 88 * big, (q) => { q.rotate(d * 12 / 57.3); q.scale(1.45 * big, 1.45 * big); q.fillStyle = 'rgba(29,34,51,.25)'; q.fillRect(-19, -9, 42, 26); car(q); }); } c.globalAlpha = 1; upright(c, S, x, y, (c) => char(c, S.seats[i], 0, -10 * big, 18 * big, { px: S.px, face: Math.cos(a / 57.3 + S.rot) < -0.01 ? -1 : 1 })); drawn.at.set(S.seats[i], [x, y, 18 * big]); const [ox, oy] = down(S, 46 * big); if (i !== S.me || !S.zoom) list.push([i, x + ox, y + oy]); // egen skylt skulle täcka bilen: den gula pilen räcker
    });
    if (mine) { // stor pil dit den egna bilen kör just nu, och varning när man kör åt fel håll
      const [x, y, a] = mine, w = a / 57.3, off = Math.abs(Math.atan2(Math.sin(a / 57.3 - dirAt(t, at)), Math.cos(a / 57.3 - dirAt(t, at)))); S.v.wrong = S.run && off > 1.9 ? (S.v.wrong || 0) + S.dt : 0; const bad = S.v.wrong > 0.5, b = Math.sin(S.t * 9) * 6;
      c.save(); c.translate(x, y); c.rotate(w); c.translate(b, 0); poly(c, [[138, 0], [92, -34], [92, -14], [54, -14], [54, 14], [92, 14], [92, 34]], bad ? TOMATO : '#fff', INK, 6); c.restore();
      if (bad) { const z = S.zoom ? 1 : 1.6 * S.u; const [ox, oy] = down(S, -S.vh2 * 0.42); upright(c, S, S.view[0] + ox, S.view[1] + oy, (c) => text(c, 'FEL HÅLL!', 0, 0, 92 * z * (1 + 0.08 * Math.sin(S.t * 14)), { fill: TOMATO, stroke: '#fff', sw: 20 * z })); }
    }
    // I trängsel skymmer namnen bilarna: visa dem bara vid starten när många kör
    tags(c, S, S.n <= 12 || S.t < 9 ? list : list.filter(([i]) => i === S.me));
    ghost.a = 1; // topplistan visas som vanligt
    if (!S.zoom) S.top(1600, (c) => { S.s.top.forEach((i, k) => { const x = 480 + k * 160; box(c, x - 74, 8, 148, 72, 36, 'rgba(255,241,214,.94)', INK, 4); text(c, String(k + 1), x - 42, 46, 46, { fill: TOMATO }); char(c, S.seats[i], x + 22, 52, 24, { px: S.px }); }); if (S.me >= 0) label(c, `Varv ${P[S.me][4]}/${laps}`, 150, 855, 56, '#fff', S.px); else label(c, `Varv ${Math.max(...P.map((p) => p[4]))}/${laps}`, 1450, 855, 56, '#fff', S.px); });
  },
};
