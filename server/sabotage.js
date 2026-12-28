// Sabotage: en knapp på mobilen som laddas upp medan man spelar. Trycker man drabbas en slumpad motspelare av något litet och kort.
// Varje spel har sitt eget sabotage, som ska gå att förstå direkt av bilden: ett bananskal i Racet, en våg på flotten, sot på kodlåsets knappar.
//
// Reglerna:
//   Knappen tar LADDA sekunder att fylla och rymmer bara ett sabotage. Finns ingen att drabba just nu väntar den, laddningen går inte förlorad.
//   Den som drabbats är skyddad i SKYDD sekunder. Då kan ingen alls sabotera den.
//   Den som leder drabbas lite oftare: den lottas fram oftare (LEDARE), och de andra är skyddade MER sekunder längre. Den som ligger sist drabbas aldrig.
//   I lagspel drabbas bara motståndare, och där är ingen fredad för att laget ligger sist.
//   Aldrig de sista FRED sekunderna, och bara mot den som faktiskt spelar just då.
//   Fällorna landar en bit framför den som lottats fram och ligger kvar. Vem som helst kan gå i dem, även den som lade ut dem, men inte den som är skyddad eller ligger sist.
//   Det som springer över planen tar alla i sin väg och kommer alltid från den siktades egen sida: står man till höger knuffas man åt vänster, och tvärtom.
// Klassen vet inget om nätet: den ropar på till(i, {…}) när en spelares mobil ska få veta något.
import { rnd, pick, int, clamp, R } from './games/base.js';
import { vatten } from './games/rormokaren.js';

export const LADDA = 12, SKYDD = 10, MER = 5, LEDARE = 3, FRED = 5;
const TORKA = 2.6;            // så länge kan det som täcker svaren sitta kvar som mest
const TAPP = 1;               // så mycket tid kostar det som mest. Resten ges tillbaka, så att ingen förlorar på att torka långsamt. Samma tal i public/js/sabotage.js
const VARNA = 0.6, LJUS = 4;  // spåret syns innan den som springer kommer. Rampljuset lyser tills någon knuffat den som står i det
const LANDA = 0.5, LIGGER = 8; // fällan är ofarlig medan den flyger, sedan ligger den kvar så här länge

// Vilket sabotage varje spel har. Utan är bara de känsligaste: där hundradelar avgör (snabbdrag, vastern, tiosek, dirigenten), där ett misstag inte går att rätta till (hopprep, saft),
// där man inte får röra mobilen (frys), där man skulle avslöjas (inkognito) och där det inte skulle märkas (hurmanga: bara gissningen räknas, inte tiden).
// Hur mycket varje sabotage kostar är uppmätt med tools/test-effekt.mjs: den som drabbas ska få det lite svårare men fortfarande kunna vinna.
export const PASSAR = {
  race: 'banan', bomb: 'smor', stolar: 'matta', hinderbana: 'lada', grisar: 'lera', slem: 'klet', snoboll: 'sno',
  sant: 'kyckling', symbolgolv: 'kyckling', fotboll: 'supporter', sumo: 'sal', flotten: 'vag',
  guld: 'ficka', ankor: 'brod', kronan: 'ogon', farg: 'hink', fallgolv: 'sprick', stromavbrott: 'lampa', fotobomb: 'ljus',
  rodljus: 'sko', hebi: 'matt', lianen: 'apa', skutten: 'fagel', kurva: 'tjock', kulan: 'stot', servitoren: 'geting', vampyr: 'vitlok', dragkamp: 'sapa',
  flaxa: 'vind', mane: 'vind', lindansaren: 'vind', retromania: 'storning', curling: 'sopa', bowling: 'olja', fiske: 'mas', tornet: 'duva',
  quiz: 'tomat', udda: 'fluga', femfel: 'fluga', minne: 'konfetti', kopparna: 'rok', tjuven: 'jacka', kodlaset: 'sot', fargjakt: 'stank',
  siffror: 'byt', rormokaren: 'ror', roboten: 'pil',
};
export const FALLOR = ['banan', 'smor', 'matta', 'lada', 'lera', 'klet', 'sno'], LOPARE = ['kyckling', 'supporter', 'sal', 'vag'], TACKER = ['tomat', 'fluga', 'konfetti', 'rok', 'jacka', 'sot', 'stank'];
const SEGT = { lera: 0.42, klet: 0.4, sno: 0.4 }, SEGTID = 1.8; // så stor del av farten har man kvar, och så länge
const SLOCKNAD = 2; // så länge är lampan trasig
const BREDD = { kyckling: 34, supporter: 38, sal: 44, vag: 85 }; // radien på det som springer över planen
const SKAK = { retromania: 0.14, bowling: 0.6 }, DARRTID = 1.2, SNETT = 1.6; // hur mycket siktet hoppar (1 = fullt utslag), och hur länge det skakar eller går snett
const SVAR = { quiz: 'ask', udda: 'find', siffror: 'run', femfel: 'find', rormokaren: 'run', tjuven: 'run', roboten: 'plan', kodlaset: 'run', minne: 'go', kopparna: 'gissa' }, KORT = ['minne', 'kopparna']; // läget då man svarar. KORT: spel med så korta frågor att det räcker med tre sekunder kvar
const MOT_MITTEN = ['sumo', 'flotten']; // här knuffas man inåt över mitten, så att ingen åker ut av bara en säl eller en våg
const YR = 0.7, YRA = { fotboll: 0.6, sant: 0.5, symbolgolv: 0.5, stolar: 0.6 }; // så länge är man yr efteråt
const PUFF = 280, PUFFA = { sant: 420, fotboll: 220, bomb: 350, stolar: 120 }; // så långt knuffas eller glider man, på en plan som är 1600 bred

// Ställningen just nu. Spelen räknar bara ihop poängen i finish(), så den får räkna på en kopia och spelet självt rörs inte.
export function stallning(g) {
  const q = Object.create(g); for (const k of Object.keys(g)) if (Array.isArray(g[k])) q[k] = g[k].slice(); q.padOut = new Map(); q.finish(); return q.scores;
}

export class Sabotage {
  constructor(g, id, till = () => {}, klocka = () => g.t) {
    this.g = g; this.id = id; this.typ = PASSAR[id]; this.till = till; this.klocka = klocka; this.t = 0; this.nr = 0;
    this.lag = g.team && !(id === 'farg' && new Set(g.team).size === g.seats.length) ? g.team : null; /* Färgkampen med högst fyra: alla målar för sig själva */ this.s = g.seats.map(() => ({ full: 0, sagt: false, skydd: -99, skyddad: false, vill: 0, drabbad: 0, skjutit: 0 }));
    this.honor = []; this.skal = []; this.ljus = null; this.verk = []; this.syns = []; this.klet = new Map();
    this.s.forEach((_, i) => this.ladda(i));
    if (this.typ === 'ljus') { const f = g.touch; g.touch = (i, j, rel) => { f.call(g, i, j, rel); this.knuff(i, j, rel); }; }
  }
  ladda(i) { const s = this.s[i]; s.full = this.t + LADDA; s.sagt = false; s.vill = 0; this.till(i, { m: 'ladda', typ: this.typ, s: LADDA }); }
  // Allt en mobil behöver när den kommer tillbaka mitt i spelet
  om(i) { const s = this.s[i]; if (s.ute) return this.till(i, { m: 'borta' }); this.till(i, { m: 'ladda', typ: this.typ, s: LADDA, kvar: Math.max(0, s.full - this.t) }); if (s.sagt) this.till(i, { m: 'full', typ: this.typ }); this.till(i, { m: 'skydd', pa: s.skyddad }); }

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
    if (SVAR[this.id]) return g.st === SVAR[this.id] && g.stT > 0.4 && g.stEnd - g.t > (KORT.includes(this.id) ? 3 : FRED + 1);
    if (this.id === 'curling' || this.id === 'bowling') return g.st === 'sikta' && g.until - g.t > 2.5; if (this.id === 'vampyr') return g.st === 'n' && g.until - g.t > 1.5; if (this.id === 'dragkamp') return !g.stop; if (this.id === 'fargjakt') return g.go && !g.klar && g.left > 4 && g.left < 400;
    if (this.id === 'stolar') return g.st === 'dans'; if (this.id === 'sant' || this.id === 'symbolgolv') return g.st === 'run' && g.until - g.t > 3.2; /* så att man hinner tillbaka */ if (this.id === 'fotobomb') return g.at - g.t > 1.3;
    return true;
  }
  fri(j) {
    if (this.skyddad(j) || !this.med(j)) return false; const f = this.figur(j), g = this.g; // det måste finnas något att ta
    if (this.typ === 'ficka') return g.gold[j] > 0 && !(f.stun > 0); if (this.typ === 'brod') return g.tail[j].length > 0 && !(f.stun > 0); if (this.typ === 'lampa') return g.lamp[j] === 1; if (this.typ === 'byt') return g.m - g.k[j] >= 3; if (this.typ === 'pil') return g.seats[j].bot || g.v[j].length > 0;
    if (this.typ === 'lada') return !f.st && f.h <= 0 && f.inv <= 0; if (this.typ === 'sko') return !(f.st > 0); if (FALLOR.includes(this.typ)) return !(f.stun > 0) && !(f.z > 0);
    return true;
  }
  // Vem som ligger sist (fredad) och vem som leder. Ligger alla lika finns ingen av dem.
  plats() {
    if (this.pl && this.pl.t === this.t) return this.pl; const v = this.id === 'stromavbrott' ? this.vagen() : stallning(this.g), min = Math.min(...v), max = Math.max(...v);
    return (this.pl = { t: this.t, v, sist: v.map((x) => !this.lag && max > min && x <= min) });
  }
  // I labyrinten räknas också hur långt man har kvar. Annars ligger alla utom den första ut lika mycket sist, och då går ingen att sabotera
  vagen() { const g = this.g; return g.pts.map((p, i) => p - (g.done[i] ? 0 : g.dist[g.cell(g.b[i])] / 1000)); }
  leder(j) { const { v } = this.plats(), min = Math.min(...v); return v[j] > min && v.every((x, k) => x <= v[j] || !this.med(k)); }
  // Skyddad: alltid minst SKYDD sekunder. Räknas hela tiden, så den som tar ledningen tappar sina extra sekunder
  skyddad(j) { const kvar = this.s[j].skydd - this.t; return kvar > 0 || (kvar > -MER && !this.leder(j)); }
  // Slumpa vem som drabbas: ledaren bland dem som går att drabba väger lite tyngre
  mal(i, plats = true) {
    const { v, sist } = this.plats(), falla = FALLOR.includes(this.typ), l = [...v.keys()].filter((j) => j !== i && !sist[j] && !(this.lag && this.lag[j] === this.lag[i]) && this.fri(j) && !this.honor.some((h) => h.mal === j) && !(falla && this.skal.some((q) => q.mal === j)) && !(plats && falla && !this.punkt(j))); if (!l.length) return -1;
    const w = l.map((j) => (this.leder(j) ? LEDARE : 1)); let r = rnd(w.reduce((a, b) => a + b, 0)); return l.find((_, k) => (r -= w[k]) < 0) ?? l[l.length - 1];
  }

  // Spelaren tryckte. Svarar { ok, vem } eller { ok: false, why }
  tryck(i) {
    const s = this.s[i]; if (this.g.alive?.[i] === false || s.full > this.t) return { ok: false, why: 'Laddar …' };
    if (!this.lage || this.honor.length >= 2 || this.ljus) return { ok: false, why: 'Vänta lite!' }; // lagom mycket på skärmen samtidigt
    const j = this.mal(i); if (j < 0) { if (this.mal(i, false) >= 0) return { ok: false, why: 'Vänta lite!' }; /* ingen bra plats för fällan just nu */ const { sist } = this.plats(), mot = sist.filter((_, k) => k !== i); return { ok: false, why: mot.every(Boolean) ? 'Den som ligger sist är fredad' : 'Ingen går att sabotera just nu' }; }
    s.skjutit++; this.skicka(j, i); this.ladda(i); return { ok: true, typ: this.typ, vem: j };
  }
  skicka(j, av) { const t = this.typ; if (FALLOR.includes(t)) this.falla(j, av); else if (LOPARE.includes(t)) this.spring(j, av); else if (TACKER.includes(t)) this.tack(j, av); else this[t === 'ljus' ? 'ljuset' : t](j, av); }
  // tid: så länge det pågår. Bilden syns vid figuren minst en dryg sekund, så att alla hinner se vad som hände
  traffad(j, av, tid, mer = {}) {
    const s = this.s[j]; s.skydd = this.t + tid + SKYDD; s.drabbad++; this.g.ev('sab', { typ: this.typ, i: j, av }); this.till(j, { m: 'traff', typ: this.typ, av, d: R(tid * 1000), ...mer }); if (this.typ !== 'ljus' && this.typ !== 'brod') this.syns.push({ i: j, k0: this.klocka(), slut: this.t + Math.max(1.3, tid) });
    if (this.g.seats[j].bot && !TACKER.includes(this.typ)) this.g.botAt[j] = Math.max(this.g.botAt[j], this.g.t + 0.25);
  }
  // Något som pågår en stund: gor(dt, tid som gått) varje steg, klar() när det är över eller figuren bytts ut i en ny omgång
  verka(j, tid, gor, klar) { this.verk.push({ j, f: this.figur(j), t0: this.t, slut: this.t + tid, gor, klar }); }
  // Knuffar en figur en viss sträcka (i en plan som är 1600 bred), oavsett hur halt det är
  skjut(b, dx, dy, langd, stun) { const l = Math.hypot(dx, dy) || 1, g = this.g, k = langd * g.grip * g.W / 1600; b.vx = dx / l * k; b.vy = dy / l * k; b.stun = stun; b.dash = 0; }

  // ---------- Fällor ----------
  // Var fällan ska landa: framför spelaren, dit den är på väg, men aldrig så nära att någon inte hinner se den. null = ingen bra plats just nu
  punkt(j) {
    const g = this.g, f = this.figur(j), id = this.id;
    if (id === 'race') { const fram = Math.max(14, R(f.v * 1.6 / g.seg)), n = g.tr.length, k = (f.k + fram) % n; if (f.prog + fram > 3 * n - 6) return null; const a0 = g.dir(f.k), p0 = g.tr[f.k], a = g.dir(k), p = g.tr[k], o = clamp((f.y - p0[1]) * Math.cos(a0) - (f.x - p0[0]) * Math.sin(a0), -g.half * 0.7, g.half * 0.7); return { x: p[0] - Math.sin(a) * o, y: p[1] + Math.cos(a) * o, r: 46, k, o }; }
    if (id === 'hinderbana') { for (let v = f.f; v < 4; v++) for (let s = v === f.f ? Math.max(240, f.s + 260) : 240; s < g.len - 120; s += 20) if (!g.obs.some((o) => o.f === v && Math.abs(o.s - s) < 125 + o.w / 2 + (o.type === 'boll' ? 65 : 0)) && !this.skal.some((q) => q.f === v && Math.abs(q.s - s) < 200)) return { x: g.wx(v, s), y: g.fl[v] - 22, r: 26, f: v, s, w: 34, type: 'skal' }; return null; } // finns ingen plats på våningen ställs den på nästa
    const r = SEGT[this.typ] ? Math.max(44, f.r * 1.3) : Math.max(32, f.r), fart = Math.hypot(f.vx, f.vy), a = fart > 60 ? Math.atan2(f.vy, f.vx) : Math.atan2(g.H / 2 - f.y, g.W / 2 - f.x), d = Math.max(170, g.speed * 0.75), [x0, y0, x1, y1] = g.box || [0, 0, g.W, g.H], m = r + 25;
    for (const e of [0, 0.35, -0.35, 0.8, -0.8, 1.3, -1.3]) for (const l of [d, d * 1.35]) { const x = f.x + Math.cos(a + e) * l, y = f.y + Math.sin(a + e) * l; if (x >= x0 + m && y >= y0 + m && x <= x1 - m && y <= y1 - m && this.ledigt(x, y, r)) return { x, y, r }; }
    return null;
  }
  ledigt(x, y, r) { return !this.g.b.some((b) => b.on && Math.hypot(b.x - x, b.y - y) < b.r + r + 60) && !this.skal.some((q) => Math.hypot(q.x - x, q.y - y) < r * 3) && !this.g.cover?.some((o) => Math.hypot(o.x - x, o.y - y) < o.r + r); }
  // Ligger fällan där spelaren är?
  pa(q, f) { if (q.k !== undefined) return Math.hypot(f.x - q.x, f.y - q.y) < 46; if (q.type) return f.f === q.f && Math.abs(f.s - q.s) < 28 && f.h < 26; return Math.hypot(f.x - q.x, f.y - q.y) < f.r * 0.55 + q.r * 0.6; }
  // Fällorna städas bort när omgången är slut, eller när det drar ihop sig och en fälla skulle avgöra allt
  stada() { const g = this.g; return g.pause || g.limit - g.t < FRED || g.round !== this.omg || (this.id === 'stolar' && g.st !== 'dans'); }
  skalen() {
    const g = this.g, nu = this.t; if (this.skal.length && this.stada()) this.skal = []; this.omg = g.round; if (!this.skal.length) { g.skal = null; return; }
    const { sist } = this.plats();
    this.skal = this.skal.filter((q) => {
      if (nu > q.slut) return false; if (nu < q.t0) return true; let kvar = true;
      for (let j = 0; j < g.n && kvar; j++) if (!sist[j] && this.fri(j) && this.pa(q, this.figur(j))) { this.fastna(j, q.av); kvar = this.typ === 'lera' || this.typ === 'klet'; } return kvar; // pölar ligger kvar, resten går sönder eller flyger iväg
    });
    g.skal = this.skal; for (const q of this.skal) g.seats.forEach((s, i) => { if (s.bot && this.med(i) && (q.ser[i] ??= Math.random() < 0.3 + s.skill * 0.9)) this.vaj(q, this.figur(i)); });
  }
  // En bot som sett fällan väjer. Hinderbanans bottar hoppar över den i stället (se bot() där)
  vaj(q, f) {
    const g = this.g; if (q.type) return;
    const runt = (n, o, bredd, max) => { if (Math.abs(f[n] - o) >= bredd) return; const s = f[n] >= o ? 1 : -1, v = o + s * bredd; f[n] = Math.abs(v) <= max ? v : o - s * bredd; };
    if (q.k !== undefined) { const n = g.tr.length, d = (q.k - f.k + n) % n; if (d > 1 && d < 32) runt('lane', q.o, 70, g.half * 0.85); return; }
    const l = Math.hypot(f.mx, f.my), dx = q.x - f.x, dy = q.y - f.y, d = Math.hypot(dx, dy), nog = f.r * 0.55 + q.r * 0.6 + 14; if (l < 0.2 || d > 190 || d < 1 || f.mx * dx + f.my * dy <= 0) return;
    const sid = (f.mx * dy - f.my * dx) / l; if (Math.abs(sid) >= nog) return; const a = Math.atan2(dy, dx) - (sid >= 0 ? 1 : -1) * Math.asin(Math.min(1, nog / d)); f.mx = Math.cos(a) * l; f.my = Math.sin(a) * l;
  }
  falla(j, av) {
    for (let n = this.id === 'race' || this.id === 'hinderbana' ? 1 : 2; n > 0; n--) { // två på öppna planer, där det är lätt att springa runt
      const p = this.punkt(j); if (!p) return; if (this.skal.length >= 4 + Math.floor(this.g.n / 3)) this.skal.shift(); // inte hur många som helst samtidigt: den äldsta försvinner
      this.skal.push({ ...p, id: ++this.nr, mal: j, av, t0: this.t + LANDA, slut: this.t + LANDA + LIGGER, k0: this.klocka() + LANDA, ser: {} }); this.g.ev('sab', { typ: 'skal', i: -1, av });
    }
  }
  fastna(j, av) {
    const g = this.g, f = this.figur(j), sida = Math.random() < 0.5 ? -1 : 1, seg = SEGT[this.typ]; this.traffad(j, av, seg ? SEGTID : 0.5, av === j ? { egen: 1 } : {});
    if (seg) { f.seg = seg; return this.verka(j, SEGTID, null, () => { f.seg = 1; }); }
    if (this.typ === 'banan') { f.v *= 0.78; return this.verka(j, 0.3, (dt) => { f.a += sida * 0.25 / 0.3 * dt; }); }
    if (this.typ === 'lada') { f.st = 1; f.tm = 0.2; f.inv = Math.max(f.inv, 0.6); return; }
    const a = f.a / 57.2958, fram = this.typ === 'matta', x = fram ? Math.cos(a) : -Math.sin(a) * sida, y = fram ? Math.sin(a) : Math.cos(a) * sida, in_ = fram || x * (g.W / 2 - f.x) + y * (g.H / 2 - f.y) >= 0 ? 1 : -1; // snubblar framåt på mattan, glider åt sidan på smöret
    this.skjut(f, x * in_, y * in_, PUFFA[this.id] || PUFF, YRA[this.id] || YR);
  }

  // ---------- Det som springer över planen ----------
  spring(j, av) {
    const g = this.g, f = this.figur(j), v = 900 * (MOT_MITTEN.includes(this.id) ? g.W / 1600 : g.k || 1) * (this.typ === 'vag' ? 0.8 : 1), fran = f.x < (g.cx ?? g.W / 2) ? -1 : 1;
    const y = clamp(f.y + f.vy * VARNA * 0.6, (g.box?.[1] || 0) + 40, (g.box?.[3] || g.H) - 30); this.honor.push({ id: ++this.nr, mal: j, av, x0: fran > 0 ? g.W + 60 : -60, y: R(y), v: -fran * v, t0: this.t + VARNA, k0: this.klocka() + VARNA, tagit: new Set() }); g.ev('sab', { typ: 'kommer', av, i: -1 });
  }
  springer(dt) {
    const g = this.g, nu = this.t, { sist } = this.plats(), bred = BREDD[this.typ];
    this.honor = this.honor.filter((h) => {
      const x = h.x0 + h.v * Math.max(0, nu - h.t0); if (nu < h.t0) return true;
      g.b.forEach((b, j) => {
        if (h.tagit.has(j) || sist[j] || !this.fri(j) || b.z > 40 || Math.abs(b.y - h.y) > b.r + bred || Math.abs(b.x - x) > b.r + Math.min(bred, 44) + Math.abs(h.v) * dt) return; h.tagit.add(j); this.traffad(j, h.av, 0.5); const s = Math.sign(h.v);
        if (MOT_MITTEN.includes(this.id)) { const kant = Math.sqrt(Math.max(0, g.rad ** 2 - (b.y - g.cy) ** 2)); this.skjut(b, s, 0, Math.max(g.rad * 0.3, kant * 0.85 - (b.x - g.cx) * s) * 1600 / g.W, 1); } /* tvärs över till andra sidan, men inte ut */ else this.skjut(b, s, (b.y >= h.y ? 1 : -1) * 0.2, PUFFA[this.id] || PUFF, YRA[this.id] || YR);
      });
      return h.v > 0 ? x < g.W + 60 : x > -60;
    });
  }

  // ---------- Det som täcker svaren ----------
  tack(j, av) {
    const g = this.g; this.traffad(j, av, TORKA, { id: ++this.nr }); const bot = g.seats[j].bot, tid = bot ? rnd(0.7, 1) : TORKA; this.klet.set(j, { slut: this.t + tid, t0: this.t, st: g.stStart, id: this.nr }); if (bot) g.botAt[j] = Math.max(g.botAt[j], g.t + tid + 0.05);
  }
  // Borttorkat. Det kostar högst TAPP sekunder, resten dras av när spelet räknar hur länge man tänkt. Frågan varar längre lika länge som svaren var täckta.
  ren(j, id) {
    const k = this.klet.get(j), g = this.g; if (!k || (id !== undefined && id !== k.id)) return; this.klet.delete(j); if (g.stStart === undefined) { this.s[j].skydd = this.t + SKYDD; return; } /* Färgjakten: ingen tid att ge tillbaka, alla letar samtidigt */ if (k.byt || k.st !== g.stStart) return; const satt = Math.min(TORKA, this.t - k.t0), s = Math.max(0, satt - TAPP);
    if (!g.klet || g.klet.st !== k.st) g.klet = { st: k.st, s: g.seats.map(() => 0), hela: g.seats.map(() => 0) }; const f = Math.max(...g.klet.hela); g.klet.s[j] += s; g.klet.hela[j] += satt; g.stEnd += Math.max(0, Math.max(...g.klet.hela) - f); this.s[j].skydd = this.t + SKYDD;
  }
  blockar(i) { const k = this.klet.get(i); return !!k && k.st === this.g.stStart; }

  // ---------- Pusslen ----------
  // Talet man letar efter byter plats med ett senare. En kort stund räknas inga tryck, så att ingen råkar trycka fel för att talet nyss flyttade
  byt(j, av) {
    const g = this.g, l = [...g.gg[j]], a = l.indexOf(g.k[j] + 1), b = l.indexOf(int(g.k[j] + 2, g.m)); [l[a], l[b]] = [l[b], l[a]]; g.gg[j] = l; this.traffad(j, av, 0.6); this.klet.set(j, { slut: this.t + 0.6, t0: this.t, st: g.stStart, byt: 1 }); g.tell(j, { byt: [a, b] }); g.bt[j] = Math.max(g.bt[j], g.stT + rnd(0.6, 1.3));
  }
  // Mobilen vrider röret eller pilen själv, eftersom den kan ligga ett tryck före servern, och skickar sedan allt som vanligt
  ror(j, av) { const g = this.g, { d } = vatten(g.g[j], g.m.c, g.m.a, g.m.b), vat = d.map((x, k) => (x >= 0 ? k : -1)).filter((k) => k >= 0); this.traffad(j, av, 0.6, { k: vat.length ? pick(vat) : g.m.a }); g.plan[j] += rnd(0.7, 1.5); }
  pil(j, av) { const g = this.g; this.traffad(j, av, 0.6, { k: g.v[j].length ? int(0, g.v[j].length - 1) : 0 }); g.plan[j] = Math.min(g.tot - 0.6, Math.max(g.plan[j], g.stT) + rnd(1.5, 3)); }

  // ---------- Resten: ett per spel ----------
  sida() { return Math.random() < 0.5 ? -1 : 1; }
  ficka(j, av) { const g = this.g, b = g.b[j], n = Math.min(g.gold[j], 2 + Math.floor(g.gold[j] / 8)), a = b.a / 57.2958 + Math.PI; this.traffad(j, av, 0.5); g.gold[j] -= n; for (let k = 0; k < n; k++) { const v = a + rnd(-0.7, 0.7), l = rnd(100, 210); g.coin(b.x, b.y, 1, b.x + Math.cos(v) * l, b.y + Math.sin(v) * l, j); } }
  // Den sista ungen i svansen springer till brödbiten och går att plocka upp igen
  brod(j, av) { const g = this.g, u = g.tail[j].pop(), [x0, y0, x1, y1] = g.box, b = g.b[j], a = Math.atan2(u.y - b.y, u.x - b.x) + rnd(-0.6, 0.6), x = clamp(u.x + Math.cos(a) * 200 * g.k, x0 + 45, x1 - 45), y = clamp(u.y + Math.sin(a) * 200 * g.k, y0 + 45, y1 - 45); u.own = -1; u.x = x; u.y = y; u.wait = g.t + 0.9; this.traffad(j, av, 0.5); this.syns.push({ i: -1, x: R(x), y: R(y), k0: this.klocka(), slut: this.t + 1.6 }); }
  // Styrningen går snett en stund. Mobilen vrider den själv, så att den egna figuren och servern gör likadant. Bottarna har ingen mobil
  ogon(j, av) { const sida = this.sida(); this.traffad(j, av, SNETT, { sida }); if (this.g.seats[j].bot) this.verka(j, SNETT, this.satt(this.figur(j), ['mx', 'my'], (t, m) => { const v = Sabotage.snett(t, sida), c = Math.cos(v), s = Math.sin(v); return [m[0] * c - m[1] * s, m[0] * s + m[1] * c]; })); }
  sopa(j, av) { const f = this.figur(j), sida = this.sida(); this.traffad(j, av, SNETT, { sida }); f.aim = f.home + clamp(f.aim - f.home + sida * 0.45, -0.6, 0.6); }
  // Räknar ut ett nytt värde från det boten själv ville, utan att det läggs på två gånger när boten inte hunnit ändra sig
  satt(f, n, ny) { let bas = null, satt = []; return (dt, t) => { if (!bas || n.some((q, k) => f[q] !== satt[k])) bas = n.map((q) => f[q]); satt = ny(t, bas); n.forEach((q, k) => { f[q] = satt[k]; }); }; }
  hink(j, av) { const g = this.g, b = g.b[j]; this.traffad(j, av, 0.5); g.tvatta(g.team[j], b.x, b.y, 150); }
  // Rutorna framför spelaren spricker i förtid, men aldrig den man står på
  sprick(j, av) { const g = this.g, b = g.b[j], a = Math.hypot(b.vx, b.vy) > 40 ? Math.atan2(b.vy, b.vx) : b.a / 57.2958, har = g.at(b.x, b.y); this.traffad(j, av, 0.5); for (const [l, v] of [[1.15, 0], [1.6, 0.6], [1.6, -0.6], [2.2, 0]]) { const q = g.at(b.x + Math.cos(a + v) * l * g.sz, b.y + Math.sin(a + v) * l * g.sz); if (q >= 0 && q !== har && g.tl[q] === 0) g.tl[q] = 0.7; } }
  lampa(j, av) { const g = this.g; this.traffad(j, av, SLOCKNAD); g.lamp[j] = 0; g.trasig[j] = g.t + SLOCKNAD; g.knob(j); if (g.seats[j].bot) g.brain[j].wait = g.t + rnd(0.3, 0.9); this.verka(j, SLOCKNAD, null, () => { if (g.b[j].on && g.trasig[j] <= g.t + 0.1) { g.trasig[j] = 0; g.lamp[j] = 1; g.knob(j); } }); }
  sko(j, av) { this.traffad(j, av, 0.5); const f = this.figur(j); f.v = 0; f.st = 0.02; }
  matt(j, av) { this.traffad(j, av, 1.5); this.figur(j).v *= 0.9; }
  apa(j, av) { const f = this.figur(j); this.traffad(j, av, 0.5); f.md = 2; f.t = 0.12; f.ox = f.oy = 0; } // tappar taget och får börja om på samma lian
  fagel(j, av) { const f = this.figur(j), s = f.x < 800 ? 1 : -1; this.traffad(j, av, 0.5); this.verka(j, 0.4, () => { f.vx = s * 540; }); } // inåt, så att det alltid finns plats
  tjock(j, av) { const f = this.figur(j); this.traffad(j, av, 3); f.tj = 1; this.verka(j, 3, null, () => { f.tj = 0; }); }
  stot(j, av) { const f = this.figur(j), a = rnd(6.28); this.traffad(j, av, 0.5); f.vx += Math.cos(a) * 300; f.vy += Math.sin(a) * 300; }
  geting(j, av) { const f = this.figur(j); let n = 0; this.traffad(j, av, 2.4); this.verka(j, 2.4, (dt, t) => { if (t < n * 0.4) return; n++; const a = rnd(6.28); f.vx += Math.cos(a) * 0.3; f.vy += Math.sin(a) * 0.3; }); }
  vitlok(j, av) { this.traffad(j, av, 0.5); this.figur(j).v = -70 * this.g.k; }
  sapa(j, av) { this.traffad(j, av, 0.6); this.g.trip[j] = this.g.t + 0.6; }
  // Uppåt eller nedåt i Flaxa, alltid uppåt i Månlandningen (nedåt landar man bara fortare), åt sidan på linan
  vind(j, av) { const f = this.figur(j), g = this.g; this.traffad(j, av, 0.5); if (this.id === 'lindansaren') f.w += (Math.abs(f.a) > 0.25 ? -Math.sign(f.a) : this.sida()) * 0.8; /* aldrig åt det håll man redan faller */ else if (this.id === 'mane') f.v -= 120 * g.k; else f.v = f.y > 600 || (f.y > 300 && Math.random() < 0.5) ? -320 : 230; }
  // Siktet hoppar fram och tillbaka och drar samtidigt åt ena hållet, så att man måste hålla emot. Mobilen skakar själv
  skaka(j, av) { const a = SKAK[this.id], sida = this.sida(), f = this.figur(j); this.traffad(j, av, DARRTID, { a, sida }); if (this.g.seats[j].bot && f.v !== undefined) this.verka(j, DARRTID, this.satt(f, ['v'], (t, v) => [clamp(v[0] + Sabotage.skak(t, a, sida) * 62, -62, 62)])); return sida; }
  storning(j, av) { this.skaka(j, av); }
  olja(j, av) { const s = this.skaka(j, av), p = this.g.plan[j]; if (p) p.a = clamp(p.a + s * 0.22, -1, 1); }
  mas(j, av) { const f = this.figur(j), g = this.g; this.traffad(j, av, 0.5); f.y = Math.max(g.top, f.y - 450 * g.H / 900); }
  duva(j, av) { const f = this.figur(j); this.traffad(j, av, 2); f.du = this.g.t; if (this.g.seats[j].bot) f.aim = (f.aim ?? 0) + this.sida() * rnd(0.15, 0.45); }
  ljuset(j, av) { this.ljus = { i: j, av, till: this.t + LJUS }; this.traffad(j, av, LJUS); }
  knuff(i, j, rel) { const l = this.ljus; if (!l || rel < 40 || (l.i !== i && l.i !== j)) return; const k = l.i === i ? j : i, f = this.figur(l.i), text = '+1 poäng'; this.ljus = null; this.g.pts[k]++; this.g.ev('sab', { typ: 'bonus', i: k, text, x: R(f.x), y: R(f.y) }); this.till(k, { m: 'bonus', text }); }

  static skak(t, a, sida) { return t < 0 || t >= DARRTID ? 0 : sida * a * (0.6 * Math.sin(t / DARRTID * Math.PI * 6) + 0.55 * Math.sin(t / DARRTID * Math.PI)); }
  static snett(t, sida) { return t < 0 || t >= SNETT ? 0 : sida * (0.75 + 0.25 * Math.sin(t * 7)); } // radianer. Samma i public/js/sabotage.js

  step(dt) {
    const g = this.g; if (g.over || g.hold > 0 || g.t <= 0) return; this.t += dt; const nu = this.t;
    this.s.forEach((s, i) => {
      const ute = g.alive?.[i] === false; if (ute !== !!s.ute) { s.ute = ute; if (ute) this.till(i, { m: 'borta' }); else this.om(i); } // den som är ute har ingen knapp förrän nästa omgång
      if (!s.ute && !s.sagt && nu >= s.full) { s.sagt = true; this.till(i, { m: 'full', typ: this.typ }); }
      const sk = this.skyddad(i); if (sk !== s.skyddad) { s.skyddad = sk; this.till(i, { m: 'skydd', pa: sk }); }
      if (s.sagt && !s.ute && g.seats[i].bot) { if (!s.vill) s.vill = nu + 0.5 + rnd(1) * rnd(12); else if (nu > s.vill) { s.vill = nu + rnd(0.4, 1.2); this.tryck(i); } } // bottar kommer inte alltid på att trycka direkt
    });
    for (const [j, k] of this.klet) if (nu >= k.slut || k.st !== g.stStart) this.ren(j);
    this.verk = this.verk.filter((q) => { if (nu >= q.slut || this.figur(q.j) !== q.f || !this.med(q.j)) { q.klar?.(); return false; } q.gor?.(dt, nu - q.t0); return true; });
    this.syns = this.syns.filter((q) => nu < q.slut && (q.i < 0 || g.alive?.[q.i] !== false));
    if (this.ljus && (nu > this.ljus.till || !this.med(this.ljus.i))) this.ljus = null;
    this.skalen(); if (this.honor.length) this.springer(dt);
  }
  // Det som syns på skärmarna. y: sabotagets namn, s: skyddade spelare, l: den som står i rampljuset, e: drabbade just nu [spelare, när det började] eller en plats [-1, när, x, y],
  // h: det som springer över planen [nummer, start, y, fart, när (ms på bildens klocka)], b: fällorna [x, y, radie, när den landar, snart borta]
  bild() {
    const s = []; this.s.forEach((q, i) => { if (this.skyddad(i) && this.med(i)) s.push(i); }); const l = this.ljus; if (!s.length && !l && !this.honor.length && !this.skal.length && !this.syns.length) return null;
    return { y: this.typ, s, ...(l && { l: l.i }), ...(this.syns.length && { e: this.syns.map((q) => (q.i < 0 ? [-1, R(q.k0 * 1000), q.x, q.y] : [q.i, R(q.k0 * 1000)])) }), ...(this.honor.length && { h: this.honor.map((h) => [h.id, h.x0, h.y, R(h.v), R(h.k0 * 1000)]) }), ...(this.skal.length && { b: this.skal.map((q) => [R(q.x), R(q.y), R(q.r), R(q.k0 * 1000), q.slut - this.t < 1.5 ? 1 : 0]) }) };
  }
}
