import { short } from '../stage.js';
import { perf, canvas, INK, COLORS, box, char, label, shade, MUSTARD } from '../art.js';
function tower(c, S, i, x, w, base, bh, show, big, top = 80) {
  const b = S.v.b[i], [sx, fl, wait] = S.s.p[i], n = b.length - 1, drop = i === S.me ? S.v.drop : null, col = COLORS[S.seats[i].c], half = w * (big ? 0.33 : 0.42), key = 'cam' + i, want = Math.max(0, b.length - show); S.v[key] = (S.v[key] ?? want) + (want - (S.v[key] ?? want)) * Math.min(1, S.dt * 6); const cam = S.v[key];
  // Själva tornet ändras sällan: spara det som bild och måla om bara när en kloss landar eller kameran rör sig
  const T = (S.v.im = S.v.im || {}), px = perf.px, sig = `${n}|${b[n][0]}|${b[n][1]}|${cam.toFixed(2)}|${px}|${x}|${w}`, tx = Math.round((x - w / 2) * px), ty = Math.round(top * px); let im = T[i];
  if (!im || im.sig !== sig) {
    const cw = Math.ceil(w * px), chh = Math.ceil((base - top + 4) * px); if (!im || im.width !== cw || im.height !== chh) im = T[i] = canvas(cw, chh); im.sig = sig; const q = im.getContext('2d'); q.setTransform(1, 0, 0, 1, 0, 0); q.clearRect(0, 0, cw, chh); q.setTransform(px, 0, 0, px, -tx, -ty); blocks(q);
  }
  c.drawImage(im, tx / px, ty / px, im.width / px, im.height / px);
  function blocks(c) { for (let k = Math.max(0, Math.floor(cam) - 1); k < b.length; k++) { const [bx, bw] = b[k], y = base - (k - cam + 1) * bh; const ww = bw / 1000 * half, cx = x + bx / 1000 * half; box(c, cx - ww / 2, y, ww, bh, big ? 7 : 3, k ? shade(col, ((k * 37) % 5) / 5 * 0.4 - 0.12) : '#7a8699', INK, big ? 5 : 3); } }
  // Den egna klossen faller direkt vid trycket. Bilden ligger lite efter: visa ingen ny kloss förrän den hör till rätt våning.
  if (drop && performance.now() - drop.t > 1000) S.v.drop = null;
  const X = drop ? drop.x : sx, up = drop ? 0.5 * Math.max(0, 1 - (performance.now() - drop.t) / 80) : 0.5;
  if (drop || (!wait && fl === n)) { const tw = b[b.length - 1][1] / 1000 * half; box(c, x + X / 1000 * half - tw / 2, base - (b.length - cam + 1) * bh - bh * up, tw, bh, big ? 7 : 3, '#fff', INK, big ? 5 : 3); }
  label(c, String(n), x, top + (big ? 40 : 26), big ? 80 : w < 120 ? 44 : 60, n === S.v.top && n ? '#ffe27a' : '#fff', S.px);
}
export default {
  bg: '#5b7bd5', far: 900, follow: true, near: [520, 850], focus: () => [280, 482], // liten skärm: visa det egna tornet stort
  start(S) { S.v.b = S.init.b.map((b) => b.slice()); },
  press(S) { const p = S.s?.p?.[S.me]; if (p && !p[2] && !S.v.drop && p[1] === S.v.b[S.me].length - 1) S.v.drop = { x: p[0], t: performance.now() }; },
  ev(e, S) { if (e.i === S.me && (e.k === 'blk' || e.k === 'topple')) S.v.drop = null; const f = (S.v.at || [])[e.i]; if (e.k === 'blk') { const b = S.v.b[e.i]; b.length = Math.min(b.length, e.n); while (b.length <= e.n) b.push(e.b); if (e.i === S.me || S.me < 0) S.sfx('lock'); } if (e.k === 'topple') { S.v.b[e.i] = e.b; S.sfx('fall'); if (f) S.fx.burst(f[0], f[1], [COLORS[S.seats[e.i].c], '#fff'], 12, 260, { g: 600 }); } if (e.k === 'perfect') { if (e.i === S.me || S.me < 0) S.sfx('coin'); if (f) S.fx.text(f[0], f[1] - 40, S.n > 12 && e.i !== S.me ? '★' : 'Perfekt!', '#ffe27a', 40); } },
  draw(c, S) {
    S.cache('bg', (c) => { const g = c.createLinearGradient(0, 0, 0, 900); g.addColorStop(0, '#5b7bd5'); g.addColorStop(1, '#f6b7a0'); c.fillStyle = g; c.fillRect(0, 0, 1600, 900); c.fillStyle = 'rgba(255,255,255,.35)'; for (let i = 0; i < 8; i++) { c.beginPath(); c.ellipse((i * 263) % 1600, 180 + (i * 131) % 420, 90, 24, 0, 0, 7); c.fill(); } c.fillStyle = '#4a8f5c'; c.fillRect(0, 780, 1600, 120); c.fillStyle = INK; c.fillRect(0, 777, 1600, 7); });
    S.v.top = Math.max(...S.v.b.map((b) => b.length - 1)); S.v.at = []; const own = S.me >= 0, x0 = own ? 560 : S.n > 14 ? 200 : 20, W = 1580 - x0, o = [...S.seats.keys()].filter((i) => i !== S.me), two = o.length > (own ? 8 : 14), per = two ? Math.ceil(o.length / 2) : o.length;
    if (own) { box(c, 20, 84, 520, 796, 26, 'rgba(255,255,255,.18)', INK, 5); tower(c, S, S.me, 280, 520, 780, 56, 8, true); S.v.at[S.me] = [280, 300]; char(c, S.seats[S.me], 280, 836, 40, { px: S.px }); }
    const w = Math.min(230, W / per); if (two) { c.fillStyle = '#4a8f5c'; c.fillRect(x0 - 10, 388, W + 40, 82); c.fillStyle = INK; c.fillRect(x0 - 10, 385, W + 40, 6); }
    o.forEach((i, k) => { const ln = Math.floor(k / per), cnt = Math.min(per, o.length - ln * per), x = x0 + W / 2 + (k % per - (cnt - 1) / 2) * w, top = two ? 14 + ln * 462 : 80, base = two ? 388 + ln * 408 : 780, bh = two ? 34 : Math.min(44, Math.max(26, w * 0.24)), show = Math.floor((base - top - 60) / bh) - 2; tower(c, S, i, x, w, base, bh, show, false, top); S.v.at[i] = [x, base - Math.min(show, S.v.b[i].length) * bh]; const r = Math.min(two ? 30 : 38, w * 0.36); char(c, S.seats[i], x, base + r + 14, r, { px: S.px, mood: S.v.b[i].length - 1 === S.v.top ? 'happy' : 'ok' }); if (w >= 130) label(c, short(S, i, 9), x, base + r * 2.5 + 14, 30, '#fff', S.px); });
    void MUSTARD;
  },
};
