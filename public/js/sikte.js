// Siktet i Skjutbanan: hittar de fyra vita rutorna i TV-bildens hörn i kamerans bild och räknar ut vart mitten av bilden pekar.
// Ingen inställning behövs. Avstånd, vinkel, zoom och hur mobilen hålls följer med av sig självt, för allt mäts mot rutorna.
export const RUTA = { c: 100, s: 112, k: 100, a: 44, b: 80 }; // rutans mitt från kanten, dess sida och den svarta plattans halva sida, i spelets mått (1600 × 900). a × b: det svarta strecket i rutan
// Strecket är stående i två hörn mittemot varandra och liggande i de andra två, och de byter med varandra i lugn takt. Inget annat i ett rum gör så
export const BYTE = 0.8, streck = (i, t = 0) => ((i + Math.floor(t / BYTE)) % 2 ? [RUTA.b, RUTA.a] : [RUTA.a, RUTA.b]);
const HORN = [[RUTA.c, RUTA.c], [1600 - RUTA.c, RUTA.c], [1600 - RUTA.c, 900 - RUTA.c], [RUTA.c, 900 - RUTA.c]], BREDD = 1600 - 2 * RUTA.c, HOJD = 900 - 2 * RUTA.c;

// Ljusa fläckar som är lagom stora och ungefär kvadratiska. g = gråskala, w × h
let I = null, B = null, Q = null;
export function flackar(g, w, h, r = Math.round(Math.max(w, h) / 14)) {
  const n = w * h, W1 = w + 1; if (!I || I.length < W1 * (h + 1)) { I = new Uint32Array(W1 * (h + 1)); B = new Uint8Array(n); Q = new Int32Array(n); } if (B.length < n) { B = new Uint8Array(n); Q = new Int32Array(n); }
  for (let x = 0; x <= w; x++) I[x] = 0; for (let y = 0; y < h; y++) { let s = 0; I[(y + 1) * W1] = 0; for (let x = 0; x < w; x++) { s += g[y * w + x]; I[(y + 1) * W1 + x + 1] = I[y * W1 + x + 1] + s; } }
  // Ljusare än sin omgivning? Då spelar rummets ljus ingen roll
  for (let y = 0; y < h; y++) { const y0 = Math.max(0, y - r), y1 = Math.min(h, y + r + 1); for (let x = 0; x < w; x++) { const x0 = x > r ? x - r : 0, x1 = x + r + 1 < w ? x + r + 1 : w, m = (I[y1 * W1 + x1] - I[y0 * W1 + x1] - I[y1 * W1 + x0] + I[y0 * W1 + x0]) / ((y1 - y0) * (x1 - x0)), v = g[y * w + x]; B[y * w + x] = v > m * 1.12 + 9 ? 1 : 0; } }
  const ut = [], max = Math.max(w, h) / 4;
  for (let i = 0; i < n; i++) {
    if (B[i] !== 1) continue; let a = 0, b = 0, x0 = w, x1 = 0, y0 = h, y1 = 0, sx = 0, sy = 0, sv = 0, top = 0; Q[b++] = i; B[i] = 2;
    while (a < b) { const j = Q[a++], x = j % w, y = (j - x) / w, v = g[j]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; sx += x * v; sy += y * v; sv += v; if (v > top) top = v; if (x > 0 && B[j - 1] === 1) { B[j - 1] = 2; Q[b++] = j - 1; } if (x < w - 1 && B[j + 1] === 1) { B[j + 1] = 2; Q[b++] = j + 1; } if (y > 0 && B[j - w] === 1) { B[j - w] = 2; Q[b++] = j - w; } if (y < h - 1 && B[j + w] === 1) { B[j + w] = 2; Q[b++] = j + w; } }
    const bw = x1 - x0 + 1, bh = y1 - y0 + 1; if (b < 7 || bw > max || bh > max || bw > bh * 2.4 || bh > bw * 2.4 || b < bw * bh * 0.45 || x0 === 0 || y0 === 0 || x1 === w - 1 || y1 === h - 1) continue;
    ut.push({ x: sx / sv + 0.5, y: sy / sv + 0.5, s: Math.sqrt(b), v: top });
  }
  return ut.length > 90 ? ut.sort((p, q) => q.v * q.s - p.v * p.s).slice(0, 90) : ut;
}
// Fyra fläckar som sitter som TV:ns hörn: rätt form, rätt storlek mot avståndet och lika stora sinsemellan
export function fyrkant(F, prov = () => true) {
  let best = null, bk = 0.62;
  for (const a of F) for (const b of F) {
    const vx = b.x - a.x, vy = b.y - a.y, l = Math.hypot(vx, vy); if (vx <= 0 || Math.abs(vy) > vx * 1.2 || l < 30) continue; const k = (a.s + b.s) / 2 / l / (RUTA.s / BREDD); if (k < 0.62 || k > 2 || a.s > b.s * 1.9 || b.s > a.s * 1.9) continue;
    const hx = -vy / l, hy = vx / l; // nedåt i bilden, vinkelrätt mot överkanten
    const leta = (o) => { const m = []; // de fyra troligaste, för en måltavla kan sitta närmare än hörnet
      for (const c of F) { if (c === a || c === b || c.s > o.s * 1.9 || o.s > c.s * 1.9) continue; const dx = c.x - o.x, dy = c.y - o.y, ner = (dx * hx + dy * hy) / l, sid = Math.abs(dx * vx + dy * vy) / l / l; if (ner < 0.36 || ner > 1.05 || sid > ner * 0.62) continue; const d = Math.abs(ner - HOJD / BREDD) + sid * 0.7; m.push([d, c]); } return m.sort((x, y) => x[0] - y[0]).slice(0, 4); };
    const Ld = leta(a), Lc = Ld.length ? leta(b) : Ld; for (const [, d] of Ld) for (const [, c] of Lc) { if (c === d) continue; const ux = c.x - d.x, uy = c.y - d.y, u = Math.hypot(ux, uy), v1 = Math.hypot(d.x - a.x, d.y - a.y), v2 = Math.hypot(c.x - b.x, c.y - b.y); if (ux <= 0) continue;
    const S = [a.s, b.s, c.s, d.s], skala = Math.max(...S) / Math.min(...S), fel = Math.abs(Math.log(u / l)) + Math.abs(Math.log(v1 / v2)) * 0.8 + Math.max(0, skala - 1.25) * 0.5 + Math.abs(Math.log(k)) * 0.25 + Math.abs((ux * vy - uy * vx) / (u * l)) * 0.9 + Math.max(0, Math.abs(Math.log((v1 + v2) / (u + l) / (HOJD / BREDD))) - 0.08);
    if (fel < bk) { const f = [a, b, c, d]; f.fel = fel; if (prov(f)) { bk = fel; best = f; } } }
  }
  return best;
}
// Är det verkligen TV:ns rutor? Svart och vitt mäts i varje hörn för sig, så att rummets ljus och kamerans inställning inte spelar någon roll.
// 0 = nej, 1 = vita rutor på svarta plattor, 1.5 = strecken syns i minst två hörn, 2 = i alla. .fas säger åt vilket håll de ligger
export function ramar(g, w, h, q, lite) {
  const pix = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? -1 : g[(y | 0) * w + (x | 0)]), T = kamera(q); if (!T) return 0; let n = 0, mA = 0, mB = 0, syns = 0, lo = 999, hi = 1, ml = 9, mh = 0;
  for (let i = 0; i < 4; i++) {
    const [ox, oy] = HORN[i], at = (a, b) => { const p = T(ox + a, oy + b); return pix(p[0], p[1]); };
    if (at(-99, -99) < 0 || at(99, 99) < 0 || at(99, -99) < 0 || at(-99, 99) < 0) continue; syns++;
    let v = 0; for (const a of [-38, 38]) for (const b of [-38, 38]) v += (at(a, b) + at(a * 0.8, b) + at(a, b * 0.8)) / 12;
    let samst = 1, m = 0; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { let r = 0; for (const t of [-45, 0, 45]) r += at(a * 80 + b * t, b * 80 + a * t) / 3; const k = 1 - r / (v + 1); m += k / 4; if (k < samst) samst = k; } if (samst <= 0.1 || m <= 0.24) continue;
    n++; lo = Math.min(lo, v); hi = Math.max(hi, v); ml = Math.min(ml, 1 - m); mh = Math.max(mh, 1 - m);
    // Hur svart är punkten, 0 = som den vita rutan, 1 = som plattan? Tre bildpunkter i taget, så att brus inte avgör
    const sv = (a, b, da, db) => (1 - (at(a - da, b - db) + at(a, b) + at(a + da, b + db)) / 3 / (v + 1)) / m, mitt = sv(0, 0, 5, 5), lag = (x, y) => Math.min(x, y, mitt) > 0.45 && x + y + mitt > 1.8;
    const staende = lag(sv(0, -27, 8, 0), sv(0, 27, 8, 0)) && Math.max(sv(-37, 0, 0, 12), sv(37, 0, 0, 12)) < 0.3, liggande = lag(sv(-27, 0, 0, 8), sv(27, 0, 0, 8)) && Math.max(sv(0, -37, 12, 0), sv(0, 37, 12, 0)) < 0.3;
    if (staende) i % 2 ? mB++ : mA++; else if (liggande) i % 2 ? mA++ : mB++;
  }
  if (hi > lo * 1.7 || mh - ml > 0.25) return 0; // samma TV: lika vita rutor och lika mörka plattor
  if (lite ? n < Math.min(2, syns) || n < syns - 1 : n < 4) return 0; const b = Math.max(mA, mB); ramar.fas = mA > mB ? 0 : 1; return Math.min(mA, mB) || b < 2 ? 1 : b >= n ? 2 : 1.5;
}
// Var i kamerans bild hamnar en punkt i TV-bilden? Med perspektiv
function kamera(q) {
  const [a, b, c, d] = q, sx = a.x - b.x + c.x - d.x, sy = a.y - b.y + c.y - d.y, x1 = b.x - c.x, x2 = d.x - c.x, y1 = b.y - c.y, y2 = d.y - c.y, D = x1 * y2 - x2 * y1; if (Math.abs(D) < 1e-6) return null;
  const g = (sx * y2 - x2 * sy) / D, h = (x1 * sy - sx * y1) / D; return (X, Y) => { const u = (X - HORN[0][0]) / BREDD, v = (Y - HORN[0][1]) / HOJD, w = g * u + h * v + 1; return [((b.x - a.x + g * b.x) * u + (d.x - a.x + h * d.x) * v + a.x) / w, ((b.y - a.y + g * b.y) * u + (d.y - a.y + h * d.y) * v + a.y) / w]; };
}
// Var i TV-bilden ligger punkten (x, y)? q = hörnens plats i kamerans bild. Perspektivet räknas med, så det går bra att sitta snett
export function plats(q, x, y) {
  const [a, b, c, d] = q, sx = a.x - b.x + c.x - d.x, sy = a.y - b.y + c.y - d.y, x1 = b.x - c.x, x2 = d.x - c.x, y1 = b.y - c.y, y2 = d.y - c.y, D = x1 * y2 - x2 * y1; if (Math.abs(D) < 1e-6) return null;
  const g = (sx * y2 - x2 * sy) / D, h = (x1 * sy - sx * y1) / D, A = b.x - a.x + g * b.x, E = d.x - a.x + h * d.x, C = a.x, P = b.y - a.y + g * b.y, G = d.y - a.y + h * d.y, J = a.y;
  const m0 = G - J * h, m1 = C * h - E, m2 = E * J - C * G, m3 = J * g - P, m4 = A - C * g, m5 = C * P - A * J, m6 = P * h - G * g, m7 = E * g - A * h, m8 = A * G - E * P, w = m6 * x + m7 * y + m8; if (Math.abs(w) < 1e-9) return null;
  return [HORN[0][0] + (m0 * x + m1 * y + m2) / w * BREDD, HORN[0][1] + (m3 * x + m4 * y + m5) / w * HOJD];
}
const fram = ({ x, y }, v) => (v === 1 ? [-y, x] : v === 2 ? [-x, -y] : v === 3 ? [y, -x] : [x, y]), bak = ({ x, y }, v) => (v === 1 ? [y, -x] : v === 2 ? [-x, -y] : v === 3 ? [-y, x] : [x, y]);
// Handen vrider kameran, men flyttar den knappt. Hittar vridningen som för hörnen från där de var (P[0]) till där de syns nu (P[1]), och flyttar med alla fyra.
// f = brännvidden i bildpunkter. Två hörn räcker, och perspektivet blir rätt även nära en stor TV
export function vrid(bas, P, cx, cy, f) {
  const ray = (p) => { const x = p.x - cx, y = p.y - cy, l = Math.hypot(x, y, f); return [x / l, y / l, f / l]; }, A = P.map(([p]) => ray(p)), M = P.map(([, m]) => ray(m)); let R = [1, 0, 0, 0, 1, 0, 0, 0, 1]; const mul = (R, v) => [R[0] * v[0] + R[1] * v[1] + R[2] * v[2], R[3] * v[0] + R[4] * v[1] + R[5] * v[2], R[6] * v[0] + R[7] * v[1] + R[8] * v[2]];
  for (let k = 0; k < 6; k++) {
    let a = 0, b = 0, c = 0, d = 0, e = 0, g = 0, X = 0, Y = 0, Z = 0; for (let i = 0; i < A.length; i++) { const [x, y, z] = mul(R, A[i]), m = M[i]; a += y * y + z * z; b -= x * y; c -= x * z; d += x * x + z * z; e -= y * z; g += x * x + y * y; X += y * m[2] - z * m[1]; Y += z * m[0] - x * m[2]; Z += x * m[1] - y * m[0]; }
    const D = a * (d * g - e * e) - b * (b * g - e * c) + c * (b * e - d * c); if (Math.abs(D) < 1e-9) return null; const x = (X * (d * g - e * e) - b * (Y * g - e * Z) + c * (Y * e - d * Z)) / D, y = (a * (Y * g - e * Z) - X * (b * g - e * c) + c * (b * Z - Y * c)) / D, z = (a * (d * Z - Y * e) - b * (b * Z - Y * c) + X * (b * e - d * c)) / D;
    const t = Math.hypot(x, y, z); if (t < 1e-7) break; const i = x / t, j = y / t, l = z / t, S = Math.sin(t), C = Math.cos(t), o = 1 - C, Q = [C + i * i * o, i * j * o - l * S, i * l * o + j * S, i * j * o + l * S, C + j * j * o, j * l * o - i * S, i * l * o - j * S, j * l * o + i * S, C + l * l * o], N = []; for (let r = 0; r < 9; r += 3) for (let k = 0; k < 3; k++) N.push(Q[r] * R[k] + Q[r + 1] * R[k + 3] + Q[r + 2] * R[k + 6]); R = N;
  }
  const till = (p) => { const [x, y, z] = mul(R, ray(p)); return z > 0.1 ? { x: x / z * f + cx, y: y / z * f + cy, s: p.s } : null; }, q = bas.map(till); if (q.some((p) => !p)) return null; q.fel = Math.max(...P.map(([p, m]) => { const n = till(p); return n ? Math.hypot(n.x - m.x, n.y - m.y) : 9e9; })); return q;
}
// Hur mycket ska bilden på mobilen förstoras? Så att TV:n blir en och en halv gång så bred som skärmen, vilken storlek och vilket avstånd den än har.
// q = hörnens plats, varv = kvartsvarv, W × H = kamerans bild, w × h = ytan på mobilen (bilden fyller den). Bara det man ser förstoras: siktet räknar alltid på hela bilden
export function zoom(q, varv, W, H, w, h) {
  const [a, b, c, d] = q, tv = (Math.hypot(b.x - a.x, b.y - a.y) + Math.hypot(c.x - d.x, c.y - d.y)) / 2 * 1600 / BREDD * Math.max(w / W, h / H); return Math.max(1, Math.min(6, 1.5 * (varv % 2 ? h : w) / tv));
}
// las(sx, sy, sw, sh, w, h) ger gråskalan för en del av kamerans bild, nedskalad till w × h
export class Sikte {
  constructor(las) { this.las = las; this.q = null; this.v = null; this.at = -9e9; this.nr = this.grov = 0; this.delvis = 0; this.antal = 0; this.akta = false; this.fas = -1; this.byten = this.bytt = this.ryck = this.klocka = 0; } // akta: vi har sett strecken byta, alltså är det spelets TV och inget annat
  get ok() { return !!this.v; }
  step(W, H, t, varv = 0) { // varv: kvartsvarv moturs som bilden är vriden, när mobilen hålls liggande med låst rotation
    this.mitt = fram({ x: W / 2, y: H / 2 }, varv); this.f0 = Math.max(W, H) * 0.8; // de flesta mobiler ser ungefär 60–70 grader på bredden
    this.nr++; if (varv !== this.varv) { this.varv = varv; this.q = null; } if (t - this.sett > 1500 || (!this.akta && t - this.sett > 500)) { this.akta = false; this.fas = -1; this.byten = this.klocka = 0; } if (this.q && (t - this.sett > (this.akta ? 1500 : 500) || t - this.saker > 1500)) { this.q = null; this.antal = 0; }
    // Vet vi ungefär var TV:n är tittar vi bara där, men skarpare. Tappade vi den nyss letar vi i hela bilden varannan gång, så att ett snabbt svep inte kostar något
    const las = this.q && !(t - this.sett > 70 && (this.nr % 2 || t - this.sett > 200)) ? this.q : null; let K = [las], G = null, ny = false, q = null, b = null;
    if (!las) { // en eller flera kandidater i grov bild: titta närmare på dem i samma ögonblick
      const k = [0, 0.24, 0, 0.36, 0, 0.24, 0.36][++this.grov % 7] /* egen räknare, så att båda filtren och alla utsnitt kommer i tur */, m = this.q && this.grov % 3 ? Math.hypot(this.q[1].x - this.q[0].x, this.q[1].y - this.q[0].y) * 1.15 : 0; // man siktar på TV:n, så hörnen ligger högst en TV-bredd från mitten
      G = this.bild(W, H, varv, m ? [W / 2 - m, H / 2 - m, W / 2 + m, H / 2 + m] : [W * k, H * k, W * (1 - k), H * (1 - k)], 640, null, m * 0.1); ny = true; K = []; if (G) fyrkant(G.F, (f) => { if (G.ram(f) > 0) K.push(f); return false; });
      K = K.filter((f) => !this.q || Math.abs(Math.log((f[1].x - f[0].x) / (this.q[1].x - this.q[0].x))) < 0.25).sort((x, y) => x.fel - y.fel).slice(0, 3); // samma TV är lika stor som nyss
    }
    if (ny && !K.length && this.akta && this.q && G && this.par(G, t, fram({ x: W / 2, y: H / 2 }, varv))) { this.sett = t; const [mx, my] = fram({ x: W / 2, y: H / 2 }, varv); return this.ut(plats(this.q, mx, my), t); }
    for (const las of K) {
      const Z = las.map((p) => bak(p, varv)), X = Z.map((p) => p[0]), Y = Z.map((p) => p[1]), x0 = Math.min(...X), x1 = Math.max(...X), y0 = Math.min(...Y), y1 = Math.max(...Y), m = Math.max(x1 - x0, y1 - y0) * (ny ? 0.2 : 0.32); b = this.bild(W, H, varv, [x0 - m, y0 - m, x1 + m, y1 + m], 520, las); if (!b) { if (!ny) this.q = null; continue; }
      q = fyrkant(b.F, (f) => b.ram(f) >= (ny ? 1.5 : 1)); if (q) { const l = las[1].x - las[0].x, d = Math.hypot(q[0].x + q[2].x - las[0].x - las[2].x, q[0].y + q[2].y - las[0].y - las[2].y) / 2; if (Math.abs(Math.log((q[1].x - q[0].x) / l)) > 0.3 || d > l * (ny ? 0.1 : 0.9)) q = null; } if (q) break;
    }
    if (q) { this.niva(b.ram(q), t, q); this.q = this.bas = q.map(({ x, y, s }) => ({ x, y, s })); this.delvis = 0; this.antal = 4; this.sett = t; } else if (!ny && b && this.q && this.del(b.F, t, b.ram)) this.sett = t; else return this.ut(null, t);
    const [mx, my] = fram({ x: W / 2, y: H / 2 }, varv); return this.ut(this.akta ? plats(this.q, mx, my) : null, t);
  }
  // Strecken måste vrida sig. Gör alla fyra hörn det tydligt räcker ett byte. Är bilden så dålig att bara ett par hörn är tydliga krävs två byten i TV:ns takt. Står de still för länge är det inte TV:n
  niva(n, t, q) {
    // Följ hörnen bild för bild, även när strecken är svåra att se just då
    if (t - this.sistT > 300 || !this.samma(q)) this.kedja = false; this.sist = q; this.sistT = t; if (n < 1.5) return; const helt = n === 2 && this.helt, d = (t - this.bytt) / 1000 / BYTE, takt = Math.round(d) % 2 === 1 && Math.abs(d - Math.round(d)) < 0.3, nyss = t - this.saker < 150, samma = this.kedja; this.kedja = true; this.saker = t; this.helt = n === 2; // udda antal byten sedan sist. En trög TV får släpa en del
    if (!this.akta) return this.prova(n, t, samma);
    if (this.fas >= 0 && this.fas !== ramar.fas) { if (!this.tva && samma) { this.tva = true; return; } } this.tva = false; // en enda brusig bild räknas inte som ett byte, det ska synas två gånger i rad
    if (this.fas >= 0 && this.fas !== ramar.fas) { if (nyss) { this.klocka = t; this.kfas = ramar.fas; } else { const b = this.borde(t); if (b >= 0 && b !== ramar.fas) this.klocka = 0; } } // såg vi själva bytet vet vi TV:ns takt på pricken
    if (this.fas !== ramar.fas) { if (helt || takt) this.ryck = 0; else if (++this.ryck > 1) { this.akta = false; this.fas = -1; this.ryck = 0; return; } this.bytt = t; } // en miss i takten är tillåten
    else if (t - this.bytt > 3000) { this.akta = false; this.fas = -1; return; } this.fas = ramar.fas;
  }
  // Inte godkänd än. Strecken måste stå stilla ett tag, byta, och stå stilla igen, i samma fyra hörn hela tiden. Fladdrar de är det brus i något annat, och då börjar vi om
  prova(n, t, samma) {
    const f = ramar.fas, hel = n === 2 ? 1 : 0; if (this.fas < 0 || !samma || (f !== this.fas && this.lopp < 4)) { this.fas = f; this.lopp = 1; this.hela = hel; this.vant = null; this.byten = 0; return; }
    if (f !== this.fas) { const d = (t - this.bytt) / 1000 / BYTE; this.vant = { t, hela: this.hela, takt: Math.round(d) % 2 === 1 && Math.abs(d - Math.round(d)) < 0.3 }; this.fas = f; this.lopp = 1; this.hela = hel; return; }
    this.lopp++; this.hela += hel; const v = this.vant; if (!v || this.lopp < 4) return; this.vant = null;
    this.byten = v.hela > 2 && this.hela > 2 ? 2 : this.byten && v.takt ? this.byten + 1 : 1; this.bytt = this.klocka = v.t; this.kfas = f; this.akta = this.byten > 1; this.ryck = 0; this.tva = false;
  }
  // Vilken fas borde det vara nu? -1 = vet inte säkert, till exempel nära ett byte
  borde(t) { const u = (t - this.klocka) / 1000 / BYTE; return !this.klocka || u % 1 < 0.3 || u % 1 > 0.75 ? -1 : (this.kfas + Math.floor(u)) % 2; }
  // Är det samma fyra hörn som i förra bilden? Annars kan ett hopp från några tavlor till några andra se ut som ett byte
  samma(q) {
    const S = this.sist; if (!S) return false; const l = Math.hypot(S[1].x - S[0].x, S[1].y - S[0].y), D = q.map((p, i) => [p.x - S[i].x, p.y - S[i].y]), mx = D.reduce((a, d) => a + d[0], 0) / 4, my = D.reduce((a, d) => a + d[1], 0) / 4;
    return Math.hypot(mx, my) < l * 0.1 && D.every(([x, y]) => Math.hypot(x - mx, y - my) < l * 0.04);
  }
  // Fläckarna i en del av bilden, i hela bildens mått, och en koll av fyra hörn i samma del
  bild(W, H, varv, ruta, max, las, vet) { // vet: ungefär hur stor en ruta är
    const sx = Math.max(0, Math.round(ruta[0])), sy = Math.max(0, Math.round(ruta[1])), sw = Math.min(W, Math.round(ruta[2])) - sx, sh = Math.min(H, Math.round(ruta[3])) - sy; if (sw < 40 || sh < 30) return null;
    const z = Math.min(1, max / Math.max(sw, sh)), w = Math.round(sw * z), h = Math.round(sh * z), G = this.las(sx, sy, sw, sh, w, h), r = las ? Math.max(4, Math.round(Math.max(...las.map((p) => p.s)) * w / sw * 1.15)) : vet ? Math.max(4, Math.round(vet * w / sw)) : Math.round(Math.max(w, h) / (this.grov % 2 ? 14 : 38)), F = flackar(G, w, h, r), kx = w / sw, ky = h / sh;
    for (const f of F) { [f.x, f.y] = fram({ x: f.x / kx + sx, y: f.y / ky + sy }, varv); f.s /= kx; }
    return { F, ram: (q, l) => ramar(G, w, h, q.map((p) => { const [x, y] = bak(p, varv); return { x: (x - sx) * kx, y: (y - sy) * ky }; }), l) };
  }
  // Stor TV på nära håll: bara två eller tre hörn får plats i bilden. TV:n är redan godkänd och dess form känd, så två hörn med rätt streck räcker
  // Vänster och höger sida ser likadana ut i varsin fas, så fasen måste stämma med klockan och siktet peka på TV:n
  par(G, t, [mx0, my0]) {
    const fas = this.borde(t);
    const B = this.bas, F = G.F.filter((f) => B.some((p) => f.s < p.s * 1.5 && f.s > p.s / 1.5));
    for (const [i, j] of [[0, 3], [1, 2], [0, 1], [3, 2]]) {
      const p = B[i], o = B[j], ex = o.x - p.x, ey = o.y - p.y, l = Math.hypot(ex, ey);
      for (const a of F) for (const b of F) {
        if (a === b || Math.hypot(b.x - a.x - ex, b.y - a.y - ey) > l * 0.2) continue; let q = vrid(B, [[p, a], [o, b]], mx0, my0, this.f0); if (!q || q.fel > l * 0.03) continue;
        const P = B.map((z, k) => [z, k === i ? a : k === j ? b : F.find((f) => Math.hypot(f.x - q[k].x, f.y - q[k].y) < l * 0.06)]).filter(([, f]) => f), tre = P.length > 2; if (!tre && fas < 0) continue; if (tre) q = vrid(B, P, mx0, my0, this.f0); if (!q) continue; // tre hörn kan inte förväxlas, så då behövs inte klockan
        const n = G.ram(q, true); if (n < 1.5 || (fas >= 0 && ramar.fas !== fas)) continue; const v = plats(q, mx0, my0); if (v && v[0] > -60 && v[0] < 1660 && v[1] > -60 && v[1] < 960) { G.ram(q, true); this.niva(n, t, q); this.q = q; this.antal = P.length; this.delvis ||= t; return true; }
      }
    }
    return false;
  }
  // Något hörn är utanför bilden eller skymt: flytta den form vi såg senast efter de hörn som syns
  del(F, t, ram) {
    const l = Math.hypot(this.q[1].x - this.q[0].x, this.q[1].y - this.q[0].y), par = []; this.delvis ||= t;
    for (const p of this.q) { let m = null, md = l * 0.3; for (const f of F) { const d = Math.hypot(f.x - p.x, f.y - p.y); if (d < md && f.s < p.s * 1.6 && f.s > p.s / 1.6) { md = d; m = f; } } if (m) par.push([p, m]); }
    let ok = []; for (const [p, m] of par) { const lika = par.filter(([a, b]) => Math.hypot(b.x - a.x - m.x + p.x, b.y - a.y - m.y + p.y) < l * 0.1); if (lika.length > ok.length) ok = lika; } this.antal = ok.length; if (ok.length < 2 || t - this.delvis > (this.akta ? 4000 : 1500)) return false;
    // Räkna alltid från när alla fyra syntes, så att små fel inte läggs ihop
    const q = vrid(this.bas, ok.map(([p, m]) => [this.bas[this.q.indexOf(p)], m]), ...this.mitt, this.f0); if (!q || q.fel > l * 0.05) return false;
    const sk = ram(q, true), fas = this.borde(t); if (!sk || (sk > 1 && this.antal < 3 && fas >= 0 && fas !== ramar.fas)) return false; this.niva(sk, t, q); // fel fas: det är de två andra hörnen vi ser this.q = q; return true;
  }
  // Darrningen jämnas ut när handen är stilla. När den rör sig fort följer siktet med direkt
  ut(p, t) {
    if (!p) { if (t - this.at > 140) this.v = null; return this.v; } const dt = (t - this.at) / 1000; if (!this.v || dt > 0.35) { this.v = p; this.f = [0, 0]; this.at = t; return this.v; }
    const e = Math.max(0.008, dt), a = 1 - Math.exp(-e * 6.28 * 2); this.f = this.f.map((f, i) => f + ((p[i] - this.v[i]) / e - f) * a); const k = 1 - Math.exp(-e * 6.28 * (1.5 + Math.hypot(...this.f) * 0.011)); this.v = this.v.map((v, i) => v + (p[i] - v) * k); this.at = t; return this.v;
  }
}
