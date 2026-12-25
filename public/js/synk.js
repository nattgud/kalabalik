// Gemensam klocka: alla skärmar och mobiler vet vad serverns klocka visar, på några tusendelar när. Då kan servern säga i förväg
// "det smäller klockan X", och alla låter, lyser och vibrerar i samma ögonblick, hur segt nätet än är.
// Vi frågar servern om tiden flera gånger och litar på de snabbaste svaren. På dem hinner nätet förstöra minst.
// Den används i alla spel där tiden avgör, och för musiken när varje mobil låter själv.
let prov = [], off = null, sock = null, timer = 0, left = 0;
const fraga = () => {
  if (!sock?.connected || document.hidden) return; const a = performance.now();
  sock.emit('tid', {}, (r) => { const b = performance.now(); if (!Number.isFinite(r?.t) || b - a > 3000) return; prov.push([b, b - a, r.t - (a + b) / 2]); prov = prov.filter((p) => p[0] > b - 40000); const k = [...prov].sort((p, q) => p[1] - q[1]).slice(0, 3); off = k.reduce((s, p) => s + p[2], 0) / k.length; });
};
const puls = () => { clearTimeout(timer); fraga(); timer = setTimeout(puls, left-- > 0 ? 130 : 2500); };
export const synk = {
  tv: 0, // på en TV: så många ms efter syns och hörs det vi skickar ut (synktv.js). Allt som är utsatt i förväg skickas så mycket tidigare
  start(s) { sock = s; const om = () => { prov = []; off = null; left = 10; puls(); }; s.on('connect', om); if (s.connected) om(); document.addEventListener('visibilitychange', () => { if (!document.hidden) om(); }); }, // mobilens klocka kan ha stått still medan skärmen var släckt
  tata() { left = 8; puls(); }, // mät tätare en stund, inför ett spel där det gäller
  get ok() { return off !== null; },
  now: () => (off === null ? null : performance.now() + off), // serverns tid just nu, i ms
  lokal: (t) => (off === null ? null : t - off), // serverns tid uttryckt i vår egen performance.now()
};
