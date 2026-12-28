// Grunden för alla minispel. Servern kör spelet, klienterna ritar det som snap() skickar.
//
// Ett minispel är en klass med:
//   static meta   id, namn, regel (en mening), kategori, min antal spelare
//   init()        det som klienten behöver en gång (bana, färger). Anropas även när någon återansluter.
//   snap()        läget just nu, skickas 30 gånger i sekunden
//   update(dt)    ett steg i spelet
//   move/btn/answer  inmatning från spelaren
//   bot(i)        hur en bot spelar
//   scores/tie/notes  resultatet: högst poäng vinner, tie avgör vid lika, noten visas i resultatlistan
export const W = 1600, H = 900;
export const TICK = 1 / 30;
export const VIEW_DELAY = 0.08; // klienterna visar spelet så här mycket efter servern, för mjuka rörelser

export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const rnd = (a = 1, b) => (b === undefined ? Math.random() * a : a + Math.random() * (b - a));
export const int = (a, b) => Math.floor(rnd(a, b + 1));
export const pick = (a) => a[Math.floor(Math.random() * a.length)];
export const shuffle = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = int(0, i); [a[i], a[j]] = [a[j], a[i]]; } return a; };
// Normalfördelat runt noll: oftast nära, ibland långt ifrån. Så människor gissar och tar fel.
export const gauss = () => Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(6.2832 * Math.random());
export const readT = (s) => s.length / 22; // sekunder det tar att läsa en text
export const R = Math.round;
export const R1 = (v) => Math.round(v * 10) / 10; // en decimal: hela steg syns som hack i kurvor
export const R2 = (v) => Math.round(Math.max(-1, v) * 100) / 100;
// Figurernas storlek i spelen uppifrån. Ska synas från soffan även på en 35-tums TV med 32 spelare.
export const bodyR = (n) => (n <= 6 ? 48 : n <= 12 ? 42 : n <= 20 ? 38 : 36); // samma i public/js/stage.js
// Banan växer med antalet spelare, så att var och en har lika mycket plats: 1 upp till åtta spelare, 1,6 med 32
export const grow = (n, max = 9) => Math.min(max, Math.round(Math.max(1, (n / 8) ** 0.34) * 20) / 20);
// Alla på rad framför publiken, i en till tre rader: [[x, y], …] och figurernas radie
export function lineup(n, y0, y1) { const m = n <= 8 ? 1 : n <= 18 ? 2 : 3, per = Math.ceil(n / m), step = Math.min(230, 1500 / per), r = R(Math.min(n <= 8 ? 62 : n <= 18 ? 50 : 42, step * 0.4)); return { r, at: Array.from({ length: n }, (_, i) => { const k = Math.floor(i / per), c = Math.min(per, n - k * per); return [R(800 + (i % per - (c - 1) / 2) * step), R(m === 1 ? (y0 + y1) / 2 : y0 + (y1 - y0) * k / (m - 1))]; }) }; }
export const ord = (n) => n + ([1, 2].includes(n % 10) && ![11, 12].includes(n % 100) ? ':a' : ':e'); // 1:a, 2:a, 3:e … 11:e, 21:a
export const sec = (s, d = 1) => s.toFixed(d).replace('.', ',') + ' s';

export const VARSEL = 0.8; // så många sekunder i förväg får skärmarna veta när något händer, så att även de på segt nät hinner få beskedet
const NOT_SAVED = ['seats', 'events', 'pads', 'padOut', 'wall', 'marks', 'onEnd'];
export class Game {
  constructor(seats) {
    this.seats = seats;          // [{ name, bot, skill, rtt() }]
    this.n = seats.length;
    this.t = 0;
    this.W = W; this.H = H; // världens storlek. Skickas till klienterna (wh), som anpassar bilden efter den
    this.limit = 60;
    this.hold = 0; // paus före nästa omgång: speltiden står still och skärmen räknar ner (skickas som W)
    this.over = false;
    this.events = [];
    this.padOut = new Map();
    this.pads = Array(this.n).fill(null);
    this.scores = Array(this.n).fill(0);
    this.tie = Array(this.n).fill(0); // skiljer dem som har lika många poäng åt, högst vinner
    this.notes = Array(this.n).fill('');
    this.botAt = Array(this.n).fill(0);
    this.botRate = [0.1, 0.25];
    // Läget sparas varje gång en omgång börjar, så att redo() kan börja om den
    this.marks = [];
    for (const k of ['next', 'restart', 'newRound']) { const f = this[k]; if (typeof f === 'function') this[k] = (...a) => { this.mark(k); return f.apply(this, a); }; }
  }
  mark(k) {
    if (typeof window !== 'undefined') return; // demon på introskärmen behöver det inte, och äldre Chromecast saknar structuredClone
    const s = {}; for (const q of Object.keys(this)) if (typeof this[q] !== 'function' && !NOT_SAVED.includes(q)) s[q] = this[q];
    try { this.marks.push({ k, t: this.t, s: structuredClone(s) }); } catch { this.marks = []; } // går läget inte att spara fortsätter spelet bara efter pausen
    if (this.marks.length > 2) this.marks.shift();
  }
  // Börja om omgången som spelades för blind sekunder sedan, med poängen som den var då. Falskt i spel utan omgångar.
  redo(blind = 0) {
    const m = this.marks.findLast((x) => x.t <= this.t - blind) || this.marks[0]; if (!m) return false;
    this.marks = this.marks.filter((x) => x.t < m.t); Object.assign(this, structuredClone(m.s)); this.onEnd = null; this.renew(); this[m.k]();
    if (m.k === 'restart') this.ev('round', { r: this.round });
    return true;
  }
  renew() {} // byt ut det som spelarna redan sett, till exempel frågan
  init() { return {}; }
  // Direkt styrning på mobilen (public/js/own.js): selfRules() är regler som gäller hela spelet, selfAt(i) spelarens läge just nu (null = ute)
  selfRules() { return null; }
  selfAt(i) { return null; }
  snap() { return {}; }
  update() {}
  move() {}
  btn() {}
  answer() {}
  get holds() { return false; } // sant i spel där man håller inne knappen: då räknas den även om man trycker under nedräkningen
  get daze() { return false; } // sant i spel där en bot ibland får stå och glo utan att det avgör allt direkt
  bot() {}
  finish() {}

  ev(k, o = {}) { this.events.push({ ...o, k }); }
  pad(i, p) { this.pads[i] = p; this.padOut.set(i, p); }
  padAll(p) { for (let i = 0; i < this.n; i++) this.pad(i, typeof p === 'function' ? p(i) : p); }
  // Hur gammal bilden var när spelaren tryckte. Gör tajming rättvis även med långsammare nät.
  // Mobilen skickar med vilken tid dess bild visade (age räknas ut i rooms.js). Annars: vägen dit och tillbaka plus fördröjningen.
  lag(i) { const s = this.seats[i]; return s.bot ? 0 : (s.age ?? clamp(s.rtt() / 1000, 0, 0.35) + VIEW_DELAY) + (s.sen || 0) + this.kladd(i); }
  // Så länge har en tomat (server/sabotage.js) täckt frågan för spelaren. Den tiden räknas inte
  kladd(i) { const k = this.klet; return k && k.st === this.stStart ? k.s[i] : 0; }
  // Lutningsspelen: mobilen mäter sitt nolläge medan man räknar ner och låser det när go kommer
  tilt(go) { this.zeroed = go; for (let i = 0; i < this.n; i++) if (!go || this.pads[i]?.type === 'luta') this.pad(i, { type: 'luta', key: 'luta', go }); }

  // Tiden just nu, även mellan två steg. Inmatning kommer när som helst, och tusendelar kan avgöra.
  get now() { return this.t + Math.min(TICK, Math.max(0, (performance.now() - (this.wall || 0)) / 1000)); }

  // När på serverns klocka (ms) något som ligger s sekunder fram i speltiden händer. Skickas i förväg, så att alla skärmar gör det samtidigt
  klockan(s) { return Math.round(((this.wall || performance.now()) + s * 1000 / (this.fart || 1)) * 10) / 10; }

  // Spelet lägger tiden för nästa stora händelse i this.a (serverns klocka, ms). Så här många sekunder efter den tryckte spelaren,
  // mätt av mobilen själv på den gemensamma klockan. Då spelar nätet ingen roll. undefined = mobilen har ingen klocka, gå efter lag() i stället
  sedan(i) { const h = this.seats[i].hit; return h === undefined || !(this.a > 0) ? undefined : (h - this.a) / 1000 * (this.fart || 1); }
  // Så länge har spelaren haft frågan framför sig, enligt mobilen. raw är serverns egen mätning, där nätets väg fram och tillbaka ingår
  tagit(i, raw) { raw = Math.max(0, raw - this.kladd(i)); const u = this.seats[i].sett; return u === undefined ? raw : clamp(u / 1000 * (this.fart || 1), Math.max(0, raw - 0.6), raw); }

  step(dt) {
    if (this.over) return;
    this.wall = performance.now();
    if (this.hold > 0) { this.hold -= dt; return; }
    this.t += dt;
    for (let i = 0; i < this.n; i++) {
      if (!this.seats[i].bot || this.t < this.botAt[i]) continue;
      this.botAt[i] = this.t + rnd(...this.botRate);
      const sk = this.seats[i].skill;
      if (this.daze && Math.random() < 0.07 * (1.1 - sk)) { this.botAt[i] = this.t + rnd(0.35, 1.1); continue; } // tappar koncentrationen en stund
      this.bot(i, sk);
    }
    this.update(dt);
    if (!this.over && this.t >= this.limit) this.end();
  }
  end() { if (this.over) return; this.over = true; this.finish(); }
  get left() { return Math.max(0, this.limit - this.t); }
}

// Spel där man åker ut: den som är kvar längst vinner.
// Har spelet en restart() körs upp till tre omgångar, så att korta spel blir längre och alla får fler chanser.
export const Survival = (Base) => class extends Base {
  constructor(seats) { super(seats); this.alive = seats.map(() => true); this.outT = seats.map(() => 0); this.round = 1; this.pts = seats.map(() => 0); this.wins = seats.map(() => 0); this.pause = 0; }
  get aliveCount() { return this.alive.filter(Boolean).length; }
  out(i, text = 'Du är ute!') {
    if (!this.alive[i] || this.pause) return;
    this.alive[i] = false;
    this.outT[i] = R(this.t * 30);
    this.pad(i, { type: 'msg', tone: 'bad', big: 'Ute!', text });
  }
  award() {
    const v = this.alive.map((a, i) => (a ? 1e9 : this.outT[i])), m = Math.max(...v);
    v.forEach((x, i) => { this.pts[i] += v.filter((y) => y < x).length; if (x === m) this.wins[i]++; });
  }
  checkEnd() {
    if (this.pause) { if (this.t >= this.pause) { this.pause = 0; this.round++; this.alive.fill(true); this.outT.fill(0); this.restart(); this.hold = 3; this.ev('round', { r: this.round }); } return; }
    if (this.aliveCount > 1 || this.over) return;
    if (!this.restart || this.round >= 3 || this.t > 30) return this.end();
    this.award(); this.pause = this.t + 2.2;
    const w = this.alive.indexOf(true); if (w >= 0) this.ev('win', { i: w });
  }
  edge() { return 0; } // 0–1: vem som var närmast att klara sig när flera åkte ut (eller överlevde) samtidigt
  finish() {
    if (this.restart) {
      if (!this.pause) this.award();
      this.wins.forEach((w, i) => { this.tie[i] = w * 1e7 + (this.alive[i] ? 5e6 : this.outT[i]) + this.edge(i); });
      this.pts.forEach((v, i) => { this.scores[i] = v; this.notes[i] = this.round > 1 ? `${this.wins[i]} ${this.wins[i] === 1 ? 'vinst' : 'vinster'} av ${this.round}` : this.alive[i] ? 'Överlevde!' : sec(this.outT[i] / 30, 0); });
      return;
    }
    for (let i = 0; i < this.n; i++) {
      this.scores[i] = this.alive[i] ? 1e6 : this.outT[i]; this.tie[i] = this.edge(i);
      this.notes[i] = this.alive[i] ? 'Överlevde!' : sec(this.outT[i] / 30, 0);
    }
  }
};

// Spel sett uppifrån där alla springer runt med en styrspak
export class Arena extends Game {
  constructor(seats) {
    super(seats);
    const r = bodyR(this.n);
    this.r = r;
    this.speed = 330;
    this.grip = 9;      // lågt = is
    this.bounce = 0.6;
    this.dashV = 720;
    this.dashCd = 1.1;
    this.b = seats.map(() => ({ x: W / 2, y: H / 2, vx: 0, vy: 0, mx: 0, my: 0, a: 90, r, on: true, stun: 0, cd: 0, dash: 0, z: 0, vz: 0, boost: 1, seg: 1, hitBy: -1 }));
  }
  // Banans storlek: k gånger grundytan. Överst lämnas plats för klocka och poäng.
  arena(k = grow(this.n)) { this.k = k; this.W = R(W * k); this.H = R(H * k); this.box = [30, 85, 1570, 880].map((v) => R(v * k)); this.mx = this.W / 2; this.my = R(483 * k); }
  fill() { const [a, b, c, d] = this.box; this.spread(a + 50, b + 35, c - 50, d - 30); }
  revive() { for (const b of this.b) Object.assign(b, { on: true, vx: 0, vy: 0, stun: 0, cd: 0, dash: 0, z: 0, vz: 0 }); }
  ring(cx, cy, rad) {
    const o = shuffle(this.b);
    o.forEach((b, k) => { const a = (k / this.n) * Math.PI * 2; b.x = cx + Math.cos(a) * rad; b.y = cy + Math.sin(a) * rad; b.a = R(a * 57.3) + 180; });
  }
  spread(x0, y0, x1, y1) {
    const cols = Math.ceil(Math.sqrt(this.n * (x1 - x0) / (y1 - y0))), rows = Math.ceil(this.n / cols);
    const cells = shuffle([...Array(cols * rows).keys()]);
    this.b.forEach((b, k) => { b.x = x0 + ((cells[k] % cols) + 0.5) * (x1 - x0) / cols; b.y = y0 + (Math.floor(cells[k] / cols) + 0.5) * (y1 - y0) / rows; });
  }
  move(i, x, y) { const b = this.b[i], l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } b.mx = x; b.my = y; }
  doDash(i) {
    const b = this.b[i];
    if (!b.on || b.cd > 0 || b.stun > 0) return false;
    const a = b.a / 57.2958;
    b.vx += Math.cos(a) * this.dashV; b.vy += Math.sin(a) * this.dashV;
    b.cd = this.dashCd; b.dash = 0.28;
    this.ev('dash', { x: R(b.x), y: R(b.y), i });
    return true;
  }
  jump(i, v = 430) { const b = this.b[i]; if (!b.on || b.z > 0 || b.stun > 0) return; b.vz = v; b.z = 0.1; this.ev('jump', { x: R(b.x), y: R(b.y), i }); }
  selfRules() { return { m: 'arena', grip: this.grip, dashV: this.dashV, dashCd: this.dashCd, r: this.r }; }
  selfAt(i) { const b = this.b[i]; return b.on ? [R1(b.x), R1(b.y), R(b.vx), R(b.vy), b.a, R(b.z), R(b.vz), R2(b.stun), R2(b.dash), R2(b.cd), R(this.speed * b.boost * b.seg), this.box] : null; }
  physics(dt) {
    const bs = this.b;
    for (const b of bs) {
      if (!b.on) continue;
      b.cd -= dt; b.stun -= dt; b.dash -= dt;
      const free = b.stun <= 0, sp = this.speed * b.boost * b.seg; /* seg: står i lera, slem eller snö (sabotage) */
      const k = Math.min(1, this.grip * dt * (b.dash > 0 ? 0.25 : 1));
      b.vx += ((free ? b.mx * sp : 0) - b.vx) * k;
      b.vy += ((free ? b.my * sp : 0) - b.vy) * k;
      if (free && Math.hypot(b.mx, b.my) > 0.2) b.a = R(Math.atan2(b.my, b.mx) * 57.2958);
      b.x += b.vx * dt; b.y += b.vy * dt;
      if (b.z > 0) { b.vz -= 1700 * dt; b.z += b.vz * dt; if (b.z <= 0) { b.z = 0; b.vz = 0; } }
    }
    if (this.solo) return; // spelarna går igenom varandra
    for (let i = 0; i < bs.length; i++) {
      const p = bs[i]; if (!p.on) continue;
      for (let j = i + 1; j < bs.length; j++) {
        const q = bs[j]; if (!q.on || Math.abs(p.z - q.z) > 40) continue;
        let dx = q.x - p.x, dy = q.y - p.y, d = Math.hypot(dx, dy); const m = p.r + q.r;
        if (d >= m) continue;
        if (d < 0.01) { dx = rnd(-1, 1); dy = rnd(-1, 1); d = Math.hypot(dx, dy) || 1; }
        const nx = dx / d, ny = dy / d, o = (m - Math.min(d, m)) / 2;
        p.x -= nx * o; p.y -= ny * o; q.x += nx * o; q.y += ny * o;
        const rel = (p.vx - q.vx) * nx + (p.vy - q.vy) * ny;
        if (rel > 0) {
          // Den som knuffar står stadigt, den som blir träffad flyger
          const wp = p.dash > 0 && q.dash <= 0 ? 0.25 : q.dash > 0 && p.dash <= 0 ? 1.75 : 1;
          const f = rel * (1 + this.bounce) / 2;
          p.vx -= nx * f * wp; p.vy -= ny * f * wp; q.vx += nx * f * (2 - wp); q.vy += ny * f * (2 - wp);
          if (rel > 260) this.ev('bump', { x: R(p.x + nx * p.r), y: R(p.y + ny * p.r), v: R(rel) });
          p.hitBy = j; q.hitBy = i;
          this.touch(i, j, rel);
        } else this.touch(i, j, 0);
      }
    }
  }
  touch() {}
  walls(x0 = this.box[0], y0 = this.box[1], x1 = this.box[2], y1 = this.box[3]) {
    this.box = [x0, y0, x1, y1];
    for (const b of this.b) {
      if (!b.on) continue;
      if (b.x < x0 + b.r) { b.x = x0 + b.r; b.vx = Math.abs(b.vx) * this.bounce; } else if (b.x > x1 - b.r) { b.x = x1 - b.r; b.vx = -Math.abs(b.vx) * this.bounce; }
      if (b.y < y0 + b.r) { b.y = y0 + b.r; b.vy = Math.abs(b.vy) * this.bounce; } else if (b.y > y1 - b.r) { b.y = y1 - b.r; b.vy = -Math.abs(b.vy) * this.bounce; }
    }
  }
  // [x, y, vinkel, läge (0 ok, 1 ute, 2 vimmelkantig, 3 rusar), höjd]
  body(i) { const b = this.b[i]; return [R1(b.x), R1(b.y), b.a, !b.on ? 1 : b.stun > 0 ? 2 : b.dash > 0 ? 3 : 0, R(b.z)]; }
  bodies(extra) { return this.b.map((b, i) => (extra ? [...this.body(i), ...extra(b, i)] : this.body(i))); }
  go(i, x, y, power = 1) { const b = this.b[i], dx = x - b.x, dy = y - b.y, d = Math.hypot(dx, dy); if (d < 8) this.move(i, 0, 0); else this.move(i, dx / d * power, dy / d * power); return d; }
  nearest(i, list, f = () => true) {
    let best = null, bd = 1e9; const b = this.b[i];
    for (const o of list) { if (!o || o === b || !f(o)) continue; const d = Math.hypot(o.x - b.x, o.y - b.y); if (d < bd) { bd = d; best = o; } }
    return best && { o: best, d: bd };
  }
}

// Spel i omgångar (frågor och svar). Ett läge i taget: { st, until, ... }
export class Stages extends Game {
  constructor(seats) { super(seats); this.limit = 600; this.st = null; this.stEnd = 0; this.stStart = 0; }
  stage(st, dur, onEnd) { this.st = st; this.stStart = this.t; this.stEnd = this.t + dur; this.onEnd = onEnd; }
  get left() { return Math.max(0, this.stEnd - this.t); }
  get stT() { return this.t - this.stStart; }
  hurry(s = 0.6) { this.stEnd = Math.min(this.stEnd, this.t + s); }
  update(dt) { this.tick(dt); if (this.t >= this.stEnd && !this.over) { const f = this.onEnd; this.onEnd = null; f?.(); } }
  tick() {}
  // Strax innan läget st tar slut: bestäm exakt när och tala om det för alla skärmar, så att de gör det samtidigt
  varsla(st) { if (this.st !== st || this.a || this.stEnd - this.t > VARSEL) return; this.a = this.klockan(this.stEnd - this.t); this.ev('snart', { a: this.a }); }
  // En kort paus innan nästa omgång. Var det den sista (last) går spelet vidare direkt.
  breath(last) { if (last) return this.next(); this.hold = 2; this.stage('show', 0, () => this.next()); }
}

// Lag: jämna lag, bottar sprids ut
export function makeTeams(seats, k) {
  const team = Array(seats.length);
  const idx = shuffle([...seats.keys()]).sort((a, b) => !!seats[a].bot - !!seats[b].bot);
  idx.forEach((i, j) => { team[i] = j % k; });
  return team;
}

/** Samma regel på servern och i mobilen: vad som gäller efter att några spel slagits på eller av. */
export function valjSpel(list, st, ids, med) {
  const off = new Set(st.off), akt = list.filter((g) => g.aktiv).map((g) => g.id); if (!st.aktiva) for (const id of akt) off.add(id);
  for (const id of ids) if (med) off.delete(id); else off.add(id);
  const aktiva = akt.some((id) => !off.has(id)); if (!aktiva) for (const id of akt) off.delete(id); // alla avstängda = "Utan", och "Med" tar då tillbaka allihop
  return { off: [...off], aktiva };
}
