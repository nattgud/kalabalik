import { perf, stamp, INK, box, circle, poly, char, text, MUSTARD, TOMATO, TEAL, SKY, PINK } from '../art.js';
import { tags } from '../stage.js';
const KUL = [TOMATO, MUSTARD, TEAL, SKY, PINK], LJUD = ['prutt', 'boo', 'swish', 'bell'], GAG = ['PRUTT!', 'BU!', 'Kittel, kittel …', 'Atjo!'];
export default {
  bg: '#2a1b4a', ghost: 0.85, noOut: true, follow: true, near: [760, 640],
  ev(e, S) {
    if (e.k === 'snart') { S.v.hord = S.vid(['off'], e.a); S.tyst(e.a); } if (e.k === 'tyst') { if (!S.v.hord) S.sfx('off'); S.v.hord = false; } if (e.k === 'musik') S.sfx('go');
    if (e.k === 'gag') { S.sfx(LJUD[e.g]); S.v.gag = 1.1; S.v.gk = e.g; }
    if (e.k === 'ute') { const p = S.s.p[e.i]; if (!p) return; S.sfx('bad'); S.fx.burst(p[0], p[1], [SKY, '#fff'], 14, 280); S.fx.text(p[0], p[1] - S.init.r * 2.1, e.lat ? 'Dansade inte!' : e.sist !== undefined ? 'Sist!' : 'Rörde sig!', '#ffd0c8', S.n <= 12 ? 44 : 34); }
  },
  draw(c, S) {
    const s = S.s, W = s.a > 0 ? S.vagg() : null, on = s.s === 'd' && !(W !== null && W >= s.a), r = S.init.r, v = S.v; if (!on && v.on && s.s !== 'p') v.fl = 0.35; v.on = on; S.hush(!on && S.run); v.fl = Math.max(0, (v.fl || 0) - S.dt); v.gag = Math.max(0, (v.gag || 0) - S.dt); const b = on ? Math.floor(S.t * 4) % 5 : 0;
    if (on) S.cache('disko', (c) => { c.fillStyle = '#2a1b4a'; c.fillRect(0, 0, 1600, 900); c.fillStyle = '#3a2566'; c.fillRect(0, 300, 1600, 600); for (let x = 0; x < 16; x++) for (let y = 3; y < 9; y++) if ((x + y) % 2) { c.globalAlpha = 0.35; c.fillStyle = KUL[(x * 2 + y * 3) % 5]; c.fillRect(x * 100, y * 100, 100, 100); } c.globalAlpha = 1; }); else S.cache('is', (c) => { c.fillStyle = '#9fd4ee'; c.fillRect(0, 0, 1600, 900); c.fillStyle = '#c9e9f7'; c.fillRect(0, 300, 1600, 600); c.fillStyle = '#fff'; for (let i = 0; i < 90; i++) { circle(c, (i * 397) % 1600, (i * 173) % 900, 3 + (i % 4) * 2, '#fff'); } for (let x = 0; x < 1600; x += 80) poly(c, [[x, 0], [x + 80, 0], [x + 40, 60 + (x * 7) % 70]], '#e8f7fd'); });
    // Strålkastare och diskokula
    if (on && !perf.lite) for (let i = 0; i < 4; i++) { const a = Math.sin(S.t * 1.7 + i * 1.6) * 260, x = 250 + i * 366; c.globalAlpha = 0.16; poly(c, [[x - 14, 0], [x + 14, 0], [x + a + 130, 900], [x + a - 130, 900]], KUL[(i + b) % 5]); c.globalAlpha = 1; }
    const K = on ? Math.floor(S.t * 8) % 2 : 0; for (const x of [150, 1450]) stamp(c, 'kula' + K, x, 130, 190, 190, (q) => { circle(q, 0, 0, 80, '#cfd6ea', INK, 7); q.save(); q.beginPath(); q.arc(0, 0, 77, 0, 7); q.clip(); for (let i = -4; i < 4; i++) for (let j = -4; j < 4; j++) if ((i + j + K) & 1) { q.fillStyle = '#fff'; q.fillRect(i * 20, j * 20, 20, 20); } q.restore(); });
    const wob = on ? 1 + Math.sin(S.t * 14) * 0.03 : 1; const sign = () => S.top(820, (c) => { c.save(); c.translate(800, 116); c.scale(wob, wob); stamp(c, 'skylt' + (on ? 'd' : s.s === 'p' ? 'p' : 'f'), 0, 0, 830, 220, (c) => { box(c, -400, -92, 800, 184, 60, on ? '#ff5fa2' : s.s === 'p' ? '#fff1d6' : '#2f8fce', INK, 10); text(c, on ? 'DANSA!' : s.s === 'p' ? 'Paus' : 'FRYS!', 0, 6, 150, { fill: s.s === 'p' ? INK : '#fff', stroke: s.s === 'p' ? undefined : INK, sw: 20, max: 700 }); }); c.restore(); });
    const O = s.p.map((p, i) => [i, p]).sort((a, b) => a[1][1] - b[1][1]), list = [];
    for (const [i, [x, y, , st, mv, bar]] of O) {
      const out = st === 1, f = S.t * 9 + i * 1.3, d = mv && !out ? 1 : 0; stamp(c, 'fs' + r, x, y + r * 1.02, r * 2.4, r * 0.9, (q) => { q.fillStyle = 'rgba(29,34,51,.3)'; q.beginPath(); q.ellipse(0, 0, r, r * 0.34, 0, 0, 7); q.fill(); });
      if (i === S.me) { c.beginPath(); c.ellipse(x, y + r * 1.02, r * 1.35, r * 0.5, 0, 0, 7); c.strokeStyle = '#fff'; c.lineWidth = 6; c.stroke(); }
      char(c, S.seats[i], x + d * Math.sin(f) * r * 0.22, y - d * Math.abs(Math.cos(f)) * r * 0.4, r, { mood: out ? 'dead' : d ? 'happy' : 'ok', rot: d * Math.sin(f) * 0.32, sq: 1 + d * Math.cos(f * 2) * 0.06, alpha: out ? 0.32 : 1, face: d && Math.sin(f / 2) < 0 ? -1 : 1, px: S.px });
      if (!out && !on && !mv) stamp(c, 'frost' + r, x, y, r * 2.6, r * 2.6, (q) => { q.globalAlpha = 0.34; box(q, -r * 1.15, -r * 1.15, r * 2.3, r * 2.3, r * 0.3, '#bfeaff', '#fff', 5); }); // isbit
      if (!out && on) { const w = r * 1.7, X = x - w / 2, Y = y + r * 1.14; box(c, X, Y, w, 15, 7, INK); if (bar) box(c, X + 3, Y + 3, Math.max(8, (w - 6) * bar / 20), 9, 4, bar < 6 ? TOMATO : '#3ddc68'); } // dansmätaren: måste ha kommit upp i grönt
      list.push([i, x, y + r * 1.14 + 15 + 17 * S.nk]);
    }
    tags(c, S, list); sign(); if (v.gag) S.top(820, (c) => { c.globalAlpha = Math.min(1, v.gag * 3); text(c, GAG[v.gk], 800, 290 - (1.1 - v.gag) * 30, 90, { fill: '#ffe27a', stroke: INK, sw: 14 }); c.globalAlpha = 1; });
    if (v.fl) { c.globalAlpha = v.fl * 1.6; c.fillStyle = '#fff'; c.fillRect(0, 0, 1600, 900); c.globalAlpha = 1; }
  },
};
