// Sabotage på mobilen och TV:n. Reglerna finns i server/sabotage.js: servern bestämmer allt, här ritas knappen, skölden och effekterna.
import { circle, stamp, label, drawn, INK } from './art.js';
import { buzz } from './buzz.js';
import { sfx } from './audio.js';
import { vand } from './vand.js';

const svg = (d) => `<svg viewBox="0 0 64 64" fill="none" stroke="#1d2233" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const BILD = {
  banan: '<path d="M14 12c0 26 14 40 38 38 3 0 4-5 1-6C36 41 26 30 22 11c-1-4-8-4-8 1Z" fill="#ffd23f"/>',
  kyckling: '<path d="M12 34c0-10 8-10 12-6 4-14 24-14 24 4 0 14-8 20-18 20S12 46 12 34Z" fill="#fff"/><path d="M34 15c-2-8 6-8 7-3 4-5 10 0 5 6" fill="#ff5a45"/><path d="m48 28 9 4-9 4Z" fill="#ffb627"/><path d="M42 27v1M27 52v7M36 52v7"/>',
  darr: '<path d="M22 14h20v36H22Z" fill="#8fe3ff"/><path d="M12 20c-4 8-4 16 0 24M52 20c4 8 4 16 0 24"/>',
  ljus: '<path d="M24 26h16l14 32H10Z" fill="#ffe27a"/><path d="M20 8h24l-4 18H24Z" fill="#9aa3b8"/>',
  vind: '<path d="M6 24h32c10 0 10-14 1-14-5 0-7 4-6 7M6 36h44c11 0 11 15 1 15-5 0-7-4-6-7M6 48h22" stroke-width="6"/>',
  tomat: '<circle cx="32" cy="37" r="21" fill="#ff5a45"/><path d="M32 18c-4-6-11-5-13-2 5 1 8 4 13 4s8-3 13-4c-2-3-9-4-13 2Zm0 0V8" fill="#3fae5a"/>',
};
const SKOLD = '<path d="M32 6 54 14v16c0 14-9 23-22 28C19 53 10 44 10 30V14Z" fill="#8fd3ff"/>';
const NAMN = { banan: 'Bananskal', kyckling: 'Kyckling', darr: 'Darrisen', ljus: 'Rampljus', tomat: 'Tomat', vind: 'Vindpust' };
// Vad den drabbade får läsa
const SAGT = { banan: 'Hoppsan, du halkade!', kyckling: 'Du blev påsprungen av en kyckling!', darr: 'Darrisen! Håll emot!', ljus: 'Rampljuset! Den som knuffar dig får poäng', tomat: 'Tomat!', vind: 'En vindpust tog tag i dig!' };
export const DARRTID = 1.2; // samma som i server/sabotage.js
const TAPP = 1000; // ms, samma som i server/sabotage.js
export const skak = (d) => { if (!d) return 0; const t = (performance.now() - d.t0) / 1000; return t < 0 || t >= DARRTID ? 0 : d.sida * d.a * (0.6 * Math.sin(t / DARRTID * Math.PI * 6) + 0.55 * Math.sin(t / DARRTID * Math.PI)); };

const el = (cls, html = '') => { const e = document.createElement('div'); e.className = cls; e.innerHTML = html; return e; };
export class Sabotage {
  constructor({ rot, pad, pads, skicka, vem }) {
    this.pads = pads; this.pad = pad; this.skicka = skicka; this.vem = vem; this.klet = null;
    this.b = document.createElement('button'); this.b.className = 'sab'; this.b.hidden = true; this.b.innerHTML = `<svg class="mat" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="44"/><circle class="m" cx="50" cy="50" r="44"/></svg><i></i><span>Sabba!</span>`;
    this.m = this.b.querySelector('.m'); this.s = el('sabs', svg(SKOLD)); this.s.hidden = true; this.t = el('sabt'); this.t.hidden = true; rot.append(this.b, this.s, this.t);
    this.b.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); this.tryck(); });
  }
  stang() { this.b.hidden = this.s.hidden = this.t.hidden = true; this.full = false; document.body.classList.remove('sabq'); this.pads.skak = null; this.torrt(); }
  text(t, god) { this.t.textContent = t; this.t.className = 'sabt' + (god ? ' god' : ''); this.t.hidden = false; this.t.style.animation = 'none'; void this.t.offsetWidth; this.t.style.animation = ''; clearTimeout(this.tt); this.tt = setTimeout(() => { this.t.hidden = true; }, 1900); }
  matare(k, sek) { const m = this.m; m.style.transition = 'none'; m.style.strokeDashoffset = 276.5 * (1 - k); void m.getBoundingClientRect(); if (sek > 0) { m.style.transition = `stroke-dashoffset ${sek}s linear`; m.style.strokeDashoffset = 276.5 * 0.03; } }
  tryck() {
    buzz(); if (!this.full) { this.b.classList.remove('nej'); void this.b.offsetWidth; this.b.classList.add('nej'); return; }
    this.skicka({}, (r) => { if (r?.ok) { sfx('swish'); this.text(`${NAMN[r.typ]} på ${this.vem(r.vem)}!`, true); } else if (r?.why) this.text(r.why, true); });
  }
  // Meddelande från servern
  fran(d) {
    if (d.m === 'borta') { this.b.hidden = this.s.hidden = true; this.full = false; } else if (d.m === 'ladda') { this.full = false; this.b.hidden = false; document.body.classList.toggle('sabq', d.typ === 'tomat'); this.b.className = 'sab'; this.b.querySelector('i').innerHTML = svg(BILD[d.typ]); this.b.setAttribute('aria-label', `Sabotage: ${NAMN[d.typ]}`); const kvar = d.kvar ?? d.s; this.matare(1 - kvar / d.s, kvar); }
    else if (d.m === 'full') { const ny = !this.full; this.full = true; this.b.hidden = false; this.b.className = 'sab full'; this.matare(1, 0); if (ny) buzz([45, 50, 45]); }
    else if (d.m === 'skydd') this.s.hidden = !d.pa; else if (d.m === 'bonus') { this.text(`Rätt knuffat! ${d.text}`, true); buzz(40); }
    else if (d.m === 'traff') { this.text(d.av >= 0 ? `${SAGT[d.typ]} (${this.vem(d.av)})` : SAGT[d.typ]); buzz([70, 40, 90]); if (d.typ === 'darr') this.pads.skak = { t0: performance.now(), a: d.a, sida: d.sida }; if (d.typ === 'tomat') this.tomat(d.id, d.d); }
  }

  // Tomaten täcker svaren tills man torkat bort den. Medan man torkar kan man inte råka svara: rutan tar emot alla tryck tills fingret har lyfts och en kort stund till.
  tomat(id, max) {
    this.torrt(); const d = el('tomat'), cv = document.createElement('canvas'); d.append(cv, el('tork', 'Torka!')); this.pad.append(d); const w = (cv.width = Math.max(2, d.offsetWidth)), h = (cv.height = Math.max(2, d.offsetHeight)), c = cv.getContext('2d'), r = Math.min(w, h) * 0.52, X = w / 2, Y = h / 2;
    const k = (this.klet = { id, d, t0: performance.now(), key: this.pads.p?.key, typ: this.pads.p?.type, nere: new Set(), klar: 0 }), bredd = Math.max(1, w / h * 0.8), hojd = Math.max(1, h / w * 0.8), C = 9, R = 7, rent = new Set(), rutor = []; this.pads.sparr = true;
    c.fillStyle = '#e8402f'; c.strokeStyle = '#a81f14'; c.lineWidth = 6; c.beginPath(); for (let i = 0; i <= 150; i++) { const a = i / 150 * 6.2832, q = r * (0.86 + 0.1 * Math.sin(a * 7 + 1) + 0.04 * Math.sin(a * 11)); c[i ? 'lineTo' : 'moveTo'](X + Math.cos(a) * q * Math.min(1.7, bredd), Y + Math.sin(a) * q * Math.min(1.7, hojd)); } c.closePath(); c.fill(); c.stroke();
    c.fillStyle = '#ff8a6b'; for (let i = 0; i < 9; i++) { const a = i * 2.4, q = r * 0.16 * Math.sqrt(i + 1); c.beginPath(); c.ellipse(X + Math.cos(a) * q * 1.6, Y + Math.sin(a) * q * 1.3, r * 0.07, r * 0.045, a, 0, 7); c.fill(); }
    for (let y = 0; y < R; y++) for (let x = 0; x < C; x++) if (Math.hypot((x + 0.5) / C - 0.5, (y + 0.5) / R - 0.5) < 0.42) rutor.push([(x + 0.5) / C * w, (y + 0.5) / R * h]);
    const bort = r * 0.42; c.globalCompositeOperation = 'destination-out'; c.lineWidth = bort * 2; c.lineCap = 'round'; let f = null;
    const dra = (e) => {
      if (k.klar) return; const [a, b] = vand.horn(d), [px, py] = vand.punkt(e.clientX, e.clientY), x = px - a, y = py - b; c.beginPath(); c.moveTo(...(f || [x, y])); c.lineTo(x + 0.1, y); c.stroke();
      const [fx, fy] = f || [x, y], n = Math.ceil(Math.hypot(x - fx, y - fy) / (bort * 0.5)) || 1; for (let i = 0; i <= n; i++) rutor.forEach(([rx, ry], j) => { if (Math.hypot(rx - fx - (x - fx) * i / n, ry - fy - (y - fy) * i / n) < bort) rent.add(j); }); f = [x, y]; if (rent.size >= rutor.length * 0.6) this.nastan(k);
    };
    d.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); k.nere.add(e.pointerId); try { d.setPointerCapture(e.pointerId); } catch {} f = null; dra(e); });
    d.addEventListener('pointermove', (e) => { e.stopPropagation(); if (k.nere.has(e.pointerId) || e.pointerType === 'mouse') dra(e); });
    for (const n of ['pointerup', 'pointercancel']) d.addEventListener(n, (e) => { e.stopPropagation(); k.nere.delete(e.pointerId); f = null; if (k.klar) this.slapp(k); }); d.addEventListener('click', (e) => { e.stopPropagation(); e.preventDefault(); });
    k.tid = setTimeout(() => this.nastan(k), Math.max(300, max - 350));
  }
  nastan(k) { if (k.klar || this.klet !== k) return; k.klar = 1; clearTimeout(k.tid); k.d.classList.add('borta'); buzz(25); this.slapp(k); }
  slapp(k) { clearTimeout(k.sl); if (!k.nere.size) k.sl = setTimeout(() => { if (this.klet !== k) return; this.pads.nyss += Math.max(0, performance.now() - k.t0 - TAPP); this.skicka({ ren: k.id }); this.torrt(); }, 250); } // tomaten kostar högst en sekund, resten räknas inte som tänketid
  torrt() { const k = this.klet; if (!k) return; clearTimeout(k.tid); clearTimeout(k.sl); k.d.remove(); this.klet = null; this.pads.sparr = false; }
  // Kommer en ny fråga eller ett besked är tomaten borta. Ritas samma fråga om läggs den tillbaka överst.
  nyPad(p) { const k = this.klet; if (!k) return; if (!p || p.type !== k.typ || p.key !== k.key) this.torrt(); else if (!k.d.isConnected) this.pad.append(k.d); }
}

// ---------- På spelbilden ----------
const honan = (c, hall) => { c.scale(hall, 1); c.lineJoin = c.lineCap = 'round'; c.strokeStyle = INK; c.lineWidth = 5;
  c.fillStyle = '#ff5a45'; c.beginPath(); c.arc(12, -34, 7, 0, 7); c.arc(22, -36, 7, 0, 7); c.fill(); c.stroke(); c.fillStyle = '#fff'; c.beginPath(); c.moveTo(-36, -12); c.quadraticCurveTo(-18, -6, 0, -16); c.quadraticCurveTo(4, -34, 20, -32); c.quadraticCurveTo(34, -28, 30, -8); c.quadraticCurveTo(28, 24, -4, 24); c.quadraticCurveTo(-34, 22, -36, -12); c.fill(); c.stroke();
  c.fillStyle = '#ffb627'; c.beginPath(); c.moveTo(31, -20); c.lineTo(46, -14); c.lineTo(31, -9); c.closePath(); c.fill(); c.stroke(); c.fillStyle = INK; c.beginPath(); c.arc(21, -20, 3.5, 0, 7); c.fill(); c.beginPath(); c.moveTo(-14, 2); c.quadraticCurveTo(-4, 14, 8, 2); c.stroke(); };
export function ritaSabotage(c, S) {
  const X = S.s?.X; if (!X) return; const nu = S.t * 1000, plats = (i) => drawn.at.get(S.seats[i]);
  for (const i of X.s) { // skölden: en ljusblå bubbla
    if (i === X.l) continue; const o = plats(i); if (!o) continue; const r = Math.round(Math.max(24, o[2]) * 1.42); stamp(c, 'bubbla' + r, o[0], o[1] - o[2] * 0.12, r * 2 + 12, r * 2 + 12, (q) => { circle(q, 0, 0, r, 'rgba(143,211,255,.24)', INK, 9); circle(q, 0, 0, r, null, '#bfe8ff', 5); q.beginPath(); q.arc(0, 0, r * 0.76, 3.5, 4.4); q.strokeStyle = '#fff'; q.lineWidth = Math.max(5, r * 0.11); q.lineCap = 'round'; q.stroke(); });
  }
  if (X.l !== undefined) { const o = plats(X.l); if (o) { const [x, y, r] = o, w = r * 1.9; c.beginPath(); c.moveTo(x - 26, y - 620); c.lineTo(x + 26, y - 620); c.lineTo(x + w, y + r); c.lineTo(x - w, y + r); c.closePath(); c.fillStyle = `rgba(255,232,120,${0.3 + 0.1 * Math.sin(S.t * 14)})`; c.fill(); c.beginPath(); c.ellipse(x, y + r, w, w * 0.4, 0, 0, 7); c.fillStyle = 'rgba(255,232,120,.45)'; c.fill(); c.strokeStyle = '#ffd23f'; c.lineWidth = 6; c.stroke(); label(c, X.l === S.me ? 'Akta dig!' : 'Knuffa!', x, y - r * 2.1, Math.round(40 * (S.nk || 1)), '#ffe27a', S.px); } }
  for (const [, x0, y, v, t0] of X.h || []) {
    const t = (nu - t0) / 1000, hall = v > 0 ? 1 : -1; if (t > 4) continue;
    if (t < 0.5) { c.globalAlpha = Math.min(1, 1 - t * 2) * (0.24 + 0.1 * Math.sin(nu / 45)); c.fillStyle = '#ff5a45'; c.fillRect(0, y - 40, S.W, 80); c.globalAlpha = Math.min(0.9, 1 - t * 2); for (let x = 130; x < S.W; x += 210) { c.beginPath(); c.moveTo(x + 26 * hall, y); c.lineTo(x - 14 * hall, y - 22); c.lineTo(x - 14 * hall, y + 22); c.closePath(); c.fillStyle = '#fff'; c.fill(); } c.globalAlpha = 1; }
    if (t >= 0) stamp(c, 'hona' + hall, x0 + v * t, y - Math.abs(Math.sin(t * 17)) * 16, 130, 130, (q) => { q.scale(1.3, 1.3); honan(q, hall); });
  }
}
// En händelse från servern: { typ, i: den som drabbas (eller får bonus) }
const ORD = { vind: 'Swisch!', banan: 'Halk!', kyckling: 'Pock!', darr: 'Brrr!', tomat: 'Splatt!', ljus: '' }, FARG = { vind: '#cfefff', banan: '#ffd23f', kyckling: '#fff', darr: '#8fe3ff', tomat: '#ff5a45', ljus: '#ffe27a', bonus: '#7dffa8' };
export function sabotageHandelse(e, S) {
  if (e.typ === 'kluck') return S.sfx('kluck'); const o = drawn.at.get(S.seats[e.i]), [x, y, r] = o || [e.x ?? -999, e.y ?? -999, 40], z = Math.round(44 * (S.nk || 1)), t = e.typ === 'bonus' ? e.text : ORD[e.typ];
  S.sfx({ vind: 'swish', banan: 'halk', kyckling: 'kluck', darr: 'brr', tomat: 'splatt', ljus: 'bell', bonus: 'good' }[e.typ]); S.fx.burst(x, y, FARG[e.typ], 14, 300); if (t) S.fx.text(x, y - r * 1.7, t, FARG[e.typ], z);
}
