// Mäter styrningen i Kurvkampen och Racet med fördröjd ledning: hur snabbt svängen syns, och hur nära servern mobilen gissar.
import { GAMES } from '../server/games/index.js'; import { Predict, TURN } from '../public/js/predict.js';
let bad = 0;
for (const [id, turn] of Object.entries(TURN)) for (const lag of [15, 60, 120]) {
  const err = [], jump = []; for (let rep = 0; rep < 6; rep++) {
    const g = new GAMES[id](Array.from({ length: 4 }, (_, i) => ({ name: 'B', bot: i > 0, skill: 0.5, rtt: () => 60 }))), P = new Predict(turn), up = [], down = [], truth = []; g.init(); let m = 0, q = 0, T = 0, acc = 0, prev = null;
    for (let now = 0; now < 25000 && !g.over; now += 1000 / 60) {
      if (Math.random() < 0.05) { m = [-1, 0, 1][Math.floor(Math.random() * 3)]; q++; P.sent.set(q, now); up.push([now + lag * (0.8 + Math.random() * 0.5), m, q]); }
      while (up[0]?.[0] <= now) { const [, a, b] = up.shift(); g.move(0, a); g.seats[0].q = b; }
      for (acc += 1000 / 60; acc >= 1000 / 30; acc -= 1000 / 30) { g.step(1 / 30); T += 1000 / 30; const p = g.snap().p[0]; truth.push([T, p]); down.push([now + lag * (0.8 + Math.random() * 0.5), p, T]); }
      while (down[0]?.[0] <= now) { const [, p, t] = down.shift(); P.server(p, t, now); }
      const s = P.step(m, now); if (!s) { prev = null; continue; } if (prev && P.v) jump.push(Math.hypot(s[0] - prev[0], s[1] - prev[1]) - P.v / 60); prev = [...s];
    }
    // Jämför varje gissning som finns kvar med vad servern sedan räknade fram för samma tidpunkt
    for (const r of P.h) { const t = truth.find((x) => x[0] >= r[0] - P.D); if (t && t[1][3] !== 1) err.push(Math.hypot(r[1] - t[1][0], r[2] - t[1][1])); }
  }
  const at = (a, k) => [...a].sort((x, y) => x - y)[Math.floor(a.length * k)] ?? 0, e = at(err, 0.5), j = at(jump.map(Math.abs), 0.99), ok = j < 12; if (!ok) bad++;
  console.log(`${id.padEnd(6)} ledning ${String(lag).padStart(3)} ms: svängen syns direkt (förut cirka ${Math.round(lag * 2 + 16 + 80)} ms) · avvikelse från servern ${e.toFixed(1)} · ryck per bild högst ${j.toFixed(1)} enheter${ok ? '' : '  FEL'}`);
}
process.exit(bad ? 1 : 0);
