// Rum, spelare och matchens gång: lobby → (omröstning) → intro → spel → resultat → … → final
import { GAMES, CATALOG } from './games/index.js';
import { TICK, shuffle, pick, clamp, int, valjSpel } from './games/base.js';

export const MAX = 32;
const COLORS = 16, HATS = 16; // samma antal som i public/js/art.js
const LETTERS = 'ABCDEFGHJKLMNPRSTUVXYZ';
const FORGET_MS = 120000;
const CLOSE_MS = 20000; // så länge väntar en pågående match på att någon ska hinna tillbaka (tappat nät, omladdad sida)
const TV_LAG = 1.5; // så många sekunder får TV:ns bild stå still innan spelet pausas
const TV_WAIT = 4000; // så länge väntar vi på TV:n innan mobilerna visar spelet
const BOT_NAMES = ['Bosse', 'Gunnel', 'Plåt-Nisse', 'Robban', 'Skruvis', 'Maja-Bot', 'Kugge', 'Mutter', 'Blecka', 'Surr', 'Pling', 'Dator-Doris', 'Volt', 'Fjäder', 'Klirr', 'Gnista', 'Sladden', 'Knappen', 'Bult', 'Tuta', 'Pixel', 'Glitch', 'Bettan', 'Roffe', 'Moj', 'Snurran', 'Krafs', 'Bip', 'Bop', 'Tickan', 'Rost', 'Lampan'];
const clean = (s, n) => String(s ?? '').replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, n);
// Varför en spelares kamera inte går att använda (public/js/kamera.js). ok och '' (vet inte än) stoppar inget
const KAMFEL = { http: 'sidan är inte öppnad med https', dator: 'spelar på en dator utan mobilkamera', saknas: 'ingen kamera på baksidan', nekad: 'kameran är inte tillåten', svag: 'kameran är för dålig', fel: 'kameran går inte att starta' };
const fin = (v) => (Number.isFinite(+v) ? +v : 0);

// En färdig WebSocket-ram i ett stycke. Då blir det en enkel skrivning per skärm (utan den skickar ws huvud och innehåll var för sig).
// Socket.IO gör likadant i sina egna utskick. Går klienten på polling används texten i stället.
const frame = (text) => {
  const n = Buffer.byteLength(text) + 1, h = n < 126 ? 2 : n < 65536 ? 4 : 10, b = Buffer.allocUnsafe(h + n);
  b[0] = 0x81; if (h === 2) b[1] = n; else if (h === 4) { b[1] = 126; b.writeUInt16BE(n, 2); } else { b[1] = 127; b.writeBigUInt64BE(BigInt(n), 2); }
  b[h] = 52; b.write(text, h + 1); return [b]; // 52 = '4', meddelande i Engine.IO:s protokoll
};

let nextId = 1;

class Room {
  constructor(lobby, code) {
    this.lobby = lobby; this.io = lobby.io; this.code = code;
    this.players = [];
    this.tvs = new Set();
    this.host = null;
    this.sen = 0; // TV:ns fördröjning i ms, uppmätt i lobbyn (public/js/synktv.js)
    this.settings = { tv: true, rounds: 6, mode: 'slump', off: [], aktiva: true }; // aktiva: spelen som styrs med telefonens rörelser
    this.scene = { ph: 'lobby', m: this.song() };
    this.history = [];
    this.timer = null; this.loop = null; this.game = null;
    this.emptyAt = Date.now();
  }
  get tv() { return this.settings.tv ? [...this.tvs].filter((t) => !t.data.stuck).length : 0; } // värden har valt att spela utan TV: då visar alla mobiler spelet
  get humans() { return this.players.filter((p) => !p.bot && p.on); }
  get active() { return this.players.filter((p) => p.bot || p.on); }

  // ---------- Vilka som ser spelet ----------
  // Med en TV visar mobilen en närbild på den egna figuren i de spel där det hjälper (meta.near), annars är den handkontroll.
  // view: near = så, tv = alltid bara handkontroll, phone = alltid hela spelet på mobilen.
  watches(p) { return !p.bot && !(this.scene?.ph === 'play' && GAMES[this.scene.id]?.meta.tv) && (this.tv === 0 || p.view === 'phone' || (p.view === 'near' && this.scene?.ph === 'play' && !!GAMES[this.scene.id]?.meta.near)); }
  syncViewers(send = true) {
    for (const p of this.players) {
      if (!p.sock) continue;
      const w = this.watches(p), room = this.code + ':v';
      if (w === p.watching) continue;
      p.watching = w;
      if (w) p.sock.join(room); else p.sock.leave(room);
      if (send) { this.sendScene(p.sock, p); this.sendPad(p); } // mobilen börjar om med en tom handkontroll när vyn byts
    }
  }

  // ---------- In och ut ----------
  // De tydligaste färgerna delas ut först. Tar färgerna slut skiljer sig två med samma färg i hatt, kroppsform och mönster.
  freeLook() {
    const n = (c) => this.players.filter((p) => p.c === c).length, all = [...Array(COLORS).keys()], few = Math.min(...all.map(n));
    const free = all.filter((c) => n(c) === few), c = pick(free.filter((x) => x < 8).length ? free.filter((x) => x < 8) : free);
    const same = this.players.filter((p) => p.c === c).map((p) => p.h), shape = (h) => (h + (h >> 2)) % 4;
    const cost = (h) => this.players.filter((p) => p.h === h).length * 2 + same.reduce((s, o) => s + (o === h ? 100 : 0) + (o % 4 === h % 4 ? 9 : 0) + (shape(o) === shape(h) ? 9 : 0), 0);
    return { c, h: shuffle([...Array(HATS).keys()]).sort((x, y) => cost(x) - cost(y))[0] };
  }
  join(sock, d) {
    const cid = clean(d.cid, 40);
    let p = cid && this.players.find((q) => q.cid === cid);
    if (!p) {
      if (this.players.length >= MAX) {
        const b = this.players.findIndex((q) => q.bot); // en människa går före en bot
        if (b < 0) return { ok: false, error: `Rummet är fullt (${MAX} spelare).` };
        this.players.splice(b, 1);
      }
      let look = this.freeLook();
      const c = fin(d.c), h = fin(d.h);
      if (d.c != null && Number.isInteger(c) && Number.isInteger(h) && c >= 0 && c < COLORS && h >= 0 && h < HATS && !this.players.some((q) => q.c === c)) look = { c, h };
      p = { id: nextId++, cid, name: clean(d.name, 14) || 'Spelare', ...look, bot: false, total: 0, wins: 0, on: false, view: 'near', rtt: 60, watching: null, ready: false };
      this.players.push(p);
    } else if (clean(d.name, 14)) p.name = clean(d.name, 14);
    if (p.sock && p.sock !== sock) { p.sock.emit('kicked', { why: 'Du spelar nu från en annan flik.' }); p.sock.data.p = null; p.sock.leave(this.code); p.sock.leave(this.code + ':v'); }
    if (['phone', 'tv', 'near'].includes(d.view)) p.view = d.view;
    p.sock = sock; p.on = true; p.left = 0; p.watching = null;
    sock.data.room = this; sock.data.p = p;
    sock.join(this.code);
    if (!this.host || !this.players.includes(this.host) || !this.host.on) this.host = this.host?.on ? this.host : p;
    this.sendRoom();
    this.syncViewers();
    return { ok: true, code: this.code, id: p.id };
  }
  leave(p, gone) {
    p.on = false; p.sock = null; p.left = Date.now(); p.watching = null;
    const seat = this.game?.seats.findIndex((s) => s.p === p) ?? -1;
    if (seat >= 0) { this.game.move(seat, 0, 0); this.game.btn(seat, false); }
    if (gone || this.scene.ph === 'lobby') { if (gone) this.players = this.players.filter((q) => q !== p); }
    if (this.host === p) setTimeout(() => this.fixHost(), gone ? 0 : 6000);
    this.sendRoom();
    this.checkReady();
    this.checkEmpty();
  }
  // Pågår en match utan en enda människa kvar stängs rummet: direkt om alla valt att lämna, annars efter en kort väntan
  checkEmpty() {
    clearTimeout(this.closing); if (this.closed || this.scene.ph === 'lobby' || this.humans.length) return;
    const away = this.players.filter((p) => !p.bot), ms = away.length ? Math.max(...away.map((p) => p.left)) + CLOSE_MS / this.lobby.speed - Date.now() : 0;
    if (ms <= 0) return this.close(); this.closing = setTimeout(() => this.checkEmpty(), ms); this.closing.unref();
  }
  close() {
    this.closed = true; this.stop(); this.lobby.rooms.delete(this.code);
    for (const t of this.tvs) { t.data.tv = null; t.leave(this.code); t.leave(this.code + ':v'); t.emit('closed'); } this.tvs.clear(); this.players = []; // TV:n öppnar ett nytt rum
  }
  fixHost() {
    if (this.host?.on && this.players.includes(this.host)) return;
    this.host = this.humans[0] || null;
    this.sendRoom();
  }
  sendPad(p) { const i = this.game?.seats.findIndex((s) => s.p === p) ?? -1; if (i >= 0 && this.game.pads[i]) p.sock.emit('pad', this.game.pads[i]); }
  // En TV som kommer mitt i ett spel tar över först i nästa skärm, så att mobilerna inte blir svarta mitt i
  addTv(sock, sen) { if (!this.tvs.size) this.sen = clamp(Math.round(fin(sen)), 0, 500); /* TV:n minns sin egen inställning. En ny TV ska inte ärva den förras */ sock.data.stuck = this.scene.ph === 'play' && !GAMES[this.scene.id]?.meta.tv; clearTimeout(this.tvBorta); this.tvBorta = null; sock.data.seen = null; this.tvs.add(sock); sock.data.tv = this; sock.join(this.code); sock.join(this.code + ':v'); this.sendRoom(); this.syncViewers(); this.sendScene(sock); }
  removeTv(sock) {
    if (!this.tvs.has(sock)) return; const had = this.tv, blind = this.tvLag(sock);
    this.tvs.delete(sock); sock.data.tv = null; sock.leave(this.code); sock.leave(this.code + ':v'); this.sendRoom(); this.syncViewers();
    if (had && !this.tv && this.scene.ph === 'play' && GAMES[this.scene.id]?.meta.tv && !this.duel) { this.tvBorta = setTimeout(() => { this.tvBorta = null; this.utanTv(); }, 7000 / this.lobby.speed); this.game.hold = 3; return; } // tappade den bara nätet är den snart tillbaka
    if (this.utanTv()) return; if (had && !this.tv && this.pause(blind)) this.resume();
  }
  // TV:n skickar 'seen' tre gånger i sekunden med tiden på bilden den senast ritade. Så här många sekunder efter är den.
  tvLag({ data: d }) { return this.game && d.seen ? (this.clock() - (d.seen.g === this.game ? d.seen.T / 1000 : 0)) / this.lobby.speed : 0; }
  // Står TV-bilden still pausas spelet direkt. Kommer den igång räknar vi ner och fortsätter, annars visar mobilerna resten av minispelet.
  checkTvs() {
    if (this.tvBorta) { if (this.game) this.game.hold = 3; return; } if (this.utanTv()) return;
    if (this.scene.ph === 'lobby' || this.scene.ph === 'final') { if (this.freeTvs()) { this.sendRoom(); this.syncViewers(); } return; }
    if (this.scene.ph !== 'play' || !this.game) return;
    const live = (this.settings.tv ? [...this.tvs] : []).filter((t) => !t.data.stuck), late = live.filter((t) => this.tvLag(t) > (this.halt ? 0.8 : TV_LAG));
    if (late.length && !this.halt) { console.warn(`TV:n i rum ${this.code} hänger inte med i ${this.scene.id}`); if (!this.pause(Math.max(...late.map((t) => this.tvLag(t))))) return; }
    if (!this.halt) return;
    this.game.hold = 3;
    if (!late.length) return this.resume();
    if (this.halts <= 2 && Date.now() - this.halt < TV_WAIT) return; // hänger den sig gång på gång väntar vi inte mer
    for (const t of late) t.data.stuck = true; this.sendRoom(); this.syncViewers(); if (!this.utanTv()) this.resume();
  }
  // Spel som måste ha en TV eller en kamera går inte att fortsätta utan: byt till ett annat, och säg varför
  utanTv() { const m = GAMES[this.scene.id]?.meta; if (this.tv || !m?.tv || !['intro', 'play'].includes(this.scene.ph) || this.duel) return false; this.byt(`${m.name} avbröts: TV:n försvann.`); return true; }
  byt(obs) { this.stop(); this.obs = obs; if (this.single) return this.toLobby(); this.history.pop(); this.round = Math.max(0, this.round - 1); this.next(); }
  kamera(p, kod) {
    kod = kod === 'ok' || KAMFEL[kod] ? kod : ''; if (p.kam === kod) return; p.kam = kod; this.sendRoom(); const m = GAMES[this.scene.id]?.meta, h = this.scene.ph === 'intro' && m?.kamera && this.hinder(m); if (h) this.byt(`${m.name} hoppades över. ${h}`);
  }
  // Varför spelet inte går att spela just nu, eller '' om det går
  hinder(g) {
    if (g.tv && !this.tv) return this.settings.tv ? 'Behöver en TV. Anslut en TV för att spela det här.' : 'Behöver en TV, och ni har valt att spela utan.';
    if (!g.kamera) return ''; const l = this.humans.filter((p) => KAMFEL[p.kam] && (p.kam !== 'svag' || g.tv)); return l.length ? `Alla behöver en fungerande kamera. ${l[0].name}: ${KAMFEL[l[0].kam]}${l.length > 1 ? ` (och ${l.length - 1} till)` : ''}.` : '';
  }
  pause(blind) {
    const g = this.game; if (!g || g.t === 0) return false; if (this.halt) return true;
    try { this.again = g.redo(blind); } catch (e) { this.crash(this.scene.id, e); return false; } if (g.over) return false;
    if (this.again) { // ny bana, nya bilder
      for (const p of this.players) {
        if (!p.sock) continue; const val = ['choice', 'kopp'].includes(g.pads[g.seats.findIndex((x) => x.p === p)]?.type);
        if (val) p.sock.emit('pad', null); // annars behåller mobilen knapparna från frågan före pausen
        if (p.watching) this.sendScene(p.sock, p); if (p.watching || val) this.sendPad(p);
      }
      for (const t of this.tvs) this.sendScene(t);
    }
    this.halt = Date.now(); this.halts++; g.hold = 3; this.io.to(this.code).emit('paus', { on: 1 }); return true;
  }
  resume() { this.halt = 0; this.game.hold = 3; this.game.ev('say', { t: this.again ? 'Omgången börjar om!' : 'Vi fortsätter!' }); this.io.to(this.code).emit('paus', { on: 0, again: this.again }); }
  freeTvs() { let n = 0; for (const { data: d } of this.tvs) if (d.stuck && (!d.seen || Date.now() - d.seen.at < 3000)) { d.stuck = false; n++; } return n; }
  addBot() {
    if (this.players.length >= MAX) return;
    const name = pick(BOT_NAMES.filter((n) => !this.players.some((p) => p.name === n))) || 'Bot';
    this.players.push({ id: nextId++, cid: null, name, ...this.freeLook(), bot: true, skill: 0.1 + Math.random() * 0.5, total: 0, wins: 0, on: true });
  }

  // ---------- Vad klienterna får veta ----------
  info() {
    return {
      code: this.code, host: this.host?.id ?? 0, tv: this.tv, sen: this.sen, settings: this.settings, ph: this.scene.ph,
      hinder: Object.fromEntries(CATALOG.filter((g) => g.tv || g.kamera).map((g) => [g.id, this.hinder(g)]).filter((x) => x[1])), // spel som inte går att spela just nu, och varför
      players: this.players.map((p) => ({ id: p.id, name: p.name, c: p.c, h: p.h, on: p.on, bot: p.bot, total: p.total, wins: p.wins })),
    };
  }
  sendRoom() { this.io.to(this.code).emit('room', this.info()); }
  sceneFor(watch) {
    const s = { ...this.scene };
    if (s.until) s.left = Math.max(0, s.until - Date.now());
    delete s.until;
    if (watch && this.game && s.ph === 'play') { s.init = this.game.init(); s.wh = [this.game.W, this.game.H]; s.snap = this.fullSnap(); s.own = this.game.selfRules(); }
    return { ...s, watch };
  }
  sendScene(sock, p) { sock.emit('scene', this.sceneFor(p ? this.watches(p) : true)); }
  // Musiken utan TV: alla mobiler börjar samtidigt på den gemensamma klockan och spelar i samma tonart
  song() { return [Math.round(performance.now() + 600), Math.floor(Math.random() * 5) - 2]; }
  setScene(sc, ms) {
    if (this.obs) sc = { ...sc, obs: this.obs }; this.obs = '';
    this.scene = { ...sc, m: this.song(), until: ms ? Date.now() + ms : 0 };
    this.sendRoom();
    this.syncViewers(false);
    // Två utskick i stället för ett per spelare. Banan och läget är stora och behövs bara där spelet visas.
    this.io.to(this.code + ':v').emit('scene', this.sceneFor(true));
    this.io.to(this.code).except(this.code + ':v').emit('scene', this.sceneFor(false));
  }
  // Ett fel här får aldrig stoppa servern, för där spelar även andra rum
  after(ms, f) { clearTimeout(this.timer); this.timer = setTimeout(() => { try { f(); } catch (e) { console.error(`Fel i rum ${this.code}:`, e); if (this.lobby.strict) throw e; this.toLobby(); } }, ms / this.lobby.speed); }
  stop() {
    clearTimeout(this.tvBorta); this.tvBorta = null; this.duel = null; clearTimeout(this.timer); clearInterval(this.loop); this.loop = null; this.game = null; this.halt = this.halts = 0; this.freeTvs(); }

  // ---------- Matchen ----------
  usable() { return CATALOG.filter((g) => this.active.length >= g.min && (this.settings.aktiva || !g.aktiv) && !this.hinder(g)); }
  eligible() { return this.usable().filter((g) => !this.settings.off.includes(g.id)); }
  // Variation: helst spel som inte varit med på länge, och aldrig samma sort två gånger i rad om det går
  choose(k) {
    let pool = this.eligible();
    if (!pool.length) pool = this.usable();
    const last = CATALOG.find((g) => g.id === this.history[this.history.length - 1]);
    const age = (g) => { const i = this.history.lastIndexOf(g.id); return i < 0 ? 999 : this.history.length - i; };
    const out = [];
    const rank = shuffle(pool).sort((a, b) => Math.min(age(b), pool.length) - Math.min(age(a), pool.length));
    const fresh = rank.filter((g) => age(g) >= Math.min(pool.length, 999));
    const order = shuffle(fresh).concat(rank.filter((g) => !fresh.includes(g)));
    for (const g of order) { if (out.length >= k) break; if (g.cat === last?.cat && order.length > k + 1) continue; if (out.some((o) => o.cat === g.cat)) continue; out.push(g); }
    for (const g of order) { if (out.length >= k) break; if (!out.includes(g)) out.push(g); }
    return out;
  }
  start(single) {
    if (this.active.length < 2) return { ok: false, error: 'Det behövs minst två spelare. Bjud in någon eller lägg till en bot.' };
    const h = single && this.hinder(GAMES[single].meta); if (h) return { ok: false, error: `${GAMES[single].meta.name} går inte att spela just nu. ${h}` };
    if (!single && !this.eligible().length) return { ok: false, error: this.usable().length && CATALOG.some((g) => !this.settings.off.includes(g.id) && this.hinder(g)) ? 'Spelen du valt går inte att spela just nu. Välj några till, orsaken står i listan.' : 'Välj minst ett minispel.' };
    this.stop();
    for (const p of this.players) { p.total = 0; p.wins = 0; p.crown = 0; }
    this.round = 0;
    this.rounds = single ? 1 : this.settings.rounds;
    this.single = single || null;
    this.next();
    return { ok: true };
  }
  next() {
    this.stop();
    this.players = this.players.filter((p) => p.bot || p.on || Date.now() - p.left < FORGET_MS);
    if (this.round >= this.rounds) return this.final(true);
    if (this.active.length < 2) return this.final();
    this.round++;
    const h = this.single && GAMES[this.single] && this.hinder(GAMES[this.single].meta); if (h) { this.obs = h; return this.toLobby(); }
    if (this.single) return this.intro(GAMES[this.single] ? this.single : this.choose(1)[0].id);
    if (this.settings.mode === 'rosta') return this.vote();
    this.intro(this.choose(1)[0].id);
  }
  vote() {
    const opts = this.choose(3);
    this.votes = new Map();
    this.setScene({ ph: 'vote', round: this.round, rounds: this.rounds, opts: opts.map((g) => g.id) }, 12000);
    for (const p of this.players) if (p.bot) this.votes.set(p, int(0, opts.length - 1));
    this.after(12000, () => this.closeVote());
  }
  closeVote() {
    const { opts } = this.scene, c = opts.map((_, i) => [...this.votes.values()].filter((v) => v === i).length);
    const top = Math.max(...c);
    this.intro(opts[pick(c.map((v, i) => (v === top ? i : -1)).filter((i) => i >= 0))]);
  }
  intro(id) {
    const h = this.hinder(GAMES[id].meta); if (h) { this.obs = `${GAMES[id].meta.name} hoppades över. ${h}`; if (this.single) return this.toLobby(); id = this.choose(1)[0].id; } // kameran nekades eller TV:n försvann under omröstningen
    for (const p of this.players) p.ready = p.bot;
    this.history.push(id);
    const ms = 14000;
    this.setScene({ ph: 'intro', id, round: this.round, rounds: this.rounds, final: this.round === this.rounds && this.rounds > 1, ready: 0 }, ms);
    this.after(ms, () => this.play(id));
  }
  setReady(p) {
    if (this.scene.ph !== 'intro' || p.ready) return;
    p.ready = true;
    this.checkReady();
  }
  checkReady() {
    if (this.scene.ph !== 'intro') return;
    const h = this.humans, r = h.filter((p) => p.ready).length;
    this.io.to(this.code).emit('ready', { r, n: h.length });
    if (h.length && r >= h.length && !this.scene.go) { this.scene.go = true; this.after(700, () => this.play(this.scene.id)); }
  }

  // duel = { players, done(vinnaren) }: de som ligger lika i toppen gör upp om vinsten
  play(id, duel) {
    this.stop(); this.duel = duel || null;
    const roster = duel ? duel.players : shuffle(this.active);
    if (roster.length < 2) return this.final();
    const G = GAMES[id];
    const seats = roster.map((p) => ({ p, name: p.name, bot: p.bot, skill: p.bot ? Math.min(0.6, Math.max(0.1, p.skill + (Math.random() - 0.5) * 0.3)) : 0.7, // bottar har bra och dåliga dagar
      rtt: () => p.rtt || 60 }));
    try { this.game = new G(seats); } catch (e) { return this.crash(id, e); }
    const g = this.game; g.fart = this.lobby.speed;
    let count = G.meta.count ?? (roster.length > 12 ? 4.6 : 3.4), ending = 0, last = performance.now(), acc = 0, clock = 0;
    this.clock = () => clock;
    this.seat = new Map(roster.map((p, i) => [p, i])); this.sig = null;
    try {
      this.setScene({ ph: 'play', id, duel: duel ? 1 : 0, seats: roster.map((p) => ({ id: p.id, name: p.name, c: p.c, h: p.h })), count, round: this.round, rounds: this.rounds });
      this.flush(g);
    } catch (e) { return this.crash(id, e); }
    // Väcks en gång per steg, på utsatt tid. Då kommer bilderna jämnt, och servern vaknar inte i onödan.
    const every = 1000 * TICK / this.lobby.speed; let due = last;
    const beat = () => {
      const now = performance.now();
      due = Math.max(due + every, now); this.loop = setTimeout(beat, Math.ceil(due - now));
      acc += Math.min(0.25, (now - last) / 1000) * this.lobby.speed; last = now;
      let ran = false;
      try {
        while (acc >= TICK - 0.001) {
          acc -= TICK; clock += TICK; ran = true;
          if (count > 0) { count -= TICK; continue; }
          if (!g.over) { g.step(TICK); this.rush(g); if (g.over) { ending = 2.4; this.io.to(this.code).emit('over'); } } else ending -= TICK;
        }
        if (!ran) return;
        // Sparläge: varannan bild. Mobilerna fyller i mellan dem, och det som hänt följer med nästa.
        if (!this.lobby.busy || (this.skip = !this.skip) === false) this.picture(g, count > 0 || g.hold > 0 || g.over);
        this.flush(g);
      } catch (e) { return this.crash(id, e); }
      if (g.over && ending <= 0) try { if (duel) { this.stop(); duel.done(g.seats[g.scores.indexOf(Math.max(...g.scores))].p); } else this.result(id, g); } catch (e) { this.crash(id, e); }
    };
    this.loop = setTimeout(beat, every);
  }
  // Sista tio sekunderna går musiken fortare. h är när, på den gemensamma klockan, så att alla mobiler byter samtidigt
  rush(g) { const l = Math.round(g.left * 10) / 10; if (l > (g.l0 || 0) + 0.5) g.span = l; g.l0 = l; if (l > 10 || l <= 0) g.rushAt = 0; else if (!g.rushAt && g.span > 20) g.rushAt = Math.round(performance.now() + 700); }
  fullSnap(snap = this.game.snap()) { const g = this.game; return { ...snap, T: Math.round((this.clock?.() || 0) * 1000), l: Math.round(g.left * 10) / 10, W: g.hold > 0 ? Math.ceil(g.hold) : 0, ...(g.rushAt && { h: g.rushAt }) }; }
  // Bilden till alla som ser spelet. Att skriva till nätet är det dyraste servern gör, så allt går i ett enda meddelande per skärm:
  // läget, det som hänt (ev) och på mobilen den egna figurens exakta läge (me), för direkt styrning.
  // Är ledningen upptagen kastas bilden, men aldrig det som hänt.
  picture(g, still) {
    const own = !!g.selfRules(), snap = g.snap(), now = performance.now();
    // Frågor och liknande där inget rör sig: samma bild skickas bara tio gånger i sekunden
    if (!own && !g.events.length) { const { left, ...rest } = snap, sig = JSON.stringify(rest) + Math.ceil(g.hold); if (sig === this.sig && now - this.sigAt < 90) return; this.sig = sig; this.sigAt = now; }
    const list = g.events.length ? JSON.stringify(g.events.splice(0)) : '';
    const base = '2["s",' + JSON.stringify(this.fullSnap(snap)).slice(0, -1) + (list && ',"ev":' + list); // 2 = händelse i Socket.IO:s protokoll
    const put = (sock, me) => { const c = sock.conn; if (c.transport.writable) { const m = base + me + '}]'; c.write(m, { wsPreEncodedFrame: frame(m) }); } else if (list) c.write('2["ev",' + list + ']'); };
    for (const t of this.tvs) put(t, '');
    for (const p of this.players) {
      if (!p.sock || !p.watching) continue; const i = own ? this.seat.get(p) : undefined;
      put(p.sock, i === undefined ? '' : ',"me":' + JSON.stringify({ q: g.seats[i].q || 0, s: g.selfAt(i), h: still ? 1 : 0 }));
    }
  }
  flush(g) {
    for (const [i, pad] of g.padOut) g.seats[i].p.sock?.emit('pad', pad);
    g.padOut.clear();
  }
  // Ett fel i ett minispel ska aldrig stoppa festen
  crash(id, e) { console.error(`Fel i minispelet ${id}:`, e); if (this.lobby.strict) throw e; const { duel } = this; this.stop(); this.duel = duel; this.after(300, () => this.pass()); }
  // Vidare till nästa. Ett avgörande som hoppas över lottas, så att poängen räknas och matchen får en vinnare.
  pass() { const { duel } = this; if (!duel) return this.next(); this.stop(); duel.done(pick(duel.players)); }

  // Placering → poäng: ettan får 100, sista plats 10. Det finns alltid exakt en vinnare (eller ett vinnande lag). Sista rundan ger dubbelt.
  result(id, g) {
    this.stop();
    const cmp = (a, b) => g.scores[b] - g.scores[a] || g.tie[b] - g.tie[a], best = [...g.scores.keys()].sort(cmp)[0], top = [...g.scores.keys()].filter((i) => cmp(i, best) === 0), team = GAMES[id].meta.team && g.team;
    if (team ? new Set(top.map((i) => team[i])).size > 1 : top.length > 1) return this.play('duell', { players: top.map((i) => g.seats[i].p), done: (w) => { const k = g.seats.findIndex((s) => s.p === w); top.forEach((i) => { if (i === k || (team && team[i] === team[k])) { g.tie[i]++; g.notes[i] += ' · vann duellen'; } }); this.result(id, g); } });
    const n = g.n, mul = this.round === this.rounds && this.rounds > 1 ? 2 : 1;
    const rows = g.seats.map((s, i) => {
      const place = 1 + g.scores.filter((_, j) => cmp(j, i) < 0).length;
      const pts = Math.round((100 - 90 * (place - 1) / Math.max(1, n - 1)) / 5) * 5 * mul;
      s.p.total += pts; if (place === 1) s.p.wins++;
      return { id: s.p.id, place, pts, note: g.notes[i], total: s.p.total };
    }).sort((a, b) => a.place - b.place);
    const ms = 9000 + Math.min(4000, n * 150);
    this.setScene({ ph: 'result', id, rows, extra: g.extra || null, round: this.round, rounds: this.rounds, mul, last: this.round >= this.rounds }, ms);
    this.after(ms, () => this.next());
  }
  final(done) {
    this.stop(); const better = (a, b) => b.total - a.total || b.wins - a.wins || (b.crown || 0) - (a.crown || 0);
    const all = this.players.filter((p) => p.bot || p.on || p.total).sort(better), top = all.filter((p) => better(p, all[0]) === 0);
    if (done && this.rounds > 1 && top.length > 1) return this.play('duell', { players: top, done: (w) => { w.crown = 1; this.final(true); } });
    this.setScene({ ph: 'final', done: !!done, rows: all.map((p) => ({ id: p.id, name: p.name, c: p.c, h: p.h, total: p.total, wins: p.wins, place: 1 + all.filter((q) => better(q, p) < 0).length })) });
  }
  toLobby() { this.stop(); this.players = this.players.filter((p) => p.bot || p.on); this.setScene({ ph: 'lobby' }); }
}

export class Lobby {
  constructor(io, { speed = 1, strict = false } = {}) {
    this.io = io; this.rooms = new Map(); this.speed = speed; this.strict = strict;
    io.on('connection', (s) => this.connect(s));
    // Hur stor del av tiden arbetar servern? Nära taket går den över till sparläge i stället för att hacka för alla.
    this.load = 0; this.busy = false; let was = performance.eventLoopUtilization();
    this.gauge = setInterval(() => { const now = performance.eventLoopUtilization(); this.load = performance.eventLoopUtilization(now, was).utilization; was = now; this.busy = this.load > (this.busy ? 0.35 : 0.75); }, 1000);
    this.gauge.unref();
    this.sweep = setInterval(() => {
      for (const [code, r] of this.rooms) {
        if (r.humans.length || r.tvs.size) { r.emptyAt = 0; continue; }
        r.emptyAt ||= Date.now();
        if (Date.now() - r.emptyAt > FORGET_MS) { r.stop(); this.rooms.delete(code); }
      }
      for (const s of io.sockets.sockets.values()) if (s.data.p) { const t = Date.now(); s.timeout(4000).emit('hb', (e) => { const p = s.data.p; if (!e && p) p.rtt = p.rtt * 0.6 + (Date.now() - t) * 0.4; }); }
    }, 3000);
    this.sweep.unref();
    this.watch = setInterval(() => { for (const r of this.rooms.values()) if (r.tvs.size) try { r.checkTvs(); } catch (e) { console.error(`TV:n i rum ${r.code}:`, e); if (strict) throw e; } }, 200); this.watch.unref();
  }
  create() {
    if (this.rooms.size > 500) return null;
    let code; do code = Array.from({ length: 4 }, () => pick([...LETTERS])).join(''); while (this.rooms.has(code));
    const r = new Room(this, code); this.rooms.set(code, r); return r;
  }
  find(c) { return this.rooms.get(String(c || '').toUpperCase().trim()); }

  connect(s) {
    s.emit('catalog', CATALOG);
    const on = (ev, f) => s.on(ev, (d, cb) => {
      if (typeof d === 'function') { cb = d; d = {}; }
      try { const r = f(d && typeof d === 'object' ? d : {}); if (typeof cb === 'function') cb(r || { ok: true }); } catch (e) { console.error(ev, e); if (typeof cb === 'function') cb({ ok: false, error: 'Något gick fel.' }); }
    });
    const quit = (gone) => { const { room, p, tv } = s.data; if (p) { s.data.p = null; s.leave(room.code); s.leave(room.code + ':v'); room.leave(p, gone); } if (tv) tv.removeTv(s); };
    const host = (f) => (d) => { const { room, p } = s.data; if (!p || room.host !== p) return { ok: false, error: 'Bara värden kan göra det.' }; return f(room, d); };

    on('create', (d) => { quit(true); const r = this.create(); return r ? r.join(s, d) : { ok: false, error: 'Servern är full just nu.' }; });
    on('join', (d) => { const r = this.find(d.code); if (!r) return { ok: false, error: 'Det finns inget rum med den koden.' }; if (s.data.room !== r) quit(true); return r.join(s, d); });
    on('tv', (d) => { quit(true); const r = this.find(d.code) || this.create(); if (!r) return { ok: false, error: 'Servern är full just nu.' }; r.addTv(s, d.sen); return { ok: true, code: r.code }; });
    on('seen', (d) => { const r = s.data.tv; if (r) s.data.seen = { T: clamp(fin(d.T), 0, ((r.game && r.clock?.()) || 0) * 1000), g: r.game, at: Date.now() }; });
    on('leave', () => quit(true));
    s.on('disconnect', () => { try { quit(false); } catch (e) { console.error('disconnect', e); } });

    on('look', (d) => {
      const { room, p } = s.data; if (!p) return;
      const taken = (c, h) => room.players.some((q) => q !== p && q.c === c && q.h === h);
      const step = (v, dir, m) => (v + (dir < 0 ? -1 : 1) + m) % m;
      if (d.c) { let c = p.c; for (let k = 0; k < COLORS; k++) { c = step(c, d.c, COLORS); if (!taken(c, p.h)) break; } p.c = c; }
      if (d.h) { let h = p.h; for (let k = 0; k < HATS; k++) { h = step(h, d.h, HATS); if (!taken(p.c, h)) break; } p.h = h; }
      room.sendRoom();
      return { ok: true, c: p.c, h: p.h };
    });
    on('view', (d) => { const { room, p } = s.data; if (!p) return; p.view = ['phone', 'tv'].includes(d.v) ? d.v : 'near'; room.syncViewers(); });
    on('set', host((r, d) => {
      if ([3, 6, 10, 15].includes(d.rounds)) r.settings.rounds = d.rounds;
      if (['slump', 'rosta'].includes(d.mode)) r.settings.mode = d.mode;
      if (typeof d.tv === 'boolean') { r.settings.tv = d.tv; r.syncViewers(); }
      if (typeof d.aktiva === 'boolean') r.settings.aktiva = d.aktiva;
      if (Array.isArray(d.spel)) Object.assign(r.settings, valjSpel(CATALOG, r.settings, d.spel.filter((id) => CATALOG.some((g) => g.id === id)), !!d.med));
      if (Array.isArray(d.off)) { const off = d.off.filter((id) => GAMES[id]); if (off.length < CATALOG.length) r.settings.off = [...new Set(off)]; }
      r.sendRoom();
    }));
    on('tvsen', host((r, d) => { r.sen = clamp(Math.round(fin(d.ms)), 0, 500); r.sendRoom(); }));
    on('synka', host((r, d) => { // TV:n ska låta: mat = mätning, prova = ticka tillsammans, av = sluta
      const typ = ['mat', 'prova'].includes(d.typ) ? d.typ : 'av'; if (typ !== 'av' && (r.scene.ph !== 'lobby' || !r.tv)) return { ok: false }; const x = { typ, a: performance.now() + 1500, n: typ === 'mat' ? 5 : 75, gap: typ === 'mat' ? 1600 : 800 };
      for (const t of r.tvs) t.emit('synka', x); return { ok: true, ...x };
    }));
    on('bots', host((r, d) => {
      if (r.scene.ph !== 'lobby') return;
      const k = clamp(Math.round(fin(d.n)), -MAX, MAX);
      for (let i = 0; i < k; i++) r.addBot();
      for (let i = 0; i < -k; i++) { const b = r.players.map((p) => p.bot).lastIndexOf(true); if (b >= 0) r.players.splice(b, 1); }
      r.sendRoom();
    }));
    on('kick', host((r, d) => {
      const p = r.players.find((q) => q.id === d.id); if (!p || p === s.data.p) return;
      if (p.sock) { p.sock.emit('kicked', { why: 'Värden tog bort dig från rummet.' }); p.sock.data.p = null; p.sock.leave(r.code); p.sock.leave(r.code + ':v'); }
      if (p.bot && r.game) return;
      if (p.bot) { r.players = r.players.filter((q) => q !== p); r.sendRoom(); } else r.leave(p, true);
    }));
    on('start', host((r, d) => (['lobby', 'final'].includes(r.scene.ph) ? r.start(GAMES[d.id] ? d.id : null) : { ok: false })));
    on('skip', host((r) => { if (r.scene.ph === 'intro') r.play(r.scene.id); else if (r.scene.ph === 'vote') r.closeVote(); else if (['play', 'result'].includes(r.scene.ph)) r.pass(); }));
    on('stop', host((r) => { if (r.scene.ph === 'final' || !r.scene.ph) r.toLobby(); else if (r.scene.ph !== 'lobby') (r.players.some((p) => p.total) ? r.final() : r.toLobby()); }));
    on('lobby', host((r) => r.toLobby()));
    // "Var är jag?" på handkontrollen: figuren blinkar på TV:n
    on('ping', () => { const { room, p } = s.data, i = room?.game?.seats.findIndex((x) => x.p === p) ?? -1; if (i < 0 || Date.now() - (p.pinged || 0) < 700) return; p.pinged = Date.now(); this.io.to(room.code + ':v').emit('ping', i); });
    on('kamera', (d) => { const { room, p } = s.data; if (p) room.kamera(p, String(d.kod || '')); });
    on('ready', () => { const { room, p } = s.data; if (p) room.setReady(p); });
    on('vote', (d) => {
      const { room, p } = s.data; if (!p || room.scene.ph !== 'vote' || !room.scene.opts[d.i]) return;
      room.votes.set(p, d.i);
      const h = room.humans.length, done = room.humans.filter((q) => room.votes.has(q)).length;
      this.io.to(room.code).emit('votes', { c: room.scene.opts.map((_, i) => [...room.votes.values()].filter((v) => v === i).length) });
      if (done >= h && !room.scene.go) { room.scene.go = true; room.after(1200, () => room.closeVote()); }
    });

    on('tid', () => ({ t: performance.now() })); // gemensam klocka (public/js/synk.js)
    // Inmatning i spelet
    const seat = (f) => (d) => { const { room, p } = s.data, g = room?.game; if (!p || !g || g.over) return; const i = g.seats.findIndex((x) => x.p === p); if (i >= 0) try { f(g, i, d); } catch (e) { console.error('Inmatning:', e); } };
    // Hur gammal var bilden som spelaren såg vid trycket? T är tiden på mobilens bild.
    const aged = (f) => seat((g, i, d) => { if ((g.t === 0 || g.hold > 0) && d.d !== 0 && !g.holds) return; const age = s.data.room.clock() + g.now - g.t - d.T / 1000, S = g.seats[i]; S.age = Number.isFinite(d.T) && age >= 0 && age < 0.6 ? age : undefined; S.sen = clamp(fin(d.e), 0, 1200) / 1000 + (Number.isFinite(d.T) || !s.data.room.tv ? 0 : s.data.room.sen / 1000); /* den som bara ser TV:n ser allt så mycket senare */ const nu = performance.now(); S.hit = Number.isFinite(d.s) && d.s > nu - 1500 && d.s < nu + 60 ? Math.min(d.s, nu) : undefined; S.sett = Number.isFinite(d.u) && d.u >= 0 ? d.u : undefined; try { f(g, i, d); } finally { S.sen = 0; S.hit = S.sett = undefined; } }); // e: så många ms före meddelandet hände det egentligen (sensorerna behöver tid för att vara säkra). s: när det hände på den gemensamma klockan. u: hur länge knapparna hade synts
    const mv = (g, i, d) => g.move(i, clamp(fin(d.x), -1, 1), clamp(fin(d.y), -1, 1));
    s.on('m', (d) => { if (d && typeof d === 'object') { const { room, p } = s.data, g = room?.game; if (!p || !g || g.over) return; const i = g.seats.findIndex((x) => x.p === p); if (i >= 0) try { g.seats[i].q = d.q | 0; mv(g, i, d); } catch (e) { console.error('Inmatning:', e); } } });
    const btn = aged((g, i, d) => g.btn(i, !!d.d)), mark = seat((g, i, d) => { if (Number.isInteger(d.q)) g.seats[i].q = d.q; }); on('b', (d) => { mark(d); btn(d); });
    on('a', aged((g, i, d) => g.answer(i, d.v, d.k)));
  }
}
