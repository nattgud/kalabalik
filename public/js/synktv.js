// "Synka TV:n": många TV-apparater låter och lyser en stund efter att de fått ljudet och bilden. Mobilen lyssnar efter TV:n och jämför
// med sitt eget ljud. Sedan skickar TV:n iväg allt som är utsatt på den gemensamma klockan så mycket tidigare (synk.tv).
import { synk } from './synk.js';
import { ljudkort, ctxTid, sikta, sfxVid } from './audio.js';
import { svep, matt } from './horsel.js';
const vanta = (ms) => new Promise((r) => setTimeout(r, ms)), EGEN = 900; // mobilens svep kommer mitt emellan TV:ns
function spela(k, t, upp, v) { const a = svep(k.ac.sampleRate, upp), b = k.ac.createBuffer(1, a.length, k.ac.sampleRate), s = k.ac.createBufferSource(), g = k.ac.createGain(); b.getChannelData(0).set(a); s.buffer = b; g.gain.value = v; s.connect(g); g.connect(k.ut); s.start(Math.max(k.ac.currentTime, t)); }
// Varje ljud beställs strax innan, då är klockorna bäst inställda. f(k) får numret.
function rad({ a, n, gap }, fore, f, plus = 0) { let k = 0; const i = setInterval(() => { sikta(60); while (k < n && synk.ok && synk.lokal(a + k * gap + plus) - performance.now() < fore) f(k++); if (k >= n) clearInterval(i); }, 40); return () => clearInterval(i); }

// ---------- TV:n ----------
export function tvSynk(d, blixt) {
  if (d.typ === 'mat') return rad(d, 400, (k) => { const l = ljudkort(); if (l) spela(l, ctxTid(synk.lokal(d.a + k * d.gap)), true, 0.8); });
  return takt(d, blixt);
}
// Provet: TV:n och mobilen tickar och blinkar samtidigt, om inställningen stämmer
export function takt(d, blixt) { const t = new Set(), s = rad(d, 950, (k) => { const ms = synk.lokal(d.a + k * d.gap); sfxVid(['prov'], ms); t.add(setTimeout(blixt, Math.max(0, ms - synk.tv - performance.now() - 8))); }); return () => { s(); t.forEach(clearTimeout); }; }

// ---------- Mobilen ----------
export const harMik = () => !!navigator.mediaDevices?.getUserMedia;
async function spelain(ac, mik) { // → { stopp() } som ger [första provets tid på ljudklockan, prover]
  const bitar = [], kalla = ac.createMediaStreamSource(mik), tyst = ac.createGain(); tyst.gain.value = 0; tyst.connect(ac.destination); let nod;
  try {
    const u = URL.createObjectURL(new Blob(['registerProcessor("mik",class extends AudioWorkletProcessor{constructor(){super();this.b=new Float32Array(2048);this.n=0}process(i){const c=i[0][0];if(c){if(!this.n)this.t=currentTime;this.b.set(c,this.n);this.n+=c.length;if(this.n>=2048){this.port.postMessage([this.t,this.b.slice()]);this.n=0}}return true}})'], { type: 'text/javascript' }));
    await ac.audioWorklet.addModule(u); URL.revokeObjectURL(u); nod = new AudioWorkletNode(ac, 'mik'); nod.port.onmessage = (e) => bitar.push(e.data);
  } catch { nod = ac.createScriptProcessor(4096, 1, 1); nod.onaudioprocess = (e) => bitar.push([e.playbackTime, e.inputBuffer.getChannelData(0).slice()]); } // äldre mobiler
  kalla.connect(nod); nod.connect(tyst);
  return () => { kalla.disconnect(); nod.disconnect(); tyst.disconnect(); if (!bitar.length) return null; const t0 = bitar[0][0], [t1, sista] = bitar[bitar.length - 1], x = new Float32Array(Math.ceil((t1 - t0) * ac.sampleRate) + sista.length + 1); for (const [t, b] of bitar) { const i = Math.round((t - t0) * ac.sampleRate); if (i >= 0 && i + b.length <= x.length) x.set(b, i); } return [t0, x]; };
}
// start() ber servern om en mätning och svarar { a, n, gap }. avbruten() → true om vi ska sluta. Svarar { ms } eller { fel }.
export async function matTv(start, avbruten) {
  const k = ljudkort(); if (!k || !harMik()) return { fel: 'mik' }; let mik; try { mik = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } }); } catch { return { fel: 'nej' }; }
  try {
    if (k.ac.state !== 'running') await Promise.race([k.ac.resume(), vanta(800)]); if (k.ac.state !== 'running' || !synk.ok) return { fel: 'ljud' };
    synk.tata(); const klar = await spelain(k.ac, mik); const d = await start(); if (!d?.ok) { klar(); return { fel: 'start' }; }
    const tv = [], egen = [], av = rad(d, 400, (i) => { const x = ctxTid(synk.lokal(d.a + i * d.gap + EGEN)); egen[i] = x; tv[i] = x - EGEN / 1000; spela(k, x, false, 0.5); }, EGEN);
    const slut = synk.lokal(d.a + d.n * d.gap + 300); while (performance.now() < slut && !avbruten()) await vanta(100); av(); const r = klar(); if (avbruten()) return { fel: 'avbrutet' }; if (!r || egen.length < d.n) return { fel: 'ljud' };
    return matt(r[1], k.ac.sampleRate, tv.map((t) => t - r[0]), egen.map((t) => t - r[0]));
  } finally { mik.getTracks().forEach((t) => t.stop()); }
}
