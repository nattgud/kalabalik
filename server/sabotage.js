// Sabotage: en knapp på mobilen som laddas upp medan man spelar. Trycker man drabbas en slumpad motspelare av något litet och kort.
//
// Reglerna:
//   Knappen tar LADDA sekunder att fylla och rymmer bara ett sabotage. Finns ingen att drabba just nu väntar den, laddningen går inte förlorad.
//   Den som drabbats är skyddad i SKYDD sekunder. Då kan ingen alls sabotera den.
//   Den som leder drabbas lite oftare: den lottas fram oftare (LEDARE), och de andra är skyddade MER sekunder längre. Den som ligger sist drabbas aldrig.
//   I lagspel drabbas bara motståndare, och där är ingen fredad för att laget ligger sist.
//   Aldrig de sista FRED sekunderna, och bara mot den som faktiskt spelar just då.
// Klassen vet inget om nätet: den ropar på till(i, {…}) när en spelares mobil ska få veta något.
import { rnd, pick, clamp, R } from './games/base.js';

export const LADDA = 12, SKYDD = 10, MER = 5, LEDARE = 3, FRED = 5;
const TORKA = 2.6;            // så länge kan tomaten sitta kvar som mest
const TAPP = 1;               // så mycket tid kostar tomaten som mest. Resten ges tillbaka, så att ingen förlorar på att torka långsamt. Samma tal i public/js/sabotage.js
const VARNA = 0.6, LJUS = 4;  // kycklingens spår syns innan den kommer. Rampljuset lyser tills någon knuffat den som står i det
const HONA = 34;              // kycklingens radie

// Vilka sabotage som passar i vilket spel. Utan är bara de känsligaste: där hundradelar avgör (snabbdrag, vastern, tiosek, dirigenten), där ett misstag inte går att rätta till (hopprep, saft),
// där man inte får röra mobilen (frys), där man skulle avslöjas (inkognito) och där det inte skulle märkas (hurmanga: bara gissningen räknas, inte tiden).
// Hur mycket varje sabotage kostar är uppmätt med tools/test-effekt.mjs: den som drabbas ska få det lite svårare men fortfarande kunna vinna.
// darr: hur mycket styrningen skakar (1 = fullt utslag). vind: en vindpust som knuffar det som flyger
export const PASSAR = {
  guld: ['banan', 'kyckling', 'ljus'], ankor: ['banan', 'kyckling', 'ljus'], kronan: ['banan', 'kyckling', 'ljus'], fotobomb: ['banan', 'kyckling', 'ljus'],
  snoboll: ['banan', 'kyckling'], slem: ['banan', 'kyckling'], bomb: ['banan', 'kyckling'], stolar: ['banan', 'kyckling'], sant: ['banan', 'kyckling'],
  fallgolv: ['banan', 'kyckling'], symbolgolv: ['banan', 'kyckling'], farg: ['banan', 'kyckling'], grisar: ['banan', 'kyckling'], fotboll: ['banan', 'kyckling'],
  flaxa: ['vind'], mane: ['vind'], fiske: ['vind'], curling: ['vind'], tornet: ['vind'], lianen: ['banan'], dragkamp: ['banan'], vampyr: ['banan'], bowling: ['darr'], fargjakt: ['tomat'], minne: ['tomat'], kopparna: ['tomat'],
  stromavbrott: ['banan'], sumo: ['banan'], flotten: ['banan'], hebi: ['banan'], rodljus: ['banan'], hinderbana: ['banan'],
  race: ['banan', 'darr'], kurva: ['darr'], skutten: ['darr'], kulan: ['darr'], servitoren: ['darr'], lindansaren: ['darr'], retromania: ['darr'],
  quiz: ['tomat'], udda: ['tomat'], siffror: ['tomat'], femfel: ['tomat'], rormokaren: ['tomat'], tjuven: ['tomat'], roboten: ['tomat'], kodlaset: ['tomat'],
};
const DARR = { race: 0.75, kurva: 0.75, skutten: 1, kulan: 1, servitoren: 0.6, lindansaren: 0.4, retromania: 0.14, bowling: 0.6 }, DARRTID = 1.2;
const SVAR = { quiz: 'ask', udda: 'find', siffror: 'run', femfel: 'find', rormokaren: 'run', tjuven: 'run', roboten: 'plan', kodlaset: 'run', minne: 'go', kopparna: 'gissa' }, KORT = ['minne', 'kopparna']; // läget då man svarar. KORT: spel med så korta frågor att det räcker med tre sekunder kvar
const MOT_MITTEN = ['sumo', 'flotten']; // här glider man åt sidan och lite inåt, så att ingen åker ut av bara en banan
const YR = 0.7, YRA = { fallgolv: 0.45, slem: 0.5, ankor: 0.5, kronan: 0.5, fotboll: 0.6, sant: 0.5, symbolgolv: 0.5 }; // så länge är man yr efter en banan eller kyckling
const HALK = 210, HALKA = { fallgolv: 95, slem: 150, sant: 320, ankor: 150, kronan: 100, fotboll: 165 }; // så långt glider man på en banan: kortare än kycklingen, för den går inte att väja för
const PUFF = 280, PUFFA = { fallgolv: 130, slem: 200, sant: 420, ankor: 200, kronan: 200, fotboll: 220 }; // så långt knuffar kycklingen, på en plan som är 1600 bred
const BONUS = { guld: (g, i) => { g.gold[i] += 2; g.tie[i] = -g.t; return '+2 mynt'; }, ankor: (g, i) => { g.got[i]++; g.last[i] = g.t; return '+1 unge'; }, kronan: (g, i) => { g.time[i]++; return '+1 sekund'; }, fotobomb: (g, i) => { g.pts[i]++; return '+1 poäng'; } };

// Ställningen just nu. Spelen räknar bara ihop poängen i finish(), så den får räkna på en kopia och spelet självt rörs inte.
export function stallning(g) {
  const q = Object.create(g); for (const k of Object.keys(g)) if (Array.isArray(g[k])) q[k] = g[k].slice(); q.padOut = new Map(); q.finish(); return q.scores;
}

export class Sabotage {
  constructor(g, id, till = () => {}, klocka = () => g.t) {
    this.g = g; this.id = id; this.val = PASSAR[id]; this.till = till; this.klocka = klocka; this.t = 0; this.nr = 0;
    this.lag = g.team && !(id === 'farg' && new Set(g.team).size === g.seats.length) ? g.team : null; /* Färgkampen med högst fyra: alla målar för sig själva */ this.s = g.seats.map(() => ({ typ: null, full: 0, sagt: false, skydd: -99, skyddad: false, vill: 0, drabbad: 0, skjutit: 0 }));
    this.honor = []; this.ljus = null; this.glid = []; this.darr = new Map(); this.klet = new Map(); this.forl = null;
    this.s.forEach((_, i) => this.ladda(i));
    if (this.val.includes('ljus')) { const f = g.touch; g.touch = (i, j, rel) => { f.call(g, i, j, rel); this.knuff(i, j, rel); }; }
  }
  ladda(i) { const s = this.s[i], l = this.val.filter((v) => v !== s.typ); s.typ = pick(l.length ? l : this.val); s.full = this.t + LADDA; s.sagt = false; s.vill = 0; this.till(i, { m: 'ladda', typ: s.typ, s: LADDA }); }
  // Allt en mobil behöver när den kommer tillbaka mitt i spelet
  om(i) { const s = this.s[i]; if (s.ute) return this.till(i, { m: 'borta' }); this.till(i, { m: 'ladda', typ: s.typ, s: LADDA, kvar: Math.max(0, s.full - this.t) }); if (s.sagt) this.till(i, { m: 'full', typ: s.typ }); this.till(i, { m: 'skydd', pa: s.skyddad }); }

  figur(j) { const g = this.g; return g.b?.[j] || g.p?.[j] || g.c?.[j] || {}; }
  // Är spelaren med och spelar just nu? Den som är ute, i mål eller redan har svarat lämnas i fred.
  med(j) {
    const g = this.g, f = this.figur(j); if (!g.pads[j] || g.pads[j].type === 'msg' || g.alive?.[j] === false) return false;
    if (this.id === 'lianen') return !f.end && f.md === 0; if (this.id === 'curling') return !f.shot; if (this.id === 'tornet') return g.t > f.t0; if (this.id === 'dragkamp') return !(g.trip[j] > g.t);
    if (this.id === 'bowling') return g.kan[j] && !g.k[j] && !g.hall[j]; if (this.id === 'vampyr') return !f.done && !f.aska && !f.d; if (this.id === 'fargjakt') return !g.tid[j]; if (this.id === 'fiske') return f.c < 0 && f.y > g.top + 60; // bara en tom krok
    if (this.id === 'kopparna') return g.pick[j] === null; if (this.id === 'mane') return !f.st && f.y < g.y0 + (g.y1 - g.y0) * 0.55; // nära marken hinner man inte rädda sig
    return SVAR[this.id] ? true : f.on !== false && !f.done && !f.sit && !(g.done?.[j]) && !(f.ute > 0 && this.id === 'retromania') && !(f.hang > 0);
  }
  // Är det läge för sabotage över huvud taget?
  get lage() {
    const g = this.g; if (g.over || g.hold > 0 || g.pause || g.limit - g.t < FRED) return false;
    if (SVAR[this.id]) return g.st === SVAR[this.id] && g.stEnd - g.t > (KORT.includes(this.id) ? 3 : FRED + 1);
    if (this.id === 'curling' || this.id === 'bowling') return g.st === 'sikta' && g.until - g.t > 2.5; if (this.id === 'vampyr') return g.st === 'n' && g.until - g.t > 1.5; if (this.id === 'dragkamp') return !g.stop; if (this.id === 'fargjakt') return g.go && !g.klar && g.left > 4 && g.left < 400;
    if (this.id === 'stolar') return g.st === 'dans'; if (this.id === 'sant' || this.id === 'symbolgolv') return g.st === 'run' && g.until - g.t > 3.2; /* så att man hinner tillbaka */ if (this.id === 'fotobomb') return g.at - g.t > 1.3;
    return true;
  }
  fri(j, typ) {
    if (this.skyddad(j) || !this.med(j)) return false; const f = this.figur(j);
    if (typ === 'banan') { if (this.id === 'hinderbana') return !f.st && f.h <= 0 && f.inv <= 0; if (this.id === 'rodljus') return !(f.st > 0); return !(f.stun > 0) && !(f.z > 0); }
    return true;
  }
  // Vem som ligger sist (fredad) och vem som leder. Ligger alla lika finns ingen av dem.
  plats() {
    if (this.pl && this.pl.t === this.t) return this.pl; const v = stallning(this.g), min = Math.min(...v), max = Math.max(...v);
    return (this.pl = { t: this.t, v, sist: v.map((x) => !this.lag && max > min && x <= min) });
  }
  leder(j) { const { v } = this.plats(), min = Math.min(...v); return v[j] > min && v.every((x, k) => x <= v[j] || !this.med(k)); }
  // Skyddad: alltid minst SKYDD sekunder. Räknas hela tiden, så den som tar ledningen tappar sina extra sekunder
  skyddad(j) { const kvar = this.s[j].skydd - this.t; return kvar > 0 || (kvar > -MER && !this.leder(j)); }
  // Slumpa vem som drabbas: ledaren bland dem som går att drabba väger lite tyngre
  mal(i, typ) {
    const { v, sist } = this.plats(), l = [...v.keys()].filter((j) => j !== i && !sist[j] && !(this.lag && this.lag[j] === this.lag[i]) && this.fri(j, typ) && !this.honor.some((h) => h.mal === j)); if (!l.length) return -1;
    const w = l.map((j) => (this.leder(j) ? LEDARE : 1)); let r = rnd(w.reduce((a, b) => a + b, 0)); return l.find((_, k) => (r -= w[k]) < 0) ?? l[l.length - 1];
  }

  // Spelaren tryckte. Svarar { ok, vem } eller { ok: false, why }
  tryck(i) {
    const s = this.s[i]; if (this.g.alive?.[i] === false || s.full > this.t) return { ok: false, why: 'Laddar …' };
    if (!this.lage) return { ok: false, why: 'Vänta lite!' };
    let typ = s.typ; if (typ === 'kyckling' && this.honor.length >= 2) typ = 'banan'; if (typ === 'ljus' && this.ljus) typ = 'banan'; // lagom mycket på skärmen samtidigt
    const j = this.mal(i, typ); if (j < 0) { const { sist } = this.plats(), mot = sist.filter((_, k) => k !== i); return { ok: false, why: mot.every(Boolean) ? 'Den som ligger sist är fredad' : 'Alla är skyddade just nu' }; }
    s.skjutit++; this[{ darr: 'darren', ljus: 'ljuset' }[typ] || typ](j, i); this.ladda(i); return { ok: true, typ, vem: j };
  }
  traffad(j, typ, av, tid, mer = {}) {
    const s = this.s[j]; s.skydd = this.t + tid + SKYDD; s.drabbad++; this.g.ev('sab', { typ, i: j, av }); this.till(j, { m: 'traff', typ, av, d: R(tid * 1000), ...mer });
    if (this.g.seats[j].bot && typ !== 'tomat') this.g.botAt[j] = Math.max(this.g.botAt[j], this.g.t + 0.25);
  }
  // Knuffar en figur en viss sträcka (i en plan som är 1600 bred), oavsett hur halt det är
  skjut(b, dx, dy, langd, stun) { const l = Math.hypot(dx, dy) || 1, g = this.g, k = langd * g.grip * g.W / 1600; b.vx = dx / l * k; b.vy = dy / l * k; b.stun = stun; b.dash = 0; }

  banan(j, av) {
    const g = this.g, f = this.figur(j), sida = Math.random() < 0.5 ? -1 : 1; this.traffad(j, 'banan', av, 0.5);
    if (g.grip && f.vx !== undefined) { const cx = g.cx ?? g.mx, cy = g.cy ?? g.my, a = f.a / 57.2958; if (MOT_MITTEN.includes(this.id)) { const dx = cx - f.x, dy = cy - f.y; return this.skjut(f, dx * 0.45 - dy * sida, dy * 0.45 + dx * sida, 110, 0.7); } let x = -Math.sin(a), y = Math.cos(a); if (this.id === 'sant') { x = Math.sign(cx - f.x) || 1; y = 0; } /* bort från sitt svar */ if (x * (cx - f.x) + y * (cy - f.y) < 0) { x = -x; y = -y; } return this.skjut(f, x, y, HALKA[this.id] || HALK, YRA[this.id] || YR); }
    if (this.id === 'lianen') { f.md = 2; f.t = 0.3; f.ox = f.oy = 0; return; } if (this.id === 'dragkamp') { g.trip[j] = g.t + 0.6; return; } if (this.id === 'vampyr') { f.v = -65 * g.k; return; } // tappar taget, tappar repet, halkar bakåt
    if (this.id === 'race') { f.v *= 0.78; this.glid.push({ f, kvar: 0.3, a: sida * 0.25 / 0.3 }); } else if (this.id === 'hebi') f.k += sida * 600; else if (this.id === 'rodljus') f.st = 0.05; else if (this.id === 'hinderbana') { f.st = 1; f.tm = 0.2; f.inv = Math.max(f.inv, 0.6); }
  }
  // Uppåt eller nedåt i Flaxa, alltid uppåt i Månlandningen (nedåt landar man bara fortare). Kroken blåser upp, curlingstenens sikte vrids och klossen i Tornet hoppar till
  vind(j, av) { const f = this.figur(j), g = this.g, sida = Math.random() < 0.5 ? -1 : 1; this.traffad(j, 'vind', av, 0.5); if (this.id === 'fiske') { f.y = Math.max(g.top, f.y - 450 * g.H / 900); return; } if (this.id === 'curling') { f.aim = f.home + clamp(f.aim - f.home + sida * 0.6, -0.9, 0.9); return; } if (this.id === 'tornet') { f.t0 -= g.per(f) * 0.4; return; } if (this.id === 'mane') f.v -= 120 * this.g.k; else f.v = f.y > 600 || (f.y > 300 && Math.random() < 0.5) ? -320 : 230; }
  darren(j, av) { const a = DARR[this.id]; this.darr.set(j, { t0: this.t, a, sida: Math.random() < 0.5 ? -1 : 1 }); if (this.id === 'bowling' && this.g.plan[j]) this.g.plan[j].a = clamp(this.g.plan[j].a + this.darr.get(j).sida * 0.22, -1, 1); this.traffad(j, 'darr', av, DARRTID, { a, sida: this.darr.get(j).sida }); }
  tomat(j, av) {
    const g = this.g; this.traffad(j, 'tomat', av, TORKA, { id: ++this.nr }); const bot = g.seats[j].bot, tid = bot ? rnd(0.7, 1) : TORKA; this.klet.set(j, { t0: this.t, slut: this.t + tid, st: g.stStart, id: this.nr }); if (bot) g.botAt[j] = Math.max(g.botAt[j], g.t + tid + 0.05);
  }
  // Tomaten är borttorkad. Den kostar högst TAPP sekunder, resten dras av när spelet räknar hur länge man tänkt. Frågan varar längre lika länge som tomaten satt där.
  ren(j, id) {
    const k = this.klet.get(j), g = this.g; if (!k || (id !== undefined && id !== k.id)) return; this.klet.delete(j); if (g.stStart === undefined) { this.s[j].skydd = this.t + SKYDD; return; } /* Färgjakten: ingen tid att ge tillbaka, alla letar samtidigt */ if (k.st !== g.stStart) return; const satt = Math.min(TORKA, this.t - k.t0), s = Math.max(0, satt - TAPP);
    if (!g.klet || g.klet.st !== k.st) g.klet = { st: k.st, s: g.seats.map(() => 0), hela: g.seats.map(() => 0) }; const f = Math.max(...g.klet.hela); g.klet.s[j] += s; g.klet.hela[j] += satt; g.stEnd += Math.max(0, Math.max(...g.klet.hela) - f); this.s[j].skydd = this.t + SKYDD;
  }
  blockar(i) { const k = this.klet.get(i); return !!k && k.st === this.g.stStart; }
  kyckling(j, av) {
    const g = this.g, f = this.figur(j), v = 900 * (this.id === 'farg' ? g.W / 1600 : g.k || 1), fran = f.x < g.W / 2 ? -1 : 1; // den kommer från spelarens egen sida och knuffar in mot den andra: står man till höger knuffas man alltid åt vänster, och tvärtom
    const y = clamp(f.y + f.vy * VARNA * 0.6, (g.box?.[1] || 0) + 40, (g.box?.[3] || g.H) - 30); this.honor.push({ id: ++this.nr, mal: j, av, x0: fran > 0 ? g.W + 60 : -60, y: R(y), v: -fran * v, t0: this.t + VARNA, k0: this.klocka() + VARNA, tagit: new Set() }); g.ev('sab', { typ: 'kluck', i: -1, av });
  }
  ljuset(j, av) { this.ljus = { i: j, av, till: this.t + LJUS }; this.traffad(j, 'ljus', av, LJUS); }
  knuff(i, j, rel) { const l = this.ljus; if (!l || rel < 40 || (l.i !== i && l.i !== j)) return; const k = l.i === i ? j : i, f = this.figur(l.i); this.ljus = null; const text = BONUS[this.id](this.g, k); this.g.ev('sab', { typ: 'bonus', i: k, text, x: R(f.x), y: R(f.y) }); this.till(k, { m: 'bonus', text }); }

  // Skakar fram och tillbaka och drar samtidigt åt ena hållet, så att man måste hålla emot. Bara skakning tar ut sig själv och märks inte.
  // Skakningen läggs på av mobilen själv, så att den egna figuren och servern gör likadant. Bottarna har ingen mobil.
  static skak(t, a, sida) { return t < 0 || t >= DARRTID ? 0 : sida * a * (0.6 * Math.sin(t / DARRTID * Math.PI * 6) + 0.55 * Math.sin(t / DARRTID * Math.PI)); }

  step(dt) {
    const g = this.g; if (g.over || g.hold > 0 || g.t <= 0) return; this.t += dt; const nu = this.t;
    this.s.forEach((s, i) => {
      const ute = g.alive?.[i] === false; if (ute !== !!s.ute) { s.ute = ute; if (ute) this.till(i, { m: 'borta' }); else this.om(i); } // den som är ute har ingen knapp förrän nästa omgång
      if (!s.ute && !s.sagt && nu >= s.full) { s.sagt = true; this.till(i, { m: 'full', typ: s.typ }); }
      const sk = this.skyddad(i); if (sk !== s.skyddad) { s.skyddad = sk; this.till(i, { m: 'skydd', pa: sk }); }
      if (s.sagt && !s.ute && g.seats[i].bot) { if (!s.vill) s.vill = nu + 0.5 + rnd(1) * rnd(12); else if (nu > s.vill) { s.vill = nu + rnd(0.4, 1.2); this.tryck(i); } } // bottar kommer inte alltid på att trycka direkt
    });
    for (const [j, k] of this.klet) if (nu >= k.slut || k.st !== g.stStart) this.ren(j);
    for (const [j, d] of this.darr) { if (nu - d.t0 >= DARRTID) { this.darr.delete(j); continue; } if (!g.seats[j].bot) continue; const f = this.figur(j), x = Sabotage.skak(nu - d.t0, d.a, d.sida), nyckel = this.id === 'retromania' ? 'v' : f.m !== undefined ? 'm' : 'mx'; if (f[nyckel] === undefined) continue;
      const skaka = (n, y, max) => { const q = (d[n] ||= {}); if (f[n] !== q.satt) q.bas = f[n]; f[n] = q.satt = clamp(q.bas + y, -max, max); }; if (nyckel === 'v') skaka('v', x * 62, 62); else { skaka(nyckel, x, 1); if (nyckel === 'mx') skaka('my', x * 0.6, 1); } }
    this.glid = this.glid.filter((q) => { q.f.a += q.a * dt; return (q.kvar -= dt) > 0; });
    if (this.ljus && (nu > this.ljus.till || !this.med(this.ljus.i))) this.ljus = null;
    if (this.honor.length) {
      const { sist } = this.plats();
      this.honor = this.honor.filter((h) => {
        const x = h.x0 + h.v * Math.max(0, nu - h.t0); if (nu < h.t0) return true;
        g.b.forEach((b, j) => { if (h.tagit.has(j) || sist[j] || !this.fri(j, 'kyckling') || b.z > 40 || Math.abs(b.y - h.y) > b.r + HONA || Math.abs(b.x - x) > b.r + HONA + Math.abs(h.v) * dt) return; h.tagit.add(j); this.traffad(j, 'kyckling', h.av, 0.5); this.skjut(b, Math.sign(h.v), (b.y >= h.y ? 1 : -1) * 0.2, PUFFA[this.id] || PUFF, YRA[this.id] || YR); });
        return h.v > 0 ? x < g.W + 60 : x > -60;
      });
    }
  }
  // Det som syns på skärmarna: skyddade spelare, den som står i rampljuset och kycklingarna [nummer, start, y, fart, när (ms på bildens klocka)]
  bild() {
    const s = []; this.s.forEach((q, i) => { if (this.skyddad(i) && this.med(i)) s.push(i); }); const l = this.ljus; if (!s.length && !l && !this.honor.length) return null;
    return { s, ...(l && { l: l.i }), ...(this.honor.length && { h: this.honor.map((h) => [h.id, h.x0, h.y, R(h.v), R(h.k0 * 1000)]) }) };
  }
}
