// Den egna figuren svarar direkt på tummen. Mobilen räknar själv fram sin figur från serverns senaste läge
// plus allt man tryckt sedan dess, och jämnar ut skillnaden. Servern avgör fortfarande allt.
// Servern skickar 'me' inuti varje bild: { q: senast mottagna inmatning, s: läget (spelets selfAt(i)), h: 1 när spelet står still }.
const ease = (k, dt) => 1 - Math.pow(1 - Math.min(1, k / 30), dt * 30); // samma mjukhet som serverns steg, oavsett steglängd
// Labyrintens väggar (Strömavbrott), samma regler som push() i server/games/stromavbrott.js
function maze({ m: { w, x0, y0, s: z, cols, rows, t } }, b, r) {
  const cx = Math.floor((b.x - x0) / z), cy = Math.floor((b.y - y0) / z);
  for (let y = cy - 1; y <= cy + 1; y++) for (let x = cx - 1; x <= cx + 1; x++) for (const k of [1, 2]) {
    const out = x < -1 || y < -1 || x >= cols || y >= rows; if (out || !((x < 0 ? (k === 1 && y >= 0) : y < 0 ? k === 2 : +w[y * cols + x] & k))) continue;
    const X = x0 + (x + 1) * z, Y = y0 + (y + 1) * z, px = Math.max(k === 1 ? X - t : X - z - t, Math.min(X + t, b.x)), py = Math.max(k === 1 ? Y - z - t : Y - t, Math.min(Y + t, b.y)), dx = b.x - px, dy = b.y - py, d = Math.hypot(dx, dy); if (d >= r || d < 0.01) continue;
    b.x = px + dx / d * r; b.y = py + dy / d * r; const v = (b.vx * dx + b.vy * dy) / d; if (v < 0) { b.vx -= v * dx / d; b.vy -= v * dy / d; }
  }
}
const M = {
  // Alla spel med spak: samma rörelser som Arena.physics i server/games/base.js
  arena: {
    read: ([x, y, vx, vy, a, z, vz, stun, dash, cd, sp, box, lamp, gx = 0, gy = 0]) => ({ x, y, vx, vy, a, z, vz, stun, dash, cd, sp, box, lamp, gx, gy }),
    press(s, e, o) {
      if (o.maze) { if (e.d) s.lamp ^= 1; return null; } if (!e.d || s.stun > 0) return null;
      if (e.icon === 'dash' && s.cd <= 0) { s.vx += Math.cos(s.a / 57.2958) * o.dashV; s.vy += Math.sin(s.a / 57.2958) * o.dashV; s.cd = o.dashCd; s.dash = 0.28; return 'dash'; }
      if (e.icon === 'up' && s.z <= 0) { s.vz = o.jumpV || 500; s.z = 0.1; return 'jump'; } return null;
    },
    step(s, m, dt, o, w) {
      s.vx += s.gx * dt; s.vy += s.gy * dt; // lutningen (Flotten)
      s.cd -= dt; s.stun -= dt; s.dash -= dt; const free = s.stun <= 0, k = ease(o.grip * (s.dash > 0 ? 0.25 : 1), dt), l = Math.max(1, Math.hypot(m.x, m.y)), full = o.full && (Math.hypot(m.x, m.y) < 0.3 ? 0 : 1 / Math.hypot(m.x, m.y)), mx = o.full ? m.x * full : m.x / l, my = o.full ? m.y * full : m.y / l;
      s.vx += ((free ? mx * s.sp : 0) - s.vx) * k; s.vy += ((free ? my * s.sp : 0) - s.vy) * k; if (free && Math.hypot(mx, my) > 0.2) s.a = Math.atan2(my, mx) * 57.2958;
      s.x += s.vx * dt; s.y += s.vy * dt; if (s.z > 0) { s.vz -= 1700 * dt; s.z += s.vz * dt; if (s.z <= 0) s.z = s.vz = 0; }
      const push = (nx, ny, d) => { s.x += nx * d; s.y += ny * d; const v = s.vx * nx + s.vy * ny; if (v < 0) { s.vx -= v * nx; s.vy -= v * ny; } };
      if (o.maze) return maze(w.init, s, o.r);
      if (!o.solo) (w.p || []).forEach((q, i) => { if (i === w.me || q[3] === 1 || Math.abs((q[4] || 0) - s.z) > 40) return; const dx = s.x - q[0], dy = s.y - q[1], d = Math.hypot(dx, dy); if (d > 1 && d < o.r * 2) push(dx / d, dy / d, (o.r * 2 - d) / 2); });
      for (const c of w.init.cover || []) { const dx = s.x - c.x, dy = s.y - c.y, d = Math.hypot(dx, dy); if (d > 1 && d < o.r + c.r) push(dx / d, dy / d, o.r + c.r - d); }
      if (s.box) {
        const [a, b, c, d] = s.box; if (s.x < a + o.r) push(1, 0, a + o.r - s.x); if (s.x > c - o.r) push(-1, 0, s.x - c + o.r); if (s.y < b + o.r) push(0, 1, b + o.r - s.y); if (s.y > d - o.r) push(0, -1, s.y - d + o.r);
        if (w.init.cut) for (const [x, y, sx, sy] of [[a, b, 1, 1], [c, b, -1, 1], [a, d, 1, -1], [c, d, -1, -1]]) { const e = ((s.x - x) * sx + (s.y - y) * sy - w.init.cut) * 0.7071 - o.r; if (e < 0) push(0.7071 * sx, 0.7071 * sy, -e); }
      }
      if (o.rects) for (const [x0, y0, x1, y1] of w.init.vagg) { const dx = s.x - Math.max(x0, Math.min(x1, s.x)), dy = s.y - Math.max(y0, Math.min(y1, s.y)), d = Math.hypot(dx, dy); if (d < o.r && d >= 0.01) push(dx / d, dy / d, o.r - d); } // Kulans väggar
    },
    put(s, p, m, o) { p[2] = s.a; p[3] = s.stun > 0 ? 2 : s.dash > 0 ? 3 : 0; p[4] = Math.max(0, s.z); if (o.maze) p[5] = s.lamp; },
  },
  // Servitören: samma glid som slide() i server/games/servitoren.js. f är vinden
  bricka: {
    read: ([x, y, vx, vy, tx, ty, fx, fy]) => ({ x, y, vx, vy, tx, ty, fx, fy }), press: () => null,
    step(s, m, dt, o, w) {
      const [cx, cy] = w.init.c[w.me], l = Math.max(1, Math.hypot(m.x, m.y)), k = o.SNABB * dt, lim = (v) => Math.max(-k, Math.min(k, v)); s.tx += lim(m.x / l - s.tx); s.ty += lim(m.y / l - s.ty);
      s.vx += (o.LUT * s.tx + o.KUPA * (s.x - cx) / o.R + s.fx - o.FRIK * s.vx) * dt; s.vy += (o.LUT * s.ty + o.KUPA * (s.y - cy) / o.R + s.fy - o.FRIK * s.vy) * dt; s.x += s.vx * o.R * dt; s.y += s.vy * o.R * dt;
    },
    put(s, p) { p[4] = s.tx * 100; p[5] = s.ty * 100; },
  },
  // Lindansaren: samma balans som slide() i server/games/lindansaren.js. f är vinden och fågeln, h tiden man hänger i linan
  lina: {
    read: ([x, y, a, v, l, f, h]) => ({ x, y, a, v, l, f, h }), press: () => null,
    step(s, m, dt, o, w) {
      if (s.h > 0) { s.h -= dt; if (s.h <= 0) s.h = s.a = s.v = s.l = 0; return; } const [, y0, y1] = w.init.c[w.me], k = o.SNABB * dt; s.l += Math.max(-k, Math.min(k, Math.max(-1, Math.min(1, m.x)) - s.l)); s.v += (o.LUT * s.l + o.KUPA * s.a + s.f - o.FRIK * s.v) * dt; s.a += s.v * dt;
      if (Math.abs(s.a) > 1) { s.a = Math.sign(s.a); s.v = 0; } s.y = Math.max(y1, s.y + (y1 - y0) * o.FART * (1 - o.BROMS * Math.max(0, Math.min(1, (Math.abs(s.a) - 0.12) / 0.75))) * dt); // om man ramlar avgör servern
    },
    put(s, p) { p[2] = s.a * 40; p[3] = s.h > 0 ? 2 : 0; p[4] = s.l * 100; },
  },
  flaxa: {
    read: ([x, y, vy, t]) => ({ x, y, vy, t }), press(s, e) { if (!e.d) return null; s.vy = -470; return 'flap'; },
    step(s, m, dt) { s.t += dt; if (s.t > 1) s.vy += 1450 * dt; s.y += s.vy * dt; if (s.y < 95) { s.y = 95; s.vy = 0; } if (s.y > 845) { s.y = 845; s.vy = -560; } },
    put(s, p) { p[2] = Math.max(-35, Math.min(60, s.vy / 14)); }, ahead: 'g',
  },
  // Skutten: studsar på molnen, som glider nedåt med farten v. c är hur långt de har hunnit sedan serverns läge.
  skutten: {
    read: ([x, y, vx, vy, v]) => ({ x, y, vx, vy, v, c: 0, e: 0 }), press: () => null,
    step(s, m, dt, o, w) {
      const d = s.v * dt, y0 = s.y + d, r = o.r; s.c += d; s.e += dt; s.vx += (Math.max(-1, Math.min(1, m.x)) * o.FART - s.vx) * ease(10, dt); s.vy += o.G * dt; s.x += s.vx * dt; s.y = y0 + s.vy * dt; if (s.y < o.TAK) { s.y = o.TAK; s.vy = Math.max(0, s.vy); } if (s.x < 30 + r) { s.x = 30 + r; s.vx = 0; } if (s.x > 1570 - r) { s.x = 1570 - r; s.vx = 0; }
      if (s.vy > 0) for (const id in w.all?.g || {}) { const [x, y, wd, k] = w.all.g[id], gy = y + s.c; if (Math.abs(s.x - x) >= wd / 2 + r * o.KANT || y0 + r > gy + 6 || s.y + r < gy) continue; const v = k === 2 ? o.FJADER : o.HOPP, q = Math.min(dt, (s.y + r - gy) / s.vy); s.y = gy - r - v * q; s.vy = o.G * q - v; w.pop?.(k === 2 ? 'boing' : 'studs'); break; }
      // De andras huvuden: räkna fram var de är just nu
      if (s.vy > 120) for (const [i, q] of (w.p || []).entries()) { if (i === w.me || q[3] === 1) continue; const u = q[4] + o.G * s.e, y = q[1] + s.c + (q[4] + u) / 2 * s.e - s.y; if (y > r * 0.8 && y < r * 1.9 && Math.abs(q[0] + q[5] * s.e - s.x) < r * 1.2 && s.vy > u + 80) { s.vy = -o.HOPP; break; } }
    },
    put(s, p) { p[4] = s.vy; p[5] = s.vx; }, ahead: 'g',
  },
  // Fiskelyckan: kroken sjunker medan man håller inne. c är det som hänger på den (-1 = inget).
  fiske: {
    read: ([x, y, c]) => ({ x, y, c }), press: () => null,
    step(s, m, dt, o, w) { const { top, y1 } = w.init; if (s.c >= 0) { s.y -= o.up[s.c] * dt; if (s.y <= top) { s.y = top; s.c = -1; } } else s.y = Math.max(top, Math.min(y1 - 20, s.y + (m.d ? o.NER : -o.UPP) * dt)); },
    put(s, p) { p[4] = s.c; }, ahead: 'f',
  },
  // Månlandningen: v är farten nedåt, fu bränslet i sekunder
  mane: {
    read: ([x, y, v, fu, st, g]) => ({ x, y, v, fu, st, g }), press: () => null,
    step(s, m, dt, o, w) { if (s.st) return; s.on = m.d && s.fu > 0 ? 1 : 0; if (s.on) s.fu -= dt; s.v += (s.g - (s.on ? o.a : 0)) * dt; s.y = Math.min(w.init.y1 - o.r, s.y + s.v * dt); },
    put(s, p) { if (s.st) return; p[4] = s.v; p[5] = Math.max(0, s.fu / 2.7 * 100); p[6] = s.on || 0; },
  },
  // Lianen: samma svängning och flykt som i server/games/lianen.js. md: 0 gungar, 1 flyger, 2 har ramlat
  lian: {
    read: ([f, k, md, t, px, py, vx, vy, ox, oy]) => ({ f, k, md, t, px, py, vx, vy, ox, oy, x: 0, y: 0 }),
    press(s, e, o) { if (!e.d || s.md || s.t < 0.08) return null; const th = -o.A * Math.cos(o.W0 * s.t), om = o.A * o.W0 * Math.sin(o.W0 * s.t); s.md = 1; s.px = Math.sin(th) * o.L; s.py = Math.cos(th) * o.L; s.vx = o.L * om * Math.cos(th); s.vy = -o.L * om * Math.sin(th); return 'hopp'; },
    step(s, m, dt, o, w) {
      const swing = () => { const th = -o.A * Math.cos(o.W0 * Math.max(0, s.t)); s.px = Math.sin(th) * o.L; s.py = Math.cos(th) * o.L; };
      const e = Math.exp(-dt * 8); s.ox *= e; s.oy *= e; if (s.md === 0) { s.t += dt; swing(); } else if (s.md === 2) { s.t -= dt; if (s.t <= 0) { s.md = 0; s.t = 0; } } else {
        const x0 = s.px, y0 = s.py; s.vy += o.G * dt; s.px += s.vx * dt; s.py += s.vy * dt; if (x0 < o.D && s.px >= o.D) { const y = y0 + (s.py - y0) * (o.D - x0) / (s.px - x0); if (y > 15 && y < o.L + 62 && s.k < o.K - 1) { const gx = s.px + s.ox - o.D, gy = s.py + s.oy; s.k++; s.md = 0; s.t = o.GREPP; swing(); s.ox = gx - s.px; s.oy = gy - s.py; } }
      }
      const X = s.f % 2 ? 1455 - s.k * o.D : 145 + s.k * o.D; s.x = X + (s.f % 2 ? -1 : 1) * (s.px + s.ox); s.y = w.init.fl[s.f] + s.py + s.oy;
    },
    put(s, p) { p[3] = s.md === 2 ? 2 : s.md ? 3 : 0; p[4] = s.f; p[5] = s.k; },
  },
  rodljus: {
    read: ([x, v, st]) => ({ x, y: 0, v, st }), press: () => null,
    step(s, m, dt, o, w) { if (s.st > 0) { s.st -= dt; s.x = Math.max(w.init.x0, s.x - 430 * (w.init.k || 1) * dt); s.v = 0; return; } s.v += ((m.d ? 128 * (w.init.k || 1) : 0) - s.v) * ease(m.d ? 5 : 16, dt); s.x = Math.min(w.init.x1, s.x + s.v * dt); },
    put(s, p) { p[3] = s.st > 0 ? 2 : s.v > 20 ? 3 : 0; },
  },
  hinderbana: {
    read: ([f, s, h, vh, q, st, tm]) => ({ f, s, h, vh, q, st, tm, x: 0, y: 0 }), press(s, e) { if (e.d) s.q = 0.12; return null; },
    step(s, m, dt, o, w) {
      const { obs, x0, x1, floors } = w.init, at = (b) => (b.f % 2 ? x1 - b.x : b.x - x0), here = obs.filter((b) => b.f === s.f), G = () => { for (const b of here) { const d = Math.abs(s.s - at(b)); if (b.type === 'grop' && d < b.w / 2 - 5) return -999; if (b.type === 'mur' && d < b.w / 2 + 12 && s.h >= 48) return 54; } return 0; };
      if (s.st) { s.tm -= dt; if (s.st === 2) s.h -= 620 * dt; else if (s.tm <= 0) { s.st = 0; s.vh = 0; } } else {
        const g = G(); s.q -= dt; if (s.h <= g + 1 && s.q > 0 && s.vh <= 0) { s.vh = 670; s.q = 0; s.h = g + 1; w.pop?.('jump'); }
        s.vh -= 1900 * (s.vh > 0 && !m.d ? 1.9 : 1) * dt; s.h += s.vh * dt; let n = s.s + 235 * dt; for (const b of here) if (b.type === 'mur' && s.h < 50 && n + 26 > at(b) - b.w / 2 && s.s + 26 <= at(b) - b.w / 2 + 3) n = s.s; s.s = n;
        const e = G(); if (e !== -999 && s.h <= e) { s.h = e; s.vh = Math.max(0, s.vh); } if (s.s >= x1 - x0) { if (s.f < 3) { s.f++; s.s = 0; s.h = 150; s.vh = 0; } else s.s = x1 - x0; }
      }
      s.x = s.f % 2 ? x1 - s.s : x0 + s.s; s.y = floors[s.f] - s.h;
    },
    // Hoppet startar aldrig exakt samtidigt på servern som här. Därför äger mobilen sin egen hoppbåge, annars rycker figuren i varje hopp.
    // Servern avgör sträckan, träffar och fall, och tar över höjden om lägena skiljer sig en kvarts sekund efter landningen.
    keep(old, s, now, { init: { x0, x1, floors } }) {
      if (old.st || s.st) return; if (old.f !== s.f) { if (old.f === s.f + 1 && x1 - x0 - s.s < 45) Object.assign(s, old); return; } // nyss nere på nästa våning: hoppa inte tillbaka
      if (old.h < 0) return; if (old.vh === 0 && Math.abs(old.h - s.h) > 2) { s.wait = old.wait || now; if (now - s.wait > 250) return; }
      s.h = old.h; s.vh = old.vh; s.q = old.q; s.y = floors[s.f] - s.h;
    },
    put(s, p) { p[2] = s.f % 2 ? 180 : 0; p[3] = s.st; }, ahead: 'o',
  },
};
export class Own {
  constructor(o, init, me) { this.o = o; this.m = M[o.m]; this.w = { init, me, p: null }; this.in = []; this.m0 = { x: 0, y: 0, d: 0 }; this.now = { ...this.m0 }; this.s = null; this.ex = this.ey = 0; this.D = null; this.told = {}; }
  // Allt man gör: spak { q, x, y } eller knapp { q, d, icon }
  input(e, now) {
    e.t = now; this.in.push(e); if (this.in.length > 120) this.use(this.in.shift(), this.m0); this.use(e, this.now);
    if (e.d === undefined || !this.s || this.still) return null; const k = this.m.press(this.s, e, this.o); if (k) this.told[k] = now; return k;
  }
  use(e, m) { if (e.d === undefined) { m.x = e.x; m.y = e.y; } else m.d = e.d; }
  run(s, m, dt) { while (dt > 1e-4) { const h = Math.min(dt, 1 / 60); this.m.step(s, m, h, this.o, this.w); dt -= h; } }
  server(d, others, now) {
    if (this.D === null) this.D = now - d.T - 60;
    // Vilken av våra tidpunkter servern hunnit till: då den senast mottagna inmatningen skickades
    const a = this.in.find((e) => e.q === d.q); if (a && d.q !== this.ack) { this.ack = d.q; const v = a.t + 17 - d.T; this.D += (v - this.D) * (Math.abs(v - this.D) > 150 ? 1 : 0.15); }
    while (this.in.length && this.in[0].q <= d.q) this.use(this.in.shift(), this.m0); if (d.q && this.in.length > 80) this.in.shift();
    this.w.p = others; if (this.s && !this.still && !this.gone) this.run(this.s, this.now, Math.min(0.1, (now - this.last) / 1000)); this.last = now; this.still = !!d.h; if (!d.s) { this.gone ||= now; return; } this.gone = 0;
    const old = this.s, s = this.m.read(d.s), m = { ...this.m0 }; let t = d.T + this.D; this.at = t; t = Math.max(t, now - 450);
    if (this.m === M.hinderbana) this.run(s, m, 1e-3);
    if (!d.h) { for (const e of this.in) { if (e.t > t) { this.run(s, m, (e.t - t) / 1000); t = e.t; } this.use(e, m); if (e.d !== undefined) this.m.press(s, e, this.o); } this.run(s, m, Math.max(0, now - t) / 1000); }
    if (old && !d.h) this.m.keep?.(old, s, now, this.w);
    if (old) { this.ex += old.x - s.x; this.ey += old.y - s.y; if (Math.hypot(this.ex, this.ey) > 130) this.ex = this.ey = 0; } this.s = s; this.last = now; this.ahead = Math.max(0, Math.min(450, now - this.at)); this.got = now;
  }
  frame(now, p) { // p = figuren som servern visar den. Ger figuren som den ska ritas
    if (!this.s || p[3] === 1 || p[3] === 4) { if (p[3] === 1 || p[3] === 4) this.s = null; return null; } if (this.gone && now - this.gone > 600) { this.s = null; return null; }
    const dt = Math.min(0.1, Math.max(0, (now - this.last) / 1000)); this.last = now; const f = Math.exp(-dt * 11); this.ex *= f; this.ey *= f;
    if (!this.still && !this.gone && now - this.got < 500) { this.w.pop = (k) => { this.told[k] = now; this.pop = k; }; this.run(this.s, this.now, dt); this.w.pop = null; }
    const o = p.slice(); this.m.put(this.s, o, this.now, this.o); o[0] = this.s.x + this.ex; o[1] = this.s.y + this.ey; return o;
  }
  // Rörliga hinder visas vid samma tid som den egna figuren, annars hoppar man i fel ögonblick
  world(s, b, now) {
    const key = this.m.ahead; if (!key || !this.s || this.still || b.length < 2) return s; const a = b[b.length - 2], z = b[b.length - 1], T = Math.min(450, now - this.D - z.T), k = T / (z.T - a.T); if (!(k > -9)) return s;
    const f = (p, q) => { if (!p) return q; const dx = q[0] - p[0], dy = q[1] - p[1]; return Math.abs(dx) > 60 || Math.abs(dy) > 60 ? q : [q[0] + dx * k, q[1] + dy * k, ...q.slice(2)]; }, Z = z[key], A = a[key];
    return { ...s, [key]: Array.isArray(Z) ? Z.map((q, i) => f(A[i], q)) : Object.fromEntries(Object.keys(Z).map((i) => [i, f(A[i], Z[i])])) };
  }
  heard(k, now) { return now - (this.told[k] || -9e9) < 900; } // ljudet har redan spelats
}
