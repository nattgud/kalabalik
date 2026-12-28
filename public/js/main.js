// Klienten: start, lobby, TV-skärm och matchens skärmar
import { io } from '../vendor/socket.io.esm.min.js';
import { SOCKET_URL, SOCKET_PATH, VERSION } from './config.js';
import { faceURL, Fx, COLORS, ord } from './art.js';
import { Stage, Demo, thumb } from './stage.js';
import { Pads, padPicture } from './pads.js';
import { Sabotage } from './sabotage.js';
import { buzzAll } from './buzz.js';
import { sens } from './rorelse.js';
import { vand } from './vand.js';
import { kam, KOD } from './kamera.js';
import { spellista } from './spellista.js';
import { valjSpel } from '../sim/base.js';
import { synk } from './synk.js';
import { matTv, tvSynk, takt, harMik } from './synktv.js';
import { buzz } from './buzz.js';
import { sfx, music, hurry, unlock, isMuted, setMuted } from './audio.js';

const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)];
const q = new URLSearchParams(location.search), TV = q.has('tv'), SLOT = q.get('slot') || '';
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const store = { get(k, d = '') { try { return localStorage.getItem('kalabalik.' + k + SLOT) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('kalabalik.' + k + SLOT, v); } catch {} } };
let cid = store.get('cid'); if (!cid) { cid = Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => b.toString(16).padStart(2, '0')).join(''); store.set('cid', cid); }
window.fel.laget = () => ({ spel: app.scene?.id, fas: app.scene?.ph || app.scr }); window.fel.namn = () => [store.get('name'), ...(app.room?.players || []).map((p) => p.name)]; // namnen tas bort ur felrapporterna
const app = { room: null, me: 0, code: null, scene: null, cat: {}, list: [], demo: null, base: location.origin + location.pathname, joined: false };
document.body.classList.toggle('tv', TV); if (!TV) buzzAll();

const sock = io(SOCKET_URL || undefined, { path: SOCKET_PATH, transports: ['websocket', 'polling'], reconnectionDelayMax: 3000 }); synk.start(sock);
const call = (ev, d = {}) => new Promise((res) => sock.timeout(8000).emit(ev, d, (e, r) => res(e ? { ok: false, error: 'Servern svarar inte. Försök igen.' } : r || { ok: false })));
const stage = new Stage($('#cv'), { maxPx: TV ? 1 : 2 });
// Styr figuren direkt på den egna skärmen (predict.js)
const pads = new Pads($('#pad'), (ev, d) => { if ((ev === 'b' || ev === 'a') && stage.S) { d.T = Math.round(stage.S.t * 1000); } if (ev === 'a' || ev === 'b') { const nu = performance.now(), e = nu - window.event?.timeStamp, sen = e > 0 && e < 250 ? e : 0; /* webbläsaren kan ha varit upptagen */ if (d.s === undefined && synk.ok) d.s = Math.round((synk.now() - (d.e || sen)) * 10) / 10; if (ev === 'a') d.u = Math.round(nu - sen - pads.nyss); } if ((ev === 'b' || ev === 'a') && stage.S) { if (ev === 'b') { d.q = pads.seq = (pads.seq || 0) + 1; stage.input({ q: d.q, d: d.d, icon: pads.p?.icon }); } } sock.emit(ev, d); }, () => { const m = me(); return !watching() && m ? `<img src="${faceURL(m.c, m.h)}" alt=""><b>${esc(m.name)}<small>Var är jag?</small></b>` : ''; });
stage.steer = () => pads.ut[0]; stage.sikt = () => (pads.p?.type === 'bowla' ? pads.sikt : null); stage.hall = () => (pads.p?.type === 'halla' ? pads.hall : null); pads.onSling = (s) => { if (stage.S) stage.g.sling?.(stage.S, s); }; pads.onSteer = (q) => { if (stage.S) stage.g.styr?.(stage.S, pads.ut[0]); stage.input({ q, x: pads.ut[0], y: pads.ut[1] }); const m = stage.pre?.sent; if (m) { m.set(q, performance.now()); if (m.size > 60) m.delete(m.keys().next().value); } };
const player = (id) => app.room?.players.find((p) => p.id === id), me = () => player(app.me), isHost = () => !!app.me && app.room?.host === app.me;
const watching = () => TV || !!app.scene?.watch;
const screen_ = window.screen; // screen() är vår egen funktion för att byta skärm
const loud = () => TV || !app.room?.tv || store.get('view', 'near') === 'phone'; // med en TV i rummet är det bara den som låter

// ---------- Skärmar ----------
function screen(id) { for (const s of $$('.screen')) s.hidden = s.id !== 's-' + id; app.scr = id; document.body.dataset.s = id; $('#menubtn').hidden = !app.me || TV || id === 'menu'; if (id !== 'play') { stage.close(); pads.clear(); } if (id !== 'intro' && id !== 'menu') stopDemo(); scrollTo(0, 0); $('#s-' + id).scrollTop = 0; }
function stopDemo() { app.demo?.stop(); app.demo = null; }
async function runDemo(cv, id) { stopDemo(); const d = (app.demo = new Demo(cv, { maxPx: TV ? 1 : 1.5 })); try { await d.start(id); } catch (e) { console.error(e); } }
const face = (p, mood) => `<img src="${faceURL(p.c, p.h, mood)}" alt="">`;
let lead = 0, span = 0, lat = null; // lat: när låten börjar på den gemensamma klockan, och tonarten. Bara utan TV, när flera mobiler låter
async function wake() { try { await navigator.wakeLock?.request('screen'); } catch {} }
document.addEventListener('visibilitychange', () => { if (!document.hidden && app.room) wake(); });

// ---------- Rum ----------
async function enter(ev, extra = {}) {
  const name = $('#m-name').value.trim() || store.get('name'); if (!name) { $('#m-err').textContent = 'Skriv ditt namn först.'; $('#m-name').focus(); return; }
  store.set('name', name); unlock(); const look = store.get('look'), [c, h] = look ? look.split(',').map(Number) : [];
  const r = await call(ev, { cid, name, c, h, view: store.get('view', 'near'), ...extra });
  if (!r.ok) { $('#m-err').textContent = r.error || 'Det gick inte.'; if (app.scr !== 'menu') menu(); return; }
  const fresh = app.me !== r.id; app.me = r.id; app.code = r.code; app.joined = true; document.body.classList.toggle('ishost', isHost()); $('#m-err').textContent = ''; $('#sheet').close?.();
  const u = new URLSearchParams(location.search); u.set('room', r.code); history.replaceState(null, '', '?' + u); wake(); sock.emit('kamera', { kod: kam.kod }); if (fresh && app.scene) onScene(app.scene); // vid återanslutning har skärmen redan ritats, och handkontrollen ska vara kvar
}
function menu(msg) { synkSlut(); app.me = 0; app.room = null; app.code = null; app.scene = null; app.joined = false; const u = new URLSearchParams(location.search); u.delete('room'); history.replaceState(null, '', location.pathname + (String(u) ? '?' + u : '')); screen('menu'); music(null); runDemo($('#menu-demo'), ['guld', 'sumo', 'farg', 'bomb'][Math.floor(Math.random() * 4)]); if (msg) $('#m-err').textContent = msg; }
$('#m-name').value = store.get('name'); $('#m-name').oninput = () => { $('#m-err').textContent = ''; };
$('#m-create').onclick = () => enter('create');
$('#m-join').onsubmit = (e) => { e.preventDefault(); const c = $('#m-code').value.trim(); if (c.length !== 4) { $('#m-err').textContent = 'Koden har fyra bokstäver.'; return; } enter('join', { code: c }); };

const openTv = async (code) => { const r = await call('tv', { code, sen: +store.get('tvsen', 0) || 0 }); if (r.ok) { app.code = r.code; history.replaceState(null, '', '?tv=' + r.code); } };
sock.on('connect', async () => {
  $('#net').hidden = true;
  if (TV) return openTv(app.code || q.get('tv') || '');
  const code = app.code || new URLSearchParams(location.search).get('room'); /* adressen just nu: den som lämnat rummet ska inte hamna där igen */ if (!code) { if (!app.scr) menu(); return; }
  $('#m-code').value = code.toUpperCase(); if (store.get('name')) await enter('join', { code }); else { if (!app.scr) menu(); $('#m-err').textContent = `Skriv ditt namn för att gå med i rum ${code.toUpperCase()}.`; $('#m-name').focus(); }
});
// Matchen stängdes för att ingen var kvar: TV:n visar ett nytt rum med ny kod
sock.on('closed', () => { app.code = null; openTv(''); });
sock.on('disconnect', () => { $('#net').hidden = false; });
sock.on('connect_error', () => { $('#net').hidden = false; if (!app.scr && !TV) menu(); });
sock.on('hb', (cb) => cb?.());
sock.on('kicked', (d) => menu(d.why));
sock.on('catalog', (c) => { app.list = c; app.cat = Object.fromEntries(c.map((g) => [g.id, g])); if (app.scr === 'lobby') lobby(); });
sock.on('room', (r) => { const n = app.room?.players.length || 0; app.room = r; if (TV) { if (synk.tv !== r.sen) store.set('tvsen', r.sen); synk.tv = r.sen; } else { synkText(); if (sb.open && (!r.tv || !isHost())) $('#sy-close').click(); } document.body.classList.toggle('ishost', isHost()); stage.near = !TV && r.tv > 0; stage.mute = !loud(); /* TV:n kan försvinna mitt i ett spel */ if (r.players.length > n && r.ph === 'lobby' && (TV || !r.tv)) sfx('pop'); if (r.ph === 'lobby') { if (TV) tvLobby(); else if (app.scr === 'lobby') lobby(); } if (app.scr === 'final') finalWait(); });
sock.on('scene', (s) => onScene(s));
// s = läget. I samma meddelande kan det ligga saker som hänt (ev) och den egna figurens exakta läge (me).
sock.on('s', ({ me: own, ev, ...s }) => { if (app.scr === 'play') { stage.push(s); if (own) stage.mine({ ...own, T: s.T }); } if (ev) stage.events(ev); });
sock.on('ev', (l) => stage.events(l));
sock.on('pad', (p) => { if (app.scr === 'play') { pads.show(p); sab.nyPad(p); } else app.latePad = p; });
const sab = new Sabotage({ rot: $('#s-play'), pad: $('#pad'), pads, skicka: (d, cb) => sock.emit('sab', d, cb), vem: (i) => app.scene?.seats?.[i]?.name || 'någon' });
let sabKo = []; sock.on('sab', (d) => { if (TV) return; if (app.scr === 'play') sab.fran(d); else sabKo.push(d); }); // den första laddningen hinner fram före spelskärmen
sock.on('ping', (i) => { if (app.scr === 'play') stage.ping(i); });
sock.on('over', () => { sab.stang(); if (!TV) pads.show({ type: 'msg', big: 'Slut!', text: 'Räknar poäng …' }); if (watching()) { banner('SLUT!'); if (loud()) sfx('over'); } });
// Paus när TV:n hänger sig. Mobiler som visar spelet har redan nedräkningen i bilden.
let pt = 0; const paus = (t, n = '') => { clearTimeout(pt); $('#paus').hidden = !t; $('#paus p').textContent = t || ''; $('#paus b').textContent = n; };
sock.on('paus', (d) => { if (!d.on) cnt = -1; /* visa trean igen */ if (TV || app.scr !== 'play') return; if (d.on) return paus('Paus! Vi väntar på TV:n …'); if (watching()) return paus(); const f = (n) => { if (!n) return paus(); paus(d.again ? 'Omgången börjar om!' : 'Vi fortsätter!', n); pt = setTimeout(() => f(n - 1), 1000); }; f(3); });
sock.on('ready', (d) => { $('#i-count').textContent = `${d.r} av ${d.n} är redo`; });
sock.on('votes', (d) => $$('#v-opts button').forEach((b, i) => { b.querySelector('.n').textContent = d.c[i] || ''; }));

function onScene(s) {
  sab.stang();
  synkSlut();
  if (s.ph !== 'play') paus();
  app.scene = s; document.body.classList.toggle('ctrl', !TV && !s.watch && !!app.room?.tv); if (!TV && !app.me) return;
  const snd = loud(); lat = app.room?.tv ? null : s.m;
  if (s.ph === 'lobby') { screen(TV ? 'tv' : 'lobby'); if (TV) tvLobby(); else lobby(); music(snd ? 'lobby' : null, lat); } else if (s.ph === 'vote') vote(s); else if (s.ph === 'intro') intro(s); else if (s.ph === 'play') play(s); else if (s.ph === 'result') result(s); else if (s.ph === 'final') final(s);
  if (s.obs) $('#l-err').textContent = s.ph === 'lobby' ? s.obs : ''; $('#i-obs').hidden = !(s.obs && s.ph === 'intro'); $('#i-obs').textContent = s.obs || ''; document.body.classList.toggle('tvspel', TV && s.ph === 'play' && !!app.cat[s.id]?.tv);
  if (!TV) lockRot(); if (s.ph === 'lobby') checkVersion(); applyUpdate();
}

// ---------- Lobby ----------
const tag = (p) => `<div class="p${p.on ? '' : ' off'}${p.id === app.me ? ' me' : ''}" ${isHost() && p.id !== app.me ? `data-kick="${p.id}" title="Ta bort ${esc(p.name)}"` : ''}>${face(p)}<b>${esc(p.name)}</b>${p.id === app.room.host ? '<i>Värd</i>' : p.bot ? '<i>Bot</i>' : ''}</div>`;
function lobby() {
  const r = app.room, m = me(); if (!r || !m) return; const st = r.settings;
  $('#l-code').textContent = r.code; $('#l-me').src = faceURL(m.c, m.h, 'happy'); $('#l-players').innerHTML = r.players.map(tag).join('');
  const on = r.players.filter((p) => p.on || p.bot).length; const valda = spel.antal(); $('#l-start').disabled = on < 2 || (!valda && app.list.length > 0);
  $('#l-wait').textContent = isHost() ? (on < 2 ? 'Bjud in någon, eller lägg till en bot.' : !valda && app.list.length ? 'Välj minst ett minispel längre ner.' : `${on} spelare är med.`) : `Väntar på att ${player(r.host)?.name || 'värden'} startar.`;
  for (const b of $$('#l-rounds button')) b.classList.toggle('sel', +b.dataset.r === st.rounds); for (const b of $$('#l-mode button')) b.classList.toggle('sel', b.dataset.m === st.mode);
  spel.rita();
  for (const b of $$('#l-sab button')) b.classList.toggle('sel', !!b.dataset.s === st.sabotage); $('#l-sab-t').textContent = st.sabotage ? 'I nästan alla spel laddas en knapp upp. Tryck på den, så drabbas en slumpad motspelare av något litet. Varje spel har sitt eget sabotage: ett bananskal i Racet, en våg på flotten, en fluga på bilden. Den som ligger sist går fri, utom i lagspelen.' : 'Ingen kan sabotera för någon annan.';
  tvBox(); sensBox();
}
const spel = spellista({ list: () => app.list, st: () => app.room?.settings, hinder: () => app.room?.hinder || {}, host: isHost, spela: (id) => begin(id), bild: thumb, valj: (ids, med) => { Object.assign(app.room.settings, valjSpel(app.list, app.room.settings, ids, med)); lobby(); sock.emit('set', { spel: ids, med }); } }); // syns direkt, servern svarar strax
$('#l-players').onclick = (e) => { const k = e.target.closest('[data-kick]'); if (!k) return; const p = player(+k.dataset.kick); if (p?.bot || confirm(`Ta bort ${p?.name} från rummet?`)) sock.emit('kick', { id: +k.dataset.kick }); };
$('#l-rounds').onclick = (e) => e.target.dataset.r && sock.emit('set', { rounds: +e.target.dataset.r }); $('#l-mode').onclick = (e) => e.target.dataset.m && sock.emit('set', { mode: e.target.dataset.m });
$('#l-bots').onclick = (e) => e.target.dataset.bot && sock.emit('bots', { n: +e.target.dataset.bot });
const look = async (d) => { const r = await call('look', d); if (r.ok && r.c !== undefined) store.set('look', `${r.c},${r.h}`); }; for (const b of $$('.arrow')) b.onclick = () => look({ c: +b.dataset.c }); $('#l-hat').onclick = () => look({ h: 1 });
async function begin(id) { unlock(); const r = await call('start', id ? { id } : {}); $('#l-err').textContent = r.ok ? '' : r.error || ''; }
$('#l-start').onclick = () => begin();
const roomUrl = () => `${app.base}?room=${app.room.code}`;
$('#l-share').onclick = async () => { const url = roomUrl(); try { if (navigator.share && matchMedia('(pointer:coarse)').matches) return await navigator.share({ title: 'Kalabalik', text: `Spela Kalabalik med mig! Kod: ${app.room.code}`, url }); await navigator.clipboard.writeText(url); $('#l-share').textContent = 'Länken är kopierad'; } catch (e) { if (e?.name !== 'AbortError') $('#l-share').textContent = url; } setTimeout(() => { $('#l-share').textContent = 'Bjud in'; }, 2500); };
for (const b of $$('#l-view button')) b.onclick = () => setView(b.dataset.view); function setView(v) { store.set('view', v); sock.emit('view', { v }); tvBox(); }

// ---------- Rörelsespelen ----------
// Värden väljer om de är med. Varje spelare ser om den egna mobilen klarar dem och kan ge sitt tillstånd här (krävs på iPhone).
const aktivt = () => ['intro', 'play'].includes(app.scene?.ph) && !!app.cat[app.scene.id]?.aktiv;
const sensText = () => (sens.thumb ? 'Du har valt att styra med knappar.' : sens.works ? 'Din mobil är redo.' : sens.denied ? 'Rörelse är avstängd här. Du får knappar i stället.' : sens.asks ? 'Din mobil behöver få lov att känna av rörelse.' : 'Den här enheten känner inte av rörelse. Du får knappar i stället.');
function sensBox() {
  const st = app.room?.settings; if (!st || TV) return; for (const b of $$('#l-akt button')) b.classList.toggle('sel', !!b.dataset.a === st.aktiva);
  $('#l-aktiv').hidden = !isHost() && !st.aktiva; $('#l-akt-t').textContent = st.aktiva ? `Spel där man lutar, skakar och svingar mobilen. ${sensText()}` : 'Spelen där man rör på mobilen är inte med.'; $('#l-kam-t').hidden = !st.aktiva; $('#l-kam').hidden = !st.aktiva || ['dator', 'http', 'saknas'].includes(kam.kod); $('#l-kam-t').textContent = `Kameraspelen: ${kam.kod === 'ok' ? 'din kamera fungerar.' : kam.kod ? KOD[kam.kod] : 'letar färger och känner av din hand. Bilden stannar i mobilen.'}`; $('#l-kam').textContent = kam.spelar ? 'Visa kameran' : kam.kod ? 'Försök igen' : 'Testa kameran'; $('#l-sens').hidden = !st.aktiva || !sens.asks || sens.thumb; $('#l-sens').textContent = 'Tillåt rörelse';
}
function introSens() { const e = $('#i-sens'); e.hidden = TV || !aktivt(); if (!e.hidden) e.textContent = kamspel() && !kam.spelar ? (kam.kod ? KOD[kam.kod] : 'Tryck Redo och tillåt kameran. Bilden stannar i mobilen.') : kamspel() ? 'Din kamera är redo.' : sens.asks && !sens.thumb ? 'Tryck Redo och svara Tillåt, så känner mobilen av rörelse.' : sensText(); }
$('#l-sab').onclick = (e) => { if (e.target.dataset.s !== undefined) sock.emit('set', { sabotage: !!e.target.dataset.s }); };
$('#l-akt').onclick = (e) => { if (e.target.dataset.a !== undefined) sock.emit('set', { aktiva: !!e.target.dataset.a }); };
// Kameran: på bara i kameraspelen. Servern får veta om den fungerar, så att spelen kan stängas av med en förklaring
const kamspel = () => ['intro', 'play'].includes(app.scene?.ph) && !!app.cat[app.scene.id]?.kamera;
kam.onkod = (kod) => { if (app.me) sock.emit('kamera', { kod }); if (app.scr === 'lobby') lobby(); else if (app.scr === 'intro') introSens(); };
if (!TV) kam.kolla(); // Rutan i lobbyn där man ser vad kameran ser
const kb = $('#kambox');
function kamRuta() {
  if (kam.video && kam.video.parentNode !== $('#kb-bild')) { $('#kb-bild').replaceChildren(kam.video); kam.video.play().catch(() => {}); }
}
$('#l-kam').onclick = async () => { $('#l-kam').textContent = 'Startar …'; const ok = await kam.start(); sensBox(); if (!ok || app.scr !== 'lobby') { if (!kamspel()) kam.stop(); return; } kamRuta(); if (!kb.open) kb.showModal(); };
$('#kb-klar').onclick = () => kb.close(); kb.addEventListener('close', () => { if (!kamspel()) kam.stop(); sensBox(); });
$('#l-sens').onclick = async () => { await sens.ask(); sensBox(); };
$('#i-ready').addEventListener('click', () => { if (kamspel()) kam.start().then(introSens); });
for (const q of ['#i-ready', '#pad']) $(q).addEventListener('click', () => { if (aktivt() && sens.asks && !sens.thumb) sens.ask().then(introSens); });
if (!TV) setInterval(() => { if (kb.open && app.scr !== 'lobby') kb.close(); const on = !!app.me && ((app.scr === 'lobby' && app.room?.settings.aktiva) || aktivt()); if (on) sens.start(); else sens.stop(); const k = !!app.me && kamspel(); if (k && (app.scene.ph === 'play' || kam.spelar || kam.lov === 'granted')) { if (!kam.kod || kam.spelar) kam.start(); } else if (!k && kam.vill && !kb.open && !kam.vantar) kam.stop(); if (app.scr === 'lobby') sensBox(); else if (app.scr === 'intro') introSens(); }, 700); // sensorerna är bara på när de behövs

$('#l-notv').onclick = (e) => { if (e.target.dataset.tv !== undefined) sock.emit('set', { tv: !!e.target.dataset.tv }); };

// ---------- TV: Google Cast via den publika mottagaren DashCast ----------
const cast = { ctx: null, ok: false };
if (!TV && window.chrome && !/iPhone|iPad|iPod/.test(navigator.userAgent)) { window.__onGCastApiAvailable = (ok) => { if (!ok || !window.cast?.framework) return; const f = window.cast.framework; cast.ctx = f.CastContext.getInstance(); cast.ctx.setOptions({ receiverApplicationId: '84912283', autoJoinPolicy: window.chrome.cast.AutoJoinPolicy.ORIGIN_SCOPED }); cast.ctx.addEventListener(f.CastContextEventType.CAST_STATE_CHANGED, tvBox); cast.ok = true; tvBox(); }; const s = document.createElement('script'); s.src = 'https://www.gstatic.com/cv/js/sender/v1/cast_sender.js?loadCastFramework=1'; document.head.append(s); }
function tvBox() {
  if (!app.room) return; const st = cast.ok && cast.ctx.getCastState(), can = cast.ok && st !== window.cast.framework.CastState.NO_DEVICES_AVAILABLE, tv = app.room.tv > 0, v = store.get('view', 'near'), no = !app.room.settings.tv; for (const b of $$('#l-notv button')) b.classList.toggle('sel', !b.dataset.tv === no); $('#l-cast').hidden = !can || tv || no; $('#l-view').hidden = !tv; $('#l-synk').hidden = !tv || !isHost(); $('#l-synk').textContent = app.room.sen ? `TV:n är synkad (${app.room.sen} ms)` : 'Synka TV:n'; for (const b of $$('#l-view button')) b.classList.toggle('sel', b.dataset.view === v);
  $('#l-tv').innerHTML = no ? 'Alla spelar på sin egen skärm. Ingen TV behövs.' : tv ? (v === 'tv' ? 'En TV är ansluten. Mobilen blir handkontroll.' : 'En TV är ansluten, men du ser spelet här.') : `${can ? 'Eller öppna' : 'Vill ni spela på en TV? Öppna'} <b>${esc(app.base.replace(/^https?:\/\//, ''))}?tv=${app.room.code}</b> i TV:ns webbläsare.`;
}

// ---------- Synka TV:n (synktv.js) ----------
let sluta = null, matning = 0, steg = 30, hall = 0; const sb = $('#synkbox');
function synkSlut() { const f = sluta; sluta = null; matning++; f?.(); $('#blixt').hidden = true; if (TV) { if (f) paus(); return; } $('#sy-man').hidden = true; for (const q of ['#sy-mat', '#sy-prova', '#sy-noll', '#sy-close']) $(q).hidden = false; if (sb.open) sb.close(); }
const blixt = () => { const e = TV ? $('#blixt') : $('#sy-blink'); e.hidden = false; e.classList.add('pa'); setTimeout(() => { e.classList.remove('pa'); if (TV) e.hidden = true; }, 110); if (!TV) buzz(); };
if (TV) sock.on('synka', (d) => { if (d.typ === 'av' || app.scr !== 'tv') { if (sluta) { synkSlut(); music('lobby', lat); } return; } sluta?.(); music(null); synk.tata(); const s = tvSynk(d, blixt), t = setTimeout(() => { if (sluta) { synkSlut(); music('lobby', lat); } }, d.a - (synk.now() ?? d.a) + d.n * d.gap + 300); sluta = () => { s(); clearTimeout(t); }; if (d.typ === 'mat') paus('Synkar TV:n. Var tysta en liten stund!'); else paus('TV:n och mobilen ska ticka samtidigt'); });
function synkText(t) { if (!app.room) return; $('#sy-ms').textContent = `${app.room.sen} ms`; $('#sy-noll').disabled = !app.room.sen; if (t) $('#sy-t').textContent = t; }
$('#l-synk').onclick = () => { unlock(); synkText('Behövs om TV:n låter eller lyser senare än mobilerna. Höj ljudet på TV:n och mobilen, och ställ dig där ni ska spela. Mikrofonen är på i tio sekunder, och inget sparas eller skickas.'); $('#sy-mat').hidden = !harMik(); sb.showModal(); };
const FEL = { nej: 'Mikrofonen är inte tillåten här. Tillåt den i webbläsaren, eller ställ in själv.', tv: 'Mobilen hörde inte TV:n tydligt. Höj ljudet på TV:n, gå närmare och försök igen.', egen: 'Mobilen hörde inte sig själv. Höj ljudet, stäng av ljudlöst läge och ta ur hörlurar. Försök sedan igen.', ljud: 'Ljudet på mobilen gick inte igång. Försök igen.', start: 'TV:n svarar inte. Försök igen.', mik: 'Mikrofonen går inte att använda här. Ställ in själv i stället.' };
$('#sy-mat').onclick = async () => {
  const m = ++matning, dolj = ['#sy-mat', '#sy-prova', '#sy-noll']; for (const q of dolj) $(q).hidden = true; synkText('Lyssnar … Var tysta en liten stund!'); let r; try { r = await matTv(() => call('synka', { typ: 'mat' }), () => m !== matning); } catch (e) { console.error(e); r = { fel: 'ljud' }; }
  if (m !== matning) return; for (const q of dolj) $(q).hidden = false; if (r.fel) return synkText(FEL[r.fel] || FEL.ljud); if (r.ms > 500 || r.ms < -60) return synkText('Mätningen blev orimlig. Försök igen, eller ställ in själv.');
  const ms = Math.max(0, r.ms); await call('tvsen', { ms }); synkText(ms < 15 ? 'Klart! TV:n är redan i takt med mobilen.' : `Klart! TV:n var ${ms} ms sen. Nu är den i takt med mobilen.`);
};
$('#sy-prova').onclick = async () => {
  unlock(); const m = ++matning; steg = 30; hall = 0; const d = await call('synka', { typ: 'prova' }); if (m !== matning) return; if (!d.ok) return synkText(FEL.start); for (const q of ['#sy-mat', '#sy-prova', '#sy-noll']) $(q).hidden = true; $('#sy-man').hidden = false; synkText('Tickar och blinkar TV:n samtidigt som mobilen? Tryck tills det stämmer.'); const s = takt(d, blixt), t = setTimeout(() => { if (m !== matning) return; s(); sluta = null; $('#sy-man').hidden = true; for (const q of ['#sy-prova', '#sy-noll']) $(q).hidden = false; $('#sy-mat').hidden = !harMik(); synkText('Tickandet är slut, och inställningen är sparad. Tryck igen om du vill justera mer.'); }, d.n * d.gap + 1500); sluta = () => { s(); clearTimeout(t); };
};
$('#sy-man').onclick = (e) => { const h = +e.target.dataset.d; if (!h) return; if (hall && h !== hall) steg = Math.max(5, Math.round(steg / 2)); hall = h; app.room.sen = Math.max(0, Math.min(500, app.room.sen + h * steg)); /* snabba tryck ska alla räknas */ synkText(); sock.emit('tvsen', { ms: app.room.sen }); };
$('#sy-noll').onclick = () => { sock.emit('tvsen', { ms: 0 }); synkText('Inställningen är borttagen.'); };
$('#sy-close').onclick = () => { synkSlut(); sock.emit('synka', { typ: 'av' }); }; sb.addEventListener('cancel', (e) => { e.preventDefault(); $('#sy-close').click(); });
$('#l-cast').onclick = async () => { try { if (!cast.ctx.getCurrentSession()) await cast.ctx.requestSession(); const s = cast.ctx.getCurrentSession(); if (!s) return; await s.sendMessage('urn:x-cast:com.madmod.dashcast', { url: `${app.base}?tv=${app.room.code}`, force: true, reload: false, reload_time: 0 }); $('#l-tv').textContent = 'Startar på TV:n …'; } catch (e) { if (e !== 'cancel' && e !== window.chrome?.cast?.ErrorCode?.CANCEL) $('#l-tv').textContent = `Det gick inte att starta på TV:n (${e?.message || e}).`; } };
function tvLobby() {
  const r = app.room; if (!r || app.scr !== 'tv') return; const u = `${app.base}?room=${r.code}`; $('#t-code').textContent = r.code; $('#t-url').textContent = app.base.replace(/^https?:\/\//, '').replace(/\/$/, '');
  if (app.qr !== u) { app.qr = u; try { const k = window.qrcode(0, 'M'); k.addData(u); k.make(); $('#t-qr').innerHTML = k.createSvgTag({ cellSize: 4, margin: 2, scalable: true }); } catch (e) { console.error(e); } }
  const n = r.players.length; $('#t-count').textContent = n ? `${n} ${n === 1 ? 'spelare' : 'spelare'} är här` : 'Kom och spela!'; $('#t-players').innerHTML = r.players.map(tag).join(''); $('#t-players').dataset.n = n > 18 ? 'xl' : n > 8 ? 'l' : ''; $('#t-hint').textContent = n < 2 ? 'Det behövs minst två spelare.' : `${player(r.host)?.name || 'Värden'} startar från sin mobil.`;
}

// ---------- Matchen ----------
const roundText = (s) => (s.rounds > 1 ? `Runda ${s.round} av ${s.rounds}${s.final ? ' · dubbla poäng!' : ''}` : 'Ett enda spel');
function vote(s) { screen('vote'); music(loud() ? 'tank' : null, lat); $('#v-round').textContent = s.obs || roundText(s); $('#v-opts').innerHTML = s.opts.map((id, i) => `<button data-i="${i}" ${TV ? 'disabled' : ''}><img alt=""><b>${esc(app.cat[id].name)}</b><small>${esc(app.cat[id].rule)}</small><span class="n"></span></button>`).join(''); s.opts.forEach(async (id, i) => { const u = await thumb(id), b = $$('#v-opts img')[i]; if (b && u) b.src = u; }); }
$('#v-opts').onclick = (e) => { const b = e.target.closest('button'); if (!b || TV) return; sock.emit('vote', { i: +b.dataset.i }); for (const x of $$('#v-opts button')) x.classList.toggle('sel', x === b); sfx('pop'); };

function intro(s) {
  // Tidskänslan är tyst: där räknar man sekunder i huvudet, och musiken stör takten
  screen('intro'); synk.tata(); const g = app.cat[s.id], w = watching(); music(loud() && !['tiosek', 'dirigenten'].includes(s.id) ? s.id === 'stromavbrott' ? 'tank' : s.id === 'retromania' ? 'retro' : ({ quiz: 'tank', klurigt: 'tank', minne: 'tank', tajming: 'tank', fart: 'fart', bana: 'bana' }[g.cat] || 'arena') : null, lat);
  const m = me(); $('#i-you').innerHTML = m && !TV ? `${face(m, 'happy')}<b>Det här är du</b>` : '';
  $('#i-round').textContent = roundText(s); $('#i-name').textContent = g.name; $('#i-rule').textContent = g.rule; $('#i-pad').innerHTML = padPicture(g.pad === 'stick' && g.id === 'symbolgolv' ? 'stick0' : g.pad); introSens(); $('#i-ready').hidden = TV; $('#i-ready').disabled = false; $('#i-ready').textContent = 'Redo!'; $('#i-count').textContent = TV ? 'Tryck Redo på mobilen' : '';
  const still = s.id === 'quiz'; $('#i-demo').hidden = still; $('#i-img').hidden = !still; stopDemo(); if (still) thumb(s.id).then((u) => { $('#i-img').src = u; }); else if (w) runDemo($('#i-demo'), s.id); if (loud()) sfx('go');
}
$('#i-ready').onclick = () => { sock.emit('ready', {}); $('#i-ready').disabled = true; $('#i-ready').textContent = 'Väntar på de andra …'; };

$('#pad').addEventListener('click', (e) => { if (e.target.closest('.whoami')) { sock.emit('ping', {}); sfx('pop'); } });
// ---------- Höjd eller bredd ----------
// Varje spel säger hur mobilen hålls bäst (meta.rot). Android låter oss låsa rotationen i helskärm, på iPhone visas en uppmaning.
// Spelen går att spela åt båda hållen, så ingen blir stoppad av ett rotationslås.
const small = () => !TV && navigator.maxTouchPoints > 0 && Math.min(innerWidth, innerHeight) < 620; let noFull = false, wasFull = false, rt2 = 0;
document.addEventListener('fullscreenchange', () => { const f = !!document.fullscreenElement; if (wasFull && !f) noFull = true; wasFull = f; if (f) lockRot(); });
async function fullscreen() { if (!small() || noFull || document.fullscreenElement || !document.documentElement.requestFullscreen) return; try { await document.documentElement.requestFullscreen({ navigationUI: 'hide' }); } catch {} }
const wantRot = () => (['intro', 'play'].includes(app.scene?.ph) ? app.cat[app.scene.id]?.rot : null);
function lockRot() { const o = screen_.orientation, w = wantRot(); try { if (w && small()) o?.lock?.(w === 'hojd' ? 'portrait' : 'landscape')?.catch?.(() => {}); else o?.unlock?.(); } catch {} showRot(); }
// Vändknappen i spelen där man lutar mobilen: bilden låses så fort den ligger rätt, och knappen vänder den ett kvarts varv.
// Den som har rotationslås på får samma läge nästa gång, för då kan mobilen inte vända bilden själv.
const vands = new Map(); let vandS = null;
const vandbar = () => app.scene?.ph === 'play' && !app.scene.duel && small() && !sens.thumb && !!app.cat[app.scene.id]?.aktiv && !app.cat[app.scene.id]?.kamera && app.scene.seats?.some((p) => p.id === app.me);
function vandLage() {
  if (!TV && aktivt()) vand.ladda(); const on = vandbar(), w = wantRot(); $('#vandbtn').hidden = !on || !vand.klar; if (!on) { vandS = null; return vand.av(); } if (!vand.klar || vand.last) return;
  if ((w === 'hojd') === (innerHeight >= innerWidth)) vand.las(); else if (vandS !== app.scene && vands.has(w)) vand.satt(vands.get(w)); vandS = app.scene;
}
$('#vandbtn').onclick = () => { vands.set(wantRot(), vand.vrid()); showRot(); }; setInterval(() => { if (aktivt() || vand.last) vandLage(); }, 300);
function showRot() {
  vandLage();
  const w = wantRot(), ok = !w || (w === 'hojd') === (vand.h >= vand.w), on = !!w && small(), t = ok ? 'Håll mobilen så här' : w === 'hojd' ? 'Vrid mobilen på höjden' : 'Vrid mobilen på bredden';
  for (const [q, v] of [['#i-rot', on], ['#h-rot', on && !ok && app.scene.ph === 'play']]) { const e = $(q); e.hidden = !v; e.className = `rot ${w || ''}${ok ? ' ok' : ''}`; e.lastElementChild.textContent = t; }
  clearTimeout(rt2); if (app.scene?.ph === 'play') rt2 = setTimeout(() => { $('#h-rot').hidden = true; }, 4000);
}
addEventListener('resize', showRot); for (const q of ['#i-ready', '#m-create', '#m-join button', '#l-start']) $(q).addEventListener('click', fullscreen);

function play(s) {
  const ko = sabKo; sabKo = []; setTimeout(() => { if (app.scene === s) ko.forEach((d) => sab.fran(d)); });
  app.seen = 0;
  screen('play'); if (s.duel) synk.tata(); if (s.duel) music(loud() ? 'fart' : null, lat); const seat = s.seats.findIndex((p) => p.id === app.me); document.body.classList.toggle('nostage', !watching()); document.body.classList.toggle('klar', watching() && ['inkognito', 'stromavbrott', 'symbolgolv'].includes(s.id)); /* genomskinliga knappar: hela planen måste synas */ $('#h-banner').hidden = true; lead = 99;
  stage.near = !TV && app.room?.tv > 0; stage.mute = !loud(); if (watching()) stage.open(s, seat); else stage.close(); pads.show(app.latePad && seat >= 0 ? app.latePad : seat < 0 && !TV ? s.duel ? { type: 'msg', big: 'Avgörande!', text: `${s.seats.length} ligger lika. Först att trycka vinner.` } : { type: 'msg', big: 'Du är med snart', text: 'Du får vara med i nästa minispel.' } : null); app.latePad = null; if (TV) pads.show(null); requestAnimationFrame(() => stage.S && stage.resize());
}
let bt = 0; function banner(t, who) { const b = $('#h-banner'); b.innerHTML = (who ? face(who, 'happy') : '') + esc(t); b.hidden = false; b.style.animation = 'none'; void b.offsetWidth; b.style.animation = ''; clearTimeout(bt); bt = setTimeout(() => { b.hidden = true; }, 1900); } stage.onBanner = banner;

function result(s) {
  screen('result'); const mine = s.rows.find((r) => r.id === app.me), g = app.cat[s.id]; $('#r-round').textContent = `${g.name}${s.mul > 1 ? ' · dubbla poäng' : ''}`; $('#r-title').textContent = 'Resultat'; music(loud() ? 'lobby' : null, lat);
  const m = $('#r-me'); m.hidden = !mine; if (mine) { const p = me(); m.innerHTML = `${face(p, mine.place <= Math.ceil(s.rows.length / 2) ? 'happy' : 'ok')}<div><b>${ord(mine.place)} plats</b><small>${esc(mine.note)}</small></div><strong>+${mine.pts}</strong>`; } if (loud()) sfx('win');
  const rows = (list, f) => { const cols = TV && list.length > 24 ? 4 : list.length > 16 ? 3 : list.length > 8 ? 2 : 1; $('#r-list').className = 'rows n' + cols; $('#r-list').style.setProperty('--rows', Math.ceil(list.length / cols)); $('#r-list').innerHTML = list.map((r, i) => { const p = player(r.id) || { c: 0, h: 0, name: '–' }; return `<div class="r${r.id === app.me ? ' me' : ''}${r.place === 1 ? ' first' : ''}" style="--i:${i}">${f(r, p)}</div>`; }).join(''); };
  rows(s.rows, (r, p) => `<i>${r.place}</i>${face(p, r.place === 1 ? 'happy' : 'ok')}<b>${esc(p.name)}</b><small>${esc(r.note)}</small><strong>+${r.pts}</strong>`); clearTimeout(app.rt);
  if (s.rounds > 1 && (s.left || 9e3) > 6000) app.rt = setTimeout(() => { if (app.scene !== s) return; const t = [...s.rows].sort((a, b) => b.total - a.total); t.forEach((r) => { r.place = 1 + t.filter((x) => x.total > r.total).length; }); $('#r-title').textContent = 'Ställningen'; $('#r-round').textContent = roundText(s); rows(t, (r, p) => `<i>${r.place}</i>${face(p, r.place === 1 ? 'happy' : 'ok')}<b>${esc(p.name)}</b><small></small><strong>${r.total}</strong>`); const x = t.find((r) => r.id === app.me); if (x) m.innerHTML = `${face(me(), 'ok')}<div><b>${ord(x.place)} totalt</b><small>efter ${s.round} av ${s.rounds} rundor</small></div><strong>${x.total}</strong>`; if (loud()) sfx('pop'); }, 5200);
}
$('#r-next').onclick = () => sock.emit('skip', {});

let conf = null;
function final(s) {
  screen('final'); music(loud() ? 'seger' : null, lat); const w = s.rows.filter((r) => r.place === 1); $('#f-title').textContent = !s.rows.length ? 'Matchen är slut' : !s.done ? 'Matchen avbröts' : w.length > 1 ? 'Laget vinner!' : `${w[0].name} vinner!`; $('#f-podium').innerHTML = [1, 0, 2].map((i) => { const r = s.rows[i]; return r ? `<div class="pod p${r.place}">${face(r, i === 0 ? 'happy' : 'ok')}<b>${esc(r.name)}</b><div><i>${r.place}</i><small>${r.total} p</small></div></div>` : ''; }).join('');
  const rest = s.rows.slice(3), cols = TV && rest.length > 20 ? 4 : rest.length > 12 ? 3 : rest.length > 5 ? 2 : 1; $('#f-podium').classList.toggle('low', rest.length > 12); $('#s-final').classList.toggle('many', rest.length > 12); $('#f-list').className = 'rows n' + cols; $('#f-list').style.setProperty('--rows', Math.ceil(rest.length / cols)); $('#f-list').innerHTML = rest.map((r, i) => `<div class="r${r.id === app.me ? ' me' : ''}" style="--i:${i}"><i>${r.place}</i>${face(r)}<b>${esc(r.name)}</b><small></small><strong>${r.total}</strong></div>`).join(''); finalWait(); if (loud()) sfx('win'); conf = { fx: new Fx(), t: 0, n: 0 };
}
function finalWait() { $('#f-wait').textContent = isHost() ? '' : `${player(app.room?.host)?.name || 'Värden'} väljer vad som händer nu.`; }
$('#f-again').onclick = () => begin(); $('#f-lobby').onclick = () => sock.emit('lobby', {});

// ---------- Meny under spelet ----------
// ---------- Uppdatera ----------
// Spelet frågar efter en ny version när det inte pågår någon match och laddar då om sig självt. Rummet ligger i adressen och
// namnet i minnet, så man hamnar i samma rum igen. Under en match görs inget förrän man är tillbaka i lobbyn.
const upd = { next: null, at: 0 }, calm = () => !app.scene || app.scene.ph === 'lobby' || app.scr === 'menu';
async function reload() { try { if (document.fullscreenElement) await document.exitFullscreen(); } catch {} const u = new URLSearchParams(location.search); u.set('ny', Date.now().toString(36)); location.replace(location.pathname + '?' + u); }
async function checkVersion() {
  if (!VERSION || Date.now() - upd.at < 15000) return; upd.at = Date.now();
  try { const v = (await (await fetch('version.json?' + Date.now(), { cache: 'no-store' })).json()).version; if (v && v !== VERSION) { upd.next = v; applyUpdate(); } } catch {}
}
function applyUpdate() {
  $('#newver').hidden = !upd.next || TV || !calm(); if (!upd.next || !calm()) return; let tried = null; try { tried = sessionStorage.getItem('kalabalik.ny'); } catch {}
  if (tried === upd.next || document.activeElement?.matches('input')) return; // bara ett försök av sig självt, och aldrig medan någon skriver
  try { sessionStorage.setItem('kalabalik.ny', upd.next); } catch { return; } reload();
}
{ const u = new URLSearchParams(location.search); if (u.has('ny')) { u.delete('ny'); history.replaceState(null, '', location.pathname + (u.toString() ? '?' + u : '')); } }
setInterval(() => { if (calm() && !document.hidden) checkVersion(); }, 60000); document.addEventListener('visibilitychange', () => { if (!document.hidden) checkVersion(); }); sock.on('connect', () => { if (app.scr) { upd.at = 0; checkVersion(); } }); setTimeout(checkVersion, 1500);
$('#newver').onclick = $('#sh-update').onclick = reload; $('#sh-full').onclick = () => { noFull = true; document.exitFullscreen?.().catch(() => {}); sh.close(); };
const sh = $('#sheet'); $('#menubtn').onclick = () => { $('#sh-full').hidden = !document.fullscreenElement; $('#sh-title').textContent = `Rum ${app.room?.code || ''}`; $('#sh-view').hidden = !app.room?.tv; $('#sh-view').textContent = store.get('view', 'near') === 'tv' ? 'Visa min figur på mobilen' : 'Bara handkontroll'; $('#sh-sens').hidden = !sens.touch || !(aktivt() || app.room?.settings.aktiva); $('#sh-sens').textContent = sens.thumb ? 'Styr med rörelse' : 'Styr med knappar'; $('#sh-mute').textContent = isMuted() ? 'Slå på ljudet' : 'Stäng av ljudet'; const l = app.scene?.ph === 'lobby'; $('#sh-skip').classList.toggle('gone', l || app.scene?.ph === 'final'); $('#sh-stop').classList.toggle('gone', l); $('#sh-close').textContent = l ? 'Stäng' : 'Fortsätt spela'; sh.showModal(); };
$('#sh-close').onclick = () => sh.close(); $('#sh-skip').onclick = () => { sock.emit('skip', {}); sh.close(); }; $('#sh-stop').onclick = () => { sock.emit('stop', {}); sh.close(); }; $('#sh-sens').onclick = () => { sens.thumb = !sens.thumb; if (!sens.thumb) sens.ask(); sh.close(); }; $('#sh-mute').onclick = () => { setMuted(!isMuted()); sh.close(); }; $('#sh-view').onclick = () => { setView(store.get('view', 'near') === 'tv' ? 'near' : 'tv'); sh.close(); }; $('#sh-leave').onclick = async () => { sh.close(); await call('leave'); menu(); };

// ---------- Bildloop ----------
let last = performance.now(), raf = 0, cnt = -1, tm = '';
function tick(now) {
  clearTimeout(raf); const dt = Math.max(0.001, (now - last) / 1000); last = now;
  try {
    if (app.scr === 'play' && stage.S) {
      stage.frame(dt); app.seen = stage.S.s?.T || 0; const S = stage.S, c = Math.ceil(stage.countdown) || (S.v.goal > 0 ? 0 : S.s?.W || 0), C = $('#h-count'); if (c !== cnt) { cnt = c; C.hidden = !(c > 0); document.body.classList.toggle('counting', c > 0); if (c > 0) { C.textContent = c; C.style.animation = 'none'; void C.offsetWidth; C.style.animation = ''; if (loud()) sfx('tick'); } else if (stage.total && loud()) sfx('go'); }
      const l = S.s?.l > 0 && S.s.l < 400 && S.run ? Math.ceil(S.s.l) : 0, t = l ? String(l) : ''; if (t !== tm) { if (l > (+tm || 0)) span = l; tm = t; hurry(l > 0 && l <= 10 && span > 20, S.s?.h); $('#h-time').textContent = t; $('#h-time').hidden = !t; $('#h-time').classList.toggle('low', l <= 5); if (l && l <= 5 && l < lead && loud()) sfx('tick'); lead = l || 99; }
    } else cnt = -1;
    if (app.demo && (app.scr === 'intro' || app.scr === 'menu')) app.demo.frame(dt);
    if (app.scr === 'final' && conf) { const cv = $('#f-cv'), c = cv.getContext('2d'); if (cv.width !== cv.clientWidth || cv.height !== cv.clientHeight) { cv.width = cv.clientWidth; cv.height = cv.clientHeight; } c.clearRect(0, 0, cv.width, cv.height); conf.t -= dt; if (conf.t <= 0 && conf.n < 40) { conf.t = 0.3; conf.n++; conf.fx.burst(Math.random() * cv.width, -20, COLORS, 12, 180, { k: 'conf', g: 260, l: 3.4, r: 9 }); } conf.fx.draw(c, Math.min(dt, 0.05), 1); }
  } catch (e) { console.error(e); }
  schedule();
}
// Vissa webbläsare (t.ex. i en iframe på en Chromecast) slutar ge bildrutor: då tar en timer över
let rid = 0; function schedule() { cancelAnimationFrame(rid); rid = requestAnimationFrame(tick); raf = setTimeout(() => tick(performance.now()), 120); }
addEventListener('resize', () => { if (stage.S) stage.resize(); if (app.demo?.st.S) app.demo.st.resize(); });
if (window.ResizeObserver) new ResizeObserver(() => stage.S && stage.resize()).observe($('#stagebox'));
for (const e of ['pointerdown', 'keydown']) addEventListener(e, unlock);
if (TV) { unlock(); wake(); screen('tv'); }
// TV:n berättar vilken bild den senast hann rita. Fastnar den pausar servern spelet, och mobilerna tar över om det dröjer (checkTvs i server/rooms.js).
if (TV) setInterval(() => { if (sock.connected) sock.emit('seen', { T: app.scr === 'play' ? app.seen : 0 }); }, 300);
document.fonts?.load('40px "Bagel Fat One"').catch(() => {}); document.fonts?.load('800 20px Figtree').catch(() => {});
if (/^(localhost|127\.)/.test(location.hostname)) fetch('lan.json').then((r) => r.json()).then((d) => { if (d.host) { app.base = `http://${d.host}/`; if (TV) tvLobby(); else tvBox(); } }).catch(() => {});
window.kalabalik = { app, stage, sock, synk, pads, kam }; // för felsökning
schedule();
