// Vändknappen: låser spelbilden i ett läge på mobilen och vänder den ett kvarts varv i taget.
// I lutningsspelen hålls mobilen så att den själv gissar fel om vad som är upp. Här räknas mobilens egen vridning bort, så att bilden ligger kvar som man valt.
import { sens } from './rorelse.js';
const os = () => (((window.screen.orientation?.angle ?? window.orientation ?? 0) % 360) + 360) % 360, SIDOR = ['top', 'right', 'bottom', 'left'];
// Samma stilmall, fast för en skärm som ligger r grader snett: höjd och bredd byter plats och hörnens säkerhetsmarginaler följer med
export function vridCss(t, r) {
  t = t.replace(/safe-area-inset-(top|right|bottom|left)/g, (m, s) => 'safe-area-inset-' + SIDOR[(SIDOR.indexOf(s) + r / 90) % 4]); if (r % 180 === 0) return t;
  return t.replace(/([\d.])v([wh])\b/g, (m, a, b) => `${a}v${b === 'w' ? 'h' : 'w'}`).replace(/@media[^{]+/g, (m) => m.replace(/portrait|landscape/g, (x) => (x === 'portrait' ? 'landscape' : 'portrait')).replace(/(min|max)-(width|height)/g, (x, a, b) => `${a}-${b === 'width' ? 'height' : 'width'}`));
}
class Vand {
  constructor() {
    this.vill = null; this.r = 0; this.text = ''; this.tag = null; this.matt = '';
    const f = () => this.lagg(); addEventListener('resize', f); addEventListener('orientationchange', () => { f(); setTimeout(f, 120); }); window.screen.orientation?.addEventListener?.('change', f);
  }
  get last() { return this.vill !== null; }
  get w() { return this.r % 180 ? innerHeight : innerWidth; }
  get h() { return this.r % 180 ? innerWidth : innerHeight; }
  get klar() { return !!this.text; }
  async ladda() { if (this.text || this.pa) return; this.pa = true; try { const l = (this.lank = document.querySelector('link[href*="css/style"]')), s = await fetch(l.href); if (s.ok) this.text = await s.text(); } catch {} this.pa = false; }
  las() { if (this.klar) { this.vill = os(); this.lagg(); } } // bilden stannar som den är nu
  satt(v) { if (this.klar) { this.vill = v; this.lagg(); this.sag(); } }
  vrid() { this.satt(((this.vill ?? os()) + 90) % 360); return this.vill; }
  av() { if (this.vill === null) return; this.vill = null; this.lagg(); }
  sag() { dispatchEvent(new Event('vand')); } // nolläget gäller inte längre
  lagg() {
    sens.vinkel = this.vill; const r = this.vill === null ? 0 : (this.vill - os() + 360) % 360, m = r ? `${r} ${innerWidth} ${innerHeight}` : ''; if (m === this.matt) return; this.matt = m; this.r = r;
    this.tag ||= document.head.appendChild(document.createElement('style'));
    const n = r ? vridCss(this.text + 'dialog { max-width: none; max-height: calc(100vh - 1em); }', r) + `body { position: absolute; left: 50%; top: 50%; width: ${this.w}px; height: ${this.h}px; transform: translate(-50%, -50%) rotate(${r}deg); } dialog { left: 50%; top: 50%; right: auto; bottom: auto; margin: 0; transform: translate(-50%, -50%) rotate(${r}deg); }` : '';
    if (this.lank) this.lank.disabled = false; this.tag.textContent = n; if (r) this.lank.disabled = true; dispatchEvent(new Event('resize'));
  }
  // Fingrets plats och ett elements ruta, räknat i den vända bilden
  punkt(x, y) { if (!this.r) return [x, y]; const a = this.r / 57.29578, c = Math.round(Math.cos(a)), s = Math.round(Math.sin(a)), dx = x - innerWidth / 2, dy = y - innerHeight / 2; return [dx * c + dy * s + this.w / 2, dy * c - dx * s + this.h / 2]; }
  horn(e) { const q = e.getBoundingClientRect(), a = this.punkt(q.left, q.top), b = this.punkt(q.right, q.bottom); return [Math.min(a[0], b[0]), Math.min(a[1], b[1])]; }
}
export const vand = new Vand();
