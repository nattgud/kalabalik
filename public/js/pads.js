// Handkontrollen: olika knappar beroende på minispel. send(händelse, data) skickar till servern.
import { vand } from './vand.js';
import { OPT, TEAM } from './art.js';
import { bild, ring } from './bild.js';
import { sakURL } from './saker.js';
import { sfx, sfxVid, sikta } from './audio.js';
import { synk } from './synk.js';
import { buzz } from './buzz.js';
import { kopp } from './games/kopparna.js';
import { sens, Dance, Draw, Paddel, Kast, Hall, Landa, takt, tryckTakt } from './rorelse.js';
import { kam, KOD, FARG, NOG, Skugga } from './kamera.js';
import { Snabbsikte } from './snabbsikte.js';
import { Sikte, BREDD } from './sikte.js';
const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt !== undefined) e.textContent = txt; return e; };
const svg = (d) => `<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const FORE = 80; // ms: så långt i förväg pekar siktet i Skjutbanan när handen rör sig, för att nätet och TV:n tar tid
const ROR = ['luta', 'frys', 'dra', 'takt', 'paddla', 'bowla', 'halla', 'lagg', 'sikta', 'farga', 'skugga'], KAM = ['sikta', 'farga', 'skugga'], RESERV = { luta: 'stick', bowla: 'stick', paddla: 'steer', sikta: 'stick' }; // rörelsespelen, och vad de blir utan sensorer (annars en knapp)
const ICON = {
  kanna: '<path d="M16 12h28l-3 42H19ZM44 20h6c6 0 6 18-5 18M16 12 9 8"/>', mal: '<circle cx="32" cy="32" r="20"/><path d="M32 4v16M32 44v16M4 32h16M44 32h16"/>', hand: '<path d="M18 34V18M27 30V10M36 30V10M45 34V16M18 34c-8-6-12 0-8 6l10 16h22c6-6 5-14 3-22"/>',
  klot: '<circle cx="32" cy="32" r="24"/><circle cx="26" cy="22" r="3" fill="currentColor"/><circle cx="38" cy="20" r="3" fill="currentColor"/><circle cx="34" cy="31" r="3" fill="currentColor"/>',
  takt: '<path d="M14 54 50 10"/><circle cx="15" cy="53" r="7" fill="currentColor"/><path d="M34 52c10-2 18-9 21-20"/>',
  dans: '<circle cx="34" cy="10" r="6" fill="currentColor" stroke="none"/><path d="M10 14l14 12 10-2 14-14M34 24l-4 16 14 6-4 12M30 40 16 54"/>', noll: '<circle cx="32" cy="32" r="22"/><circle cx="32" cy="32" r="5" fill="currentColor"/><path d="M32 4v12M32 48v12M4 32h12M48 32h12"/>',
  up: '<path d="M32 54V12M14 30 32 12l18 18"/>', dash: '<path d="M8 20h18M8 32h26M8 44h18M38 14l18 18-18 18"/>', run: '<circle cx="38" cy="11" r="6" fill="currentColor" stroke="none"/><path d="M34 24 22 28l-6 10M34 24l-6 16 12 8v12M28 40l-6 10H10M36 28l8 6h8"/>', throw: '<circle cx="46" cy="18" r="10" fill="currentColor" stroke="none"/><path d="M8 54 32 32M8 38l12-10M24 56l12-10"/>',
  ljus: '<path d="M22 26h20v8l-5 8v18H27V42l-5-8Z"/><path d="M32 14V4M16 17 9 9M48 17l7-8"/>', lamp: '<path d="M22 6h20v10l-5 10v30H27V26l-5-10Z"/><path d="M10 54 54 10"/>', kick: '<circle cx="32" cy="32" r="22"/><path d="m32 22 10 7-4 12H26l-4-12Z" fill="currentColor"/>', pull: '<path d="M54 32H12M28 14 10 32l18 18"/>', bang: '<path d="M32 8v30"/><circle cx="32" cy="54" r="4.5" fill="currentColor" stroke="none"/>', drop: '<path d="M32 8v28M18 24l14 14 14-14M10 54h44"/>', stop: '<rect x="14" y="14" width="36" height="36" rx="5" fill="currentColor"/>',
};

export class Pads {
  constructor(root, send, who = () => '') {
    this.who = who;
    this.root = root; this.send = send; this.p = null; this.nyss = 0; this.keys = new Set(); this.axis = [0, 0]; this.sent = [0, 0]; this.sentAt = 0; this.down = false;
    addEventListener('keydown', (e) => this.key(e, true)); addEventListener('keyup', (e) => this.key(e, false));
    addEventListener('blur', () => { this.keys.clear(); this.steer(); this.press(false); });
    root.addEventListener('contextmenu', (e) => e.preventDefault());
    if (window.ResizeObserver) new ResizeObserver(() => this.place()).observe(root); addEventListener('resize', () => this.place());
    setInterval(() => { this.flush(); if (this.p?.type === 'bowla' && !this.mode && this.p.go && !this.down && !this.kastat) { const x = this.axis[0]; if (x) this.sikt = Math.max(-1, Math.min(1, this.sikt + x * Math.abs(x) * 0.055)); this.sikta_(); } this.swap(); this.fast(); }, 40); sens.subs.add((t) => this.sense(t)); kam.subs.add((t) => this.kamera(t)); setInterval(() => { this.puls(); this.gyrosikta(); }, 33); sens.subs.add(() => this.gyrosikta());
    const vriden = () => { this.zero = null; this.zeroAt = performance.now() + 450; this.padd?.nolla(); }; addEventListener('orientationchange', () => { if (!vand.last) vriden(); }); addEventListener('vand', vriden); // vrids bilden gäller inte nolläget längre
    setInterval(() => { const a = this.axis[0]; if (this.p?.soft && a && Math.abs(a) < 1) this.axis = [Math.sign(a) * Math.min(1, Math.abs(a) + 0.07), 0]; }, 16);
  }
  get live() { return this.p && !this.root.closest('[hidden]'); }
  key(e, d) {
    if (!this.live || e.target.matches?.('input,textarea')) return; const k = e.key.toLowerCase(), t = ROR.includes(this.p.type) ? RESERV[this.p.type] || 'button' : this.p.type;
    if (['arrowleft', 'arrowright', 'arrowup', 'arrowdown', 'a', 'd', 'w', 's'].includes(k) && (t === 'stick' || t === 'steer')) { e.preventDefault(); if (d) this.keys.add(k); else this.keys.delete(k); this.steer(); } else if ((k === ' ' || k === 'enter' || (t === 'button' && k === 'arrowup')) && (t === 'button' || t === 'stick')) { e.preventDefault(); if (!e.repeat) this.press(d); } else if (d && !e.repeat && (t === 'choice' || t === 'kopp') && /^[1-9]$/.test(k)) this.root.querySelectorAll('.opt, .kopp')[k - 1]?.click();
  }
  steer() { if (this.p?.type === 'paddla') { const v = ['arrowleft', 'a'].some((k) => this.keys.has(k)), g = ['arrowright', 'd'].some((k) => this.keys.has(k)); if (g !== this.kh) this.arm(1, g); if (v !== this.kv) this.arm(-1, v); this.kh = g; this.kv = v; return; } const h = (...a) => a.some((k) => this.keys.has(k)); this.axis = [(h('arrowright', 'd') ? 1 : 0) - (h('arrowleft', 'a') ? 1 : 0), (h('arrowdown', 's') ? 1 : 0) - (h('arrowup', 'w') ? 1 : 0)]; this.ease(); this.knob(); this.flush(true); }
  // Racet: en kort tryckning svänger lite, håller man inne svänger bilen fullt efter en knapp fjärdedels sekund
  ease() { if (this.p?.soft && this.axis[0]) this.axis[0] = Math.sign(this.axis[0]) * (Math.sign(this.sent[0]) === Math.sign(this.axis[0]) ? Math.abs(this.sent[0]) : 0.4); }
  // Högst 25 gånger i sekunden, men direkt när man släpper
  flush(now) { if (['bowla', 'sikta', 'halla'].includes(this.p?.type)) return; const [x, y] = this.axis, [a, b] = this.sent; if (Math.abs(x - a) < 0.04 && Math.abs(y - b) < 0.04 && !(x === 0 && y === 0 && (a || b))) return; if (!now && performance.now() - this.sentAt < 38) return; this.sent = [x, y]; this.sentAt = performance.now(); this.seq = (this.seq || 0) + 1; this.onSteer?.(this.seq); this.send('m', { x: Math.round(x * 100) / 100, y: Math.round(y * 100) / 100, q: this.seq }); }
  press(d) { if (this.p?.type === 'bowla') return this.kasta(d); if (this.p?.type === 'sikta') return this.skjut(d); if (['halla', 'lagg'].includes(this.p?.type)) { if (d && !this.down) buzz(); this.down = !!d; this.root.querySelector('.bigbtn')?.classList.toggle('on', !!d); return; } if (this.p?.type === 'farga') return; if (this.p?.type === 'frys') return d && this.tap(); if (this.p?.type === 'takt') return d && this.slag(performance.now()); if (this.p?.type === 'dra' && (this.gone_ || !d)) return; if (this.p?.type === 'dra') this.gone_ = true; if (d === this.down) return; this.down = d; this.send('b', { d: d ? 1 : 0, ...(this.p?.type === 'dra' && this.klocka(0)) }); this.root.querySelector('.bigbtn,.actbtn')?.classList.toggle('on', d); if (d) buzz(); if (this.p?.type === 'skugga') this.updMove(this.p); }
  knob() { if (this.kn) this.kn.style.transform = `translate(${this.axis[0] * 46}%,${this.axis[1] * 46}%)`; }
  clear() { this.show(null); }

  show(p, force) {
    const old = this.p; this.p = p; this.root.dataset.type = p?.type || ''; if (p?.type !== 'dra') delete this.root.dataset.lage;
    if (p && ROR.includes(p.type)) { if (old?.type === p.type && p.key === old.key && !force) { if (!this.mode) this.root.dataset.type = RESERV[p.type] || 'button'; return this.updMove(p); } this.mode = this.can(p.type); if (!this.mode) this.root.dataset.type = RESERV[p.type] || 'button'; }
    document.body.dataset.pad = !p ? '' : ['stick', 'steer', 'button', 'luta', 'bowla'].includes(p.type) || ['dra', 'frys', 'takt', 'paddla', 'halla', 'lagg', 'sikta', 'skugga'].includes(p.type) && !this.mode ? 'over' : ['msg', 'frys', 'dra', 'takt', 'paddla', 'halla', 'lagg', 'skugga'].includes(p.type) ? 'msg' : ['spot', 'kopp', 'sikta', 'farga'].includes(p.type) ? 'full' : 'panel';
    if (p && old && p.type === old.type && p.key !== undefined && p.key === old.key && p.type === 'choice') return this.updChoice(p);
    if (p?.type === 'stick' && old?.type === 'stick' && p.key && p.key === old.key) return this.updStick(p); // byt bara knappen, så att tummen inte tappar spaken
    if (p?.type === 'kopp' && old?.type === 'kopp' && p.key === old.key) return this.updKopp(p);
    if (p?.type === 'spot' && old?.type === 'spot' && p.key === old.key) return this.updSpot(p);
    clearInterval(this.auto); this.okAt = this.nyss = performance.now(); /* nyss: när knapparna kom fram */ this.noll = null; this.axis = [0, 0]; this.keys.clear(); if (this.down) { this.down = false; this.send('b', { d: 0 }); } this.flush(true); clearTimeout(this.tapT); this.kn = null; this.act = null; this.root.innerHTML = ''; this.root.className = p?.tone ? 'tone-' + p.tone : ''; this.root.style.removeProperty('--team');
    if (!p) return; if (p.team !== undefined) this.root.style.setProperty('--team', TEAM[p.team]);
    if (p.type === 'msg' && old && p.tone) buzz(p.tone === 'bad' ? [60, 40, 60] : 35);
    if (p.type === 'steer') this.steerPad(); else this[p.type]?.(p);
    // Handkontrollen visar vilken figur på TV:n som är din
    const w = this.who(); if (w) { const d = el('button', 'whoami'); d.setAttribute('aria-label', 'Visa min figur på TV:n'); d.innerHTML = w; this.root.append(d); }
    dispatchEvent(new Event('resize'));
  }

  bind(e, down, move, up) {
    let id = null; e.addEventListener('pointerdown', (v) => { if (id !== null) return; v.preventDefault(); id = v.pointerId; try { e.setPointerCapture(id); } catch {} down(v); }); e.addEventListener('pointermove', (v) => { if (v.pointerId === id) move?.(v); });
    const end = (v) => { if (v.pointerId === id) { id = null; up?.(v); } }; e.addEventListener('pointerup', end); e.addEventListener('pointercancel', end); e.addEventListener('lostpointercapture', end);
  }
  stick(p) {
    const z = el('div', 'stickzone'), b = el('div', 'joy'), k = (this.kn = el('div', 'knob')); b.append(k); z.append(b); if (p.hint) z.append(el('p', 'hint', p.hint)); this.root.append(z); let o = null;
    this.bind(z, (v) => { const r = vand.horn(z); o = vand.punkt(v.clientX, v.clientY); b.style.left = o[0] - r[0] + 'px'; b.style.top = o[1] - r[1] + 'px'; b.classList.add('on'); }, (v) => { const R = b.offsetWidth * 0.46, f = vand.punkt(v.clientX, v.clientY), dx = (f[0] - o[0]) / R, dy = (f[1] - o[1]) / R, l = Math.hypot(dx, dy); if (l > 1.25) { o[0] += (dx / l) * (l - 1.25) * R; o[1] += (dy / l) * (l - 1.25) * R; } this.axis = l < 0.14 ? [0, 0] : l > 1 ? [dx / l, dy / l] : [dx, dy]; this.knob(); this.flush(); }, () => { this.axis = [0, 0]; this.knob(); this.flush(true); b.classList.remove('on'); b.style.left = b.style.top = ''; });
    if (p.btn) { const a = el('button', 'actbtn'); a.innerHTML = svg(ICON[p.icon] || ICON.dash); a.append(el('span', '', p.btn)); a.classList.toggle('hot', !!p.hot); this.act = a; this.bind(a, () => this.press(true), null, () => this.press(false)); const w = el('div', 'actzone'); w.append(a); this.root.append(w); }
  }
  // ---------- Rörelsespelen ----------
  // Fungerar mobilens sensorer styr man med dem, annars får man en spak eller en knapp som ger precis samma signaler till servern.
  can(t) { return t === 'farga' ? true : KAM.includes(t) ? kam.gar && !(t === 'skugga' && sens.thumb) : t === 'lagg' ? sens.moves && sens.tilts : t === 'frys' || t === 'takt' ? sens.moves : sens.tilts; }
  swap() { const t = this.p?.type; if (ROR.includes(t) && this.live && this.can(t) !== this.mode && (this.mode || (!this.down && !this.axis.some(Boolean)))) this.show(this.p, true); } // sensorn vaknade eller tystnade
  // Kör någon fast trots allt? Då kommer en knapp upp som byter till vanliga knappar. Den syns bara när den behövs, så att handen inte råkar trycka på den.
  fast() {
    const p = this.p, t = performance.now(); if (!p || !this.live || !this.mode || !ROR.includes(p.type)) { this.okAt = t; return; }
    const bra = { dra: this.inne || this.gone_ || this.small, frys: p.st === 'f' || this.moving, takt: this.tst !== 'spela' || sens.move > 0.6, halla: !p.go || this.hall?.max > 0.1, lagg: !p.go || this.landa?.uppe, sikta: 1, farga: 1, skugga: !this.skuggan?.mork, luta: !p.go || Math.hypot(...this.axis) < 0.97, paddla: !p.go || t - (this.tagAt || 0) < 3000, bowla: !p.go || this.down || this.pil }[p.type]; if (bra) this.okAt = t; const s = (t - this.okAt) / 1000;
    this.noll?.classList.toggle('puls', p.type === 'luta' && s > 2.5); const visa = s > { dra: 6.5, frys: 4, takt: 3.5, luta: 5, paddla: 2, bowla: 5.5, halla: 5, lagg: 5, skugga: 2 }[p.type];
    if (visa && !this.hj?.isConnected) { const b = (this.hj = el('button', 'btn alt hjalp', 'Krånglar det? Styr med knappar')); b.onclick = () => { buzz(); sens.thumb = true; }; this.root.append(b); } else if (!visa && this.hj?.isConnected && bra) this.hj.remove();
  }
  sense(t) {
    const p = this.p; if (!p || !this.live || !this.mode) return;
    // Nolläget tas först när handen är still, annars blir det snett.
    if (p.type === 'luta') { if (!p.go) { this.zero = null; this.axis = [0, 0]; } else if (!this.zero) { this.zeroSen ||= t; if (t < (this.zeroAt || 0) || (!sens.still && t - this.zeroSen < 1200)) this.axis = [0, 0]; else { this.zero = sens.mean(); this.zeroSen = 0; } } if (this.zero) this.axis = sens.stick(this.zero); this.knob(); this.flush(); }
    if (p.type === 'paddla' && this.padd) { this.padd.step(t); if (p.go) { this.axis = [this.padd.lut, 0]; this.flush(); this.vis.style.transform = `rotate(${Math.round(this.padd.lut * 45)}deg)`; } this.paddText(t); } if (p.type === 'bowla' && p.go && this.kast) { this.kast.step(t); if (!this.down) { this.sikt = this.kast.v; if (Math.abs(this.sikt) > 0.1) this.pil = true; this.sikta_(); } }
    if (p.type === 'halla' && p.go) this.hall?.step(t); if (p.type === 'lagg' && p.go) this.landa?.step(t);
    if (p.type === 'frys') this.dance.step(t); if (p.type === 'dra') { this.gun?.step(t); if (!this.inne && sens.up && this.vis) this.vis.style.transform = `rotate(${Math.round(90 * (1 - Math.min(1, Math.abs(sens.up[1]) / 0.97)))}deg)`; }
    if (p.type === 'takt' && sens.moveAt !== this.tm) { this.tm = sens.moveAt; if (this.tst === 'tyst') { this.prov.push([t, sens.vec]); if (t - this.skickat > 700) this.mat(); } this.boll.style.transform = `scale(${1 + Math.min(1, Math.max(sens.move, sens.nu * 0.8) / 6) * 0.7})`; }
  }
  luta(p) {
    this.zero = null; this.zeroAt = this.zeroSen = 0; if (!this.mode) return this.stick({ ...p, hint: p.hint || 'Spaken är lutningen' });
    const z = el('div', 'stickzone luta'), b = el('div', 'joy on'); this.kn = el('div', 'knob'); b.append(this.kn); z.append(b, (this.tip = el('p', 'hint', ''))); this.root.append(z); this.updMove(p);
    const a = (this.noll = el('button', 'actbtn')); a.innerHTML = svg(ICON.noll); a.append(el('span', '', 'Nollställ')); a.onclick = () => { this.zero = sens.mean(); }; const w = el('div', 'actzone'); w.append(a); this.root.append(w);
  }
  // Kanoten: vicka för att paddla, luta dit man vill. Utan sensorer är det två stora knappar: varje tryck är ett tag, och kanoten svänger ditåt
  paddla(p) {
    this.padd = new Paddel((s) => this.paddel(s)); this.tagAt = performance.now(); this.kh = this.kv = false;
    if (this.mode) { const d = el('div', 'msg paddel'); for (const s of [-1, 1]) { const b = el('i', s < 0 ? 'v' : 'h'); b.innerHTML = svg(s < 0 ? '<path d="M42 8 16 32l26 24"/>' : '<path d="m22 8 26 24-26 24"/>'); d.append(b); } this.vis = el('div', 'kanot'); this.vis.innerHTML = '<svg viewBox="0 0 64 64"><path d="M32 2c17 20 17 40 0 60C15 42 15 22 32 2Z"/><path d="M32 18v24"/></svg>'; d.append(this.vis, (this.tip = el('b', '', '')), (this.sub = el('p', '', ''))); this.root.append(d); } else for (const s of [-1, 1]) { const b = el('button', 'steer ' + (s < 0 ? 'left v' : 'right h')); b.innerHTML = svg(s > 0 ? '<path d="m22 8 26 24-26 24"/>' : '<path d="M42 8 16 32l26 24"/>'); b.setAttribute('aria-label', s > 0 ? 'Paddla åt höger' : 'Paddla åt vänster'); this.bind(b, () => this.arm(s, true), null, () => this.arm(s, false)); this.root.append(b); }
    this.updMove(p);
  }
  // Knapparna: ett kort tryck svänger lika mycket som ett lagom långt
  arm(s, ner) {
    clearTimeout(this.armT); const lut = (x) => { this.axis = [this.p?.type === 'paddla' ? x : 0, 0]; this.flush(true); }; if (ner) { this.armS = s; this.armAt = performance.now(); if (this.p?.go) lut(s); this.paddel(s); } else if (this.armS === s) this.armT = setTimeout(() => { if (this.p?.type === 'paddla') lut(0); }, Math.max(0, 260 - (performance.now() - this.armAt)));
  }
  // En sak i taget: paddla först, sedan vart
  paddText(t) {
    const p = this.p, h = p.h || 0, vila = t - this.tagAt > 1600, [a, b] = !p.go ? ['Håll mobilen still', 'Snart: vicka den åt sidorna för att paddla'] : vila ? ['Vicka åt sidorna!', 'Då paddlar du framåt'] : h ? [h < 0 ? 'Luta åt vänster!' : 'Luta åt höger!', 'Fortsätt vicka samtidigt'] : ['Vicka på!', 'Kanoten åker dit du lutar'];
    if (this.tip.textContent !== a) { this.tip.textContent = a; this.sub.textContent = b; }
  }
  paddel(s) { if (!this.p?.go) return; this.tagAt = performance.now(); buzz(22); this.send('a', { v: s }); this.onPaddel?.(s); const b = this.root.querySelector(s < 0 ? '.v' : '.h'); if (!b) return; b.classList.add('on'); setTimeout(() => b.classList.remove('on'), 160); }
  sned(s) { if (this.p?.type !== 'paddla' || this.snett === s) return; this.snett = s; this.root.querySelector('.v')?.classList.toggle('hit', s < 0); this.root.querySelector('.h')?.classList.toggle('hit', s > 0); }
  // Bowlingen: siktet låses när man trycker och kastet går när man släpper
  bowla(p) {
    this.kast = new Kast(); this.sikt = 0; this.pil = false; this.siktAt = 0; this.sagt = 9;
    if (!this.mode) { this.stick({ btn: 'Kasta', icon: 'klot', hint: 'Sikta med spaken. Håll inne Kasta och släpp.' }); this.tip = this.root.querySelector('.hint'); } else { const b = el('button', 'bigbtn klotet'); b.innerHTML = svg(ICON.klot); b.append((this.tip = el('span', '', '')), (this.sub = el('small', '', ''))); this.bind(b, () => this.press(true), null, () => this.press(false)); this.root.append(b); } this.updMove(p);
  }
  sikta_() { const t = performance.now(); if (Math.abs(this.sikt - this.sagt) < 0.008 || t - this.siktAt < 45) return; this.siktAt = t; this.sagt = this.sikt; this.send('m', { x: Math.round(this.sikt * 1000) / 1000, y: 0 }); }
  kasta(d) {
    const p = this.p, t = performance.now(), b = this.root.querySelector('.bigbtn,.actbtn'); if (!!d === !!this.down) return;
    if (d) { if (!p.go || this.kastat) return; this.down = true; this.nerAt = t; if (this.mode) this.sikt = this.kast.las(t); b?.classList.add('on'); buzz(35); this.send('b', { d: 1 }); if (this.mode) { this.tip.textContent = 'Svinga och släpp!'; this.sub.textContent = 'Håll hårt i mobilen'; } return; }
    this.down = false; b?.classList.remove('on'); const h = t - this.nerAt, g = this.mode ? this.kast.grader : 90, k = this.mode ? this.kast.kraft : Math.min(1, h / 700); if (this.mode) this.kast.slapp();
    if (this.mode && g < 14 && h < 350) { this.send('b', { d: 0 }); this.updMove(p); this.sub.textContent = 'Håll inne medan du svingar!'; return; } // bara ett tryck: inget kast
    this.kastat = true; buzz(45); sfx('swish'); this.send('a', { v: [Math.round(this.sikt * 1000) / 1000, Math.round(k * 100) / 100] });
  }
  frys(p) {
    this.dance = new Dance((on, e) => { this.moving = on; this.send('b', { d: on ? 1 : 0, e: Math.round(e) }); }); this.moving = false; this.send('b', { d: 0 });
    if (!this.mode) { const b = el('button', 'bigbtn'); b.innerHTML = svg(ICON.dans); b.append((this.tip = el('span', '', 'Dansa')), el('small', '', 'Trumma på knappen')); this.bind(b, () => this.tap()); this.root.append(b); } else { const d = el('div', 'msg'); d.append((this.tip = el('b', '', '')), (this.sub = el('p', '', ''))); this.root.append(d); } this.updMove(p);
  }
  // ---------- Häll saften, Bombröjaren ----------
  halla(p) {
    this.hall = new Hall(); this.down = false; this.halt = 0; this.sagtV = -1; if (!this.mode) { this.button({ label: ' ', sub: ' ', icon: 'kanna' }); this.tip = this.root.querySelector('.bigbtn span'); this.sub = this.root.querySelector('.bigbtn small'); } else this.ruta(); this.updMove(p);
  }
  lagg(p) {
    this.landa = null; this.hojd = 1; this.fart = 0; this.down = false; if (!this.mode) { this.button({ label: ' ', sub: ' ', icon: 'drop' }); this.tip = this.root.querySelector('.bigbtn span'); this.sub = this.root.querySelector('.bigbtn small'); } else this.ruta(); this.updMove(p);
  }
  ruta() { const d = el('div', 'msg'); d.append((this.tip = el('b', '', '')), (this.sub = el('p', '', ''))); this.root.append(d); }
  // Trettio gånger i sekunden: det som räknas ut i mobilen, även när man styr med knappar
  puls() {
    const p = this.p; if (!p || !this.live) return; const t = performance.now();
    if (p.type === 'halla' && this.hall) { if (!this.mode && p.go) { this.halt = Math.max(0, Math.min(1, this.halt + (this.down ? 0.045 : -0.2))); this.hall.step(t, this.halt); } const h = this.hall, slut = !p.go && h.q > 0; if (slut) h.q = 0; const x = Math.round(h.v / 1.1 * 1e4) / 1e4; if (p.go || slut) if (x !== this.sagtV || (h.q === 0) !== (this.sagtQ === 0)) { this.sagtV = x; this.sagtQ = h.q; this.send('m', { x, y: Math.round(h.q * 100) / 100 }); } if (p.go) this.tip.textContent = h.v > 1 ? 'Oj, det rann över!' : h.q > 0.02 ? 'Häller …' : h.v > 0.05 ? 'Räcker det?' : this.mode ? 'Luta för att hälla' : 'Håll inne för att hälla'; }
    if (p.type === 'lagg' && p.go) { const kvar = this.slutT - t; if (kvar > 0 && t > this.tickAt) { this.tickAt = t + Math.max(140, Math.min(800, kvar / 8)); sfx('prov'); } if (!this.mode && this.hojd > 0) { this.fart = this.down ? this.fart + 0.045 : this.fart * 0.86; this.hojd -= this.fart / 30 / 0.5; if (this.hojd <= 0) this.lagd(Math.max(3, Math.round(this.fart * 100)), 0); else this.sub.textContent = `${Math.ceil(this.hojd * 50)} cm kvar till bordet`; } else if (this.mode && this.landa) { const u = this.landa.uppe; this.tip.textContent = u ? (this.landa.platt ? 'Mjukt … och släpp' : 'Lägg ner den!') : 'Lyft mobilen'; this.sub.textContent = u ? 'Platt på bordet, så mjukt du kan.' : 'Börja med den uppe i handen.'; } }
    if (p.type === 'sikta' && !this.mode) { if (!this.sagt && kam.kod && !kam.spelar) this.peka(t); const [x, y] = this.axis; if (x || y) { this.pek = [Math.max(210, Math.min(1390, this.pek[0] + x * Math.abs(x) * 21)), Math.max(120, Math.min(850, this.pek[1] + y * Math.abs(y) * 21))]; this.peka(t); } }
    if (KAM.includes(p.type) && kam.kod && kam.kod !== this.kod_) { this.kod_ = kam.kod; this.kamText(); }
  }
  lagd(v, e) { this.landa = null; this.hojd = 0; this.send('a', { v, e: Math.round(e) }); this.tip.textContent = 'Den ligger!'; this.sub.textContent = 'Rör den inte …'; }
  // ---------- Kameraspelen ----------
  kamvy(p) { const d = el('div', 'kamvy ' + p.type); this.kamplats = d; this.bytknapp(d, p); if (kam.video && kam.strom) { d.append(kam.video); kam.video.play().catch(() => {}); } this.root.append(d); this.kod_ = kam.kod; return d; }
  // Fler än en kamera på baksidan? Då kan spelaren byta, men bara innan det börjar eller när TV:n är borta, så att ingen råkar trycka
  bytknapp(d, p) {
    const b = (this.byt = el('button', 'btn alt sm bytkam', 'Byt kamera')); b.hidden = true; for (const e of ['pointerdown', 'pointerup', 'click']) b.addEventListener(e, (v) => v.stopPropagation());
    b.addEventListener('click', async () => { if (b.disabled) return; buzz(); b.disabled = true; b.textContent = 'Byter …'; await kam.byt(); b.disabled = false; b.textContent = 'Byt kamera'; }); d.append(b);
  }
  visaByt(p, t) { const visa = this.byt.disabled || (kam.lista.length > 1 && (!p.go || (p.type === 'sikta' && t - Math.max(this.sag, this.nyKam || 0) > 2500))); if (this.byt.hidden === visa) this.byt.hidden = !visa; }
  // Syns TV:n liten? Låt kameran själv zooma in, men aldrig mer än att hela TV:n får plats också när man siktar i kanten
  narmare(t, v, vr) {
    const s = this.sikte, W = vr % 2 ? kam.h : kam.w, H = vr % 2 ? kam.w : kam.h, b = s.bredd;
    if (this.byte) { // bilden ändras en stund efter att vi bett om det
      const y = this.byte; if (v && Math.abs(Math.log(b / (y.b * y.k))) < 0.15) { this.byte = null; s.brant = kam.brant; } else if (!v) { s.skala(y.ute ? 1 / y.k : y.k); y.ute = !y.ute; } else if (t - y.t > 1500) { this.byte = null; s.brant = kam.brant; } return;
    }
    if (!v) { this.stadig = 0; if (kam.z > 1 && t - this.sag > 1200) { kam.stall(1); s.brant = kam.brant; } return; } this.stadig ||= t; if (kam.zmax <= 1.2 || t - this.stadig < 1200 || t - (this.stallt || -9e9) < 2500 || s.antal < 4) return;
    const fyll = Math.max(b * 1600 / BREDD / W, b * 900 / BREDD / H), z = Math.max(1, Math.min(kam.zmax, kam.z * 0.44 / fyll)), k = z / kam.z; if (k > 1.3 || (k < 0.75 && fyll > 0.6)) { this.byte = { t, k, b, ute: false }; this.stallt = t; kam.stall(z); }
  }
  sikta(p) {
    this.sikte = new Sikte(kam.las); sens.snabb = this.gyro = new Snabbsikte(); this.spar = []; this.pek = [800, 450]; this.sagt = ''; this.pekAt = this.skottAt = 0; this.sag = -9e9; this.byte = null; this.stadig = this.last = 0; this.dold = false; this.nyKam = performance.now(); this.kamnr = kam.varv; if (kam.z > 1) kam.stall(1); this.sikte.brant = kam.brant; if (!this.mode) { this.stick({ btn: 'Skjut', icon: 'mal', hint: ' ' }); this.tip = this.root.querySelector('.hint'); this.kamText(); return; }
    const d = this.kamvy(p); d.append(el('i', 'sikte'), (this.tip = el('b', 'kamtip', '')), (this.sub = el('b', 'kampo', ''))); d.setAttribute('role', 'button'); d.setAttribute('aria-label', 'Skjut'); this.bind(d, () => this.press(true), null, () => this.press(false)); this.updMove(p);
  }
  farga(p) {
    this.ring = 0; this.ringT = 0; this.hittat = false; const d = this.kamvy(p), F = FARG[p.f]; d.style.setProperty('--c', F.col); d.append((this.tip = el('b', 'kamtip stor', '')), el('i', 'ring'), (this.sub = el('b', 'kampo', ''))); this.updMove(p); this.kamText();
  }
  skugga(p) {
    this.larm = this.down = false; this.skuggan = new Skugga((on, e) => { if (this.p?.type !== 'skugga' || !this.mode) return; this.down = on; if (on) buzz(30); this.send('b', { d: on ? 1 : 0, e: Math.round(e + 45) }); this.updMove(this.p); }); this.send('b', { d: 0 });
    if (!this.mode) { this.button({ label: ' ', sub: ' ', icon: 'hand' }); this.tip = this.root.querySelector('.bigbtn span'); this.sub = this.root.querySelector('.bigbtn small'); } else this.ruta(); this.updMove(p);
  }
  // Går inte kameran igång? Säg varför, och låt spelaren försöka igen
  kamText() {
    const p = this.p; if (!p || !KAM.includes(p.type) || kam.gar) return; const t = kam.kod && !kam.spelar ? KOD[kam.kod] : 'Kameran startar …'; if (p.type === 'farga') this.sub.textContent = t; else if (p.type === 'sikta' && !this.mode) this.tip.textContent = kam.kod && !kam.spelar ? 'Kameran är inte igång. Sikta med spaken.' : t;
    if (['nekad', 'fel', ''].includes(kam.kod) && !this.root.querySelector('.kamstart')) { const b = el('button', 'btn alt kamstart', 'Starta kameran'); b.onclick = () => { buzz(); kam.start().then((ok) => { if (ok) { if (this.p?.type === p.type) this.show(this.p, true); } else this.kamText(); }); }; this.root.append(b); }
  }
  // En ny bild från kameran
  kamera(t) {
    const p = this.p; if (!p || !this.live || !KAM.includes(p.type)) return; if (this.kamplats?.isConnected && kam.video && !kam.video.isConnected) { this.kamplats.prepend(kam.video); kam.video.play().catch(() => {}); this.root.querySelector('.kamstart')?.remove(); } if (!this.mode) return; if (this.byt) this.visaByt(p, t);
    if (p.type === 'sikta') {
      if (this.kamnr !== kam.varv) { this.kamnr = kam.varv; this.sikte = new Sikte(kam.las); this.gyro.nolla(); this.sikte.brant = kam.brant; this.byte = null; this.last = 0; this.dold = false; this.sag = -9e9; this.nyKam = t; }
      const u = sens.up && sens.flat(sens.up), platt = !u || Math.hypot(u[0], u[1]) < 0.45; if (!platt) this.varv = Math.abs(u[0]) > Math.abs(u[1]) * 1.2 ? (u[0] < 0 ? 1 : 3) : Math.abs(u[1]) > Math.abs(u[0]) * 1.2 ? (u[1] < 0 ? 2 : 0) : this.varv || 0;
      let vr = this.varv || 0; this.setts ||= t; const borta = t - this.setts; if (vr % 2) { if (borta > 900) this.rak = Math.floor(borta / 450) % 2 === 0; if (this.rak) vr = 0; } // säger mobilen att bilden ligger på sidan fast den är rättvänd? Prova båda tills TV:n hittas
      const v = this.sikte.step(kam.w, kam.h, t, vr), d = this.kamplats, s = this.sikte; if (v) this.setts = t; if (v && s.sett === t && s.q) this.gyro.kamera(t, s.q, s.mitt, s.f0, screen.orientation?.angle ?? window.orientation ?? 0, vr); else if (!s.q && !s.akta && !v && t - this.sag > 300) this.gyro.nolla();
      const g = this.gyrosikta(), ser = v || g; if (v && !g) this.pek = v; if (ser) this.sag = t; d.classList.toggle('last', !!ser);
      this.narmare(t, v, vr);
      // Bilden visas bara tills TV:n är hittad. Sedan siktar man med mobilen på TV:n, och bilden kommer tillbaka om TV:n är borta en stund
      if (ser) { this.last ||= t; if (!this.dold && t - this.last > 350) { this.dold = true; buzz(30); } } else { if (t - this.sag > 250) this.last = 0; if (this.dold && t - this.sag > 900) this.dold = false; } d.classList.toggle('dold', this.dold);
      this.tip.textContent = ser ? (p.go || (this.dold && t - this.last > 3500) ? '' : 'Hittad! Sikta på TV:n') : this.sikte.antal === 4 ? 'Håll kvar …' : this.sikte.antal > 1 ? 'Hela TV:n måste synas' : 'Rikta kameran mot hela TV:n'; if (!g) this.peka(t, !v);
    }
    if (p.type === 'farga') {
      if (!p.go || this.hittat) return; const [ratt, a] = kam.mitt(p.f), dt = Math.min(0.2, (t - (this.ringT || t)) / 1000); this.ringT = t; this.ring = Math.max(0, Math.min(1, this.ring + (ratt > NOG ? dt / 0.35 : -dt / 0.9))); this.kamplats.style.setProperty('--r', this.ring.toFixed(2)); const b = a.indexOf(Math.max(...a)); this.sub.textContent = ratt > NOG ? 'Håll kvar!' : b !== p.f && a[b] > 0.4 ? `Det där är ${FARG[b].ser}` : 'Fyll ringen med färgen'; if (this.ring >= 1) { this.hittat = true; buzz(60); sfx('good'); this.send('a', { v: 1 }); }
    }
    if (p.type === 'skugga') this.skuggan?.step(t, ...kam.ljus());
  }
  // Gyrot för siktet mellan kamerans bilder. Svarar om det gick
  gyrosikta() {
    if (this.p?.type !== 'sikta' || !this.mode || !this.live || !this.gyro) return false; const t = performance.now(); if (!this.gyro.nu(t)) return false; const v = this.gyro.fore(FORE); if (v[0] < -120 || v[0] > 1720 || v[1] < -120 || v[1] > 1020) return false; // utanför TV:n
    this.pek = [Math.max(0, Math.min(1600, v[0])), Math.max(0, Math.min(900, v[1]))]; this.sag = t; const S = this.spar; S.push([t, this.pek]); while (S[0][0] < t - 200) S.shift(); this.peka(t); return true;
  }
  peka(t, borta) { if (t - this.pekAt < 30) return; const m = borta ? { x: -1, y: -1 } : { x: Math.round((this.pek[0] - 800) / 0.8) / 1000, y: Math.round((this.pek[1] - 450) / 0.45) / 1000 }, k = m.x + '|' + m.y; if (k === this.sagt) return; this.sagt = k; this.pekAt = t; this.send('m', m); }
  skjut(d) {
    this.down = !!d; const t = performance.now(), b = this.root.querySelector('.actbtn') || this.kamplats; b?.classList.toggle('on', !!d); if (!d || t - this.skottAt < 330) return; if (this.mode && !(t - this.sag < 350)) { buzz([20, 40, 20]); return; } // ser mobilen inte TV:n finns det inget att skjuta på
    const f = this.spar?.find((q) => q[0] >= t - 50)?.[1] || this.pek; /* trycket rubbar mobilen, så skottet går dit man siktade strax innan */ this.skottAt = t; buzz(35); sfx('throw'); this.send('a', { v: f.map((x) => Math.round(x)) }); if (this.kamplats) { this.kamplats.classList.remove('small'); void this.kamplats.offsetWidth; this.kamplats.classList.add('small'); }
  }
  // Dirigenten: mobilen mäter takten själv och skickar tiden mellan slagen. Den vibrerar inte vid varje slag, för det skulle störa mätningen
  takt(p) {
    this.prov = []; this.tryck = []; this.skickat = 0; this.tst = '';
    if (!this.mode) { const b = el('button', 'bigbtn'); b.innerHTML = svg(ICON.takt); b.append((this.tip = el('span', '', '')), (this.sub = el('small', '', ''))); this.bind(b, (e) => this.slag(e.timeStamp || performance.now())); this.root.append(b); } else { const d = el('div', 'msg'); d.append((this.boll = el('i', 'taktboll')), (this.tip = el('b', '', '')), (this.sub = el('p', '', ''))); this.root.append(d); } this.updMove(p);
  }
  slag(t) { buzz(20); if (this.tst === 'tyst') { this.tryck.push(t); this.mat(); } const b = this.root.querySelector('.bigbtn'); b?.classList.add('on'); clearTimeout(this.tapT); this.tapT = setTimeout(() => b?.classList.remove('on'), 110); }
  mat() { this.skickat = performance.now(); const v = this.mode ? takt(this.prov) : tryckTakt(this.tryck); if (v) this.send('a', { v: Math.round(v * 10) / 10 }); }
  tap() { buzz(18); clearTimeout(this.tapT); if (!this.moving) { this.moving = true; this.send('b', { d: 1, e: 0 }); } this.tapT = setTimeout(() => { this.moving = false; this.send('b', { d: 0, e: 130 }); }, 380); } // varje slag är 0,38 s dans. En arm som dansar behöver ungefär 0,25 s för att stanna, så lika långt efter sista slaget räknas knappen som stilla
  dra(p) {
    this.gone_ = false; this.inne = false; this.vis = null; this.small = false; this.pang = 0; clearTimeout(this.cue); clearTimeout(this.cue2); if (!this.mode) { this.button({ label: ' ', sub: ' ', icon: 'bang' }); this.tip = this.root.querySelector('.bigbtn span'); this.sub = this.root.querySelector('.bigbtn small'); this.send('a', { v: 1 }); return this.updMove(p); }
    const d = el('div', 'msg'), v = (this.vis = el('i', 'dravis')); v.innerHTML = '<svg viewBox="0 0 60 100" aria-hidden="true"><rect x="8" y="4" width="44" height="92" rx="10" fill="#fff1d6" stroke="#1d2233" stroke-width="6"/><path d="M30 26v44M16 56l14 16 14-16" fill="none" stroke="#1d2233" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/></svg>'; d.append(v, (this.tip = el('b', '', '')), (this.sub = el('p', '', ''))); this.root.append(d); this.send('a', { v: 0 }); this.updMove(p);
    this.gun = new Draw((k, e) => { if (k === 'drag') { this.gone_ = true; buzz(45); sfx('hit'); return this.send('b', { d: 1, e: Math.round(e), ...this.klocka(e) }); } this.send('a', { v: k === 'in' ? 1 : 0 }); this.inne = k === 'in'; this.dra_(); if (k === 'in') { buzz(30); sfx('lock'); } });
  }
  // Vilda västern: en sak i taget, i ord och färg. Blått = gör dig redo, rött = vänta, grönt = dra nu
  dra_() {
    const p = this.p, st = p?.st; if (p?.type !== 'dra' || !this.tip) return; const go = this.small, still = !go && (st === 'wait' || (this.mode && this.inne)), ned = this.mode && !this.inne && !go;
    const [a, b] = go ? (this.mode ? ['DRA!', 'Ryck upp mobilen!'] : ['TRYCK NU!', '']) : ned ? ['Sänk armen', 'Mobilen ska peka rakt ner mot golvet.'] : this.mode ? ['Vänta …', 'Håll still. Ryck upp mobilen när det SMÄLLER!'] : still ? ['Vänta …', 'Tryck INTE förrän det smäller'] : ['Gör dig redo', 'Tryck INTE än'];
    this.tip.textContent = a; this.sub.textContent = b; this.root.dataset.lage = go ? 'go' : ned || !still ? 'ned' : 'vanta';
  }
  klocka(e) { const t = synk.now(); return t === null ? {} : { s: Math.round((t - e) * 10) / 10 }; } // när det hände, på den gemensamma klockan
  // Smällen kommer ur mobilen själv, i samma ögonblick för alla: ljud, vibration och text. Ljudet läggs ut lite innan eftersom högtalaren är sen
  small_(a) {
    if (this.pang) return; this.pang = 1; const nu = performance.now(), t = a > 0 ? synk.lokal(a) ?? nu : nu, mitt = () => this.p?.type === 'dra' && !this.gone_ && this.live; clearTimeout(this.cue); clearTimeout(this.cue2);
    if (t > nu) sikta(t - nu); this.cue2 = setTimeout(() => { if (this.p?.type === 'dra' && this.live && performance.now() < t + 300) sfxVid(['boom', 'go'], t); }, Math.max(0, t - nu - 450));
    this.cue = setTimeout(() => { if (!mitt()) return; this.small = true; this.dra_(); buzz(120); }, Math.max(0, t - nu));
  }
  // Dirigenten: texterna byts i takt med musiken. Servern säger när första slaget kommer, och resten räknar mobilen ut
  takt_(st) {
    if (st === this.tst) return; this.tst = st; const f = st === 'tyst'; if (f) { this.prov = []; this.tryck = []; this.skickat = performance.now(); } if (st === 'slut') this.mat(); this.root.classList.toggle('is', f);
    const [a, b] = { redo: ['Gör dig redo', 'Orkestern börjar strax.'], spela: ['Slå takten!', this.mode ? 'Sving mobilen i takt med musiken.' : 'Tryck i takt med musiken'], tyst: ['Håll takten!', 'Fortsätt precis lika fort.'], slut: ['Tack!', 'Hur nära kom du?'] }[st]; this.tip.textContent = a; this.sub.textContent = b;
  }
  updMove(p) {
    if (p.type === 'halla') { if (p !== this.hp) { this.hp = p; if (p.go) { this.hall = new Hall(); this.halt = 0; } } this.root.classList.toggle('av', !p.go); if (!p.go) this.tip.textContent = p.slut ? 'Stopp!' : 'Gör dig redo'; this.sub.textContent = p.k === 3 ? 'En mugg! Du ser inte hur mycket som är i.' : p.go ? 'Sluta precis vid strecket' : p.slut ? 'Nu mäter vi …' : 'Håll mobilen bekvämt och still'; return; }
    if (p.type === 'lagg') {
      const ny = p.key + p.go; if (ny !== this.lp) { this.lp = ny; if (p.go) { const nu = performance.now(); this.slutT = p.a > 0 ? synk.lokal(p.a) ?? nu + p.s * 1000 : nu + p.s * 1000; this.tickAt = 0; this.hojd = 1; this.fart = 0; this.landa = this.mode ? new Landa((v, e) => this.lagd(v, e)) : null; } else this.landa = null; } this.root.classList.toggle('av', !p.go); if (p.go) { if (!this.mode) { this.tip.textContent = 'Håll inne för att sänka'; } return; }
      if (p.st === 2) { this.tip.textContent = 'PANG!'; this.sub.textContent = p.v >= 75 ? `${p.v} cm/s. För hårt!` : 'Tiden tog slut.'; if (this.smallt !== p.key) { this.smallt = p.key; buzz([90, 40, 90]); sfx('boom'); } } else if (p.st === 1) { this.tip.textContent = `${p.v} cm/s`; this.sub.textContent = p.n > 0 ? `+${p.n} poäng` : p.v < 15 ? 'Som en fjäder!' : p.v < 35 ? 'Mjukt och fint.' : 'Hoppsan, lite hårt.'; } else { this.tip.textContent = 'Lyft upp mobilen'; this.sub.textContent = 'Ha bordet nära. Snart ska den ner igen!'; } return;
    }
    if (p.type === 'sikta') { if (this.mode && this.sub) { this.sub.textContent = p.go ? `${p.p} poäng` : 'Tryck var som helst för att skjuta'; if (p.p !== this.pp && p.go) buzz(p.p > (this.pp || 0) ? 60 : [60, 40, 60]); this.pp = p.p; } else if (this.tip && p.go) this.tip.textContent = `Sikta med spaken · ${p.p} poäng`; return; }
    if (p.type === 'farga') { const F = FARG[p.f]; this.root.classList.toggle('av', !p.go); this.tip.textContent = p.n ? `${p.n}:${p.n < 3 ? 'a' : 'e'}!` : p.s ? 'Slut på tiden' : p.go ? `Hitta något ${F.namn}!` : 'Vänta på färgen …'; this.kamplats.classList.toggle('visa', !!(p.go || p.n || p.s)); if (p.n) { this.sub.textContent = 'Hittat!'; this.kamplats.style.setProperty('--r', 1); } else if (p.go && !this.borjat) { this.borjat = p.key; buzz(40); this.sub.textContent = F.tips; } if (!p.go) this.borjat = 0; return; }
    if (p.type === 'skugga') {
      const a = p.a > 0 && p.st === 'n' ? synk.lokal(p.a) : null, rita = () => { const q = this.p; if (q?.type !== 'skugga') return; const f = q.st !== 'n' || (q.a > 0 && synk.lokal(q.a) !== null && performance.now() >= synk.lokal(q.a) - 5), l = q.aska ? 'aska' : f ? (this.down ? 'gomd' : 'fara') : this.down ? 'gomd' : 'natt'; this.root.dataset.lage = l; const k = this.mode; [this.tip.textContent, this.sub.textContent] = q.aska ? ['Aska!', 'Du är tillbaka i natt.'] : f ? (this.down ? ['Gömd!', k ? 'Håll kvar handen tills det blir natt.' : 'Håll kvar knappen tills det blir natt.'] : ['TÄCK KAMERAN!', 'Solen går upp!']) : this.down ? ['Natt! Fram!', k ? 'Ta bort handen från kameran.' : 'Släpp knappen.'] : ['Smyg …', k ? 'Lyssna efter tuppen. Ha handen redo!' : 'Lyssna efter tuppen!']; if (f && !k && !this.down && !q.aska) this.tip.textContent = 'HÅLL INNE!'; if (f && !this.larm) { this.larm = true; buzz([60, 40, 60]); } if (!f) this.larm = false; };
      clearTimeout(this.cue); rita(); if (a !== null && a > performance.now()) this.cue = setTimeout(rita, a - performance.now()); return;
    }
    if (p.type === 'dra') { if (p.st === 'go' || (p.a > 0 && synk.ok)) this.small_(p.a); return this.dra_(); }
    if (p.type === 'luta' && this.mode && this.tip) this.tip.textContent = p.go ? 'Luta mobilen' : 'Håll mobilen bekvämt och still';
    if (p.type === 'paddla') { this.sned(p.h || 0); if (p.go && !this.varGo) this.tagAt = performance.now() - 900; this.varGo = p.go; if (this.mode) this.paddText(performance.now()); return; }
    if (p.type === 'bowla') {
      if (p !== this.kp) { this.kp = p; if (p.go) { this.kast = new Kast(); this.kastat = this.pil = false; this.sikt = 0; this.sagt = 9; this.okAt = performance.now(); } } this.root.classList.toggle('av', !p.go);
      if (this.mode) { this.tip.textContent = p.go ? 'Håll inne' : p.text ? '' : 'Gör dig redo'; this.sub.textContent = p.go ? 'Luta och sikta först' : p.text || 'Snart får du sikta'; } else this.tip.textContent = p.go ? 'Sikta med spaken. Håll inne Kasta och släpp.' : p.text || ''; return;
    }
    if (p.type === 'takt') {
      clearTimeout(this.cue); const a = p.a > 0 && p.st !== 'slut' ? synk.lokal(p.a) : null; if (a === null) return this.takt_(p.st); const slut = a + p.n * 60000 / p.b;
      const kolla = () => { if (this.p?.type !== 'takt' || this.p.key !== p.key || this.p.st === 'slut') return; const t = performance.now(), st = t < a ? 'redo' : t < slut ? 'spela' : 'tyst'; this.takt_(st); if (st !== 'tyst') this.cue = setTimeout(kolla, Math.max(1, (st === 'redo' ? a : slut) - t)); }; kolla(); return;
    }
    if (p.type === 'frys') { const a = p.a > 0 ? synk.lokal(p.a) : null, f = p.st === 'f' || a !== null; clearTimeout(this.cue); this.cue = setTimeout(() => { if (this.p?.type !== 'frys') return; this.root.classList.toggle('is', f); this.tip.textContent = this.mode ? (f ? 'FRYS!' : 'DANSA!') : f ? 'Frys!' : 'Dansa'; if (this.mode) this.sub.textContent = f ? 'Rör inte en muskel.' : 'Skaka loss med mobilen i handen.'; }, a !== null ? Math.max(0, a - performance.now()) : 130); } // a: när musiken tystnar, på den gemensamma klockan. Annars ungefär samtidigt som ljudet, som ligger lite efter
  }
  updStick(p) { const a = this.act; if (!a) return; a.innerHTML = svg(ICON[p.icon] || ICON.dash); a.append(el('span', '', p.btn)); a.classList.toggle('hot', !!p.hot); if (!p.quiet) buzz(p.hot ? 45 : 30); }
  button(p) { const b = el('button', 'bigbtn'); b.innerHTML = svg(ICON[p.icon] || ICON.up); b.append(el('span', '', p.label)); if (p.sub) b.append(el('small', '', p.sub)); this.bind(b, () => this.press(true), null, () => this.press(false)); this.root.append(b); }
  msg(p) { const d = el('div', 'msg'); d.append(el('b', '', p.big)); if (p.text) d.append(el('p', '', p.text)); this.root.append(d); }

  choice(p) {
    if (p.q) this.root.append((this.qe = el('p', 'q', p.q))); const g = el('div', 'opts ' + p.style); g.style.setProperty('--cols', p.cols); g.style.setProperty('--rows', Math.ceil(p.opts.length / p.cols));
    p.opts.forEach((o, i) => { const b = el('button', 'opt', p.style === 'bilder' ? undefined : o); if (p.style === 'bilder') { const m = el('img'); m.src = sakURL(o); m.alt = `Bild ${i + 1}`; m.draggable = false; b.append(m); } if (p.style.startsWith('color')) b.style.setProperty('--c', OPT[i]); b.onclick = () => { if (this.cool > performance.now()) return; buzz(); sfx('pop'); this.send('a', { v: i }); }; g.append(b); }); this.root.append(g); this.cool = 0; if (p.done) this.gone(p);
  }
  // Kopparna: man trycker på själva koppen. Syns spelet på mobilen ligger osynliga knappar exakt ovanpå kopparna, annars ritas kopparna här.
  kopp(p) {
    const g = el('div', 'koppar'); this.qe = el('p', 'q', p.q); this.ks = [];
    for (let i = 0; i < p.n; i++) {
      const b = el('button', 'kopp'), c = el('canvas'); b.setAttribute('aria-label', `Kopp ${i + 1}`); c.width = 260; c.height = 300; const q = c.getContext('2d'); q.translate(130, 150); kopp(q); const n = el('b', '', i + 1); n.style.setProperty('--c', OPT[i]); b.append(c, n);
      b.onpointerdown = (e) => { e.preventDefault(); this.valj(i); }; b.onclick = () => this.valj(i); g.append(b); this.ks.push(b);
    }
    this.root.append(this.qe, g); this.updKopp(p, true); this.place(); requestAnimationFrame(() => this.place());
  }
  valj(i) { const p = this.p; if (p?.type !== 'kopp' || !p.on) return; p.on = 0; buzz(); sfx('pop'); this.ks[i].classList.add('vald'); this.root.classList.remove('pa'); this.send('a', { v: i }); }
  updKopp(p, first) {
    this.qe.textContent = p.q; this.root.classList.toggle('pa', !!p.on); this.ks.forEach((b, i) => { b.classList.toggle('vald', i === p.val); b.classList.toggle('ratt', i === p.ratt); b.classList.toggle('fel', p.ratt !== undefined && i === p.val && i !== p.ratt); });
    if (first) return; if (p.on) buzz(30); else if (p.ratt !== undefined) buzz(p.val === p.ratt ? 35 : [60, 40, 60]);
  }
  place() { // lägg knapparna där kopparna står i bilden (samma mått som på servern: at() i kopparna.js)
    if (this.p?.type !== 'kopp' || !this.ks) return; const r = document.getElementById('cv').getBoundingClientRect(), o = this.root.getBoundingClientRect(), z = Math.min(r.width / 1600, r.height / 900), m = this.ks.length, gap = m > 4 ? 280 : 330;
    this.ks.forEach((b, i) => { const w = gap * z, h = 340 * z; b.style.setProperty('--x', r.left - o.left + r.width / 2 + (i - (m - 1) / 2) * gap * z - w / 2 + 'px'); b.style.setProperty('--y', r.top - o.top + r.height / 2 + (390 - 450) * z - h / 2 + 'px'); b.style.setProperty('--w', w + 'px'); b.style.setProperty('--h', h + 'px'); });
  }
  gone(p) { this.root.querySelectorAll('.opt').forEach((b) => b.classList.toggle('done', +b.textContent <= p.done)); }
  updChoice(p) { if (p.done !== undefined) this.gone(p); if (this.qe && p.q) this.qe.textContent = p.q; if (p.bad !== undefined) { const b = this.root.querySelectorAll('.opt')[p.bad]; b?.classList.add('bad'); buzz([60, 40, 60]); this.cool = performance.now() + p.cool; this.root.classList.add('frozen'); setTimeout(() => { this.root.classList.remove('frozen'); if (this.p === p && this.qe) this.qe.textContent = p.q0 || p.q; }, p.cool); } }
  // Finn fem fel: två bilder att trycka på, bredvid varandra på bredden och under varandra på höjden
  spot(p) {
    const top = el('div', 'spottop'), bar = el('i'), area = el('div', 'spots'); this.qe = el('p', 'q', p.q); top.append(this.qe, bar); this.root.append(top, area); this.bar = bar; this.cool = 0; this.time(p.left);
    this.cvs = ['a', 'b'].map((k) => { const c = el('canvas', 'spot'); c.width = c.height = 700; c.onpointerdown = (e) => { e.preventDefault(); if (this.cool > performance.now()) return; const r = c.getBoundingClientRect(), q = (v) => Math.max(0, Math.min(699, Math.round(v * 700))); buzz(); this.send('a', { v: q((e.clientY - r.top) / r.height) * 1000 + q((e.clientX - r.left) / r.width) }); }; area.append(c); return c; });
    // Bilden ritas en gång och kopieras sedan, med ringar ovanpå
    this.pics = [p.pic.a, p.pic.b].map((s) => { const c = el('canvas'); c.width = c.height = 700; bild(c.getContext('2d'), p.pic.tema, s); return c; }); this.updSpot(p, true);
  }
  time(left) { const b = this.bar; b.style.transition = 'none'; b.style.transform = `scaleX(${Math.min(1, left / 45)})`; b.offsetWidth; b.style.transition = `transform ${left}s linear`; b.style.transform = 'scaleX(0)'; }
  updSpot(p, first) {
    this.qe.textContent = p.q; if (!first && !p.bad) { buzz(35); sfx('pop'); } if (p.m) this.time(0);
    this.cvs.forEach((e, k) => { const c = e.getContext('2d'); c.drawImage(this.pics[k], 0, 0); for (const f of p.f) ring(c, f[k * 2], f[k * 2 + 1], '#7dff9a'); for (const f of p.m || []) ring(c, f[k * 2], f[k * 2 + 1], '#ffc233'); if (p.bad) { const [x, y] = p.bad; for (const [w, s] of [[22, '#1d2233'], [12, '#ff5a43']]) { c.beginPath(); c.moveTo(x - 24, y - 24); c.lineTo(x + 24, y + 24); c.moveTo(x + 24, y - 24); c.lineTo(x - 24, y + 24); c.lineWidth = w; c.strokeStyle = s; c.lineCap = 'round'; c.stroke(); } } });
    if (p.bad) { buzz([60, 40, 60]); this.cool = performance.now() + p.cool; this.root.classList.add('frozen'); this.qe.textContent = 'Inget fel där! Vänta lite …'; setTimeout(() => { this.root.classList.remove('frozen'); if (this.p === p && this.qe.isConnected) { this.updSpot({ ...p, bad: null, silent: 1 }, true); } }, p.cool); }
  }
  number(p) {
    const v = el('output', 'num', '?'), s = el('input'); s.type = 'range'; s.min = p.min; s.max = p.max; s.value = Math.round(p.max / 3); s.setAttribute('aria-label', p.q); const ok = el('button', 'btn big', 'Lås gissningen'); ok.disabled = true; const set = () => { v.textContent = s.value; ok.disabled = false; }; s.oninput = set;
    const r = el('div', 'numrow'); for (const d of [-1, 1]) { const b = el('button', 'btn alt', d < 0 ? '–' : '+'); b.onclick = () => { s.value = +s.value + d; set(); }; r.append(b); if (d < 0) r.append(v); } ok.onclick = () => this.send('a', { v: +s.value }); this.root.append(el('p', 'q', p.q), r, s, ok);
  }
}
Pads.prototype.steerPad = function () { const st = [0, 0]; ['left', 'right'].forEach((k, i) => { const b = el('button', 'steer ' + k); b.innerHTML = svg(i ? '<path d="m22 8 26 24-26 24"/>' : '<path d="M42 8 16 32l26 24"/>'); b.setAttribute('aria-label', i ? 'Höger' : 'Vänster'); const go = (v) => { st[i] = v; b.classList.toggle('on', !!v); this.axis = [st[1] - st[0], 0]; this.ease(); this.flush(true); if (v) buzz(20); }; this.bind(b, () => go(1), null, () => go(0)); this.root.append(b); }); };

// Bild på introskärmen: så här styr du
export function padPicture(type) {
  const P = {
    stick: ['<circle cx="52" cy="50" r="30" class="a"/><circle cx="62" cy="42" r="15" class="b mv"/><circle cx="150" cy="50" r="24" class="c"/>', 'Dra för att springa. Knappen gör något extra.'], button: ['<circle cx="100" cy="50" r="36" class="c pr"/>', 'En enda stor knapp.'], steer: ['<rect x="18" y="16" width="76" height="68" rx="16" class="c"/><rect x="106" y="16" width="76" height="68" rx="16" class="c"/><path d="M66 32 46 50l20 18M134 32l20 18-20 18" class="l"/>', 'Vänster och höger.'],
    kopp: ['<path d="M22 22h36l8 56H14ZM82 22h36l8 56H74ZM142 22h36l8 56h-52Z" class="a"/><circle cx="100" cy="52" r="15" class="c pr"/>', 'Tryck direkt på koppen.'],
    luta: ['<g class="mv"><rect x="40" y="18" width="120" height="64" rx="12" class="a"/><circle cx="118" cy="56" r="13" class="c"/></g>', 'Luta mobilen. Utan rörelsesensor får du en spak.'], frys: ['<g class="mv"><rect x="76" y="8" width="48" height="84" rx="10" class="a"/><circle cx="100" cy="50" r="12" class="b"/></g><path d="M56 26 42 14M56 74 42 86M144 26l14-12M144 74l14 12" class="l"/>', 'Dansa med mobilen i handen. Utan rörelsesensor trummar du på en knapp.'],
    takt: ['<g class="mv"><rect x="76" y="8" width="48" height="84" rx="10" class="a"/><circle cx="100" cy="50" r="12" class="c"/></g><path d="M46 24v52M36 64l10 12 10-12M154 76V24M144 36l10-12 10 12" class="l"/>', 'Slå takten med mobilen. Utan rörelsesensor trycker du takten på en knapp.'],
    paddla: ['<g class="mv"><rect x="76" y="8" width="48" height="84" rx="10" class="a"/><circle cx="100" cy="50" r="12" class="c"/></g><path d="M58 34 40 50l18 16M142 34l18 16-18 16" class="l"/>', 'Vicka åt sidorna för att paddla. Luta dit du vill åka. Utan rörelsesensor får du två knappar.'],
    bowla: ['<rect x="26" y="26" width="34" height="58" rx="8" class="a"/><circle cx="43" cy="62" r="9" class="c pr"/><path d="M78 72q22 16 44-8" class="l"/><path d="M112 58l12 5-3 13" class="l"/><circle cx="150" cy="52" r="24" class="c"/><circle cx="143" cy="42" r="3.5" class="b"/><circle cx="154" cy="40" r="3.5" class="b"/>', '1. Luta och sikta. 2. Håll inne knappen. 3. Svinga och släpp! Håll hårt i mobilen. Utan rörelsesensor får du spak och knapp.'],
    dra: ['<circle cx="30" cy="20" r="10" class="b"/><path d="M30 32v28M30 60l-9 24M30 60l9 24M30 38l14 20" class="l"/><rect x="40" y="58" width="13" height="24" rx="4" class="c"/><path d="M100 18l6 16 16-6-7 15 15 7-16 5 5 16-15-8-9 14-3-17-17 3 12-12-13-11 17-1Z" class="b pr"/><circle cx="152" cy="20" r="10" class="b"/><path d="M152 32v28M152 60l-9 24M152 60l9 24M152 40l18 4" class="l"/><rect x="168" y="18" width="13" height="24" rx="4" class="c"/>', '1. Låt armen hänga. 2. Vänta på SMÄLLEN. 3. Ryck upp mobilen! Utan rörelsesensor: tryck på knappen när det smäller.'],
    halla: ['<g class="mv"><rect x="40" y="8" width="42" height="72" rx="9" class="a"/><circle cx="61" cy="62" r="7" class="c"/></g><path d="M96 22q22 4 24 30" class="l"/><path d="M112 56h50l-7 34h-36Z" class="b"/>', 'Luta mobilen som en kanna. Räta upp den för att sluta. Utan rörelsesensor håller du inne en knapp.'],
    lagg: ['<path d="M20 84h160" class="l"/><g class="mv"><rect x="58" y="36" width="84" height="14" rx="6" class="c"/></g><path d="M100 6v18M90 16l10 10 10-10" class="l"/>', 'Ha ett bord nära. Håll mobilen i handen och lägg ner den platt, så mjukt du kan. Utan rörelsesensor får du en knapp.'],
    sikta: ['<rect x="14" y="14" width="82" height="50" rx="5" class="b"/><circle cx="55" cy="39" r="11" class="c"/><path d="M122 58 74 42" class="l"/><rect x="122" y="42" width="64" height="36" rx="8" class="a"/><circle cx="170" cy="60" r="8" class="c pr"/>', 'Håll mobilen på bredden så att hela TV:n syns i kameran. Sikta med krysset i mitten och tryck på skärmen.'],
    farga: ['<rect x="30" y="10" width="50" height="80" rx="10" class="a"/><circle cx="55" cy="46" r="14" class="b"/><path d="M88 46h34" class="l"/><circle cx="150" cy="46" r="24" class="c pr"/>', 'Rikta kameran nära en sak i rätt färg, så att den fyller ringen.'],
    skugga: ['<rect x="30" y="8" width="52" height="84" rx="10" class="a"/><circle cx="46" cy="24" r="8" class="b"/><g class="mv"><path d="M170 26h-62q-12 0-12 10t12 10h8q-10 26 14 30h40Z" class="c"/></g>', 'Håll mobilen i ena handen. Lägg den andra handen över kameran på baksidan när tuppen gal.'],
    choice: ['<rect x="24" y="12" width="152" height="20" rx="8" class="c"/><rect x="24" y="40" width="152" height="20" rx="8" class="b"/><rect x="24" y="68" width="152" height="20" rx="8" class="a"/>', 'Välj ett av svaren.'], spot: ['<rect x="16" y="14" width="78" height="72" rx="10" class="a"/><rect x="106" y="14" width="78" height="72" rx="10" class="a"/><circle cx="42" cy="40" r="11" class="b"/><circle cx="132" cy="40" r="11" class="b"/><circle cx="162" cy="62" r="13" class="c pr"/>', 'Tryck på skillnaderna i bilden.'], number: ['<path d="M24 60h152" class="l"/><circle cx="96" cy="60" r="17" class="c"/>', 'Dra till din gissning.'],
  };
  const [d, t] = type === 'stick0' ? ['<circle cx="100" cy="50" r="36" class="a"/><circle cx="112" cy="40" r="17" class="b mv"/>', 'Dra för att springa.'] : P[type]; const vb = { button: '58 8 84 84', stick0: '64 14 72 72' }[type] || (type === 'stick' ? '18 14 160 72' : '14 4 172 92'); return `<svg viewBox="${vb}" aria-hidden="true">${d}</svg><span>${t}</span>`;
}
