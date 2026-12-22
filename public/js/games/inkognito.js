import { INK, MUSTARD, char, label } from '../art.js';
import { crowd } from '../stage.js';
// Ingen märks ut: man ska själv lista ut vem man är. Först när någon åker ut (eller vinner) syns det riktiga utseendet.
export default {
  bg: '#e8c98f',
  ev(e, S) {
    if (e.k === 'dash') S.sfx('dash'); if (e.k === 'oj') { S.sfx('bump'); S.fx.text(e.x, e.y - 60, 'Aj!', '#fff', 40); S.fx.burst(e.x, e.y, ['#fff'], 6, 180); } if (e.k === 'hem') { S.sfx('puff'); S.fx.burst(e.x, e.y, ['#fff', '#f6e3bd'], 9, 150); }
    if (e.k === 'ut') { S.sfx('hit'); S.fx.burst(e.x, e.y, ['#fff', MUSTARD, '#ff5a43'], 20, 320); S.fx.ring(e.x, e.y, '#fff', 130, 0.5); (S.v.out ||= []).push({ ...e, t: 0 }); }
  },
  draw(c, S) {
    const r = S.init.r, s = S.s, k = s.k.join(), look = S.v.k === k ? S.v.look : (S.v.k = k, S.v.look = { c: s.k[0], h: s.k[1], name: '' });
    S.cache('bg', (c) => {
      c.fillStyle = '#e8c98f'; c.fillRect(0, 0, 1600, 900); for (let y = 0; y < 19; y++) for (let x = -1; x < 21; x++) { c.fillStyle = ['#e3c082', '#ecd09b', '#e6c68b', '#dfba79'][(x * 7 + y * 13 + 40) % 4]; c.beginPath(); c.roundRect(x * 80 + (y % 2) * 40 + 3, y * 48 + 3, 74, 42, 10); c.fill(); }
      c.beginPath(); c.roundRect(26, 80, 1548, 804, 26); c.strokeStyle = INK; c.lineWidth = 12; c.stroke(); c.strokeStyle = '#fff1d6'; c.lineWidth = 5; c.stroke();
    });
    crowd(c, S, r, { who: (i) => (s.e && i < S.n ? S.seats[i] : look), names: !!s.e });
    if (S.v.out) S.v.out = S.v.out.filter((o) => { o.t += S.dt; const up = Math.min(1, o.t / 0.35), a = Math.min(1, (2.3 - o.t) * 2); if (a <= 0) return false; c.globalAlpha = a; const y = Math.max(190, o.y - 70 * up); char(c, S.seats[o.i], o.x, y, r * (1 + 0.35 * up), { mood: 'dizzy', px: S.px }); label(c, `${S.seats[o.i].name} är ute!`, Math.max(230, Math.min(1370, o.x)), y + r * 2.3, 44, '#ffe27a', S.px); c.globalAlpha = 1; return true; });
  },
};
