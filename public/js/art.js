// Gemensam grafik: färger, figurer, text och partiklar. Allt ritas med kod.
export const INK = '#1d2233', CREAM = '#fff1d6', TOMATO = '#ff5a43', MUSTARD = '#ffc233', TEAL = '#12a594', SKY = '#4cb8ff', PINK = '#ff8fb8';
export const DISPLAY = '"Bagel Fat One", "Arial Rounded MT Bold", "Trebuchet MS", sans-serif', BODY = 'Figtree, "Segoe UI", system-ui, sans-serif';
export const TEAM = ['#ff5a43', '#3d8bff', '#ffc233', '#2fb56a'];
export const TEAM_NAME = ['Röda', 'Blåa', 'Gula', 'Gröna'];
export const OPT = ['#ff5a43', '#3d8bff', '#f2a900', '#2a9d5c'];
// Spelarfärgerna är valda för att skilja sig så mycket som möjligt. De åtta första delas ut först.
export const COLORS = ['#f0322f', '#2f7bff', '#ffd21f', '#1fa64a', '#ff8fc7', '#8a3ffc', '#ff8a1f', '#25d3e6', '#ffffff', '#3a3f52', '#8a5230', '#b6ea2a', '#d4148a', '#98a3b5', '#1b3a9c', '#8ff0c0'];
const TAU = Math.PI * 2;
// lite: lättläge för svaga skärmar (äldre Chromecast), px: skärmpixlar per enhet just nu. Scenen sätter dem.
// soft: figurerna rör sig i fjärdedels pixlar i lättläget. För spel med långsamma figurer: hela pixlar syns där som ryck.
export const perf = { lite: false, px: 1, soft: false };

// Äldre webbläsare (t.ex. på Chromecast) saknar roundRect
if (!CanvasRenderingContext2D.prototype.roundRect) {
  CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h, r) {
    r = Math.max(0, Math.min(Array.isArray(r) ? r[0] : +r || 0, Math.abs(w) / 2, Math.abs(h) / 2));
    this.moveTo(x + r, y); this.arcTo(x + w, y, x + w, y + h, r); this.arcTo(x + w, y + h, x, y + h, r); this.arcTo(x, y + h, x, y, r); this.arcTo(x, y, x + w, y, r); this.closePath();
  };
}
export const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; };
export function shade(hex, k) { // k < 0 mörkare, k > 0 ljusare
  const n = parseInt(hex.slice(1), 16), f = (v) => Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k);
  return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`;
}
export const ord = (n) => n + ([1, 2].includes(n % 10) && ![11, 12].includes(n % 100) ? ':a' : ':e'); // samma som på servern
export const rng = (a) => () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
export function circle(c, x, y, r, fill, stroke, w = 5) { c.beginPath(); c.arc(x, y, r, 0, TAU); if (fill) { c.fillStyle = fill; c.fill(); } if (stroke) { c.strokeStyle = stroke; c.lineWidth = w; c.stroke(); } }
export function box(c, x, y, w, h, r, fill, stroke, lw = 5) { c.beginPath(); c.roundRect(x, y, w, h, r); if (fill) { c.fillStyle = fill; c.fill(); } if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw; c.stroke(); } }
export function poly(c, pts, fill, stroke, lw = 5) { c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); if (fill) { c.fillStyle = fill; c.fill(); } if (stroke) { c.lineJoin = 'round'; c.strokeStyle = stroke; c.lineWidth = lw; c.stroke(); } }
export function star(c, x, y, r, fill, stroke, lw = 4, n = 5, k = 0.48, rot = -Math.PI / 2) { const p = []; for (let i = 0; i < n * 2; i++) { const a = rot + (i / (n * 2)) * TAU, q = i % 2 ? r * k : r; p.push([x + Math.cos(a) * q, y + Math.sin(a) * q]); } poly(c, p, fill, stroke, lw); }

// ---------- Text ----------
export function text(c, s, x, y, size, { fill = INK, stroke, sw, align = 'center', base = 'middle', font = DISPLAY, weight = '', max } = {}) {
  c.font = `${weight} ${size}px ${font}`; c.textAlign = align; c.textBaseline = base;
  if (max) { const w = c.measureText(s).width; if (w > max) { size *= max / w; c.font = `${weight} ${size}px ${font}`; } }
  if (stroke) { c.strokeStyle = stroke; c.lineWidth = sw || size * 0.2; c.lineJoin = 'round'; c.strokeText(s, x, y); }
  c.fillStyle = fill; c.fillText(s, x, y);
}
export function wrap(c, s, x, y, w, h, size, o = {}) { // radbryter och krymper tills texten får plats
  let lines;
  for (;; size -= 3) {
    c.font = `${o.weight || ''} ${size}px ${o.font || DISPLAY}`; lines = []; let l = '';
    for (const word of String(s).split(' ')) { const t = l ? l + ' ' + word : word; if (l && c.measureText(t).width > w) { lines.push(l); l = word; } else l = t; }
    lines.push(l); if (size < 18 || (lines.length * size * 1.18 <= h && lines.every((q) => c.measureText(q).width <= w))) break;
  }
  lines.forEach((q, i) => text(c, q, x, y + (i - (lines.length - 1) / 2) * size * 1.18, size, o));
}
const labels = new Map();
export function label(c, s, x, y, size, fill = '#fff', px = 1) { // samma text ritas ofta: spara som bild
  const k = perf.lite ? px : Math.min(2, Math.max(0.5, Math.ceil(px * 4) / 4)), key = `${s}|${size}|${fill}|${k}`; let im = labels.get(key);
  if (!im) {
    if (labels.size > 400) labels.clear();
    const m = canvas(4, 4).getContext('2d'); m.font = `800 ${size}px ${BODY}`; const w = m.measureText(s).width + size * 0.6, h = size * 1.5; im = canvas(w * k, h * k); im.w = im.width / k; im.h = im.height / k;
    const q = im.getContext('2d'); q.scale(k, k); text(q, s, w / 2, h / 2, size, { fill, stroke: INK, sw: size * 0.26, font: BODY, weight: 800 }); labels.set(key, im);
  }
  put(c, im, x - im.w / 2, y - im.h / 2, px);
}
// Lägg en färdig bild på hela pixlar, så att den kan kopieras rakt av utan omräkning
function put(c, im, x, y, px) { if (perf.lite) { x = Math.round(x * px) / px; y = Math.round(y * px) / px; } c.drawImage(im, x, y, im.w, im.h); }
// Små saker som ritas många gånger per bild (hjärtan, mynt, plattor): måla en gång, kopiera sedan. f ritar med mitten i 0,0.
const stamps = new Map();
export function stamp(c, key, x, y, w, h, f) {
  const px = perf.px, k = `${key}|${px}`; let im = stamps.get(k);
  if (!im) { if (stamps.size > 900) stamps.clear(); im = canvas(w * px, h * px); im.w = im.width / px; im.h = im.height / px; const q = im.getContext('2d'); q.scale(px, px); q.translate(im.w / 2, im.h / 2); f(q); stamps.set(k, im); }
  put(c, im, x - im.w / 2, y - im.h / 2, px);
}
export const heart = (c, x, y, r) => stamp(c, 'liv' + r, x, y, r * 2 + 6, r * 2 + 6, (q) => circle(q, 0, 0, r, '#ff5a43', INK, 3));

// ---------- Figurerna ----------
function hat(c, h, col) {
  const L = 0.09; c.lineJoin = 'round'; c.lineCap = 'round'; const P = (p, f) => poly(c, p, f, INK, L), O = (x, y, r, f) => circle(c, x, y, r, f, INK, L), B = (x, y, w, hh, r, f) => box(c, x, y, w, hh, r, f, INK, L);
  const alt = col === '#ff5a43' ? MUSTARD : TOMATO;
  switch (h) {
    case 0: P([[-0.42, -0.82], [0, -1.75], [0.42, -0.82]], alt); O(0, -1.75, 0.15, CREAM); break;
    case 1: P([[-0.55, -0.75], [-0.62, -1.42], [-0.28, -1.08], [0, -1.5], [0.28, -1.08], [0.62, -1.42], [0.55, -0.75]], '#ffd23e'); break;
    case 2: B(-0.42, -1.6, 0.84, 0.8, 0.06, '#2d3350'); B(-0.7, -0.92, 1.4, 0.18, 0.08, '#2d3350'); break;
    case 3: P([[-0.78, -0.5], [-0.78, -1.25], [-0.2, -0.9]], col); P([[0.78, -0.5], [0.78, -1.25], [0.2, -0.9]], col); break;
    case 4: for (const s of [-1, 1]) { c.save(); c.translate(s * 0.32, -1.3); c.rotate(s * 0.16); c.beginPath(); c.ellipse(0, 0, 0.19, 0.58, 0, 0, TAU); c.fillStyle = col; c.fill(); c.strokeStyle = INK; c.lineWidth = L; c.stroke(); c.beginPath(); c.ellipse(0, 0.05, 0.08, 0.38, 0, 0, TAU); c.fillStyle = PINK; c.fill(); c.restore(); } break;
    case 5: for (const s of [-1, 1]) P([[s * 0.5, -0.85], [s * 1.0, -1.0], [s * 1.02, -1.5], [s * 0.78, -1.2], [s * 0.45, -1.1]], CREAM); c.beginPath(); c.arc(0, -0.62, 0.66, Math.PI, 0); c.closePath(); c.fillStyle = '#9aa5b8'; c.fill(); c.strokeStyle = INK; c.lineWidth = L; c.stroke(); break;
    case 6: c.beginPath(); c.arc(0, -0.68, 0.62, Math.PI, 0); c.closePath(); c.fillStyle = SKY; c.fill(); c.strokeStyle = INK; c.lineWidth = L; c.stroke(); B(-0.04, -1.5, 0.08, 0.26, 0, INK); B(-0.55, -1.6, 1.1, 0.16, 0.08, alt); break;
    case 7: P([[0, -1.0], [-0.55, -1.35], [-0.55, -0.7]], PINK); P([[0, -1.0], [0.55, -1.35], [0.55, -0.7]], PINK); O(0, -1.02, 0.15, '#ff5f98'); break;
    case 8: c.strokeStyle = INK; c.lineWidth = L; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(s * 0.25, -0.9); c.quadraticCurveTo(s * 0.3, -1.4, s * 0.55, -1.5); c.stroke(); O(s * 0.58, -1.52, 0.15, '#b4f03c'); } break;
    case 9: P([[-0.3, -0.85], [-0.5, -1.35], [-0.2, -1.22], [-0.05, -1.65], [0.12, -1.25], [0.42, -1.5], [0.32, -0.85]], alt); break;
    case 10: B(-0.45, -1.2, 0.9, 0.4, 0.05, '#fff'); O(-0.38, -1.35, 0.28, '#fff'); O(0.38, -1.35, 0.28, '#fff'); O(0, -1.5, 0.34, '#fff'); c.fillStyle = '#fff'; c.fillRect(-0.38, -1.38, 0.76, 0.4); break;
    case 11: c.beginPath(); c.arc(0, -0.65, 0.68, Math.PI, 0); c.closePath(); c.fillStyle = TEAL; c.fill(); c.strokeStyle = INK; c.lineWidth = L; c.stroke(); B(-0.75, -0.78, 1.5, 0.24, 0.12, CREAM); O(0, -1.4, 0.2, CREAM); break;
    case 12: for (let i = 0; i < 5; i++) O(0.3 + Math.cos(i * 1.257) * 0.22, -1.05 + Math.sin(i * 1.257) * 0.22, 0.17, '#fff'); O(0.3, -1.05, 0.14, MUSTARD); break;
    case 13: c.beginPath(); c.ellipse(0, -1.35, 0.55, 0.18, 0, 0, TAU); c.strokeStyle = INK; c.lineWidth = 0.27; c.stroke(); c.strokeStyle = '#ffe27a'; c.lineWidth = 0.13; c.stroke(); break;
    case 14: P([[-0.18, -0.9], [0.06, -1.8], [0.24, -0.9]], '#ffe9a8'); break;
    default: c.beginPath(); c.arc(0, -0.25, 0.98, Math.PI * 1.08, -Math.PI * 0.08); c.strokeStyle = INK; c.lineWidth = 0.27; c.stroke(); c.strokeStyle = alt; c.lineWidth = 0.13; c.stroke(); B(-1.12, -0.45, 0.3, 0.6, 0.12, alt); B(0.82, -0.45, 0.3, 0.6, 0.12, alt);
  }
}
// Kroppens form och mönster följer hatten: 16 hattar = 4 former × 4 mönster. Två med samma färg skiljer sig därför alltid åt.
const SHAPES = [
  (c) => { c.moveTo(-0.9, 0.62); c.bezierCurveTo(-1.02, -0.45, -0.68, -1, 0, -1); c.bezierCurveTo(0.68, -1, 1.02, -0.45, 0.9, 0.62); c.quadraticCurveTo(0.86, 0.92, 0.5, 0.92); c.lineTo(-0.5, 0.92); c.quadraticCurveTo(-0.86, 0.92, -0.9, 0.62); }, // droppe
  (c) => c.roundRect(-0.94, -0.94, 1.88, 1.86, 0.34), // kloss
  (c) => { c.moveTo(-0.62, -0.7); c.quadraticCurveTo(0, -1.3, 0.62, -0.7); c.lineTo(1.12, 0.55); c.quadraticCurveTo(1.18, 0.92, 0.8, 0.92); c.lineTo(-0.8, 0.92); c.quadraticCurveTo(-1.18, 0.92, -1.12, 0.55); }, // klocka
  (c) => { c.moveTo(0, 0.92); c.bezierCurveTo(-1.5, 0.92, -1.35, -1, 0, -1); c.bezierCurveTo(1.35, -1, 1.5, 0.92, 0, 0.92); }, // boll
];
function paintChar(c, col, h, mood) { // i enheter där kroppens radie är 1, vänd åt höger
  const L = 0.1, pat = h % 4, body = SHAPES[(h + (h >> 2)) % 4], light = parseInt(col.slice(1, 3), 16) * 0.3 + parseInt(col.slice(3, 5), 16) * 0.59 + parseInt(col.slice(5), 16) * 0.11 > 150, alt = light ? shade(col, -0.45) : shade(col, 0.72);
  for (const s of [-0.42, 0.42]) { c.beginPath(); c.ellipse(s, 0.94, 0.28, 0.16, 0, 0, TAU); c.fillStyle = shade(col, -0.35); c.fill(); c.strokeStyle = INK; c.lineWidth = L; c.stroke(); }
  c.beginPath(); body(c); c.closePath(); c.fillStyle = col; c.fill(); c.save(); c.clip(); c.fillStyle = alt;
  if (pat === 1) { c.fillRect(-1.3, 0.28, 2.6, 0.2); c.fillRect(-1.3, 0.64, 2.6, 0.2); } else if (pat === 2) for (const [x, y, r] of [[-0.7, 0.35, 0.17], [-0.3, 0.7, 0.17], [0.25, 0.72, 0.15], [0.7, 0.45, 0.17], [-0.72, -0.3, 0.13], [-0.35, -0.75, 0.13], [0.3, -0.8, 0.12], [0.86, -0.15, 0.13]]) { c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); } else if (pat === 3) c.fillRect(-1.4, -1.4, 1.08, 2.8);
  c.restore(); c.beginPath(); body(c); c.closePath(); c.strokeStyle = INK; c.lineWidth = L; c.stroke();
  c.lineCap = 'round';
  if (mood === 'dizzy' || mood === 'dead') { c.lineWidth = 0.11; for (const x of [-0.12, 0.48]) { c.beginPath(); c.moveTo(x - 0.14, -0.34); c.lineTo(x + 0.14, -0.06); c.moveTo(x + 0.14, -0.34); c.lineTo(x - 0.14, -0.06); c.stroke(); } c.beginPath(); c.ellipse(0.18, 0.32, 0.16, 0.12, 0, 0, TAU); c.fillStyle = INK; c.fill(); } else {
    for (const x of [-0.12, 0.48]) { c.beginPath(); c.ellipse(x, -0.2, 0.23, 0.28, 0, 0, TAU); c.fillStyle = '#fff'; c.fill(); c.lineWidth = 0.07; c.stroke(); circle(c, x + 0.07, -0.17, 0.11, INK); }
    c.lineWidth = 0.09; c.beginPath(); if (mood === 'happy') { c.moveTo(-0.12, 0.2); c.quadraticCurveTo(0.18, 0.75, 0.5, 0.2); c.closePath(); c.fillStyle = '#7c1f2b'; c.fill(); c.stroke(); } else { c.arc(0.18, 0.18, 0.2, 0.35, Math.PI - 0.35); c.stroke(); }
  }
  c.save(); c.translate(0, 0.16); c.scale(1.22, 1.22); hat(c, h, col); c.restore();
}
const sprites = new Map();
function sprite(col, h, mood, px) {
  px = Math.max(12, Math.ceil(px / 8) * 8); const key = `${col}|${h}|${mood}|${px}`; let s = sprites.get(key);
  if (!s) { if (sprites.size > 500) sprites.clear(); const m = canvas(px * 3, px * 3.6), q = m.getContext('2d'); q.scale(px, px); q.translate(1.5, 2.34); paintChar(q, col, h, mood);
    // Vit kant som på ett klistermärke, så att figuren syns mot alla bakgrunder
    const w = canvas(m.width, m.height), k = w.getContext('2d'); k.drawImage(m, 0, 0); k.globalCompositeOperation = 'source-in'; k.fillStyle = '#fff'; k.fillRect(0, 0, w.width, w.height);
    s = canvas(m.width, m.height); const c = s.getContext('2d'), e = px * 0.1; for (let i = 0; i < 12; i++) c.drawImage(w, Math.cos(i / 12 * TAU) * e, Math.sin(i / 12 * TAU) * e); c.drawImage(m, 0, 0); sprites.set(key, s); }
  return s;
}
// Lättläget: figuren färdigvriden och i exakt storlek. Att vrida bilder är det dyraste en svag TV kan göra.
const baked = new Map();
function bake(col, h, mood, r, face, rot, px, u = 0, v = 0) { // u, v: förskjutning i fjärdedels pixlar
  const z = Math.max(8, Math.round(r * px)), a = Math.round(rot * 5), key = `${col}|${h}|${mood}|${z}|${face}|${a}|${u}|${v}`; let im = baked.get(key);
  if (!im) { if (baked.size > 700) baked.clear(); const s = sprite(col, h, mood, z), R = a ? 2.55 : 0; im = a ? canvas(z * R * 2 + 1, z * R * 2 + 1) : canvas(z * 3 + 1, z * 3.6 + 1); im.cx = (a ? R : 1.5) * z; im.cy = (a ? R : 2.34) * z; const q = im.getContext('2d'); q.translate(im.cx + u / 4, im.cy + v / 4); q.rotate(a / 5); q.scale(face, 1); q.drawImage(s, -1.5 * z, -2.34 * z, 3 * z, 3.6 * z); baked.set(key, im); }
  // Bilden delas mellan zoomnivåer, så måtten måste räknas om för den zoom som gäller nu
  im.w = im.width / px; im.h = im.height / px; im.ox = im.cx / px; im.oy = im.cy / px;
  return im;
}
// Motspelarna på den egna mobilen: lite genomskinliga, så att den egna figuren syns tydligast. a = 1 är av (alltid på TV:n).
export const ghost = { a: 1, me: null, mates: null }; // mates: lagkamrater som ska synas helt
export const fade = (who) => (ghost.a < 1 && who !== ghost.me && !ghost.mates?.includes(who) ? ghost.a : 1);
// face: 1 höger, -1 vänster. sq: 1 normal, <1 hopklämd. px: skärmpixlar per enhet
export function char(c, who, x, y, r, { face = 1, mood = 'ok', sq = 1, rot = 0, alpha = 1, px = 1, col } = {}) {
  if (drawn.on) { const o = drawn.at.get(who); if (!o || r >= o[2]) drawn.at.set(who, [x, y, r]); }
  alpha *= fade(who);
  if (perf.lite && Math.abs(rot) < 0.8 && sq > 0.8) {
    const a = c.globalAlpha, K = col || COLORS[who.c]; let im = bake(K, who.h, mood, r, face, rot, px), X = x - im.ox, Y = y - im.oy; if (alpha < 1) c.globalAlpha = a * alpha;
    if (perf.soft) { const L = Math.round(X * px * 4), T = Math.round(Y * px * 4), l = Math.floor(L / 4), t = Math.floor(T / 4); im = bake(K, who.h, mood, r, face, rot, px, L - l * 4, T - t * 4); X = l / px; Y = t / px; }
    put(c, im, X, Y, px); c.globalAlpha = a; return; }
  const im = sprite(col || COLORS[who.c], who.h, mood, r * px);
  c.save(); if (alpha < 1) c.globalAlpha *= alpha; c.translate(x, y); if (rot) c.rotate(rot); c.scale(face * (2 - sq), sq); c.drawImage(im, -1.5 * r, -2.34 * r, 3 * r, 3.6 * r); c.restore();
}
// Var figurerna ritades senast, så att scenen kan peka ut en spelare i vilket spel som helst
export const drawn = { on: false, at: new Map() };
const faces = new Map();
export function faceURL(cn, h, mood = 'ok') { const k = `${cn}|${h}|${mood}`; if (!faces.has(k)) faces.set(k, sprite(COLORS[cn], h, mood, 72).toDataURL()); return faces.get(k); }

// Färdigmålade bilder sparas i flera storlekar och blir till slut många. Därför börjar varje minispel med tomt förråd,
// så att en TV med lite minne orkar hela kvällen. Storleken 0 ger tillbaka minnet direkt.
export const free = (list) => { for (const im of list) im.width = im.height = 0; };
export function clearArt() { for (const m of [labels, stamps, sprites, baked]) { free(m.values()); m.clear(); } }

// ---------- Partiklar ----------
export class Fx {
  constructor() { this.a = []; }
  burst(x, y, col, n = 12, v = 260, o = {}) { if (this.a.length > 260) n = Math.min(n, 3); for (let i = 0; i < n; i++) { const a = Math.random() * TAU, q = v * (0.35 + Math.random() * 0.65); this.a.push({ x, y, vx: Math.cos(a) * q, vy: Math.sin(a) * q, g: o.g || 0, t: 0, l: (o.l || 0.55) * (0.6 + Math.random() * 0.6), r: (o.r || 9) * (0.5 + Math.random() * 0.7), col: Array.isArray(col) ? col[i % col.length] : col, k: o.k || 'dot', s: Math.random() * 6 }); } }
  ring(x, y, col, r = 90, l = 0.4) { this.a.push({ k: 'ring', x, y, vx: 0, vy: 0, g: 0, t: 0, l, r, col }); }
  text(x, y, s, col = '#fff', size = 38, rot = 0) { this.a.push({ k: 'text', rot, x, y, vx: -90 * Math.sin(rot), vy: -90 * Math.cos(rot), g: 0, t: 0, l: 0.9, r: size, s, col }); }
  draw(c, dt, px) {
    let n = 0;
    for (const p of this.a) {
      p.t += dt; if (p.t >= p.l) continue; this.a[n++] = p; const k = p.t / p.l; p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.k !== 'text') { p.vx *= 1 - dt * 2.4; if (!p.g) p.vy *= 1 - dt * 2.4; }
      if (p.k === 'ring') { c.globalAlpha = 1 - k; circle(c, p.x, p.y, p.r * (0.25 + 0.75 * Math.sqrt(k)), null, p.col, 12 * (1 - k) + 1); } else if (p.k === 'text') { c.globalAlpha = Math.min(1, 3 * (1 - k)); if (p.rot) { c.save(); c.translate(p.x, p.y); c.rotate(-p.rot); label(c, p.s, 0, 0, p.r, p.col, px); c.restore(); } else label(c, p.s, p.x, p.y, p.r, p.col, px); } else if (p.k === 'conf') { c.save(); c.translate(p.x, p.y); c.rotate(p.s + p.t * 7); c.fillStyle = p.col; c.fillRect(-p.r, -p.r / 2, p.r * 2, p.r); c.restore(); } else circle(c, p.x, p.y, p.r * (1 - k), p.col);
      c.globalAlpha = 1;
    }
    this.a.length = n;
  }
}
