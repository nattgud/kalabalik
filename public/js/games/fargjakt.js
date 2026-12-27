import { stamp, INK, box, circle, char, text, label, MUSTARD, TOMATO, TEAL, SKY, PINK } from '../art.js';
import { tags } from '../stage.js';
import { FARG } from '../kamera.js';
const MED = ['', '#ffc233', '#cfd6ea', '#d99a5b'];
export default {
  bg: '#5b6272', ghost: 0.85, noOut: true, follow: true, near: [760, 700],
  ev(e, S) { if (e.k === 'ny') S.sfx('go'); if (e.k === 'klar') S.sfx('bell'); if (e.k === 'hitt') { const p = S.s.p[e.i]; S.sfx('good'); if (p) S.fx.burst(p[0], p[1] - S.init.r, [MUSTARD, '#fff', TEAL, SKY, PINK, TOMATO], 16, 320, { k: 'conf', g: 400, l: 0.9 }); } },
  draw(c, S) {
    const s = S.s, r = S.init.r, list = [], F = FARG[s.f];
    // Rummet är grått med flit: TV:n ska inte gå att använda som svar
    S.cache('rum', (c) => { c.fillStyle = '#5b6272'; c.fillRect(0, 0, 1600, 900); c.fillStyle = '#666e80'; for (let i = 0; i < 1600; i += 160) c.fillRect(i, 0, 80, 620); c.fillStyle = '#474d5b'; c.fillRect(0, 620, 1600, 280); c.fillStyle = '#3c414d'; c.fillRect(0, 612, 1600, 14); });
    for (const [i, [x, y, , , pl, po, fi]] of s.p.entries()) {
      const hopp = pl ? Math.abs(Math.sin(S.t * 8 + i)) * r * 0.25 : 0, leta = !pl && s.g && !s.k; stamp(c, 'fgs' + r, x, y + r * 1.02, r * 2.4, r * 0.8, (q) => { q.fillStyle = 'rgba(20,24,34,.35)'; q.beginPath(); q.ellipse(0, 0, r, r * 0.3, 0, 0, 7); q.fill(); });
      char(c, S.seats[i], x + (leta ? Math.sin(S.t * 5 + i * 2) * r * 0.12 : 0), y - hopp, r, { mood: pl ? 'happy' : s.k ? 'dizzy' : 'ok', face: leta && Math.sin(S.t * 2.5 + i) < 0 ? -1 : 1, px: S.px });
      if (pl) stamp(c, `plats${Math.min(pl, 4)}|${pl}|${r}`, x + r * 0.75, y - r * 0.95, r * 1.5, r * 1.5, (q) => { circle(q, 0, 0, r * 0.62, MED[pl] || '#fff1d6', INK, 5); text(q, String(pl), 0, r * 0.05, r * 0.85, {}); }); else if (leta) stamp(c, 'lupp' + r, x + r * 0.8, y + r * 0.1, r * 1.3, r * 1.3, (q) => { q.strokeStyle = INK; q.lineWidth = r * 0.24; q.lineCap = 'round'; q.beginPath(); q.moveTo(r * 0.1, r * 0.1); q.lineTo(r * 0.45, r * 0.45); q.stroke(); circle(q, -r * 0.12, -r * 0.12, r * 0.32, '#dfe6f2', INK, 5); });
      if (s.k && fi && S.n <= 18) label(c, `+${fi}`, x, y - r * 1.9, S.n <= 12 ? 54 : 42, '#ffe27a', S.px); list.push([i, x, y + r * 1.14 + 16 * S.nk + 6]); if (S.n <= 18) label(c, `${po} p`, x, y + r * 1.14 + 50 * S.nk + 6, 30 * Math.min(1.2, S.nk), '#dfe6f2', S.px);
    }
    tags(c, S, list);
    S.top(1050, (c) => stamp(c, `skylt${s.g ? s.f : 'x'}`, 800, 120, 1080, 224, (c) => { box(c, -520, -100, 1040, 200, 44, '#fff1d6', INK, 10); text(c, s.g ? 'Rikta kameran mot något' : 'Vänta på färgen …', 0, -62, 44, { fill: '#4a5060', max: 960 }); text(c, s.g ? F.namn : '?', 0, 32, 112, { max: 960 }); }));
    S.top(1050, (c) => label(c, s.g ? F.tips : `Färg ${s.r} av 5`, 800, 268, 40, '#fff', S.px));
  },
};
