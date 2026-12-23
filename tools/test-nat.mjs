// Mäter hur mjukt spelet flyter och hur snabbt den egna figuren svarar på ojämna nät. Jämför med det gamla sättet (fast marginal på 80 ms).
//   node tools/test-nat.mjs
import { GAMES } from '../server/games/index.js'; import { Clock, between } from '../public/js/clock.js'; import { Own } from '../public/js/own.js';
const NET = { 'bra wifi': () => 10 + Math.random() * 8, 'skakigt wifi': () => 18 + Math.random() * 30 + (Math.random() < 0.03 ? 90 : 0), '4G': () => 40 + Math.random() * 50 + (Math.random() < 0.02 ? 150 : 0) };
const at = (a, k) => [...a].sort((x, y) => x - y)[Math.floor(a.length * k)] ?? 0, mix = (p, q, k) => { if (Math.hypot(q[0] - p[0], q[1] - p[1]) > 170) return k > 1 ? q : p; const r = (k > 1 ? q : p).slice(); r[0] = p[0] + (q[0] - p[0]) * k; r[1] = p[1] + (q[1] - p[1]) * k; return r; };
const ID = ['guld', 'farg', 'sumo', 'fotboll', 'snoboll', 'fallgolv', 'flaxa', 'rodljus', 'hinderbana', 'inkognito', 'stromavbrott', 'symbolgolv']; let bad = 0;
// Hur ojämnt något rör sig: skillnaden i steg mellan två bilder
const jerk = (h) => h.slice(2).map((p, i) => Math.hypot(p[0] - 2 * h[i + 1][0] + h[i][0], p[1] - 2 * h[i + 1][1] + h[i][1])).filter((v) => v < 150);
for (const [net, lag] of Object.entries(NET)) for (const id of ID) {
  const old = { o: [], me: [] }, nu = { o: [], me: [] }, resp = [[], []], err = [];
  for (let rep = 0; rep < 4; rep++) {
    const g = new GAMES[id](Array.from({ length: 6 }, (_, i) => ({ name: 'B', bot: i > 0, skill: 0.5, rtt: () => 60 }))), init = g.init(), own = new Own(g.selfRules(), init, 0), ck = new Clock(), up = [], down = [], H = { a: [], b: [], c: [], d: [] }, truth = [], shown = []; let b = [], q = 0, T = 0, acc = 0, off = null, lu = 0, ld = 0, press = false, wait = [null, null], nextIn = 900, dir = 0;
    const send = (e, now) => { lu = Math.max(lu, now + lag()); up.push([lu, e]); };
    for (let now = 0; now < 16000 && !g.over; now += 1000 / 60) {
      if (now > nextIn) {
        nextIn = now + 350 + Math.random() * 500; const e = { q: ++q };
        if (g.pads[0]?.type === 'button') { e.d = press = id === 'rodljus' || id === 'hinderbana' ? !press : true; } else if (Math.random() < 0.2) { e.d = true; e.icon = g.pads[0]?.icon; } else { dir += 1.2 + Math.random() * 3; e.x = Math.cos(dir); e.y = Math.sin(dir); }
        own.input({ ...e }, now); send(e, now); if (e.x !== undefined) for (const k of [0, 1]) if (shown.length) wait[k] = [now, e.x, e.y];
      }
      while (up[0]?.[0] <= now) { const [, e] = up.shift(); g.seats[0].q = e.q; if (e.d === undefined) g.move(0, e.x, e.y); else if (!(g.hold > 0)) g.btn(0, e.d); }
      for (acc += 1000 / 60; acc >= 1000 / 30; acc -= 1000 / 30) { g.step(1 / 30); T += 1000 / 30; const s = JSON.parse(JSON.stringify(g.snap())); s.T = Math.round(T); ld = Math.max(ld, now + lag()); down.push([ld, s, { T: s.T, q: g.seats[0].q || 0, s: g.selfAt(0), h: g.hold > 0 || g.over ? 1 : 0 }]); truth.push([now, s.p[0]]); }
      while (down[0]?.[0] <= now) { const [, s, m] = down.shift(), o = now - s.T; off = off === null || o < off ? o : off + (o - off) * 0.02; ck.push(s.T, now); b.push(s); if (b.length > 16) b.shift(); own.server(m, s.p, now); }
      if (!b.length) continue; const Ta = now - off - 80; let i = b.length - 1; while (i > 0 && b[i].T > Ta) i--; const A = b[i], Z = b[i + 1], oldp = Z && A.T < Ta ? A.p.map((p, j) => mix(p, Z.p[j], (Ta - A.T) / (Z.T - A.T))) : A.p, neu = between(b, ck.time(now), ['p'], mix).p, mine = own.frame(now, neu[0]);
      if (g.hold > 0 || now < 1500) continue; if (neu[1][3] !== 1 && oldp[1][3] !== 1) { H.a.push(oldp[1]); H.b.push(neu[1]); } if (mine) { H.c.push(oldp[0]); H.d.push(mine); shown.push([now, mine]); }
      // Svarstid: när figuren börjat röra sig åt det nya hållet
      for (const [k, h] of [[0, H.c], [1, H.d]]) { const w = wait[k], n = h.length; if (!w || n < 3) continue; const dx = h[n - 1][0] - h[n - 2][0], dy = h[n - 1][1] - h[n - 2][1]; if (dx * w[1] + dy * w[2] > 1.5) { resp[k].push(now - w[0]); wait[k] = null; } else if (now - w[0] > 900) wait[k] = null; }
    }
    old.o.push(...jerk(H.a)); nu.o.push(...jerk(H.b)); old.me.push(...jerk(H.c)); nu.me.push(...jerk(H.d));
    void truth; void err;
  }
  const f = (v) => v.toFixed(1).padStart(5), J = (a) => f(at(a, 0.98)), r = (a) => (a.length ? String(Math.round(at(a, 0.5))).padStart(4) + ' ms' : '      –'), ok = at(nu.o, 0.98) <= at(old.o, 0.98) * 1.25 + 1 && at(nu.me, 0.98) < 16; if (!ok) bad++;
  console.log(`${net.padEnd(13)}${id.padEnd(11)} hack andra ${J(old.o)} → ${J(nu.o)}   hack egen ${J(old.me)} → ${J(nu.me)}   svar ${r(resp[0])} → ${r(resp[1])}${ok ? '' : '   KOLLA'}`);
}
process.exit(bad ? 1 : 0);
