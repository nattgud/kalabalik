// Mobilen i de fyra pusselspelen: en ritad yta som fyller skärmen, med en rad överst för vad man ska göra och hur lång tid som är kvar.
// Varje spel har rita(c, B, H), som ritar i vanliga skärmpunkter och lägger ut tryckytor med this.yta(x, y, b, h, vad).
import { INK, CREAM, MUSTARD, TOMATO, box, circle, text, wrap } from './art.js';
import { vrid, rorbana, person, pil, golv, bricka } from './klur.js';
import { sfx } from './audio.js';
import { buzz } from './buzz.js';
const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt !== undefined) e.textContent = txt; return e; };
export const KLUR = ['ror', 'tjuv', 'robot', 'kod'];
const knapp = (c, s, x, y, b, h, fill, av) => { c.globalAlpha = av ? 0.35 : 1; box(c, x, y + 4, b, h, Math.min(16, h * 0.3), INK); box(c, x, y, b, h - 2, Math.min(16, h * 0.3), fill, INK, 4); if (s) text(c, s, x + b / 2, y + h / 2, Math.min(28, h * 0.5), { max: b - 14, fill: INK }); c.globalAlpha = 1; };
export class Klur {
  constructor(pads, p) {
    this.pads = pads; this.send = (v, k) => pads.send('a', k === undefined ? { v } : { v, k }); this.cool = 0; this.ytor = []; const top = el('div', 'spottop'); this.q = el('p', 'q', ''); this.bar = el('i'); top.append(this.q, this.bar); this.vy = el('div', 'klurvy'); this.cv = el('canvas'); this.vy.append(this.cv); pads.root.append(top, this.vy); this.c = this.cv.getContext('2d');
    this.cv.addEventListener('pointerdown', (e) => { e.preventDefault(); if (this.p.type === 'robot' || this.p.type === 'kod' || this.cool <= performance.now()) this.tryck(e); }); this.ny = () => { if (!this.cv.isConnected) { removeEventListener('resize', this.ny); this.ro?.disconnect(); return; } this.matt(); };
    addEventListener('resize', this.ny); if (window.ResizeObserver) { this.ro = new ResizeObserver(this.ny); this.ro.observe(this.vy); }
    this.g = p.g ? [...p.g] : null; this.v = p.type === 'robot' ? [...p.v] : p.type === 'kod' ? Array(p.n).fill(0) : null; this.vr = {}; this.upd(p, true); this.matt(); document.fonts?.ready.then(() => this.rita());
  }
  matt() { const b = this.vy.clientWidth, h = this.vy.clientHeight, d = Math.min(2, window.devicePixelRatio || 1); if (!b || !h) return; if (this.cv.width !== Math.round(b * d) || this.cv.height !== Math.round(h * d)) { this.cv.width = Math.round(b * d); this.cv.height = Math.round(h * d); } this.B = b; this.H = h; this.d = d; this.rita(); }
  tid(left, tot) { const b = this.bar; b.style.transition = 'none'; b.style.transform = `scaleX(${Math.min(1, left / tot)})`; b.offsetWidth; b.style.transition = `transform ${left}s linear`; b.style.transform = 'scaleX(0)'; }
  upd(p, forst) {
    const f = this.p; this.p = p; this.tid(p.left, p.tot); this.q.textContent = this.fraga(p);
    if (p.cool) { clearTimeout(this.vt); this.cool = performance.now() + p.cool; this.pads.root.classList.add('frozen'); if (p.bad) buzz([60, 40, 60]); this.q.textContent = 'Fel! Vänta lite'; this.vt = setTimeout(() => { this.pads.root.classList.remove('frozen'); if (this.cv.isConnected) this.q.textContent = this.fraga(this.p); }, p.cool); }
    if (!forst && p.type === 'tjuv' && p.l.length > f.l.length) { buzz(35); this.nyTrad = performance.now(); } if (!forst && p.type === 'kod' && p.f.length > f.f.length) { this.v = Array(p.n).fill(0); this.vantar = 0; buzz(35); } this.rita();
  }
  fraga(p) { return p.type === 'tjuv' ? `Ledtråd ${p.l.length} av ${p.n}` : p.type === 'kod' ? `${p.n} olika siffror` : p.type === 'ror' ? 'Nå poolen!' : 'Nå batteriet!'; } // kort, så att tiden och menyn får plats bredvid
  yta(x, y, b, h, vad) { this.ytor.push([x, y, b, h, vad]); }
  rita() { if (!this.B || !this.cv.isConnected) return; const c = this.c; c.setTransform(this.d, 0, 0, this.d, 0, 0); c.clearRect(0, 0, this.B, this.H); this.ytor = []; this[this.p.type](c, this.B, this.H); }
  igen() { if (!this.pa) { this.pa = requestAnimationFrame(() => { this.pa = 0; this.rita(); }); } }
  tryck(e) { const r = this.cv.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * this.B, y = (e.clientY - r.top) / r.height * this.H, t = this.ytor.find((q) => x >= q[0] && y >= q[1] && x < q[0] + q[2] && y < q[1] + q[3]); if (t) this.gor(t[4]); }
  svar() { buzz(); sfx('pop'); }
  // Sabotage: ett rör eller en pil har vridits ett kvarts varv. Det blinkar, så att man ser vilken
  rubba(k) {
    const nu = performance.now(); if (this.g && this.p.type === 'ror' && k < this.g.length) { this.g[k] = vrid(this.g[k]); this.vr[k] = nu; this.send([...this.g]); } else if (this.p.type === 'robot' && this.v.length) { k = Math.min(k, this.v.length - 1); this.v[k] = (this.v[k] + 1) % 4; this.send([...this.v]); this.vakt = nu + 800; /* ingen hinner se det och trycka Klar samtidigt */ } else return; this.fel = [k, nu + 1800]; this.rita();
  }
  blink(c, k, x, y, z) { if (this.fel?.[0] !== k || this.fel[1] < performance.now()) return; this.igen(); c.globalAlpha = Math.floor((this.fel[1] - performance.now()) / 150) % 2 ? 1 : 0.45; box(c, x + 2, y + 2, z - 4, z - 4, z * 0.18, null, TOMATO, Math.max(5, z * 0.1)); c.globalAlpha = 1; }
  gor(v) {
    const p = this.p;
    if (p.type === 'ror') { this.svar(); this.g[v] = vrid(this.g[v]); this.vr[v] = performance.now(); this.send([...this.g]); }
    if (p.type === 'tjuv') { if (p.fel.includes(v)) return; this.svar(); this.send(v); }
    if (p.type === 'robot') {
      if (v === 'klar') { if (!this.v.length || this.vakt > performance.now()) return; this.svar(); this.send(this.v, 1); return; }
      if (v === 'bort') { if (!this.v.length) return; this.v.pop(); } else if (v >= 10) { if (v - 10 >= this.v.length) return; this.v.splice(v - 10, 1); } else { if (this.v.length >= p.max) return; this.v.push(v); } this.svar(); this.send([...this.v]);
    }
    if (p.type === 'kod') {
      if (this.vantar > performance.now()) return; const full = this.v.every(Boolean);
      if (v === 'prova') { if (!full) return; this.svar(); this.vantar = performance.now() + 1500; this.send([...this.v]); } else if (v === 'sudda') { const k = this.v.reduce((m, x, i) => (x ? i : m), -1); if (k < 0) return; this.svar(); this.v[k] = 0; } else if (v >= 10) { if (!this.v[v - 10]) return; this.svar(); this.v[v - 10] = 0; } else { const k = this.v.indexOf(0); if (k < 0 || this.v.includes(v)) return; this.svar(); this.v[k] = v; }
    }
    this.rita();
  }
  ror(c, B0, H0) { // hålls mobilen på bredden vrids hela banan, så att rören blir lika stora: kranen till vänster och poolen till höger
    const bred = B0 > H0 * 1.15, B = bred ? H0 : B0, H = bred ? B0 : H0, { c: C, a, b } = this.p, R = this.g.length / C, z = Math.min(B / (C + 0.15), H / (R + 1.3), 120), x = (B - C * z) / 2, y = (H - (R + 1.2) * z) / 2 + 0.6 * z, nu = performance.now(); let ror = false;
    c.save(); if (bred) { c.translate(0, H0); c.rotate(-Math.PI / 2); } rorbana(c, this.g, C, a, b, x, y, z, (k) => { const v = this.vr[k] ? Math.max(0, 1 - (nu - this.vr[k]) / 110) : 0; if (v) ror = true; return v; }); this.g.forEach((_, k) => this.blink(c, k, x + (k % C) * z, y + Math.floor(k / C) * z, z)); c.restore(); this.g.forEach((_, k) => { const u = x + (k % C) * z, w = y + Math.floor(k / C) * z; if (bred) this.yta(w, H0 - u - z, z, z, k); else this.yta(u, w, z, z, k); }); if (ror) this.igen();
  }
  tjuv(c, B, H) {
    const { L, c: C, l, n, fel } = this.p, R = L.length / C, bred = B > H * 1.15, tb = bred ? B * 0.46 : B, z0 = bred ? Math.min((B - tb) / C, H / R) : Math.min(B / C, H * 0.66 / R), z = Math.min(z0, 170), th = bred ? H : H - z * R - 4, gx = bred ? tb + (B - tb - z * C) / 2 : (B - z * C) / 2, gy = bred ? (H - z * R) / 2 : H - z * R, rad = Math.min(th / n, bred ? 74 : 88);
    l.forEach((s, k) => { const ny = k === l.length - 1, y = k * rad + Math.max(0, (th - rad * n) / 2); box(c, 3, y + 2, tb - 6, rad - 4, 9, ny ? '#ffe27a' : CREAM, INK, ny ? 3 : 2); circle(c, 20, y + rad / 2, 11, INK); text(c, String(k + 1), 20, y + rad / 2 + 1, 15, { fill: '#fff' }); wrap(c, s, 36 + (tb - 46) / 2, y + rad / 2 + 1, tb - 46, rad - 6, Math.min(22, Math.max(18, rad * 0.4)), { font: 'Figtree, "Segoe UI", system-ui, sans-serif', weight: 800 }); });
    L.forEach((p, k) => { const x = gx + (k % C) * z, y = gy + Math.floor(k / C) * z, ut = fel.includes(k); box(c, x + 2, y + 2, z - 4, z - 4, 12, ut ? '#5b6076' : '#d7e6f2', INK, 3); c.globalAlpha = ut ? 0.35 : 1; person(c, p, x + z / 2, y + z / 2 + z * 0.02, z * 0.94, k); c.globalAlpha = 1; if (ut) { c.strokeStyle = '#ff5a43'; c.lineWidth = z * 0.08; c.lineCap = 'round'; c.beginPath(); c.moveTo(x + z * 0.2, y + z * 0.2); c.lineTo(x + z * 0.8, y + z * 0.8); c.moveTo(x + z * 0.8, y + z * 0.2); c.lineTo(x + z * 0.2, y + z * 0.8); c.stroke(); } this.yta(x, y, z, z, k); });
  }
  robot(c, B, H) {
    const p = this.p, C = p.c, R = p.r, bred = B > H * 1.15, bb = bred ? B * 0.56 : B, z = Math.min((bb - 8) / (C + 0.2), (bred ? H - 6 : H * 0.44) / (R + 0.2)), gx = (bb - C * z) / 2, gy = bred ? (H - R * z) / 2 : z * 0.12; golv(c, p, C, R, gx, gy, z);
    const x0 = bred ? bb + 6 : 0, kb = B - x0, y0 = bred ? 0 : (R + 0.35) * z, kh = H - y0, s = Math.min(kb / p.max, kh * 0.2, 62), sx = x0 + (kb - s * p.max) / 2; // pilarna man lagt, i en rad
    for (let k = 0; k < p.max; k++) { box(c, sx + k * s + 2, y0 + 2, s - 4, s - 4, s * 0.18, this.v[k] === undefined ? 'rgba(255,255,255,.14)' : MUSTARD, INK, 3); if (this.v[k] !== undefined) pil(c, this.v[k], sx + (k + 0.5) * s, y0 + s / 2, s * 0.28); this.blink(c, k, sx + k * s, y0, s); this.yta(sx + k * s, y0, s, s, 10 + k); }
    const y1 = y0 + s + 6, h = H - y1 - 4, w = Math.min(kb - 6, h * 1.9, 460), kx = x0 + (kb - w) / 2, u = w * 0.62 / 3, uh = h / 3, full = this.v.length >= p.max; // styrkors till vänster, ångra och kör till höger
    [[1, 0, 0], [2, 1, 1], [1, 2, 2], [0, 1, 3]].forEach(([i, j, q]) => { const x = kx + i * u, y = y1 + j * uh; knapp(c, '', x + 2, y + 2, u - 4, uh - 6, CREAM, full); pil(c, q, x + u / 2, y + uh / 2 - 1, Math.min(u, uh) * 0.3, '#3d8bff'); this.yta(x, y, u, uh, q); });
    const hx = kx + w * 0.65, hw = w * 0.35; knapp(c, 'Ångra', hx, y1 + 2, hw, h * 0.36 - 4, '#ffb1a5', !this.v.length); this.yta(hx, y1, hw, h * 0.38, 'bort'); knapp(c, 'Klar!', hx, y1 + h * 0.42, hw, h * 0.58 - 4, '#7be09c', !this.v.length); this.yta(hx, y1 + h * 0.4, hw, h * 0.6, 'klar');
  }
  kod(c, B, H) {
    const { n, m, f } = this.p, bred = B > H * 1.15, vb = bred ? B * 0.44 : B, hh = bred ? H : H * 0.42, rader = bred ? 5 : 4, z = Math.min(vb / (n + 0.3), hh / rader, 74), hx = (vb - z * n) / 2, vis = f.slice(-rader); // de senaste försöken
    if (!f.length) { const t = ['Grönt: rätt plats', 'Gult: finns, men fel plats', 'Grått: finns inte i koden'], r = Math.min(hh / 3, 46), s0 = Math.min(17, vb / 19); t.forEach((s, k) => { const y = hh / 2 + (k - 1) * r; bricka(c, k + 1, vb / 2 - s0 * 7.4, y, r * 0.86, 2 - k); text(c, s, vb / 2 - s0 * 7.4 + r * 0.6, y + 1, s0, { fill: '#fff', align: 'left', max: vb / 2 + s0 * 7.4 - r * 0.7 }); }); }
    vis.forEach(([v, s], k) => { const y = (bred ? (hh - z * vis.length) / 2 : hh - z * vis.length) + (k + 0.5) * z; v.forEach((q, i) => bricka(c, q, hx + (i + 0.5) * z, y, z, s[i])); });
    const x0 = bred ? vb + 6 : 0, kb = B - x0, y0 = bred ? 0 : hh + 8, kh = H - y0 - 4, zz = Math.min(kb / (n + 0.3), kh * 0.27, 86), nx = x0 + (kb - zz * n) / 2, gra = new Set(); f.forEach(([v, s]) => v.forEach((q, i) => { if (s[i] === 0) gra.add(q); }));
    this.v.forEach((v, i) => { bricka(c, v, nx + (i + 0.5) * zz, y0 + zz / 2, zz); if (!v && i === this.v.indexOf(0)) box(c, nx + i * zz + zz * 0.05, y0 + zz * 0.05, zz * 0.9, zz * 0.9, zz * 0.16, null, MUSTARD, 4); this.yta(nx + i * zz, y0, zz, zz, 10 + i); });
    const y1 = y0 + zz + 8, h = kh - zz - 8, sp = 3, rd = Math.ceil(m / sp), w = Math.min(kb, 440), kx = x0 + (kb - w) / 2, kw = w / sp, r = h / (rd + 1);
    for (let k = 1; k <= m; k++) { const i = k - 1, x = kx + (i % sp) * kw, y = y1 + Math.floor(i / sp) * r; knapp(c, String(k), x + 3, y, kw - 6, r - 6, gra.has(k) ? '#8d94aa' : CREAM, this.v.includes(k) || gra.has(k)); this.yta(x, y, kw, r, k); }
    const y2 = y1 + rd * r, full = this.v.every(Boolean); knapp(c, 'Sudda', kx + 3, y2, kw - 6, r - 6, '#ffb1a5', !this.v.some(Boolean)); this.yta(kx, y2, kw, r, 'sudda'); knapp(c, 'Prova!', kx + kw + 3, y2, kw * 2 - 6, r - 6, '#7be09c', !full); this.yta(kx + kw, y2, kw * 2, r, 'prova');
  }
}
