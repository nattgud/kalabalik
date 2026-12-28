// Scenen: tar emot lägen från servern, jämnar ut rörelserna och ritar minispelet.
import { perf, clearArt, free, stamp, drawn, ghost, COLORS, Fx, canvas, char, label, text, box, circle, INK, TEAM, BODY } from './art.js';
import { Predict, TURN } from './predict.js';
import { Clock, between } from './clock.js';
import { Own } from './own.js';
import { DRAW } from './games/index.js';
import { sfx, sfxVid, sikta, tystna, hush, groove } from './audio.js';
import { synk } from './synk.js';
import { ritaSabotage, sabotageHandelse } from './sabotage.js';
import { VERSION } from './config.js';
export const W = 1600, H = 900;
const TVMODE = new URLSearchParams(location.search).has('tv');
let LEVEL = /CrKey/.test(navigator.userAgent) ? 1 : 0; try { LEVEL = Math.max(LEVEL, Math.min(4, +localStorage.getItem('kalabalik.level') || 0)); } catch {}
if (LEVEL) perf.lite = true;

export class Stage {
  constructor(cv, { quiet = false, maxPx = 2, fixed = null } = {}) { this.cv = cv; this.c = cv.getContext('2d', { alpha: false }); this.quiet = quiet; this.maxPx = maxPx; this.fixed = fixed; this.q = 1; this.S = null; this.slow = 0; this.level(quiet ? 0 : LEVEL); }
  // Hinner skärmen inte med: först lättläge, sedan lägre upplösning. Nivån minns vi till nästa gång.
  level(n) { this.lv = n; this.q = [1, 1, 0.84, 0.7, 0.6][n]; if (!this.quiet) { perf.lite = n > 0; if (n !== LEVEL) { LEVEL = n; try { localStorage.setItem('kalabalik.level', n); } catch {} } } }

  open({ id, seats, init, snap, count = 0, own, wh = [W, H] }, me = -1) {
    const g = DRAW[id]; if (!g) return; this.close(); if (!this.quiet) clearArt();
    this.g = g; this.id = id; this.buf = []; this.clock = new Clock(); this.evq = []; this.evn = 0; this.turn = null; this.layers = new Map(); this.total = count;
    this.S = { init, seats, me, n: seats.length, s: snap, t: 0, dt: 0, fx: new Fx(), px: 1, v: {}, hot: seats.map(() => 0), run: false, zoom: false,
      W: wh[0], H: wh[1], u: wh[0] / W, nk: 1, big: 1, rot: 0, // banans storlek, hur mycket större än grundmåttet den är, och hur mycket text och figurer förstoras för att synas
           sikt: this.sikt && me >= 0 && !this.quiet ? this.sikt : null, hall: this.hall && me >= 0 && !this.quiet ? this.hall : null, cache: (k, f) => this.cache(k, f), layer: (k, f) => this.layer(k, f), who: (i) => seats[i] || seats[0], sfx: (n) => { if (!this.quiet && !this.mute) sfx(n); }, hush: (v) => { if (!this.quiet && !this.mute) hush(v); }, groove: (b, n, r, a, om) => { if (!this.quiet && !this.mute) groove(b, n, r, synk.lokal(a) ?? performance.now() + om, a > 0 ? Math.floor(a) % 5 : undefined); }, // samma tonart i alla mobiler
           tyst: (a) => { if (this.quiet || this.mute || !synk.ok) return; sikta(); setTimeout(() => { if (this.S && !this.mute) tystna(synk.lokal(a)); }, Math.max(0, synk.lokal(a) - performance.now() - 450 - synk.tv)); }, // musiken tystnar vid serverns tid a
           vagg: () => { const t = this.quiet ? null : synk.now(); return t === null ? null : t + 16 + synk.tv; }, // serverns tid när bilden vi ritar nu syns. null = okänd, gå efter läget i stället
           vid: (l, a) => { if (this.quiet || this.mute || !synk.ok) return false; sikta(); const f = (k) => setTimeout(() => { if (this.S && !this.mute) sfxVid(l, synk.lokal(a)); }, k); f(Math.max(0, synk.lokal(a) - performance.now() - 450 - synk.tv)); return true; }, top: (w, f) => this.top(w, f) };
    this.pre = TURN[id] && me >= 0 && this.steer ? new Predict(TURN[id]) : null;
    this.own = own && me >= 0 && !this.quiet ? new Own(own, init, me) : null;
    if (snap) this.push(snap);
    this.resize(); if (this.k) this.camera(); g.start?.(this.S);
  }
  close() { if (this.layers) free(this.layers.values()); this.S = null; this.g = null; this.layers = null; }
  push(s) {
    if (!this.S) return; const now = performance.now(); this.clock.push(s.T, now);
    if (this.buf.length && s.T < this.buf[this.buf.length - 1].T) this.buf = [];
    if (this.pre && s.p?.[this.S.me]) this.pre.server(s.p[this.S.me], s.T, now);
    this.buf.push(s); if (this.buf.length > 16) this.buf.shift();
  }
  mine(d) { if (this.own) this.own.w.all = this.buf[this.buf.length - 1]; if (this.own) this.own.server(d, this.buf[this.buf.length - 1]?.p, performance.now()); }
  input(e) { // spak eller knapp på den här mobilen
    const S = this.S; if (!S) return; if (e.d && S.run && !S.s?.W) this.g.press?.(S); if (!this.own) return; const k = this.own.input(e, performance.now()), s = this.own.s; if (k) this.g.ev?.({ k, x: s.x, y: s.y, i: S.me }, S);
  }
  events(list) { if (this.S) { const at = this.buf.length ? this.buf[this.buf.length - 1].T : 0, own = this.g.press && !this.g.late && this.S.me >= 0 ? this.S.me : -9; for (const e of list) { if (this.own && e.i === this.S.me && this.own.heard(e.k, performance.now())) continue; if (e.i === own) this.evq.push([-1e9 + this.evn++, e]); // egna händelser direkt, men alltid i den ordning de hände
      else this.evq.push([at, e]); } this.evq.sort((a, b) => a[0] - b[0]); } }
  get countdown() { return this.S ? Math.max(0, this.total - (this.S.t || 0)) : 0; }

  // "Var är jag?": en ring som krymper in mot figuren, med namnet stort
  ping(i) { if (this.S) { this.S.ping = this.S.ping || {}; this.S.ping[i] = 1.8; if (!this.quiet && !this.mute) sfx('pop'); } }
  point(c) {
    const S = this.S, big = S.nk, P = (S.ping = S.ping || {}); if (S.me >= 0 && S.t < this.total + 1.2) P[S.me] = Math.max(P[S.me] || 0, 0.5);
    for (const i in P) { const o = drawn.at.get(S.seats[i]); if ((P[i] -= S.dt) <= 0) { delete P[i]; continue; } if (!o) continue; const [x, y, r0] = o, r = Math.max(30, r0), k = (P[i] * 1.6) % 1, col = COLORS[S.seats[i].c]; circle(c, x, y - r * 0.2, r * (1.6 + k * 2.2), null, INK, 20); circle(c, x, y - r * 0.2, r * (1.6 + k * 2.2), null, '#fff', 13); circle(c, x, y - r * 0.2, r * (1.6 + k * 2.2), null, col, 7); const up = y - r * 3.2 > 60; const [ox, oy] = down(S, up ? -r * 3 : r * 2.6); lab(c, S, +i === S.me ? 'DU!' : S.seats[i].name, S.rot ? x + ox : Math.max(130 * big, Math.min(S.W - 130 * big, x)), y + oy, 54 * big, '#ffe27a'); }
  }

  // Mellan två lägen från servern: glid mellan positionerna
  sample() {
    const b = this.buf; if (!b.length) return this.S.s; const T = this.clock.time(performance.now()), far = this.g.far || 170; this.S.t = Math.max(0, T / 1000);
    return between(b, T, this.g.lerp || ['p'], (p, q, k, key) => { const dx = q[0] - p[0], dy = q[1] - p[1]; if (Math.abs(dx) > far || Math.abs(dy) > far) return k > 1 ? q : p; const r = (k > 1 ? q : p).slice(); r[0] = p[0] + dx * k; r[1] = p[1] + dy * k; if (p.length > 2 && key === 'p') r[2] = p[2] + ((((q[2] - p[2]) % 360) + 540) % 360 - 180) * Math.min(1, k); return r; });
  }

  resize() {
    const r = this.fixed ? { width: this.fixed[0], height: this.fixed[1] } : { width: this.cv.offsetWidth, height: this.cv.offsetHeight }; if (!r.width || !r.height) return;
    const d = (this.fixed ? 1 : Math.min(window.devicePixelRatio || 1, this.maxPx)) * this.q, cap = Math.min(1, 1920 / (r.width * d)), k = d * cap, w = Math.round(r.width * k), h = Math.round(r.height * k);
    if (this.cv.width !== w || this.cv.height !== h) { this.cv.width = w; this.cv.height = h; }
    this.k = k; this.vw = r.width; this.vh = r.height;
  }
  camera() {
    const S = this.S, { W, H } = S, fit = Math.min(this.vw / W, this.vh / H), chase = this.g.chase; let z = fit, x = W / 2, y = H / 2; S.zoom = false; S.rot = 0; S.close = !!this.near;
    // Egen mobil: visa den egna figuren på nära håll. TV:n (eller en stor skärm) har översikten. Den som åkt ut får se allt.
    const mine = S.s?.p?.[S.me];
    if (this.g.follow && !this.g.wide?.(S) && !TVMODE && S.me >= 0 && mine?.[3] !== 1 && (this.near || chase || fit < 0.6)) {
      const f = this.g.focus ? this.g.focus(S) : mine, [ww, wh] = (typeof this.g.near === 'function' ? this.g.near(S) : this.g.near) || (S.n > 12 ? [760, 640] : [840, 700]); z = Math.max(chase ? 0 : fit, Math.min(this.g.tight || 0.85, this.vw / ww, this.vh / wh));
      // cl låser bilden till banan. m är hur långt utanför den får gå, så att knapparna i hörnen inte täcker figuren.
      if (f && chase) { // kameran sitter på bilen: banan vrids när man svänger, med vägen framför sig. chase är hur snabbt bilden vrids efter: lägre är mjukare
        S.zoom = true; const a = f[2] / 57.3, o = this.turn ?? a; this.turn = o + Math.atan2(Math.sin(a - o), Math.cos(a - o)) * (1 - Math.exp(-S.dt * chase)); const ahead = this.vh / 2 / z * (this.vw > this.vh * 1.25 ? 0.3 : 0.45);
        x = f[0] + Math.cos(this.turn) * ahead; y = f[1] + Math.sin(this.turn) * ahead; S.rot = -this.turn - Math.PI / 2;
      } else if (f && z > fit * 1.05) { S.zoom = true; const hw = this.vw / 2 / z, hh = this.vh / 2 / z, wide = this.vw > this.vh * 1.25, cl = (v, a, s, m) => { const lo = a - m, hi = s - a + m; return lo >= hi ? s / 2 : Math.max(lo, Math.min(hi, v)); }; if (!this.cam) this.cam = [f[0], f[1]]; const q = Math.min(1, S.dt * (this.g.quick || 7)); this.cam[0] += (f[0] - this.cam[0]) * q; this.cam[1] += (f[1] - this.cam[1]) * q; x = cl(this.cam[0], hw, W, hw * (wide ? 0.5 : 0.3)); y = cl(this.cam[1], hh, H, wide ? hh * 0.5 : 0); if (this.g.upp && hh * 2 > H) y = hh; /* banan överst, knapparna under */ } else z = fit;
    }
    S.nk = S.zoom ? Math.max(1, Math.min(1.5, 13 / (nameSize(S.n) * z))) : S.u; S.big = S.zoom ? 1 : Math.min(1.5, 1 + (S.u - 1) * 0.45);
    S.px = perf.px = z * this.k; S.view = [x, y, z]; S.vh2 = this.vh / 2 / z;
    if (S.rot) { const c = this.c; c.setTransform(1, 0, 0, 1, this.cv.width / 2, this.cv.height / 2); c.rotate(S.rot); c.scale(S.px, S.px); c.translate(-x, -y); } else {
      // Hela pixlar när bilden står still: då kopieras bakgrund och figurer rakt av. Att räkna om dem är det som är dyrt på en gammal Chromecast.
      const e = this.cv.width / 2 - x * S.px, f = this.cv.height / 2 - y * S.px, still = !S.zoom || perf.lite; this.c.setTransform(S.px, 0, 0, S.px, still ? Math.round(e) : e, still ? Math.round(f) : f);
    }
  }
  // Poäng och liknande i överkanten: ritas som om hela banan syntes (mitt på x = 800, bredd w), men flyttas med när bilden är inzoomad
  top(w, f) {
    const S = this.S, c = this.c; if (!S.zoom) { c.save(); c.scale(S.u, S.u); f(c); c.restore(); return; } const [x, y, z] = S.view, k = Math.min(1.2, Math.max(150, this.vw - 190) / (w * z)); c.save(); c.translate(x - 800 * k, y - S.vh2 + 6 / z); c.scale(k, k); f(c); c.restore();
  }
  // Pil i bildkanten mot det som är viktigt men utanför bild. g.aim(S) → [[x, y, färg]]
  aim(c) {
    const S = this.S; if (!S.zoom || !this.g.aim || !S.run) return; const [x, y, z] = S.view, hw = this.vw / 2 / z, hh = S.vh2, u = 1 / z;
    for (const [ax, ay, col] of this.g.aim(S)) {
      const dx = ax - x, dy = ay - y; if (Math.abs(dx) < hw && Math.abs(dy) < hh) continue; const k = Math.min((hw - 34 * u) / Math.abs(dx || 1), (hh - 34 * u) / Math.abs(dy || 1)), px = x + dx * k, py = Math.max(y - hh + 84 * u, y + dy * k), b = 1 + Math.sin(S.t * 8) * 0.12;
      c.save(); c.translate(px, py); c.rotate(Math.atan2(dy, dx)); c.scale(u * b, u * b); c.beginPath(); c.moveTo(26, 0); c.lineTo(-14, -20); c.lineTo(-6, 0); c.lineTo(-14, 20); c.closePath(); c.fillStyle = col; c.fill(); c.lineJoin = 'round'; c.strokeStyle = '#fff'; c.lineWidth = 9; c.stroke(); c.strokeStyle = INK; c.lineWidth = 4; c.stroke(); c.fill(); c.restore();
    }
  }
  cache(key, f) { // stillastående bakgrund som bild
    const { W, H } = this.S, px = Math.min(this.S.px, 2240 / W), k = key + '|' + px.toFixed(2); let im = this.layers.get(k);
    if (!im) { for (const q of this.layers.keys()) if (q.startsWith(key + '|')) { free([this.layers.get(q)]); this.layers.delete(q); } im = canvas(W * px, H * px); const c = im.getContext('2d'); c.scale(px, px); f(c); this.layers.set(k, im); }
    this.c.drawImage(im, 0, 0, im.width / px, im.height / px);
  }
  // En yta som spelet målar vidare på (i spelets enheter). Samma upplösning som skärmen, så att den kan kopieras rakt av.
  layer(key, f) {
    const { W, H } = this.S, px = Math.min(this.S.px, 2240 / W); let im = this.layers.get(key); if (im && Math.abs(im.px - px) < 0.01) return im; const old = im;
    im = canvas(W * px, H * px); im.px = px; im.w = im.width / px; im.h = im.height / px; im.c = im.getContext('2d'); if (old) im.c.drawImage(old, 0, 0, im.width, im.height); im.c.scale(px, px); if (!old) f?.(im.c); this.layers.set(key, im); return im;
  }

  frame(dt) {
    const S = this.S; if (!S) return; S.dt = Math.min(dt, 0.1); const c = this.c;
    S.s = this.sample() || S.s; S.raw = null;
    if (this.pre && S.s?.p?.[S.me]) { const q = this.pre.step(this.steer(), performance.now()), o = S.s.p[S.me]; if (q && o[3] !== 1) { S.raw = o; S.live = this.pre.since(S.t * 1000); S.s = { ...S.s, p: S.s.p.slice() }; S.s.p[S.me] = [q[0], q[1], q[2] * 57.3, ...o.slice(3)]; } } S.run = S.t >= this.total;
    if (this.own && S.s?.p?.[S.me]) { const now = performance.now(), o = S.s.p[S.me], q = this.own.frame(now, o); if (q) { S.raw = o; S.s = { ...this.own.world(S.s, this.buf, now), p: S.s.p.slice() }; S.s.p[S.me] = q; if (this.own.pop) { this.g.ev?.({ k: this.own.pop, x: q[0], y: q[1], i: S.me }, S); this.own.pop = null; } } }
    c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = typeof this.g.bg === 'function' ? this.g.bg(S) : this.g.bg; c.fillRect(0, 0, this.cv.width, this.cv.height);
    if (!this.vw) this.resize(); if (!S.s || !this.vw) return; // en dold skärm har ingen storlek än
    this.camera();
    const T = this.clock.T || 0;
    while (this.evq.length && this.evq[0][0] <= T) { const e = this.evq.shift()[1]; if (e.k === 'sab') { sabotageHandelse(e, S); continue; } if (e.k === 'round') { if (e.r > 1) this.onBanner?.(`Omgång ${e.r}`); } else if (e.k === 'say') this.onBanner?.(e.t); else if (e.k === 'win' && S.seats[e.i]) this.onBanner?.(`${S.seats[e.i].name} vann!`, S.seats[e.i]); this.g.ev?.(e, S); }
    drawn.on = true; drawn.at.clear();
    // ghost i ett spel: hur tydliga motspelarna är på mobilen (1 = helt)
    ghost.me = S.seats[S.me]; ghost.a = !TVMODE && !this.quiet && ghost.me && (this.g.noOut || S.s.p?.[S.me]?.[3] !== 1) ? this.g.ghost ?? 0.5 : 1; // den som åkt ut ser alla lika tydligt
    ghost.mates = this.g.mates && ghost.a < 1 ? S.seats.filter((_, i) => S.init.team[i] === S.init.team[S.me]) : null;
    perf.soft = !!this.g.soft; this.g.draw(c, S); perf.soft = false; ghost.a = 1; drawn.on = false; ritaSabotage(c, S); this.aim(c); this.point(c);
    S.fx.draw(c, S.dt, S.px);
    // Svag TV: sänk upplösningen hellre än att hacka
    if (!this.fixed && !this.quiet && S.run) { this.slow = dt > (this.lv ? 0.038 : 0.026) ? this.slow + 1 : Math.max(0, this.slow - 0.5); if (this.slow > 40 && this.lv < 4) { this.slow = 0; this.level(this.lv + 1); this.resize(); } }
  }
}

// ---------- Hjälp till minispelens ritfiler ----------
// Måtten utgår från en 35-tums TV (1 enhet ≈ 0,5 mm): inget namn under 26 enheter.
export const bodyR = (n) => (n <= 6 ? 48 : n <= 12 ? 42 : n <= 20 ? 38 : 36); // samma som på servern
export const nameSize = (n) => (n <= 8 ? 34 : n <= 16 ? 30 : 27);
// Skärmens nedåt i banans mått, och text som står rakt även när bilden är vriden (Racet)
export const down = (S, d) => [Math.sin(S.rot) * d, Math.cos(S.rot) * d];
export const upright = (c, S, x, y, f) => { c.save(); c.translate(x, y); c.rotate(-S.rot); f(c); c.restore(); };
export const lab = (c, S, s, x, y, size, fill) => { if (S.rot) upright(c, S, x, y, (c) => label(c, s, 0, 0, size, fill, S.px)); else label(c, s, x, y, size, fill, S.px); };
export const short = (S, i, max = S.n <= 8 ? 14 : S.n <= 16 ? 10 : 8) => { const s = S.seats[i].name; if (s.length <= max) return s; const w = s.split(/[ -]/)[0]; return w.length <= max && w.length > 2 ? w : s.slice(0, max - 1) + '.'; };
// Figurer sedda uppifrån. p[i] = [x, y, vinkel, läge, höjd]
export function crowd(c, S, r, { team, extra, under, who, names = true } = {}) {
  const P = S.s.p, o = [...P.keys()].filter((i) => P[i][3] !== 1).sort((a, b) => P[a][1] - P[b][1]);
  for (const i of o) stamp(c, 'sk' + r, P[i][0], P[i][1] + r * 0.92, r * 2, r * 0.8, (q) => { q.fillStyle = 'rgba(29,34,51,.22)'; q.beginPath(); q.ellipse(0, 0, r * 0.95, r * 0.36, 0, 0, 7); q.fill(); });
  for (const i of o) {
    const [x, y, a, st, z = 0] = P[i];
    if (team) stamp(c, 'lag' + team[i] + '|' + r, x, y + r * 0.92, r * 2.4 + 6, r + 8, (q) => { q.beginPath(); q.ellipse(0, 0, r * 1.18, r * 0.5, 0, 0, 7); q.fillStyle = TEAM[team[i]]; q.fill(); q.strokeStyle = INK; q.lineWidth = 3; q.stroke(); });
    if (i === S.me && !who) { c.beginPath(); c.ellipse(x, y + r * 0.92, r * 1.32, r * 0.58, 0, 0, 7); c.strokeStyle = '#fff'; c.lineWidth = 5; c.stroke(); }
    under?.(i, x, y);
    const px = S.v['x' + i] ?? x, py = S.v['y' + i] ?? y, mv = Math.hypot(x - px, y - py) / Math.max(0.008, S.dt); S.v['x' + i] = x; S.v['y' + i] = y;
    const ph = (S.v['f' + i] = (S.v['f' + i] || i) + S.dt * Math.min(22, mv * 0.06)), hop = mv > 25 ? Math.abs(Math.sin(ph)) : 0, face = Math.abs(((a % 360) + 360) % 360 - 180) < 90 ? -1 : 1;
    char(c, who ? who(i) : S.seats[i], x, y - z - hop * r * 0.22, r, { face, mood: st === 2 ? 'dizzy' : st === 3 ? 'happy' : 'ok', sq: 1 + (hop - 0.5) * 0.07 * (mv > 25), rot: (st === 2 ? Math.sin(S.t * 18) * 0.25 : hop * 0.09 * face) + (st === 3 ? 0.25 * face : 0), px: S.px });
    extra?.(i, x, y - z, P[i]);
  }
  if (names) tags(c, S, o.filter((i) => i < S.n).map((i) => [i, P[i][0], P[i][1] + r * 1.55]));
}
// Namn som skulle hamna ovanpå varandra göms hellre än blir en gröt. De som redan syns har företräde, så det blinkar inte.
export function tags(c, S, list) {
  const z = Math.round(nameSize(S.n) * S.nk), C = Math.cos(S.rot), D = Math.sin(S.rot), on = S.v.tags || (S.v.tags = new Set()), used = [], turn = Math.floor(S.t * 1.4) * Math.ceil(S.n / 4); // under nedräkningen turas namnen om, så att alla hinner synas
  for (const [i, x0, y0] of [...list].sort((a, b) => (b[0] === S.me) - (a[0] === S.me) || (S.run ? on.has(b[0]) - on.has(a[0]) || a[0] - b[0] : (a[0] + turn) % S.n - (b[0] + turn) % S.n))) {
    const x = x0 * C - y0 * D, y = x0 * D + y0 * C, t = short(S, i), w = t.length * z * 0.27 + 4, h = z * 0.5, k = on.has(i) ? 0.72 : 1;
    if (i !== S.me && used.some(([X, Y, w2]) => Math.abs(X - x) < (w + w2) * k && Math.abs(Y - y) < h * 2 * k)) { on.delete(i); continue; }
    on.add(i); used.push([x, y, w]); if (ghost.a < 1 && i !== S.me && !ghost.mates?.includes(S.seats[i])) c.globalAlpha = 0.75; lab(c, S, t, x0, S.rot ? y0 : Math.min(y0, S.H - z * 0.6), i === S.me ? z + 4 : z, i === S.me ? '#ffe27a' : '#fff'); c.globalAlpha = 1;
  }
}
export function me(c, S, x, y) { const b = Math.sin(S.t * 6) * 5; c.beginPath(); c.moveTo(x - 20, y - 27 + b); c.lineTo(x + 20, y - 27 + b); c.lineTo(x, y + b); c.closePath(); c.fillStyle = '#ffe27a'; c.fill(); c.strokeStyle = INK; c.lineWidth = 4; c.stroke(); }
// Spelarna längst ner i frågespel. f(i) → { mood, tag, dim, up, v }. y är mitten av området.
// Är v (lägst är bäst) satt och många är med visas de tio bästa stort i stället för alla i smått.
export function row(c, S, y, f, { names = true } = {}) {
  const n = S.n, O = S.seats.map((_, i) => f(i) || {});
  if (n > 10 && O.some((o) => o.v !== undefined)) {
    [...O.keys()].filter((i) => O[i].v !== undefined && O[i].v < 1e8).sort((a, b) => O[a].v - O[b].v).slice(0, 10).forEach((i, k) => {
      const x = 800 + (k % 5 - 2) * 306, yy = y + (k < 5 ? -52 : 52); box(c, x - 148, yy - 42, 296, 84, 42, k ? '#fff1d6' : '#ffe27a', INK, 5);
      char(c, S.seats[i], x - 106, yy + 8, 27, { mood: 'happy', px: S.px }); text(c, short(S, i, 8), x - 70, yy + 2, 32, { align: 'left', max: 122, font: BODY, weight: 800 }); text(c, O[i].tag || '', x + 134, yy + 2, 38, { align: 'right', fill: '#d6402b', max: 88 });
    });
    return;
  }
  const lines = n > 16 ? 2 : 1, per = Math.ceil(n / lines), step = Math.min(170, 1520 / per), r = Math.min(n > 16 ? 34 : 50, step * 0.38), show = names && step >= 140, gap = r * 3;
  S.seats.forEach((q, i) => {
    const ln = Math.floor(i / per), cnt = Math.min(per, n - ln * per), x = 800 + (i % per - (cnt - 1) / 2) * step, yy = y + (ln - (lines - 1) / 2) * gap + r * 0.3, o = O[i];
    char(c, q, x, yy - (o.up || 0), r, { mood: o.mood || 'ok', alpha: o.dim ? 0.4 : 1, px: S.px, face: x > 800 ? -1 : 1 });
    if (o.tag === '✓') { circle(c, x + r * 0.8, yy + r * 0.5, r * 0.5, '#2a9d5c', '#fff', 4); c.strokeStyle = '#fff'; c.lineWidth = r * 0.14; c.beginPath(); c.moveTo(x + r * 0.58, yy + r * 0.5); c.lineTo(x + r * 0.75, yy + r * 0.68); c.lineTo(x + r * 1.05, yy + r * 0.32); c.stroke(); } else if (o.tag) label(c, o.tag, x, yy - r * 2.2 - (o.up || 0), step < 120 ? 32 : 40, o.col || '#fff', S.px);
    if (show || i === S.me) label(c, show ? short(S, i, 9) : 'Du', x, yy + r * 1.5, 32, i === S.me ? '#ffe27a' : '#fff', S.px);
  });
}

// ---------- Demo: samma spelkod som på servern, med bottar ----------
const FOLK = [[0, 1], [1, 4], [2, 5], [3, 11], [4, 7], [8, 3]].map(([c, h], i) => ({ id: -1 - i, name: ['Ebba', 'Olle', 'Saga', 'Nils', 'Alva', 'Sixten'][i], c, h }));
const loadGame = (id) => import(`../sim/${id}.js${VERSION ? '?v=' + VERSION : ''}`).then((m) => m.default);
export class Demo {
  constructor(cv, opts = {}) { this.st = new Stage(cv, { quiet: true, ...opts }); this.dead = false; }
  async start(id) {
    const G = await loadGame(id); if (this.dead) return this;
    this.G = G; this.id = id; this.again(); return this;
  }
  again() { this.g = new this.G(FOLK.map((f, i) => ({ name: f.name, bot: true, skill: 0.55 + i * 0.06, rtt: () => 0 }))); this.acc = 0; this.T = 0; for (let k = 0; k < 20; k++) this.tick(false); this.st.open({ id: this.id, seats: FOLK, init: this.g.init(), wh: [this.g.W, this.g.H], snap: this.snap() }); }
  snap() { return JSON.parse(JSON.stringify({ ...this.g.snap(), T: Math.round(this.T * 1000), l: this.g.left, W: 0 })); }
  tick(push = true) { this.g.step(1 / 30); this.T += 1 / 30; this.g.padOut.clear(); const e = JSON.parse(JSON.stringify(this.g.events.splice(0))); if (push) { this.st.events(e); this.st.push(this.snap()); } else return e; }
  frame(dt) { if (!this.g || this.dead) return; this.acc += Math.min(dt, 0.1); while (this.acc > 1 / 30) { this.acc -= 1 / 30; this.tick(); if (this.g.over) { this.again(); break; } } this.st.frame(dt); }
  stop() { this.dead = true; this.st.close(); }
}
// En stillbild ur spelet, till listan och omröstningen
const thumbs = new Map();
export function thumb(id) {
  if (!thumbs.has(id)) thumbs.set(id, (async () => {
    const cv = canvas(480, 270), d = new Demo(cv, { fixed: [480, 270] }); await d.start(id); const e = [], secs = { kurva: 9, tornet: 14, farg: 9, race: 5, sumo: 6, rodljus: 7, hinderbana: 5, quiz: 3, sant: 6, minne: 3, siffror: 6, fallgolv: 6, udda: 1, hurmanga: 4, snabbdrag: 30, frys: 3, dirigenten: 4, tjuven: 9, rormokaren: 4, roboten: 2, kodlaset: 14 }[id] || 7;
    const st = d.st; let left = secs * 30;
    while (left-- > 0 && !d.g.over) { const ev = d.tick(false); st.push(d.snap()); st.S.s = st.buf[st.buf.length - 1]; if (st.S) { st.S.dt = 1 / 30; for (const x of ev) if (x.k !== 'round' || x.r === 1) try { st.g.ev?.(x, st.S); } catch {} if (id === 'kurva') { st.clock.set(st.S.s.T, performance.now()); st.resize(); st.frame(1 / 30); } } }
    void e; st.S.fx.a.length = 0; st.clock.set(st.S.s.T, performance.now()); st.resize(); st.frame(0.001); d.stop(); return cv.toDataURL('image/jpeg', 0.82);
  })().catch((e) => { console.error(id, e); return ''; }));
  return thumbs.get(id);
}
