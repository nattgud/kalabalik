import { stamp, INK, box, circle, poly, char, label, text, MUSTARD, TOMATO, SKY } from '../art.js';
import { tags } from '../stage.js';
export default {
  bg: '#f3b873', ghost: 0.85, follow: true, near: [760, 640],
  ev(e, S) {
    if (e.k === 'snart' && S.me < 0) S.v.hord = S.vid(['boom', 'go'], e.a); if (e.k === 'now') { if (S.me < 0 && !S.v.hord) { S.sfx('boom'); S.sfx('go'); } S.v.hord = false; } // spelarens egen mobil smäller själv (pads.js)
    if (e.k === 'fel') { const p = S.s.p[e.i]; S.sfx('bad'); if (p) S.fx.text(p[0], p[1] - S.init.r * 2, 'För tidigt!', '#ffd0c8', S.n <= 12 ? 44 : 34); } if (e.k === 'skott') { const p = S.s.p[e.i]; S.sfx('puff'); if (p) S.fx.burst(p[0] + S.init.r, p[1] - S.init.r, [SKY, '#fff'], 8, 260); }
    if (e.k === 'bäst' && e.i >= 0) { const p = S.s.p[e.i]; S.sfx('good'); S.fx.burst(p[0], p[1], [MUSTARD, '#fff', TOMATO], 22, 380, { k: 'conf', g: 400, l: 1 }); }
  },
  draw(c, S) {
    const s = S.s, r = S.init.r, W = S.vagg(), v = S.v, go = s.s === 'go' || (s.s === 'wait' && s.a > 0 && W !== null && W >= s.a), show = s.s === 'show'; if (go && !v.go) v.pop = 1; v.go = go; S.hush(S.run && (s.s === 'wait' || go)); v.pop = Math.max(0, (v.pop || 0) - S.dt * 3);
    const stad = (c) => {
      const g = c.createLinearGradient(0, 0, 0, 400); g.addColorStop(0, '#f58f4e'); g.addColorStop(1, '#ffd89a'); c.fillStyle = g; c.fillRect(0, 0, 1600, 400); circle(c, 800, 330, 130, '#fff0b8'); c.fillStyle = '#e3a765'; c.fillRect(0, 360, 1600, 540); c.fillStyle = '#d59654'; for (let i = 0; i < 40; i++) { c.beginPath(); c.ellipse((i * 397) % 1600, 420 + (i * 131) % 460, 46, 9, 0, 0, 7); c.fill(); }
      for (const [x, w, h, col, t] of [[-20, 300, 250, '#a9573b', 'SALOON'], [1320, 300, 250, '#7d6a4a', 'BANK']]) { box(c, x, 370 - h, w, h, 6, col, INK, 7); box(c, x + 24, 370 - h + 24, w - 48, 62, 8, '#fff1d6', INK, 5); text(c, t, x + w / 2, 370 - h + 57, 46); for (const k of [0.27, 0.73]) box(c, x + w * k - 28, 370 - h + 112, 56, 60, 4, '#ffe27a', INK, 5); }
    }; if (go) S.cache('smäll', (c) => { stad(c); c.globalAlpha = 0.35; c.fillStyle = '#ff3b2f'; c.fillRect(0, 0, 1600, 900); c.globalAlpha = 1; }); else S.cache('stad', stad);
    // Skylten i mitten säger allt
    const w = s.s === 'in' ? 'Sänk mobilen!' : go ? 'DRA!' : s.s === 'wait' ? 'Vänta på smällen' : !s.r ? 'Bra provat!' : s.w >= 0 ? S.seats[s.w].name : 'Ingen vann', z = 1 + v.pop * 0.3; 
    const sign = () => S.top(880, (c) => { c.save(); c.translate(800, go ? 190 : 112); c.scale(z, z); if (go) { stamp(c, 'pang', 0, 0, 960, 380, (q) => { const P = []; for (let i = 0; i < 28; i++) { const a = i / 28 * 6.283, k = i % 2 ? 0.72 : 1; P.push([Math.cos(a) * 460 * k, Math.sin(a) * 175 * k]); } poly(q, P, MUSTARD, INK, 10); text(q, w, 0, 8, 200, { fill: '#fff', stroke: INK, sw: 28 }); }); } else stamp(c, 'skylt' + w + show, 0, 0, 890, 220, (c) => { box(c, -430, -92, 860, 184, 24, show ? '#ffe27a' : s.s === 'wait' ? '#d8402f' : '#3d8bff', INK, 10); text(c, w, 0, 6, 116, { fill: show ? INK : '#fff', stroke: show ? undefined : INK, sw: 18, max: 780 }); }); c.restore();
    if (!go) { const u = s.r ? `Duell ${s.r} av 5` : 'Provskott – räknas inte'; const b = s.r ? 280 : 470; box(c, 800 - b / 2, 200, b, 60, 28, '#fff1d6', INK, 5); text(c, u, 800, 232, 40); } });
    const list = [];
    s.p.map((p, i) => [i, p]).sort((a, b) => a[1][1] - b[1][1]).forEach(([i, [x, y, , , ms, got, pts, ok]]) => {
      const drawn = ms > 0, bad = ms < 0; stamp(c, 'vs' + r, x, y + r * 1.02, r * 2.4, r * 0.9, (q) => { q.fillStyle = 'rgba(29,34,51,.25)'; q.beginPath(); q.ellipse(0, 0, r, r * 0.34, 0, 0, 7); q.fill(); }); if (i === S.me) { c.beginPath(); c.ellipse(x, y + r * 1.02, r * 1.35, r * 0.5, 0, 0, 7); c.strokeStyle = '#fff'; c.lineWidth = 6; c.stroke(); }
      char(c, S.seats[i], x, y - (show && i === s.w ? Math.abs(Math.sin(S.t * 9)) * r * 0.5 : 0), r, { mood: bad ? 'dizzy' : drawn ? 'happy' : 'ok', px: S.px });
      // Vattenpistolen: i hölstret tills man drar
      const g = drawn || bad ? 1 : 0; const rot = g ? (bad ? 1.1 : -0.35) : 1.45; stamp(c, `pistol${r}|${rot}`, x + r * 0.95, y + (g ? -r * 0.35 : r * 0.55), r * 1.9, r * 1.9, (q) => { q.rotate(rot); box(q, -r * 0.3, -r * 0.25, r * 0.95, r * 0.34, r * 0.1, '#3ddc84', INK, 4); poly(q, [[-r * 0.28, 0], [0, 0], [-r * 0.12, r * 0.5], [-r * 0.4, r * 0.46]], '#ff8a3d', INK, 4); });
      const t = bad ? 'Miss' : show ? (drawn ? `${ms} ms` : 'Sov') : s.s === 'in' && !ok ? 'Sänk!' : s.s === 'in' ? 'Redo' : ''; if (t) label(c, t, x, y - r * 1.95, S.n <= 8 ? 42 : S.n <= 18 ? 32 : 28, bad || (show && !drawn) || (s.s === 'in' && !ok) ? '#ffb4a8' : s.s === 'in' ? '#9dffb0' : show && i === s.w ? '#ffe27a' : '#fff', S.px);
      if (show && s.r && S.n <= 18) label(c, `${got ? '+' + got : '0'}  (${pts})`, x, y + r * 0.2 + r, 30, '#9dffb0', S.px); list.push([i, x, y + r * 1.72]);
    });
    tags(c, S, list); sign();
  },
};
