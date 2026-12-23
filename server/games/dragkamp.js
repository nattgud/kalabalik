// Dragkampen: tryck så fort du kan, men aldrig när skylten säger STOPP.
// Två saker avgör jämna matcher, och båda gäller exakt lika för lagen: vinstlinjerna kryper in mot mitten,
// och då och då står det RYCK! Då drar varje tryck tre gånger så hårt.
import { Game, makeTeams, R, rnd, clamp } from './base.js';
export default class Dragkamp extends Game {
  static meta = { id: 'dragkamp', name: 'Dragkampen', rule: 'Tryck så snabbt du kan för att dra. Släpp vid STOPP! Vid RYCK! drar du tre gånger så hårt.', cat: 'lag', pad: 'button', min: 2, rot: 'bredd', level: 1, team: true };
  constructor(s) {
    super(s); this.limit = 32; this.botRate = [0.03, 0.05]; this.team = makeTeams(s, 2); this.size = [0, 1].map((t) => this.team.filter((x) => x === t).length); this.x = 0; this.v = 0; this.stop = false; this.next = rnd(3.5, 5); this.since = 0; this.yank = 0; this.goal = 1; this.calls = 0;
    this.taps = s.map(() => 0); this.last = s.map(() => 0); this.trip = s.map(() => 0); this.nb = s.map(() => 0);
    this.padAll((i) => ({ type: 'button', label: 'Dra!', sub: this.team[i] ? 'Blått lag' : 'Rött lag', icon: 'pull', team: this.team[i] }));
  }
  init() { return { team: this.team }; }
  btn(i, d) {
    if (!d || this.t - this.last[i] < 0.07 || this.trip[i] > this.t) return; this.last[i] = this.t; const s = this.team[i] ? 1 : -1;
    if (this.stop && this.t - this.since > 0.35 + this.lag(i)) { this.trip[i] = this.t + 1; this.v -= s * 0.09 / this.size[this.team[i]]; this.ev('slip', { i }); return; }
    if (this.stop) return;
    this.taps[i]++; this.v += s * 0.03 * (this.yank ? 3 : 1) / this.size[this.team[i]];
  }
  bot(i, sk) { if (this.t < this.nb[i]) return; if (this.stop && Math.random() < 0.93 + sk * 0.06) return; this.nb[i] = this.t + 1 / rnd(3.6, 5 + sk * 2.4); this.btn(i, true); }
  update(dt) {
    if (this.t > this.next) { // dra → stopp → dra … och vartannat dra är ett ryck
      this.since = this.t; if (this.stop) { this.stop = false; this.yank = ++this.calls % 2; this.next = this.t + (this.yank ? 2.5 : rnd(2.5, 4)); this.ev(this.yank ? 'yank' : 'go'); } else if (this.yank) { this.yank = 0; this.next = this.t + rnd(1.5, 3); } else { this.stop = true; this.next = this.t + rnd(1.2, 2); this.ev('stop'); }
    }
    this.goal = clamp(1 - (this.t - 5) * 0.042, 0.04, 1);
    this.v *= Math.exp(-dt * 1.6); this.x = clamp(this.x + this.v * dt * 1.7, -1, 1); if (Math.abs(this.x) >= this.goal) this.end();
  }
  finish() { this.team.forEach((t, i) => { const w = this.x * (t ? 1 : -1); this.scores[i] = R(w * 1e4); this.notes[i] = `${t ? 'Blå' : 'Röd'} · ${this.taps[i]} drag`; }); }
  snap() { return { x: [[R(this.x * 1000), 0]], stop: this.stop, y: this.yank, g: R(this.goal * 1000), p: this.seats.map((_, i) => [0, 0, 0, this.trip[i] > this.t ? 2 : this.t - this.last[i] < 0.2 ? 3 : 0]) }; }
}
