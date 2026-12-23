// Mäter hur tungt varje spel är att rita: 32 spelare, 1280×720, utan grafikkort och med strypt processor.
// Kräver Chrome och att servern körs.   node tools/perf.mjs [strypning] [spel,spel]
import { spawn } from 'child_process';
import fs from 'fs'; import os from 'os'; import path from 'path';
const RATE = Number(process.argv[2]) || 6, ONLY = process.argv[3]?.split(','), URL0 = process.env.URL || 'http://localhost:3100/';
const exe = [process.env.CHROME, 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', '/usr/bin/google-chrome'].find((p) => p && fs.existsSync(p));
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'kalabalik-perf-')), ch = spawn(exe, ['--headless=new', '--disable-gpu', '--remote-debugging-port=9377', '--user-data-dir=' + dir, '--window-size=1280,720', '--mute-audio', '--no-first-run', 'about:blank'], { stdio: 'ignore' });
const wait = (ms) => new Promise((r) => setTimeout(r, ms)); let tab; for (let i = 0; i < 50 && !tab; i++) { await wait(200); tab = await fetch('http://127.0.0.1:9377/json').then((r) => r.json()).then((l) => l.find((t) => t.type === 'page')).catch(() => null); }
const ws = new WebSocket(tab.webSocketDebuggerUrl); await new Promise((r) => (ws.onopen = r)); let id = 0; const cb = new Map(); ws.onmessage = (m) => { const d = JSON.parse(m.data); cb.get(d.id)?.(d); };
const cdp = (method, params = {}) => new Promise((r) => { cb.set(++id, r); ws.send(JSON.stringify({ id, method, params })); });
const run = async (f, ...a) => { const r = await cdp('Runtime.evaluate', { expression: `(${f})(...${JSON.stringify(a)})`, awaitPromise: true, returnByValue: true }); if (r.result.exceptionDetails) throw new Error(r.result.exceptionDetails.exception.description); return r.result.result.value; };
await cdp('Page.navigate', { url: URL0 + 'manifest.webmanifest' }); await wait(600);
const games = await run(async (lite) => { document.documentElement.innerHTML = '<body style="margin:0"><canvas id=c style="width:1280px;height:720px"></canvas>'; const v = await fetch('version.json').then((r) => r.json()).then((d) => '?v=' + d.version).catch(() => ''); window.M = await import('./js/stage.js' + v); window.A = await import('./js/art.js' + v); A.perf.lite = lite; window.D = (await import('./js/games/index.js' + v)).DRAW; window.v = v; return Object.keys(D).filter((g) => g !== 'duell'); }, !process.env.FULL);
await cdp('Emulation.setCPUThrottlingRate', { rate: RATE });
console.log(`${RATE} gånger långsammare processor, 32 spelare. Millisekunder per bild (33 ms = 30 bilder/s).`); let worst = 0;
for (const g of games.filter((x) => !ONLY || ONLY.includes(x))) {
  const r = await run(async (g) => {
    const G = (await import(`./sim/${g}.js${v}`)).default, seats = Array.from({ length: 32 }, (_, i) => ({ id: -1 - i, name: 'Spelare' + i, c: i % 16, h: (i * 5) % 16, bot: true, skill: 0.6, rtt: () => 0 }));
    const s = new G(seats), st = new M.Stage(document.querySelector('#c'), { quiet: true }); let T = 0; const J = (x) => JSON.parse(JSON.stringify(x)), snap = () => J({ ...s.snap(), T: Math.round(T * 1000), l: s.left }), step = (push) => { if (s.over) return; s.step(1 / 30); T += 1 / 30; s.padOut.clear(); const e = J(s.events.splice(0)); if (push) { st.events(e); st.push(snap()); } };
    for (let i = 0; i < 90; i++) step(false); st.open({ id: g, seats, init: s.init(), wh: [s.W, s.H], snap: snap() }); const a = []; let last = performance.now(), acc = 0;
    for (let k = 0; k < 60; k++) { await new Promise(requestAnimationFrame); const n = performance.now(), dt = Math.max(0.001, (n - last) / 1000); last = n; acc = Math.min(0.2, acc + dt); while (acc > 1 / 30) { acc -= 1 / 30; step(true); } const t = performance.now(); st.frame(Math.min(dt, 0.033)); const m = performance.now(); st.c.getImageData(0, 0, 1, 1); a.push([m - t, performance.now() - t]); }
    const w = a.slice(30), all = w.map((x) => x[1]).sort((x, y) => x - y); st.close(); return { js: w.reduce((p, x) => p + x[0], 0) / w.length, all: all.reduce((p, x) => p + x, 0) / all.length, p95: all[Math.floor(all.length * 0.95)], warm: a.slice(0, 30).reduce((p, x) => p + x[1], 0) / 30 };
  }, g); worst = Math.max(worst, r.all);
  console.log(`${g.padEnd(11)} kod ${r.js.toFixed(1).padStart(5)}   totalt ${r.all.toFixed(1).padStart(5)}   värsta ${r.p95.toFixed(1).padStart(5)}   första sekunden ${r.warm.toFixed(1).padStart(5)}`);
}
console.log(`Tyngst: ${worst.toFixed(1)} ms`); ws.close(); ch.kill(); await wait(500); fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
process.exit(0);
