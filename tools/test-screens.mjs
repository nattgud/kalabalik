// Öppnar spelet i Chrome i många skärmstorlekar och letar efter sådant som hamnar utanför, krockar eller blir för litet.
// Kräver Chrome och att servern körs.   node tools/test-screens.mjs [egen|tv|slut]   Bilder hamnar i dist/screens.
import { spawn, execFile } from 'child_process';
import fs from 'fs'; import os from 'os'; import path from 'path'; import { fileURLToPath } from 'url';
const ME = fileURLToPath(import.meta.url), MODE = process.argv[2], URL0 = process.env.URL || 'http://localhost:3100/', OUT = path.join(path.dirname(ME), '../dist/screens');
if (!MODE) { const all = await Promise.all(['egen', 'tv', 'slut'].map((m) => new Promise((r) => execFile(process.execPath, [ME, m], { maxBuffer: 1e7 }, (e, o, x) => { console.log(o + x); r(!e); })))); process.exit(all.every(Boolean) ? 0 : 1); }
const PHONE = [[320, 568], [344, 882], [360, 640], [375, 667], [390, 844], [430, 932], [568, 320], [667, 375], [740, 360], [932, 430], [768, 1024], [1024, 768], [1280, 800]].filter((x) => !process.env.SIZES || process.env.SIZES.split(',').includes(x.join('x'))), SHOW = (process.env.SHOW || '320x568,568x320,768x1024,960x540,1920x1080').split(',');
const TVS = [[960, 540], [1280, 720], [1920, 1080], [3840, 2160], [2560, 1080]];
fs.mkdirSync(OUT, { recursive: true }); const PORT = 20000 + (process.pid % 20000) /* egen port, så att flera körningar kan gå samtidigt */, HAS_TV = MODE !== 'egen', wait = (ms) => new Promise((r) => setTimeout(r, ms));
const exe = [process.env.CHROME, 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', '/usr/bin/google-chrome'].find((p) => p && fs.existsSync(p));
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'kalabalik-screens-')), ch = spawn(exe, ['--headless=new', `--remote-debugging-port=${PORT}`, '--user-data-dir=' + dir, '--mute-audio', '--no-first-run', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows', 'about:blank'], { stdio: 'ignore' });
for (let i = 0; i < 50; i++) { await wait(200); if (await fetch(`http://127.0.0.1:${PORT}/json`).catch(() => null)) break; }
async function page(url, touch) {
  const t = await fetch(`http://127.0.0.1:${PORT}/json/new?about:blank`, { method: 'PUT' }).then((r) => r.json()), ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise((r) => (ws.onopen = r)); let id = 0; const cb = new Map(), errs = [];
  ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id) cb.get(d.id)?.(d); else if (d.method === 'Runtime.exceptionThrown') errs.push(d.params.exceptionDetails.exception?.description || d.params.exceptionDetails.text); };
  const cdp = (method, params = {}) => new Promise((r) => { cb.set(++id, r); ws.send(JSON.stringify({ id, method, params })); }); await cdp('Runtime.enable'); if (touch) await cdp('Emulation.setTouchEmulationEnabled', { enabled: true });
  const p = { cdp, errs, size: (w, h) => cdp('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: !!touch }),
    run: async (f, ...a) => { const r = await cdp('Runtime.evaluate', { expression: typeof f === 'string' ? f : `(${f})(...${JSON.stringify(a)})`, awaitPromise: true, returnByValue: true, userGesture: true }); if (r.result.exceptionDetails) throw new Error(r.result.exceptionDetails.exception.description); return r.result.result.value; },
    shot: async (n) => { const r = await cdp('Page.captureScreenshot', { format: 'jpeg', quality: 70 }); fs.writeFileSync(path.join(OUT, n + '.jpg'), Buffer.from(r.result.data, 'base64')); } };
  await p.size(390, 844); await cdp('Page.navigate', { url }); for (let i = 0; i < 40; i++) { await wait(250); if (await p.run('[...document.querySelectorAll(".screen")].some((e) => !e.hidden)')) break; } await wait(700); return p;
}
const check = () => {
  const W = innerWidth, H = innerHeight, bad = [], tv = document.body.classList.contains('tv'), name = (e) => (e.id ? '#' + e.id : e.className ? '.' + String(e.className).trim().split(' ').join('.') : e.tagName) + ' "' + (e.innerText || e.alt || '').slice(0, 16).replace(/\n/g, ' ') + '"';
  if (document.documentElement.scrollWidth > W + 1) bad.push(`sidan är ${document.documentElement.scrollWidth} bred`);
  const vis = (e) => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && +s.opacity > 0.05; };
  const scr = [...document.querySelectorAll('.screen')].find((e) => !e.hidden); if (!scr) return ['ingen skärm syns'];
  const scrolls = (e) => { for (let p = e.parentElement; p; p = p.parentElement) { const o = getComputedStyle(p).overflowY; if ((o === 'auto' || o === 'scroll') && p.scrollHeight > p.clientHeight + 1) return p; } return null; };
  const els = [...scr.querySelectorAll('button, input, h1, h2, p, b, small, img, label, output, canvas, .joy, span'), ...document.querySelectorAll('#menubtn, #vandbtn')].filter(vis);
  for (const e of els) {
    if (e.closest('[aria-hidden=true]') || e.closest('.logo') && e.tagName === 'SPAN') continue; const r = e.getBoundingClientRect();
    if (r.left < -2 || r.right > W + 2) bad.push(`${name(e)} utanför i sidled (${Math.round(r.left)}–${Math.round(r.right)} av ${W})`);
    if ((r.top < -2 || r.bottom > H + 2) && (tv || !scrolls(e))) bad.push(`${name(e)} utanför i höjdled (${Math.round(r.top)}–${Math.round(r.bottom)} av ${H})`);
    if (!tv && e.tagName === 'BUTTON' && !e.disabled && (r.width < 30 || r.height < 30)) bad.push(`${name(e)} för liten att trycka på (${Math.round(r.width)}×${Math.round(r.height)})`);
    const own = [...e.childNodes].some((n) => n.nodeType === 3 && n.data.trim()); if (own) { const f = parseFloat(getComputedStyle(e).fontSize), min = tv ? H * 0.026 : 11; if (f < min) bad.push(`${name(e)} har för liten text (${f.toFixed(0)} px)`); if (e.scrollWidth > e.clientWidth + 3 && e.clientWidth && getComputedStyle(e).overflow === 'visible' && getComputedStyle(e).display !== 'inline') bad.push(`${name(e)} spricker ur sin ruta`); }
  }
  const btn = els.filter((e) => e.matches('button, .q, .hint, .joy, output, #h-time, #r-me, h1') && !e.closest('[aria-hidden=true]')); // krockar mellan knappar och rubriker
  for (let i = 0; i < btn.length; i++) for (let j = i + 1; j < btn.length; j++) { const a = btn[i], b = btn[j]; if (a.contains(b) || b.contains(a)) continue; if (scrolls(a) || scrolls(b)) continue; const rg = (e) => { if (e.matches('.q, .hint, h1')) { const g = document.createRange(); g.selectNodeContents(e); return g.getBoundingClientRect(); } return e.getBoundingClientRect(); }, p = rg(a), q = rg(b), x = Math.min(p.right, q.right) - Math.max(p.left, q.left), y = Math.min(p.bottom, q.bottom) - Math.max(p.top, q.top); if (x > 4 && y > 4) bad.push(`${name(a)} krockar med ${name(b)}`); }
  return [...new Set(bad)].slice(0, 8);
};
let fails = 0, n = 0; const seen = new Map();
async function sweep(p, label, sizes) { for (const [w, h] of sizes) { await p.size(w, h); await wait(130); n++; const b = await p.run(check); for (const x of b) { fails++; const k = `${label}: ${x.replace(/\([^)]*\)/, '').trim()}`; if (!seen.has(k)) seen.set(k, []); seen.get(k).push(`${w}×${h}${x.match(/\([^)]*\)/)?.[0] || ''}`); } if (SHOW.includes(`${w}x${h}`)) await p.shot(`${MODE}-${label.replace(/\W+/g, '_')}-${w}x${h}`); } }
const click = (s) => `document.querySelector(${JSON.stringify(s)}).click()`;
let tv, code, host;
if (HAS_TV) { tv = await page(URL0 + '?tv'); await tv.size(1280, 720); for (let i = 0; i < 40 && !code; i++) { code = await tv.run('new URLSearchParams(location.search).get("tv")'); if (!code) await wait(250); } if (!code) { console.log('TV:n fick aldrig någon rumskod'); process.exit(1); } }
host = await page(URL0 + '?slot=' + MODE, true); if (MODE === 'egen') await sweep(host, 'startsidan', PHONE);
await host.run(`document.querySelector('#m-name').value='Maximiliana Ek'; ${code ? `document.querySelector('#m-code').value='${code}'; ` + click('#m-join button') : click('#m-create')}`); await wait(900);
for (let i = 0; i < (HAS_TV ? 31 : 11); i++) { await host.run(click('[data-bot="1"]')); await wait(25); } await wait(500); if (await host.run('document.querySelector("#s-lobby").hidden')) { console.log('Kom inte in i lobbyn:', await host.run('document.body.innerText.slice(0, 300)'), host.errs); process.exit(1); } if (tv && !(await tv.run('document.querySelectorAll("#t-players > *").length'))) { console.log('TV:n ser inga spelare'); process.exit(1); } if (MODE !== 'slut') { await sweep(host, 'lobbyn', PHONE); if (tv) await sweep(tv, 'TV lobbyn', TVS); }
const games = MODE === 'slut' ? [] : (process.env.GAMES || (MODE === 'tv' ? 'retromania,sumo,quiz,siffror,udda,hurmanga,kurva,flaxa,sant,femfel,fotboll,race,kulan,servitoren,frys,vastern,lindansaren,dirigenten,hebi,bowling,fargjakt,vampyr,saft,rormokaren,tjuven,roboten,kodlaset' : 'retromania,sumo,quiz,siffror,udda,hurmanga,kurva,flaxa,minne,femfel,kulan,servitoren,frys,vastern,lindansaren,dirigenten,hebi,bowling,rormokaren,tjuven,roboten,kodlaset')).split(',');
for (const g of games) {
  await host.run(click(`[data-id=${g}] .one`)); await wait(700); if (g === 'sumo' || g === 'quiz') { await sweep(host, 'intro ' + g, PHONE); if (tv) await sweep(tv, 'TV intro ' + g, TVS); }
  await host.run(click('#i-ready')); for (let i = 0; i < 40 && (await host.run('document.querySelector("#s-play").hidden || !document.querySelector("#pad").children.length || document.querySelector("#pad").dataset.type === "msg"')); i++) await wait(250);
  await wait(+process.env.WAIT || 0); await sweep(host, 'spel ' + g, PHONE); if (tv && ['retromania', 'quiz', 'sumo', 'kulan', 'servitoren', 'frys', 'vastern', 'lindansaren', 'dirigenten', 'hebi', 'bowling', 'fargjakt', 'vampyr', 'saft', 'rormokaren', 'tjuven', 'roboten', 'kodlaset'].includes(g)) { await wait(1500); await sweep(tv, 'TV spel ' + g, TVS); }
  await host.run(click('#sh-stop')); await wait(500); await host.run(click('#f-lobby')); await wait(400);
}
// En hel match på ett kort spel, så att resultat och slutskärm kontrolleras med alla spelare
if (MODE === 'slut') { await host.run(click('[data-id=snabbdrag] .one')); await wait(700); await host.run(click('#i-ready')); }
if (MODE === 'slut') for (const [id, label] of [['result', 'resultatet'], ['final', 'slutet']]) {
  const gone = `document.querySelector('#s-${id}').hidden`; for (let i = 0; i < 260 && (await host.run(gone)); i++) await wait(250);
  if (await host.run(gone)) { fails++; seen.set(`${label} kom aldrig`, ['']); break; } await wait(id === 'final' ? 2500 : 300); await sweep(host, label, PHONE); if (tv) await sweep(tv, 'TV ' + label, TVS);
}
for (const p of [host, tv]) for (const e of new Set(p?.errs || [])) { fails++; seen.set('JavaScript-fel: ' + e.split('\n')[0], ['']); }
for (const [k, v] of seen) console.log(`${k}\n    ${v.length > 4 ? v.slice(0, 4).join(', ') + ` … (${v.length} storlekar)` : v.join(', ')}`);
console.log(`${MODE}: ${n} skärmar kontrollerade, ${fails} fel.`); ch.kill(); await wait(500); try { fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch {} process.exit(fails ? 1 : 0);
