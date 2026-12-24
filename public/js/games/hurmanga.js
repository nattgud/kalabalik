import { INK, CREAM, box, circle, poly, text, rng, canvas, MUSTARD } from '../art.js';
import { row } from '../stage.js';
const sp = {};
function animal(k) { // små djur ritade en gång och sparade som bild
  if (sp[k]) return sp[k]; const im = canvas(120, 120), c = im.getContext('2d'); c.translate(60, 62); const e = (x, y, r = 4) => circle(c, x, y, r, INK), O = (x, y, rx, ry, f) => { c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, 7); c.fillStyle = f; c.fill(); c.strokeStyle = INK; c.lineWidth = 5; c.stroke(); };
  if (k === 0) { for (const x of [-16, 14]) box(c, x - 4, 18, 9, 20, 3, INK); for (let i = 0; i < 8; i++) circle(c, Math.cos(i * 0.785) * 24 - 2, Math.sin(i * 0.785) * 17, 14, '#fff', INK, 5); O(-2, 0, 27, 20, '#fff'); c.fillStyle = '#fff'; c.fillRect(-20, -14, 36, 28); O(28, -8, 13, 15, '#4a4f66'); circle(c, 31, -11, 4, '#fff'); } else if (k === 1) { O(0, 10, 32, 23, '#5cbf52'); for (const x of [-15, 15]) { circle(c, x, -14, 12, '#5cbf52', INK, 5); circle(c, x, -15, 6, '#fff'); e(x, -14, 3.5); } c.beginPath(); c.arc(0, 6, 15, 0.3, 2.84); c.lineWidth = 4; c.stroke(); } else if (k === 2) { O(0, 4, 24, 34, '#333b57'); O(0, 12, 15, 23, '#fff'); e(-8, -15, 4); circle(c, -8, -15, 5, '#fff'); circle(c, 8, -15, 5, '#fff'); e(-7, -15, 2.5); e(9, -15, 2.5); poly(c, [[-6, -8], [6, -8], [0, 1]], MUSTARD, INK, 3); } else if (k === 3) { for (const x of [-16, 14]) box(c, x - 4, 18, 9, 16, 3, '#e07c9c', INK, 3); O(0, 2, 34, 25, '#ffa9c2'); poly(c, [[8, -24], [14, -40], [26, -22]], '#ff8fb0', INK, 4); O(25, 4, 11, 9, '#ff8fb0'); e(21, 4, 2.5); e(29, 4, 2.5); e(14, -8, 4); } else { O(0, 6, 25, 23, '#ffd94a'); circle(c, 8, -17, 16, '#ffd94a', INK, 5); c.fillStyle = '#ffd94a'; c.fillRect(-4, -10, 20, 10); poly(c, [[22, -20], [36, -14], [22, -10]], '#ff8b2b', INK, 4); e(12, -20, 3.5); for (const x of [-6, 6]) { c.beginPath(); c.moveTo(x, 28); c.lineTo(x, 39); c.stroke(); } }
  return (sp[k] = im);
}
export default {
  ghost: 1, bg: '#9ed36a',
  ev(e, S) { if (e.k === 'lock') S.sfx('lock'); if (e.k === 'show') S.sfx('good'); },
  draw(c, S) {
    const s = S.s; S.cache('bg', (c) => { c.fillStyle = '#9ed36a'; c.fillRect(0, 0, 1600, 900); c.fillStyle = '#8fc65b'; for (let i = 0; i < 80; i++) { c.beginPath(); c.ellipse((i * 577) % 1600, (i * 359) % 900, 34, 9, 0, 0, 7); c.fill(); } });
    if (s.st !== 'guess') {
      if (S.v.seed !== s.seed) { S.v.seed = s.seed; S.v.t = 0; const r = rng(s.seed); S.v.a = s.gr.flatMap(([k, n]) => Array.from({ length: n }, () => ({ k, x: r(), y: r(), a: r() * 6.28, v: 0.5 + r(), h: r() * 6 }))); }
      if (s.st !== S.v.st) { S.v.st = s.st; S.v.t = 0; } S.v.t += S.dt; const low = s.st === 'show', H = low ? 440 : 690;
      const L = S.v.a.map((o) => { const x = 70 + o.x * 1460 + Math.sin(S.t * o.v + o.a) * 38, y = 150 + o.y * H + Math.cos(S.t * o.v * 0.8 + o.a) * 22 * (low ? 0.4 : 1); return [x, y, o]; }).sort((a, b) => a[1] - b[1]);
      const z = S.v.a.length > 60 ? 92 : 122; for (const [x, y, o] of L) { const hop = Math.abs(Math.sin(S.t * 6 * o.v + o.h)) * 9, f = Math.cos(S.t * o.v + o.a) < 0 ? -1 : 1; c.save(); if (low && o.k !== s.gr[0][0]) c.globalAlpha = 0.25; c.translate(x, y - hop); c.scale(f, 1); c.drawImage(animal(o.k), -z / 2, -z / 2, z, z); c.restore(); }
    } else { text(c, `Hur många ${s.what}?`, 800, 300, 110, { fill: '#fff', stroke: INK, sw: 20, max: 1400 }); c.drawImage(animal(s.gr[0][0]), 710, 390, 180, 180); }
    if (s.st === 'look') { box(c, 440, 14, 720, 104, 52, CREAM, INK, 7); text(c, `Räkna ${s.what}!`, 800, 69, 66); }
    if (s.st === 'show') { box(c, 640, 18, 320, 130, 40, CREAM, INK, 7); text(c, String(s.ans), 800, 88, 110, { fill: '#2a9d5c' }); }
    if (s.st !== 'look') { const er = s.g.map((v) => (v === null || v < 0 ? 999 : Math.abs(v - s.ans))), b = Math.min(...er); row(c, S, 770, (i) => (s.st === 'guess' ? (s.g[i] === null ? {} : { mood: 'happy', tag: '✓' }) : { v: er[i], tag: s.g[i] === null ? '–' : String(s.g[i]), mood: er[i] === b ? 'happy' : er[i] > s.ans * 0.4 ? 'dizzy' : 'ok', col: er[i] === b ? '#ffe27a' : '#fff', up: er[i] === b ? 14 : 0 })); }
  },
};
