// Dirigenten: slå takten med mobilen medan orkestern spelar, och håll exakt samma takt när den tystnar.
// Mobilen mäter själv tiden mellan slagen (takt() i public/js/rorelse.js), så varken nätet eller TV:ns fördröjning spelar någon roll.
// Första slaget bestäms i förväg på den gemensamma klockan (a). Musiken, taktpinnarna och mobilernas texter går alla efter den, inte efter när nätet hinner fram.
import { Stages, R, shuffle, gauss, clamp, lineup, int } from './base.js';
const TAKTER = [[72, 84], [92, 103], [110, 121], [126, 136]], MAX = 25, INGET = 40; // slag per minut, en av varje i blandad ordning. Så många procent fel som mest, och för den som inte slår alls
const kom = (v) => v.toFixed(1).replace('.', ',');
export default class Dirigenten extends Stages {
  static meta = { id: 'dirigenten', name: 'Dirigenten', rule: 'Slå takten med mobilen när orkestern spelar. När den tystnar: fortsätt i exakt samma takt! Närmast vinner.', cat: 'tajming', pad: 'takt', min: 2, rot: 'hojd', level: 2, aktiv: true, count: 2.4 };
  constructor(s) { super(s); this.r = 0; this.order = shuffle(TAKTER); this.sum = s.map(() => 0); this.best = s.map(() => 99); this.wins = s.map(() => 0); this.bias = s.map((q) => gauss() * 4.2 * (1.25 - q.skill)); const l = lineup(this.n, 385, 795); this.rad = l.r; this.at = l.at; this.next(); }
  init() { return { r: this.rad }; }
  get holds() { return true; }
  renew() { this.order = shuffle(TAKTER); } // omgången spelas om efter ett avbrott: ny takt
  show_(st) { this.padAll({ type: 'takt', key: 'takt' + this.r, st, a: this.a, b: this.bpm, n: this.slag }); }
  next() {
    if (this.r >= TAKTER.length) return this.end(); this.bpm = int(...this.order[this.r]); this.r++; this.slag = this.bpm > 105 ? 12 : 8; this.svar = this.seats.map(() => 0); this.res = this.seats.map(() => null); this.win = -1;
    this.a = 0; this.show_('redo'); if (this.r > 1) this.ev('round', { r: this.r }); this.stage('in', 1.9, () => this.spela());
  }
  tick() { if (this.st !== 'in') return; const om = this.stEnd - this.t, a = this.klockan(om); if (om > 0.05 && Math.abs(a - this.a) > 70) { this.a = a; this.ev('spela', { b: this.bpm, n: this.slag, r: this.r, a, om }); this.show_('redo'); } } // hackade servern till flyttas starten
  spela() { this.show_('spela'); this.stage('spela', this.slag * 60 / this.bpm, () => this.tyst()); }
  tyst() { this.show_('tyst'); this.svar.fill(0); this.stage('tyst', Math.max(5.6, 9 * 60 / this.bpm), () => this.klart()); }
  klart() { this.show_('slut'); this.seats.forEach((q, i) => { if (q.bot) this.svar[i] = 60000 / (this.bpm * (1 + (this.bias[i] + gauss() * 5.4 * (1.25 - q.skill)) / 100)); }); this.stage('svar', 0.7, () => this.resultat()); }
  // v = tiden mellan slagen i ms. Mobilen skickar en ny mätning lite då och då, den sista gäller
  answer(i, v) { if ((this.st === 'tyst' || this.st === 'svar') && Number.isFinite(v) && v >= 200 && v <= 2000) this.svar[i] = v; }
  // Procent fel, plus = för fort. Den som slår på varannan taktdel, eller både fram och tillbaka, håller samma takt
  fel(v) { return [0.5, 1, 2].map((k) => (60000 / v * k / this.bpm - 1) * 100).sort((a, b) => Math.abs(a) - Math.abs(b))[0]; }
  resultat() {
    this.res = this.svar.map((v) => (v ? clamp(this.fel(v), -MAX, MAX) : null)); const e = this.res.map((v) => (v === null ? INGET : Math.abs(v))), top = Math.min(...e);
    e.forEach((v, i) => { this.sum[i] += v; if (v < INGET) this.best[i] = Math.min(this.best[i], v); if (v === top && v < INGET) { this.wins[i]++; this.win = i; }
      const x = this.res[i]; this.pad(i, x === null ? { type: 'msg', tone: 'bad', big: 'Inga slag!', text: 'Slå takten med mobilen, även när det är tyst.' } : { type: 'msg', tone: v < 6 || v === top ? 'good' : undefined, big: v < 0.05 ? 'Perfekt!' : `${kom(v)} %`, text: v < 0.05 ? 'Exakt rätt takt.' : x > 0 ? 'för fort' : 'för långsamt' }); });
    this.ev('bäst', { i: this.win }); this.stage('show', 4, () => this.next());
  }
  get left() { return 0; }
  finish() { this.sum.forEach((v, i) => { this.scores[i] = -R(v * 10); this.tie[i] = -v; this.notes[i] = this.best[i] < 99 ? `Bäst: ${kom(this.best[i])} % fel` : 'Slog aldrig ett slag'; }); }
  snap() { const s = this.st === 'show'; return { p: this.at.map(([x, y], i) => [x, y, 0, 0, s ? (this.res[i] === null ? 99 : R(this.res[i] * 10) / 10) : 0]), s: this.st, q: R(this.stT * 100) / 100, r: this.r, a: this.a, b: this.bpm, n: this.slag, w: s ? this.win : -1 }; }
}
