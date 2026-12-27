// Mobilens kamera på baksidan, för Skjutbanan, Färgjakten och Vampyren. Bilden räknas på här i mobilen och lämnar den aldrig.
const nu = () => performance.now();
export const FARG = [ // namn i spelet, namn på det kameran ser just nu, och färgen som visas
  { namn: 'RÖTT', ser: 'rött', col: '#e8322b', tips: 'Ketchup? En bok? En strumpa?' }, { namn: 'GULT', ser: 'gult', col: '#ffd21f', tips: 'En citron? En kudde? En penna?' }, { namn: 'GRÖNT', ser: 'grönt', col: '#2fa84f', tips: 'En krukväxt? En flaska?' }, { namn: 'BLÅTT', ser: 'blått', col: '#2567c9', tips: 'Ett par jeans? En handduk?' }, { namn: 'ROSA eller LILA', ser: 'rosa', col: '#c44fc0', tips: 'En leksak? En tröja? En blomma?' },
];
// Vilken av färgerna en bildpunkt har, eller -1. Bara tydliga färger räknas, så att hud, trä och beige väggar inte blir gula eller röda
export function farg(r, g, b) {
  const M = Math.max(r, g, b), m = Math.min(r, g, b), d = M - m; if (M < 42 || d < 24) return -1; const s = d / M; let h = M === r ? ((g - b) / d) % 6 : M === g ? (b - r) / d + 2 : (r - g) / d + 4; h = (h * 60 + 360) % 360;
  if (h >= 347 || h < 13) return s > 0.58 ? 0 : h >= 335 && s > 0.28 && M > 120 ? 4 : -1; if (h >= 41 && h < 68) return s > 0.55 && M > 95 ? 1 : -1; if (h >= 78 && h < 168) return s > 0.27 ? 2 : -1; if (h >= 188 && h < 250) return s > 0.36 ? 3 : -1; if (h >= 256 && h < 347) return s > 0.27 ? 4 : -1; return -1;
}
// Duger bildpunkten som färgen f? Snällare än farg(): bleka, mörka och närliggande nyanser räknas, och turkost duger som både grönt och blått. Hud, trä och väggar duger aldrig
export function duger(f, r, g, b) {
  const M = Math.max(r, g, b), d = M - Math.min(r, g, b); if (M < 36 || d < 18) return false; const s = d / M; let h = M === r ? ((g - b) / d) % 6 : M === g ? (b - r) / d + 2 : (r - g) / d + 4; h = (h * 60 + 360) % 360;
  if (f === 0) return (h >= 340 && s > 0.45) || (h < 13 && s > 0.5) || (h < 26 && s > 0.78); if (f === 1) return M > 75 && ((h >= 41 && h < 74 && s > (M < 150 ? 0.46 : 0.36)) || (h >= 30 && h < 41 && s > 0.76));
  if (f === 2) return (h >= 78 && h < 190 && s > 0.19) || (h >= 60 && h < 78 && s > 0.35 && M < 190); if (f === 3) return h >= 166 && h < 258 && s > 0.2; return (h >= 242 && h < 346 && s > 0.14) || ((h >= 346 || h < 7) && s > 0.2 && s < 0.6 && M > 110);
}
export const NOG = 0.3; // så stor del av ringen räcker
export function andel(d, f) { let n = 0; for (let i = 0; i < d.length; i += 4) if (duger(f, d[i], d[i + 1], d[i + 2])) n++; return n / (d.length / 4); }
// Hur stor del av bildpunkterna (r, g, b, a, r, g, b, a …) som har varje färg
export function andelar(d) { const n = [0, 0, 0, 0, 0]; for (let i = 0; i < d.length; i += 4) { const f = farg(d[i], d[i + 1], d[i + 2]); if (f >= 0) n[f]++; } return n.map((x) => x / (d.length / 4)); }

// Vampyren: är kameran täckt? Ljuset jämförs med hur det nyss var i samma rum, så att det fungerar i både mörka och ljusa rum.
// En hand mot kameran ger en bild som är mycket mörkare, eller helt slät när kameran själv vrider upp ljuset.
export class Skugga {
  constructor(say) { this.say = say; this.on = false; this.bas = 0; this.slat = 0; this.n = 0; this.t = 0; this.sen = 0; }
  get mork() { return this.bas > 0 && this.bas < 26 && !this.on; } // för mörkt i rummet för att märka någon skillnad
  step(t, m, d) { // m = medelljus 0–255, d = hur mycket bilden varierar
    const dt = Math.min(200, t - this.t); this.t = t; if (!this.bas) { this.bas = m; this.slat = d; return; }
    const rorig = this.slat > 8 /* det finns saker att se i rummet */, tackt = m < Math.max(9, this.bas * 0.42) || (rorig && d < Math.max(5, this.slat * 0.32) && m < this.bas * 0.8), fri = (m > this.bas * 0.55 && (!rorig || d > Math.max(5.8, this.slat * 0.4))) || (d > Math.max(8, this.slat * 0.5) && m > this.bas * 0.3); const vill = this.on ? !fri : tackt;
    if (vill === this.on) { this.n = 0; if (!this.on) { const k = 1 - Math.exp(-dt / 900); this.bas += (m - this.bas) * k; this.slat += (d - this.slat) * k; } else if (t - this.sen > 9000) { this.bas = m; this.slat = d; this.on = false; this.say(false, 0); } return; } // täckt i nio sekunder: då har nog rummet blivit mörkare
    if (!this.n++) this.forst = t; if (this.n < 2) return; this.n = 0; this.on = vill; this.sen = t; this.say(vill, t - this.forst);
  }
}

export const KOD = { // varför kameran inte går att använda, och vad man kan göra åt det
  http: 'Kameran fungerar bara när sidan öppnas med https.', dator: 'Kameraspelen behöver en mobil eller surfplatta.', saknas: 'Den här enheten har ingen kamera på baksidan.', nekad: 'Kameran är inte tillåten. Tillåt den i webbläsarens inställningar för sidan och försök igen.', svag: 'Kameran är för dålig för Skjutbanan (minst 1280 punkter behövs).', fel: 'Kameran gick inte att starta. Stäng andra appar som använder den och försök igen.',
};
// ---------- Vilken av mobilens kameror? ----------
// Webbläsaren säger bara vad kamerorna heter, på mobilens språk. iPhone: "Back Ultra Wide Camera". Android: "camera2 0, facing back", där den lägsta siffran är huvudkameran
const FRAM = /front|främre|framsida|selfie|user|vorder|frontal|avant|anterior|etukamera|facetime|前/i, BAK = /back|rear|environment|bak|rück|arri|tras|poster|takak|achter|tyln|bag|后|後|背/i;
export function sort(namn) { // 0 huvudkamera, 1 och 2 flera linser i en, 3 zoom, 4 vidvinkel, 5 duger inte
  const s = namn.toLowerCase(); if (/depth|djup|infra|\bir\b|macro|makro|mono/.test(s)) return 5; if (/ultra|fish|超广|超廣|超広|울트라|0[.,]5/.test(s)) return 4;
  if (/tri(p|pp)[le]|tredubb|trippel|dreifach/.test(s)) return 2; if (/dual|dubb|doppel|doble|double|dupla/.test(s)) return /wide|vid|weit|grand|gran/.test(s) ? 2 : 1; return /tele|zoom|perisk|望遠|长焦|長焦/.test(s) ? 3 : 0;
}
const siffra = (s) => { const m = /camera2? ?(\d+)/i.exec(s) || /facing back\D*(\d+)/i.exec(s); return m ? +m[1] : 99; };
// Kamerorna på baksidan, bäst först. forst = den webbläsaren själv valde: den vinner när namnen inte säger något
export function ordna(enheter, forst = '') {
  let l = enheter.filter((d) => d.kind === 'videoinput' && d.deviceId && d.label && !FRAM.test(d.label) && (BAK.test(d.label) || d.deviceId === forst)).map((d) => ({ id: d.deviceId, namn: d.label, sort: sort(d.label), nr: siffra(d.label) }));
  l.sort((a, b) => a.sort - b.sort || a.nr - b.nr || (b.id === forst) - (a.id === forst)); const har = (s) => l.some((d) => d.sort === s); if (har(0)) l = l.filter((d) => ![1, 2, 5].includes(d.sort)); // samma linser en gång till förvirrar bara
  const vanliga = l.filter((d) => d.sort < 3).length; let n = 0;
  for (const d of l) d.visa = d.sort === 3 ? 'Zoom' : d.sort === 4 ? 'Vidvinkel' : d.sort === 5 ? 'Special' : ++n && vanliga > 1 ? `Kamera ${n}` : 'Vanlig'; return l;
}
const VALD = 'kalabalik.kamera', minns = (v) => { try { if (v === undefined) return JSON.parse(localStorage.getItem(VALD) || 'null'); localStorage.setItem(VALD, JSON.stringify(v)); } catch {} return null; };
const TVLIKE = typeof location !== 'undefined' && new URLSearchParams(location.search).has('tv');
class Kamera {
  constructor() { this.kod = ''; this.strom = null; this.video = null; this.subs = new Set(); this.vantar = null; this.vill = false; this.ytor = {}; this.at = -9e9; this.onkod = null; this.lista = []; this.id = ''; this.trasiga = new Set(); this.z = 1; }
  get gar() { return !!this.strom && nu() - this.at < 1200; } // det kommer bilder just nu
  get spelar() { return this.kod === 'ok' || this.kod === 'svag'; }
  satt(k) { if (this.tyst) { this.nyss = k; return; } this.nyss = k; if (this.kod !== k) { this.kod = k; this.onkod?.(k); } }
  // Går det att veta redan innan vi frågat? Ställer ingen fråga till spelaren.
  async kolla() {
    if (TVLIKE || this.spelar) return; if (!navigator.maxTouchPoints) return this.satt('dator'); if (!navigator.mediaDevices?.getUserMedia) return this.satt('http');
    try { const l = await navigator.mediaDevices.enumerateDevices(); if (!l.some((d) => d.kind === 'videoinput')) return this.satt('saknas'); } catch {}
    try { const p = await navigator.permissions.query({ name: 'camera' }); const f = () => { this.lov = p.state; if (p.state === 'denied') this.satt('nekad'); else if (this.kod === 'nekad') this.satt(''); }; p.onchange = f; f(); } catch {}
  }
  get fragar() { return !this.kod && this.lov !== 'granted'; } // spelaren har inte svarat än
  start() {
    this.vill = true; if (this.strom || TVLIKE || ['dator', 'http'].includes(this.kod)) return Promise.resolve(!!this.strom); return (this.vantar ||= this.oppna().finally(() => { this.vantar = null; if (!this.vill) this.stop(); }));
  }
  async oppna() {
    if (!navigator.maxTouchPoints) { this.satt('dator'); return false; } if (!navigator.mediaDevices?.getUserMedia) { this.satt('http'); return false; }
    try {
      const s = await this.valj(), tr = s.getVideoTracks()[0]; if (!this.vill) { tr.stop(); return false; }
      if (tr.getSettings?.().facingMode === 'user') { tr.stop(); this.satt('saknas'); return false; } this.grund(tr);
      const v = (this.video ||= Object.assign(document.createElement('video'), { muted: true, playsInline: true, autoplay: true })); v.setAttribute('playsinline', ''); v.srcObject = s; this.strom = s; tr.onended = () => { this.stang(); if (this.vill && !document.hidden) this.start(); };
      await v.play().catch(() => {}); for (let i = 0; i < 40 && !v.videoWidth; i++) await new Promise((f) => setTimeout(f, 50)); if (this.strom !== s) return false; if (!v.videoWidth) throw new Error('ingen bild');
      this.satt(Math.max(v.videoWidth, v.videoHeight) < 1280 ? 'svag' : 'ok'); this.varv = (this.varv || 0) + 1; this.nasta(this.varv); return true;
    } catch (e) { this.stang(); this.satt({ NotAllowedError: 'nekad', SecurityError: 'nekad', NotFoundError: 'saknas', OverconstrainedError: 'saknas' }[e?.name] || 'fel'); return false; }
  }
  // Öppna en viss kamera, eller den webbläsaren tycker är bakkameran
  hamta(id) { return navigator.mediaDevices.getUserMedia({ audio: false, video: { ...(id ? { deviceId: { exact: id } } : { facingMode: { ideal: 'environment' } }), width: { ideal: 1920 }, height: { ideal: 1080 }, frameRate: { ideal: 30 } } }); }
  async rakna(forst) { try { this.lista = ordna(await navigator.mediaDevices.enumerateDevices(), forst).filter((d) => !this.trasiga.has(d.id)); } catch { this.lista = []; } }
  // Spelarens eget val först, annars den bästa. Namnen syns först när spelaren har tillåtit kameran, så första gången kan vi behöva byta
  async valj() {
    const basta = () => { const m = minns(); return (m && (this.lista.find((d) => d.id === m.id) || this.lista.find((d) => d.namn === m.namn))) || this.lista[0]; }, id = (s) => s.getVideoTracks()[0].getSettings?.().deviceId || '';
    await this.rakna(this.id); let vill = this.onskad ? this.lista.find((d) => d.id === this.onskad) : basta();
    if (vill) try { const s = await this.hamta(vill.id); this.id = vill.id; return s; } catch (e) { if (e?.name === 'NotAllowedError' || this.onskad) throw e; const s = await this.hamta(); this.id = id(s); return s; } // upptagen just nu: ta den webbläsaren väljer, inte nästa i listan
    let s = await this.hamta(); this.id = id(s); await this.rakna(this.id); vill = basta(); if (!vill || !this.id || vill.id === this.id) return s;
    s.getTracks().forEach((t) => t.stop()); try { s = await this.hamta(vill.id); this.id = vill.id; } catch { s = await this.hamta(); this.id = id(s); } return s;
  }
  // Spelaren byter kamera: till en viss, eller till nästa. Går den inte att använda provas nästa, och till slut den gamla
  async byt(id) {
    await this.vantar; const l = this.lista, i = l.findIndex((d) => d.id === this.id); if (l.length < 2) return false; const forr = this.kod, prova = id ? [l.find((d) => d.id === id)] : [...l.slice(i + 1), ...l.slice(0, Math.max(0, i))], gammal = l[i];
    for (const d of [...prova, gammal].filter(Boolean)) {
      this.onskad = d.id; this.stang(); this.vill = true; this.tyst = d !== gammal; let ok = false; this.nyss = ''; try { ok = await this.start(); } finally { this.tyst = false; this.onskad = ''; } if (!this.vill) return false;
      if (ok && this.id === d.id && (d === gammal || this.nyss === 'ok' || forr !== 'ok')) { this.satt(this.nyss || this.kod); if (d !== gammal) minns({ id: d.id, namn: d.namn }); return d !== gammal; } if (d !== gammal) this.trasiga.add(d.id);
    }
    this.lista = l.filter((d) => !this.trasiga.has(d.id)); if (this.nyss) this.satt(this.nyss); return false;
  }
  get typ() { return this.lista.find((d) => d.id === this.id)?.sort ?? 0; }
  get brant() { return (this.typ === 4 ? 0.5 : this.typ === 3 ? 2.2 : 1) * this.z; } // hur inzoomad bilden är jämfört med en vanlig mobilkamera
  // Kamerans egen zoom. Den ger skarpare bild än att förstora, och många mobiler byter själva till zoomlinsen
  grund(tr) { this.tr = tr; this.z = 1; const c = tr.getCapabilities?.().zoom; this.zc = c && c.max > c.min ? { ett: c.min >= 1 ? c.min : Math.min(1, c.max), max: c.max } : null; if (this.zc && c.min < 1 && (tr.getSettings().zoom ?? 1) < 1) this.stall(1); }
  get zmax() { return this.zc && this.typ !== 3 ? Math.min(4, this.zc.max / this.zc.ett) : 1; }
  stall(z) { if (!this.zc) { this.z = 1; return; } this.z = z; const v = this.zc.ett * z; this.tr.applyConstraints({ advanced: [{ zoom: v }] }).catch(() => { this.zc = null; this.z = 1; }); }
  stang() { this.strom?.getTracks().forEach((t) => { t.onended = null; t.stop(); }); this.strom = null; this.varv = (this.varv || 0) + 1; if (this.video) this.video.srcObject = null; this.at = -9e9; }
  stop() { this.vill = false; if (this.strom) this.stang(); }
  // En gång för varje ny bild från kameran
  nasta(k) {
    const v = this.video, f = () => { if (this.varv !== k) return; if (v.videoWidth && v.currentTime !== this.ct) { this.ct = v.currentTime; this.at = nu(); for (const g of this.subs) try { g(this.at); } catch (e) { console.error(e); } } vanta(); };
    const vanta = () => { let gjort = false; const g = () => { if (!gjort) { gjort = true; clearTimeout(tt); f(); } }, tt = setTimeout(g, 120); if (v.requestVideoFrameCallback) v.requestVideoFrameCallback(g); else requestAnimationFrame(g); }; vanta();
  }
  get w() { return this.video?.videoWidth || 0; } get h() { return this.video?.videoHeight || 0; }
  ta(namn, sx, sy, sw, sh, w, h) { const y = (this.ytor[namn] ||= document.createElement('canvas')); if (y.width !== w || y.height !== h || !y.q) { y.width = w; y.height = h; y.q = y.getContext('2d', { willReadFrequently: true }); } y.q.drawImage(this.video, sx, sy, sw, sh, 0, 0, w, h); return y.q.getImageData(0, 0, w, h).data; }
  // Gråskala av en del av bilden, till siktet
  las = (sx, sy, sw, sh, w, h) => { const d = this.ta('s', sx, sy, sw, sh, w, h), g = new Uint8Array(w * h); for (let i = 0, j = 0; i < g.length; i++, j += 4) g[i] = (d[j] * 77 + d[j + 1] * 150 + d[j + 2] * 29) >> 8; return g; };
  ljus() { const d = this.ta('l', 0, 0, this.w, this.h, 24, 18); let s = 0, k = 0; const n = d.length / 4; for (let i = 0; i < d.length; i += 4) { const v = d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11; s += v; k += v * v; } s /= n; return [s, Math.sqrt(Math.max(0, k / n - s * s))]; }
  // Mitten av bilden: hur mycket som duger som färgen f, och hur mycket det finns av varje färg
  mitt(f) { const a = Math.min(this.w, this.h) * 0.22, d = this.ta('m', (this.w - a) / 2, (this.h - a) / 2, a, a, 20, 20); return [andel(d, f), andelar(d)]; }
}
export const kam = new Kamera();
if (typeof document !== 'undefined') document.addEventListener('visibilitychange', () => { if (document.hidden) { if (kam.strom) { kam.stang(); } } else if (kam.vill) kam.start(); });
