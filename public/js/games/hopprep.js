import { short } from '../stage.js';
import { heart, INK, box, char, circle, text, label, MUSTARD, TOMATO } from '../art.js';
// Många spelare: två led, så att figurerna kan vara stora
const pos = (S, i) => { const two = S.n > 10, per = two ? Math.ceil(S.n / 2) : S.n, ln = two && i >= per ? 1 : 0, cnt = ln ? S.n - per : per, st = Math.min(150, 1260 / per); return [800 + (i - ln * per - (cnt - 1) / 2 + (two ? ln * 0.5 - 0.25 : 0)) * st, Math.min(58, st * 0.46), two ? ln * 74 - 8 : 0, st]; };
export default {
  // Eget hopp syns direkt. Servern räknar från samma ögonblick, det som bilden visade
  late: true, press(S) { if (S.s.p[S.me]?.[3] === 1 || S.t < (S.v.jump ?? -9) + 0.56) return; S.v.jump = S.t; S.sfx('jump'); },
  bg: '#4aa3df', follow: true, near: [620, 560], focus: (S) => [pos(S, S.me)[0], 560], lerp: ['p', 'h'],
  ev(e, S) { if (e.k === 'swish') S.sfx('swish'); if (e.k === 'jump' && e.i !== S.me) S.sfx('jump'); if (e.k === 'hit') { S.sfx('hit'); const [x] = pos(S, e.i); S.fx.burst(x, 720, ['#fff', MUSTARD], 10, 260); } },
  draw(c, S) {
    S.cache('bg', (c) => { c.fillStyle = '#4aa3df'; c.fillRect(0, 0, 1600, 900); c.fillStyle = '#67b7ea'; for (let i = 0; i < 12; i++) { c.beginPath(); c.moveTo(800, 330); const a = i * 0.5236; c.arc(800, 330, 1200, a, a + 0.26); c.fill(); } c.fillStyle = '#f2b35e'; c.fillRect(0, 735, 1600, 200); c.fillStyle = '#e39d43'; for (let i = 0; i < 9; i++) c.fillRect(i * 190 - 20, 735, 8, 170); c.fillStyle = INK; c.fillRect(0, 731, 1600, 7); });
    const ph = S.s.h[0][0] / 1000 * Math.PI * 2, cy = Math.cos(ph), front = Math.sin(ph) < 0, my = 420 + cy * 300;
    const rope = () => { c.lineCap = 'round'; const p = new Path2D(`M78 430 C 380 ${430 + (my - 430) * 1.33} 1220 ${430 + (my - 430) * 1.33} 1522 430`); c.strokeStyle = INK; c.lineWidth = front ? 21 : 15; c.stroke(p); c.strokeStyle = front ? '#fff3c4' : '#d9b76a'; c.lineWidth = front ? 12 : 8; c.stroke(p); };
    c.fillStyle = `rgba(29,34,51,${0.12 + 0.16 * Math.max(0, cy)})`; c.beginPath(); c.ellipse(800, 762, 640, 11, 0, 0, 7); c.fill();
    if (!front) rope();
    S.s.p.forEach(([, y0, , st, lives], i) => { const j = i === S.me ? (S.t - (S.v.jump ?? -9)) / 0.56 : -1, y = i === S.me && S.v.jump !== undefined ? (j > 0 && j < 1 ? Math.sin(j * Math.PI) * 105 : 0) : y0;
      const [x, r, dy, step] = pos(S, i), gy = 735 + dy - r * 0.95; if (st === 1) { char(c, S.seats[i], x, gy + r * 0.3, r * 0.8, { mood: 'dead', alpha: 0.35, px: S.px }); return; } if (i === S.me) { c.beginPath(); c.ellipse(x, 744 + dy, r * 1.2, r * 0.35, 0, 0, 7); c.fillStyle = '#fff'; c.fill(); } char(c, S.seats[i], x, gy - y, r, { mood: st === 2 ? 'dizzy' : y > 5 ? 'happy' : 'ok', sq: y > 5 ? 1.06 : 1, face: x > 800 ? -1 : 1, px: S.px }); for (let k = 0; k < lives; k++) heart(c, x + (k - (lives - 1) / 2) * r * 0.55, gy - y - r * 2.3, Math.max(8, r * 0.2)); if (step >= 120 || i === S.me) label(c, i === S.me && step < 120 ? 'Du' : short(S, i, 9), x, gy + r * 1.5, 32, i === S.me ? '#ffe27a' : '#fff', S.px); });
    if (front) rope();
    for (const x of [70, 1530]) { box(c, x - 14, 330, 28, 410, 8, TOMATO, INK, 6); circle(c, x, 430, 24, MUSTARD, INK, 6); }
    S.top(420, (c) => text(c, String(S.s.q), 800, S.zoom ? 110 : 170, 170, { fill: '#fff', stroke: INK, sw: 24 }));
  },
};
