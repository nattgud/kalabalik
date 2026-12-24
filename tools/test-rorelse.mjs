// Låtsastelefoner med olika sensorer (Android, iPhone, långsam, brusig, utan gyro) spelar mot public/js/rorelse.js.
// Samma rörelse ska ge samma resultat på alla.   node tools/test-rorelse.mjs
let T = 0, ANG = 0; const L = {}; const real = globalThis.performance;
Object.defineProperty(globalThis, 'performance', { value: { now: () => T }, configurable: true });
Object.defineProperty(globalThis, 'navigator', { value: { maxTouchPoints: 5, userAgent: '' }, configurable: true, writable: true });
globalThis.window = { DeviceOrientationEvent: function () {}, DeviceMotionEvent: function () {}, screen: { orientation: { get angle() { return ANG; } } } };
globalThis.location = { search: '' }; globalThis.localStorage = { getItem: () => null, setItem() {} }; globalThis.addEventListener = (k, f) => (L[k] = f); globalThis.removeEventListener = () => {};
let fails = 0; const ok = (v, s) => { console.log(`${v ? 'ok ' : 'FEL'} ${s}`); if (!v) fails++; };
const PHONES = [['Android 60 Hz', {}], ['iPhone', { ios: 1 }], ['långsam 20 Hz', { hz: 20 }], ['brusig', { noise: 0.12 }], ['utan gyro', { nogyro: 1 }], ['bara tyngdkraft', { nogyro: 1, noori: 1 }]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], R = () => (Math.random() + Math.random() + Math.random() - 1.5) / 0.87;
// up(t) = vad som är uppåt sett från mobilen, acc(t) = mobilens egen acceleration i m/s²
async function phone(o) {
  Object.defineProperty(globalThis.navigator, 'userAgent', { value: o.ios ? 'iPhone' : 'Android', configurable: true, writable: true }); T = 1000; ANG = 0;
  const m = await import('../public/js/rorelse.js?' + Math.random()), hz = o.hz || 60, dt = 1000 / hz, nz = o.noise ?? 0.03; m.sens.start(); let old = null;
  const tick = (up, acc = [0, 0, 0]) => {
    T += dt; const l = Math.hypot(...up), u = up.map((x) => x / l), w = old ? Math.hypot(...cross(old, u)) / (dt / 1000) * 57.3 : 0; old = u;
    if (!o.noori) L.deviceorientation({ beta: Math.asin(Math.max(-1, Math.min(1, u[1]))) * 57.2958, gamma: Math.atan2(-u[0], u[2]) * 57.2958 });
    const s = o.ios ? -1 : 1, a = acc.map((x) => x + R() * nz), g = u.map((x, i) => s * (x * 9.81 + a[i])); L.devicemotion({ accelerationIncludingGravity: { x: g[0], y: g[1], z: g[2] }, acceleration: o.nogyro ? null : { x: s * a[0], y: s * a[1], z: s * a[2] }, rotationRate: o.nogyro ? null : { alpha: w + R() * nz * 5, beta: 0, gamma: 0 } });
  };
  return { ...m, tick, dt, run: (ms, f, each) => { const t0 = T; while (T - t0 < ms) { const r = f((T - t0) / 1000); tick(r[0], r[1]); each?.(T); } } };
}
const flat = (x, y, b = 40) => { const r = 1 / 57.2958, B = (b + y) * r, X = x * r; return [-Math.sin(X), Math.cos(X) * Math.sin(B), Math.cos(X) * Math.cos(B)]; }; // höger kant ner x grader, närmaste kanten ner y grader, hållen b grader från plant
for (const [name, o] of PHONES) {
  console.log('\n' + name);
  { // lutning: samma utslag på alla, åt rätt håll, i alla tre skärmlägen
    const p = await phone(o), res = [];
    for (const [ang, turn] of [[0, (u) => u], [90, (u) => [u[1], -u[0], u[2]]], [270, (u) => [-u[1], u[0], u[2]]]]) for (const b of [15, 40, 65]) {
      ANG = ang; p.run(1500, () => [turn(flat(0, 0, b))]); const z = p.sens.mean(), get = (x, y) => { p.run(1500, () => [turn(flat(x, y, b))]); return p.sens.stick(z); };
      const r = get(12, 0), l = get(-12, 0), d = get(0, 12), up = get(0, -12), n = get(0, 0), far = get(60, 0); res.push(r[0], -l[0], d[1], -up[1]); if (Math.hypot(...n) > 0.03) ok(false, `står inte still i nolläget (${ang}°, ${b}°): ${n}`); if (Math.abs(Math.hypot(...far) - 1) > 0.02) ok(false, `kapas inte vid fullt utslag: ${far}`); for (const v of [r[1], l[1], d[0], up[0]]) if (Math.abs(v) > 0.12) ok(false, `drar snett (${ang}°, ${b}°): ${v.toFixed(2)}`);
    }
    const lo = Math.min(...res), hi = Math.max(...res); ok(lo > 0.5 && hi < 0.62, `12 graders lutning ger ${lo.toFixed(2)}–${hi.toFixed(2)} av fullt utslag, åt rätt håll`);
  }
  { // hur snabbt lutningen märks
    const p = await phone(o); p.run(800, () => [flat(0, 0)]); const z = p.sens.mean(); let at = 0; const t0 = T; p.run(600, (t) => [flat(t > 0 ? 20 : 0, 0)], () => { if (!at && p.sens.stick(z)[0] > 0.6) at = T - t0; }); ok(at && at < (o.noori ? 220 : 130), `lutningen märks efter ${Math.round(at)} ms`);
  }
  { // Frys: dans märks, stilla hand är stilla, och stoppet får rätt tid
    let fel = 0, miss = 0; const late = [], N = 40;
    for (let k = 0; k < N; k++) {
      const p = await phone(o), log = [], d = new p.Dance((on, e) => log.push([on, T - e])), f = 1.6 + Math.random() * 1.6, A = 4 + Math.random() * 14, still = (t) => [flat(Math.sin(t * 7) * 0.4 + Math.sin(t * 1.7) * 0.8, Math.cos(t * 5) * 0.4), [Math.sin(t * 60) * 0.12, Math.cos(t * 50) * 0.12, 0]]; // darrande hand och andning
      p.run(1500, still, (t) => d.step(t)); if (log.length) fel++; p.run(4000, (t) => [flat(Math.sin(t * f * 6.28) * 18, 0), [Math.sin(t * f * 6.28) * A, Math.cos(t * f * 6.28) * A * 0.5, 0]], (t) => d.step(t)); if (!d.on) miss++;
      const stop = T, n = log.length; p.run(3000, still, (t) => d.step(t)); const r = log.slice(n); if (r.length !== 1 || r[0][0]) fel++; else late.push(r[0][1] - stop);
    }
    late.sort((a, b) => a - b); ok(!fel && !miss, `Frys: ${N} danser, ${miss} missade, ${fel} felaktiga`); ok(late[0] > -60 && late[late.length - 1] < (o.noori || o.nogyro ? 700 : 320), `stoppet räknas ${Math.round(late[0])}–${Math.round(late[late.length - 1])} ms efter att handen stannat (mitten ${Math.round(late[late.length >> 1])})`);
  }
  { // Dirigenten: samma takt ska mätas upp på alla telefoner, hur man än slår
    const err = []; let tomt = 0; const fel = (v, bpm) => Math.min(...[0.5, 1, 2].map((k) => Math.abs(60000 / v * k / bpm - 1) * 100));
    const slag = { mjukt: (w) => [Math.sin(w) * 22, [0, Math.sin(w) * 6, 0]], skarpt: (w) => [Math.sin(w + Math.sin(w) * 0.6) * 30, [Math.max(0, Math.cos(w)) ** 6 * 18, 0, Math.sin(w) * 4]], upprepat: (w) => [Math.sin(w) * 6, [0, 0, Math.sin(w) * 9 + Math.sin(2 * w) * 5]], litet: (w) => [Math.sin(w) * 9, [Math.sin(w) * 2.5, 0, 0]] };
    for (const bpm of [72, 80, 95, 104, 115, 127, 136]) for (const f in slag) for (const v of [1, 1.06]) {
      const p = await phone(o), S = [], per = 60000 / bpm / v; let w = 0, om = 1; p.run(Math.max(5600, 9 * 60000 / bpm), () => { om += R() * 0.004 + (1 - om) * 0.05; w += 6.2832 * p.dt / per * om; const [g, q] = slag[f](w); return [flat(g, Math.cos(w) * 5), q]; }, (t) => S.push([t, p.sens.vec]));
      const T2 = p.takt(S); if (!T2) { tomt++; continue; } err.push(Math.abs(fel(T2, bpm * v))); }
    err.sort((a, b) => a - b); ok(!tomt && err[err.length >> 1] < 0.6 && err[err.length - 1] < 2.2, `Dirigenten: ${err.length + tomt} mätningar, ${tomt} tomma, mätfel i mitten ${err[err.length >> 1].toFixed(2)} %, som mest ${err[err.length - 1].toFixed(2)} %`);
    const p = await phone(o), S = []; p.run(6000, (t) => [flat(Math.sin(t * 7) * 0.4, Math.cos(t * 5) * 0.4), [Math.sin(t * 60) * 0.12, 0, 0]], (t) => S.push([t, p.sens.vec])); ok(p.takt(S) === 0, 'en stilla hand räknas inte som slag');
    const b = (f) => { const t = [1000]; for (let i = 0; i < 11; i++) t.push(t[i] + 600 + R() * 25); return p.tryckTakt(f(t)); }; ok([(t) => t, (t) => t.filter((_, i) => i !== 5), (t) => [...t.slice(0, 4), t[3] + 60, ...t.slice(4)]].every((f) => Math.abs(b(f) - 600) < 20), 'knappen: samma takt även med ett missat slag eller ett dubbeltryck');
  }
  { // Västern: tiden räknas från rycket, lika för snabb och långsam arm
    const res = { snabb: [], seg: [] }; let fel = 0;
    for (let k = 0; k < 30; k++) for (const [n, ms] of [['snabb', 180], ['seg', 450]]) {
      const p = await phone(o), log = [], d = new p.Draw((w, e) => log.push([w, T - (e || 0)])), hang = (t) => [flat(Math.sin(t * 3) * 3, 0, -88), [0, 0, 0]]; p.run(1600 + Math.random() * 900, hang, (t) => d.step(t)); if (log.length !== 1 || log[0][0] !== 'in') fel++;
      const t0 = T; p.run(1000, (t) => { const q = Math.min(1, t * 1000 / ms), e = q * q * (3 - 2 * q); return [flat(0, 0, -88 + 120 * e), [0, 0, 8 * Math.sin(q * 6.28)]]; }, (t) => d.step(t)); const r = log.find((x) => x[0] === 'drag'); if (r) res[n].push(r[1] - t0); else fel++;
    }
    const med = (a) => a.sort((x, y) => x - y)[a.length >> 1]; ok(!fel, `Västern: 60 drag, ${fel} fel`); ok(Math.abs(med(res.snabb) - med(res.seg)) < 90, `rycket räknas efter ${Math.round(med(res.snabb))} ms med snabb arm och ${Math.round(med(res.seg))} ms med långsam`);
    const p = await phone(o), log = [], d = new p.Draw((w) => log.push(w)); p.run(1500, () => [flat(0, 0, -88)], (t) => d.step(t)); p.run(3000, (t) => [flat(0, 0, -88 + Math.min(60, t * 25))], (t) => d.step(t)); ok(!log.includes('drag') && log.includes('ut'), 'att sakta lyfta mobilen för att titta räknas inte som drag');
  }
  { // Alla grepp: stående, liggande, upp och ner, på rygg och på tvären med låst rotation. Höger ska alltid vara höger, och fullt utslag ska gå att nå åt alla håll
    const vrid = (u, a) => { const r = a / 57.2958; return [u[0] * Math.cos(r) - u[1] * Math.sin(r), u[0] * Math.sin(r) + u[1] * Math.cos(r), u[2]]; }, daligt = []; let n = 0;
    for (const [namn, v, bs] of [['som tänkt', 0, [5, 30, 60, 88, 110]], ['snett i handen', 25, [30, 60, 80]], ['på tvären åt vänster', 90, [45, 70, 95]], ['på tvären åt höger', -90, [45, 70, 95]], ['upp och ner', 180, [45, 70, 95]]]) for (const b of bs) {
      const p = await phone(o), g = (x, y) => vrid(flat(x, y, b), v); p.run(1200, () => [g(0, 0)]); const z = p.sens.mean(), get = (x, y) => { p.run(900, () => [g(x, y)]); return p.sens.stick(z); };
      for (const [x, y, k, s] of [[24, 0, 0, 1], [-24, 0, 0, -1], [0, 24, 1, 1], [0, -24, 1, -1]]) { const a = get(x, y); n++; if (a[k] * s < 0.8 || Math.abs(a[1 - k]) > 0.6) daligt.push(`${namn} ${b}°: ${a.map((q) => q.toFixed(2))}`); }
    }
    ok(!daligt.length, `${n} lutningar i 17 grepp går åt rätt håll${daligt.length ? ': ' + daligt.slice(0, 4).join('; ') : ''}`);
    // På rygg i soffan med mobilen ovanför ansiktet: vrids mobilen som vanligt ska det bli samma håll som vanligt
    const p = await phone(o), G = (x) => { const r = x / 57.2958; return [Math.sin(r), 0.2, -Math.cos(r)]; }; p.run(1200, () => [G(0)]); const z = p.sens.mean(); p.run(900, () => [G(24)]); ok(p.sens.stick(z)[0] > 0.8, 'liggande på rygg: höger är höger');
  }
  { // Västern i konstiga grepp: alla ska bli redo, kunna dra, och inte dömas för tjuvstart när de sänker armen
    const hall = { 'pekar neråt': [0, -1, 0.05], 'överkanten uppåt': [0, 1, 0.05], 'på tvären': [1, 0.05, 0.1], 'på tvären åt andra hållet': [-1, 0.05, 0.1], 'platt i handen': [0, 0.2, 1], 'snett': [0.6, -0.6, 0.5], 'skärmen neråt': [0.1, 0.1, -1] }; const daligt = [];
    for (const h in hall) for (let k = 0; k < 4; k++) {
      const p = await phone(o), log = [], d = new p.Draw((w) => log.push([w, T])), A = hall[h], B = Math.abs(A[1]) > 0.5 ? [0, 0.3, 0.95] : [0, 0.95, 0.3], t0 = T; p.run(6500, (t) => [[A[0] + Math.sin(t * 3) * 0.05, A[1], A[2] + Math.cos(t * 2) * 0.05]], (t) => d.step(t)); if (log.length !== 1 || log[0][0] !== 'in') daligt.push(`${h}: blir inte redo (${log.map((x) => x[0])})`);
      p.run(700, (t) => { const q = Math.min(1, t / 0.25); return [A.map((v, i) => v + (B[i] - v) * q + 0.001)]; }, (t) => d.step(t)); if (!log.some((x) => x[0] === 'drag')) daligt.push(`${h}: draget märks inte`); void t0;
    }
    ok(!daligt.length, `Västern: ${Object.keys(hall).length} olika grepp blir redo och kan dra${daligt.length ? ': ' + [...new Set(daligt)].slice(0, 5).join('; ') : ''}`);
    const p = await phone(o), log = [], d = new p.Draw((w) => log.push(w)); p.run(7000, () => [flat(0, 0, 35)], (t) => d.step(t)); p.run(400, (t) => [flat(0, 0, 35 - Math.min(1, t / 0.35) * 123)], (t) => d.step(t)); p.run(1500, () => [flat(0, 0, -88)], (t) => d.step(t)); ok(!log.includes('drag') && log[log.length - 1] === 'in', `den som läser länge och sedan sänker armen tjuvstartar inte (${log})`);
  }
}
void real; console.log(fails ? `\n${fails} fel` : '\nAlla låtsastelefoner klarade testet.'); process.exit(fails ? 1 : 0);
