// Vändknappen i lutningsspelen: bilden ska ligga kvar när mobilen vrider sig själv, se likadan ut i alla fyra lägen, och lutningen ska styra åt rätt håll.
// Kräver Chrome och att servern körs.   URL=http://localhost:3100/ node tools/test-vand.mjs [spel ...]   BILDER=mapp sparar bilder
import { spawn } from 'child_process'; import fs from 'fs'; import os from 'os'; import path from 'path';
const URL0 = process.env.URL || 'http://localhost:3100/', SPEL = process.argv.slice(2).length ? process.argv.slice(2) : ['kulan', 'lindansaren', 'kanoten'], PORT = 20000 + (process.pid % 20000), wait = (ms) => new Promise((r) => setTimeout(r, ms)), UT = process.env.BILDER; let fel = 0; const ok = (v, t) => { console.log(v ? 'ok ' : 'FEL', t); if (!v) fel++; };
const exe = [process.env.CHROME, 'C:/Program Files/Google/Chrome/Application/chrome.exe', '/usr/bin/google-chrome'].find((p) => p && fs.existsSync(p)), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'kalabalik-vand-'));
const ch = spawn(exe, ['--headless=new', `--remote-debugging-port=${PORT}`, '--user-data-dir=' + dir, '--mute-audio', '--no-first-run', '--disable-background-timer-throttling', 'about:blank']);
for (let i = 0; i < 50; i++) { await wait(200); if (await fetch(`http://127.0.0.1:${PORT}/json`).catch(() => null)) break; }
const t = await fetch(`http://127.0.0.1:${PORT}/json/new?about:blank`, { method: 'PUT' }).then((r) => r.json()), ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise((r) => (ws.onopen = r)); let id = 0; const cb = new Map(), errs = [];
ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id) cb.get(d.id)?.(d); else if (d.method === 'Runtime.exceptionThrown') errs.push(d.params.exceptionDetails.exception?.description); };
const cdp = (method, params = {}) => new Promise((r) => { cb.set(++id, r); ws.send(JSON.stringify({ id, method, params })); }), run = async (e) => { const r = await cdp('Runtime.evaluate', { expression: e, awaitPromise: true, returnByValue: true, userGesture: true }); if (r.error || r.result.exceptionDetails) throw new Error(e.slice(0, 90) + ' ' + JSON.stringify(r.error || r.result.exceptionDetails.exception?.description)); return r.result.result.value; };
// Mobilen vrider sin egen bild: vinkel 0 = stående, 90 och 270 = liggande, 180 = upp och ner
const mobil = async (a) => { await cdp('Emulation.setDeviceMetricsOverride', { width: a % 180 ? 740 : 360, height: a % 180 ? 360 : 740, deviceScaleFactor: 1, mobile: true, screenOrientation: { angle: a, type: { 0: 'portraitPrimary', 90: 'landscapePrimary', 180: 'portraitSecondary', 270: 'landscapeSecondary' }[a] } }); await wait(350); };
const klick = (s) => run(`document.querySelector(${JSON.stringify(s)}).click()`), shot = async (n) => { if (UT) { fs.mkdirSync(UT, { recursive: true }); fs.writeFileSync(path.join(UT, n + '.jpg'), Buffer.from((await cdp('Page.captureScreenshot', { format: 'jpeg', quality: 75 })).result.data, 'base64')); } };
try {
  await cdp('Runtime.enable'); await cdp('Page.enable'); await cdp('Emulation.setTouchEmulationEnabled', { enabled: true }); await mobil(0);
  // Låtsassensor: window.upp är riktningen uppåt sett från mobilen
  await cdp('Page.addScriptToEvaluateOnNewDocument', { source: `window.upp = [0, 0.5, 0.866]; window.sensor = true; setInterval(() => { if (!window.sensor) return; const u = window.upp, e = new Event('deviceorientation'); e.beta = Math.asin(u[1]) * 57.29578; e.gamma = Math.atan2(-u[0], u[2]) * 57.29578; dispatchEvent(e); }, 16);` });
  await cdp('Page.navigate', { url: URL0 + '?slot=vand' }); for (let i = 0; i < 40; i++) { await wait(250); if (await run('[...document.querySelectorAll(".screen")].some((e) => !e.hidden)')) break; }
  await run(`document.querySelector('#m-name').value = 'Vand'`); await klick('#m-create'); await wait(900); await klick('[data-bot="1"]'); await wait(300);
  await run(`Promise.all([import('/js/vand.js'), import('/js/rorelse.js')]).then(([a, b]) => { window.V = a.vand; window.S = b.sens; })`);
  const lista = () => run(`[...document.querySelectorAll('#cv, #pad, #pad *:not(svg *):not(.hjalp):not(.hjalp *):not(.knob):not(.kanot):not(.kanot *), #menubtn, #vandbtn, #h-time')].filter((e) => e.offsetWidth && !e.closest('.msg')).map((e) => [e.id || e.className, ...V.horn(e).map(Math.round), e.offsetWidth, e.offsetHeight])`);
  const ute = () => run(`[...document.querySelectorAll('#cv, #pad button, #menubtn, #vandbtn')].filter((e) => { const r = e.getBoundingClientRect(); return r.width && (r.left < -2 || r.top < -2 || r.right > innerWidth + 2 || r.bottom > innerHeight + 2); }).map((e) => e.id || e.className)`);
  const lika = (a, b) => { const d = a.filter((x, i) => !b[i] || x.some((v, k) => (k ? Math.abs(v - b[i][k]) > 2 : v !== b[i][k]))); return a.length === b.length && !d.length ? '' : `${a.length}/${b.length} delar, ` + JSON.stringify(d.slice(0, 2)) + ' ' + JSON.stringify(b.slice(0, 2)); };
  for (const g of SPEL) {
    const bredd = g === 'kulan' || g === 'servitoren', A = bredd ? 90 : 0; await mobil(A); await klick(`[data-id=${g}] .one`); await wait(700); ok(await run(`document.querySelector('#vandbtn').hidden && !V.last`), `${g}: ingen knapp och inget låst före spelet`); await klick('#i-ready');
    for (let i = 0; i < 60 && (await run(`document.querySelector('#s-play').hidden || document.querySelector('#vandbtn').hidden`)); i++) await wait(200); await wait(4600);
    ok(await run(`V.vill === ${A} && V.r === 0 && !document.querySelector('#vandbtn').hidden`), `${g}: bilden låses i läget den ligger i, och knappen syns`); const rak = await lista(); await shot(`${g}-0`);
    // Mobilen gissar fel och vrider bilden: allt ska ligga kvar som det var, sett från spelaren
    for (const a of [0, 90, 180, 270].filter((x) => x !== A)) { await mobil(a); const d = lika(rak, await lista()), u = await ute(); ok(!d && !u.length, `${g}: mobilen vrider sig till ${a}°, bilden ligger kvar${d ? ': ' + d : ''}${u.length ? ' utanför: ' + u : ''}`); await shot(`${g}-mobil${a}`); }
    // Luta mot det som är höger i bilden, med mobilen vriden på varje sätt
    for (const a of [0, 90, 180, 270]) { await mobil(a); const x = await run(`(() => { const z = S.vinkel / 57.29578, till = (x, y, d) => [x * Math.cos(z) + y * Math.sin(z), -x * Math.sin(z) + y * Math.cos(z), d]; const noll = till(0, 0.5, 0.866); S.up = till(-0.2, 0.49, 0.849); return S.stick(noll); })()`); ok(x[0] > 0.3 && Math.abs(x[1]) < 0.15, `${g}: höger kant ner styr åt höger när mobilen vridit sig till ${a}° (${x.map((v) => v.toFixed(2))})`); }
    await mobil(A); for (let k = 1; k <= 4; k++) { await klick('#vandbtn'); await wait(250); const u = await ute(), q = await run('[V.vill, V.r, V.w, V.h, document.querySelector("#cv").offsetWidth]'); ok(q[0] === (A + 90 * k) % 360 && q[1] === (90 * k) % 360 && !u.length, `${g}: tryck ${k} vänder bilden till ${q[0]}°, allt får plats${u.length ? ' FEL: ' + u : ''}`); await shot(`${g}-tryck${k}`); }
    // Vänd ett kvarts varv ska se ut precis som en mobil som ligger så på riktigt
    await klick('#vandbtn'); await wait(250); const v = await lista(); await mobil((A + 90) % 360); ok(await run('V.r === 0'), `${g}: mobilen hinner ifatt`); const d = lika(v, await lista()); ok(!d, `${g}: vänd bild ser ut som en riktig${d ? ': ' + d : ''}`);
    await mobil(A); await klick('#menubtn'); await wait(250); ok(await run(`(() => { const r = document.querySelector('#sheet').getBoundingClientRect(); return r.width > 50 && r.left >= -2 && r.top >= -2 && r.right <= innerWidth + 2 && r.bottom <= innerHeight + 2 && Math.abs(r.left + r.right - innerWidth) < 4; })()`), `${g}: menyn får plats i vänd bild`); await shot(`${g}-meny`);
    await klick('#sh-stop'); await wait(700); ok(await run(`!V.last && V.r === 0 && getComputedStyle(document.body).transform === 'none' && document.querySelector('#vandbtn').hidden`), `${g}: allt är som vanligt efter spelet`); await klick('#f-lobby'); await wait(500);
  }
  { // Rotationslås: mobilen vrider aldrig bilden. Knappen ger rätt läge, och nästa gång blir det rätt direkt. Fingret på spaken följer med
    await mobil(0); await run('window.sensor = false'); for (const varv of [1, 2]) {
      await klick('[data-id=kulan] .one'); await wait(700); await klick('#i-ready'); for (let i = 0; i < 60 && (await run(`document.querySelector('#s-play').hidden || document.querySelector('#vandbtn').hidden`)); i++) await wait(200); await wait(varv === 1 ? 4600 : 800);
      if (varv === 1) { while ((await run('V.vill')) !== 90) { await klick('#vandbtn'); await wait(200); }
        const [x, y, r] = await run(`(() => { const q = document.querySelector('.stickzone').getBoundingClientRect(); return [q.left + q.width / 2, q.top + q.height / 2, V.r]; })()`), p = (type, x, y) => cdp('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] }), a = r / 57.29578;
        await p('touchStart', x, y); await p('touchMove', x + Math.cos(a) * 60, y + Math.sin(a) * 60); await wait(80); const k = await run(`document.querySelector('.knob')?.style.transform`); await p('touchEnd'); ok(/translate\((3\d|4\d)/.test(k) && / -?0(\.\d+)?(e-\d+)?%\)| -?[0-3](\.\d+)?%\)/.test(k), `spaken följer fingret i vänd bild (${k})`); } else ok(await run('V.vill === 90 && V.r === 90'), 'rotationslås: valet från förra gången används direkt');
      await klick('#menubtn'); await wait(150); await klick('#sh-stop'); await wait(600); await klick('#f-lobby'); await wait(500);
    }
  }
  ok(!errs.length, `inga fel i sidan ${errs.slice(0, 2)}`);
} catch (e) { console.log('FEL', e.stack); fel++; }
ws.close(); ch.kill(); await wait(400); try { fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5 }); } catch {} console.log(fel ? `${fel} fel` : 'Vändknappen fungerar.'); process.exit(fel ? 1 : 0);
