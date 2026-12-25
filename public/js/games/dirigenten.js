import { stamp, INK, box, circle, char, label, text, MUSTARD, TOMATO, perf } from '../art.js';
import { tags } from '../stage.js';
const kom = (v) => Math.abs(v).toFixed(1).replace('.', ',');
export default {
  bg: '#5b1f3a', ghost: 0.85, follow: true, near: [760, 640],
  ev(e, S) {
    if (e.k === 'spela') S.groove(e.b, e.n, e.r, e.a, e.om); if (e.k === 'bäst') { S.sfx(e.i >= 0 ? 'good' : 'boo'); const p = S.s.p[e.i]; if (p) S.fx.burst(p[0], p[1], [MUSTARD, '#fff', TOMATO], 22, 380, { k: 'conf', g: 400, l: 1 }); }
  },
  draw(c, S) {
    const s = S.s, r = S.init.r, v = S.v, W = S.vagg(), nu = W && s.a && ['in', 'spela', 'tyst'].includes(s.s) ? (W - s.a) * s.b / 60000 : null, st = nu === null ? s.s : nu < 0 ? 'in' : nu < s.n ? 'spela' : 'tyst', on = st === 'spela', quiet = st === 'tyst' || st === 'svar', show = st === 'show'; if (v.st !== s.s) { v.st = s.s; v.t0 = S.t - s.q; } // slagen räknas från när orkestern började, så att de rör sig mjukt
    const beat = on ? nu ?? Math.max(0, (S.t - v.t0) * s.b / 60) : 0, k = on ? beat % 1 : 0, pulse = on ? Math.max(0, 1 - k * 2.4) : 0;
    const sal = (dark) => (c) => {
      c.fillStyle = dark ? '#2a1730' : '#7a2446'; c.fillRect(0, 0, 1600, 900); c.fillStyle = dark ? '#1f1026' : '#641b38'; for (let x = 0; x < 1600; x += 100) c.fillRect(x, 0, 46, 420); c.fillStyle = dark ? '#4a3440' : '#c98a55'; c.fillRect(0, 400, 1600, 500); c.fillStyle = dark ? '#3e2b36' : '#b87b48'; for (let y = 460; y < 900; y += 74) c.fillRect(0, y, 1600, 6);
      for (const m of [0, 1]) { c.save(); if (m) { c.translate(1600, 0); c.scale(-1, 1); } c.beginPath(); c.moveTo(0, 0); c.lineTo(250, 0); c.quadraticCurveTo(210, 260, 40, 430); c.lineTo(0, 440); c.closePath(); c.fillStyle = dark ? '#5e1524' : '#d8324a'; c.fill(); c.strokeStyle = INK; c.lineWidth = 7; c.stroke(); c.restore(); }
    }; if (quiet) S.cache('släckt', sal(true)); else S.cache('tänt', sal(false));
    const w = st === 'in' ? 'Gör dig redo …' : on ? 'Slå takten!' : quiet ? 'Håll takten!' : s.w >= 0 ? S.seats[s.w].name : 'Ingen slog', z = perf.lite ? 1 : 1 + pulse * 0.09;
    const sign = () => S.top(880, (c) => {
      c.save(); c.translate(800, 104); c.scale(z, z); stamp(c, 'skylt' + w + show, 0, 0, 890, 200, (c) => { box(c, -430, -84, 860, 168, 24, show ? '#ffe27a' : quiet ? '#3b4a8c' : MUSTARD, INK, 10); text(c, w, 0, 6, 104, { fill: show ? INK : '#fff', stroke: show ? undefined : INK, sw: 18, max: 780 }); }); c.restore();
      // En prick per slag: när alla är tända tystnar orkestern
      if (on) for (let i = 0; i < s.n; i++) circle(c, 800 + (i - (s.n - 1) / 2) * 62, 236, i === Math.floor(beat) ? 25 : 20, i <= beat ? '#ffe27a' : '#3d1427', INK, 6); else { box(c, 540, 206, 520, 60, 28, '#fff1d6', INK, 5); text(c, quiet ? 'Musiken är tyst. Fortsätt!' : show ? `Rätt takt: ${s.b} slag i minuten` : `Takt ${s.r} av 4`, 800, 238, 36, { max: 480 }); }
    }); const list = [];
    s.p.map((p, i) => [i, p]).sort((a, b) => a[1][1] - b[1][1]).forEach(([i, [x, y, , , e]]) => {
      stamp(c, 'ds' + r, x, y + r * 1.02, r * 2.4, r * 0.9, (q) => { q.fillStyle = 'rgba(29,34,51,.25)'; q.beginPath(); q.ellipse(0, 0, r, r * 0.34, 0, 0, 7); q.fill(); }); if (i === S.me) { c.beginPath(); c.ellipse(x, y + r * 1.02, r * 1.35, r * 0.5, 0, 0, 7); c.strokeStyle = '#fff'; c.lineWidth = 6; c.stroke(); }
      const won = show && i === s.w, bad = show && e === 99; char(c, S.seats[i], x, y - pulse * r * 0.16 - (won ? Math.abs(Math.sin(S.t * 9)) * r * 0.5 : 0), r, { mood: bad ? 'dizzy' : won ? 'happy' : 'ok', px: S.px });
      // Taktpinnen slår bara medan orkestern spelar. I tystnaden får ingen se de andras takt.
      const a = on ? -0.5 + Math.cos(k * 6.283) * 0.55 : -0.5, X = x + r * 0.9, Y = y + r * 0.25; const vr = perf.lite ? Math.round(a * 8) / 8 : a; const pinne = (q) => { q.lineCap = 'round'; q.strokeStyle = INK; q.lineWidth = r * 0.2; q.beginPath(); q.moveTo(0, 0); q.lineTo(r * 0.95, -r * 0.35); q.stroke(); q.strokeStyle = '#fff'; q.lineWidth = r * 0.09; q.stroke(); circle(q, 0, 0, r * 0.17, '#fff1d6', INK, 4); }; if (perf.lite) stamp(c, `pinne${r}|${vr}`, X, Y, r * 2.4, r * 2.4, (q) => { q.rotate(vr); pinne(q); }); else { c.save(); c.translate(X, Y); c.rotate(a); stamp(c, 'pinne' + r, 0, 0, r * 2.4, r * 2.4, pinne); c.restore(); }
      if (show) label(c, bad ? 'Tyst' : Math.abs(e) < 0.05 ? 'Perfekt' : `${e > 0 ? '+' : '−'}${kom(e)} %`, x, y - r * 1.95, S.n <= 8 ? 44 : S.n <= 18 ? 34 : 30, bad ? '#ffb4a8' : won ? '#ffe27a' : '#fff', S.px); list.push([i, x, y + r * 1.72]);
    });
    tags(c, S, list); sign();
  },
};
