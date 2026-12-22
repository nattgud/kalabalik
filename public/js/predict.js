// Direkt styrning: den egna figuren svänger i samma ögonblick som man trycker, i stället för att vänta på servern.
// Mobilen räknar själv ut sin figur och rättar sig mjukt efter det servern säger. Servern avgör fortfarande allt.
// Kräver att spelet skickar p[i] = [x, y, vinkel, läge, …, fart (5), senaste mottagna styrning (6)].
// Svänghastighet vid farten v. Samma som i server/games/kurva.js och race.js.
export const TURN = { kurva: () => 2.7, race: (v) => 2.9 * Math.max(0.25, Math.min(1, v / 160)) };
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
export class Predict {
  constructor(turn) { this.turn = turn; this.sent = new Map(); this.D = null; this.reset(); }
  reset() { this.s = null; this.h = []; this.v = 0; this.last = 0; }
  // En ny lägesrapport: jämför med var vi själva trodde att vi var vid samma tidpunkt och rätta skillnaden
  server(p, T, now) {
    if (this.D === null) this.D = now - T - 60; // skillnad mellan vår klocka och serverns, inklusive vägen dit
    const t = this.sent.get(p[6]); if (t !== undefined && p[6] !== this.ack) { this.ack = p[6]; const d = t + 33 - T; this.D += (d - this.D) * (Math.abs(d - this.D) > 150 ? 1 : 0.3); }
    if (p[3] === 1) return this.reset(); this.v = p[5]; const a = p[2] / 57.3;
    if (!this.s || !this.v) { this.s = [p[0], p[1], a]; this.h = [[now, ...this.s]]; this.last = now; return; }
    const at = T + this.D; let i = this.h.length - 1; while (i > 0 && this.h[i][0] > at) i--; const A = this.h[i], Z = this.h[i + 1]; if (!A || A[0] > at + 40) return;
    const k = Z ? Math.max(0, Math.min(1, (at - A[0]) / (Z[0] - A[0] || 1))) : 0, x = A[1] + (Z ? (Z[1] - A[1]) * k : 0), y = A[2] + (Z ? (Z[2] - A[2]) * k : 0), b = A[3] + (Z ? (Z[3] - A[3]) * k : 0);
    const ex = p[0] - x, ey = p[1] - y, ea = wrap(a - b), q = Math.hypot(ex, ey) > 110 ? 1 : 0.16; for (const s of [this.s, ...this.h]) { const o = s === this.s ? 0 : 1; s[o] += ex * q; s[o + 1] += ey * q; s[o + 2] += ea * q; }
  }
  step(m, now) {
    if (!this.s) return null; const dt = Math.min(0.1, Math.max(0, (now - this.last) / 1000)); this.last = now; const s = this.s;
    s[2] += m * this.turn(this.v) * dt; s[0] += Math.cos(s[2]) * this.v * dt; s[1] += Math.sin(s[2]) * this.v * dt;
    this.h.push([now, ...s]); while (this.h.length > 2 && this.h[0][0] < now - 900) this.h.shift(); return s;
  }
  since(T) { const at = T + this.D; return this.h.filter((r) => r[0] > at); } // vägen vi kört som servern ännu inte visat
}
