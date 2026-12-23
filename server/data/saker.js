// Ledtrådarna i Symbolgolvet och paren i Udda ute. Bilderna ritas i public/js/saker.js och skrivs 'slag.färg.variant'.
const FARG = ['röd', 'blå', 'gul', 'grön', 'rosa', 'lila', 'orange', 'turkos'];
const NARA = { 0: [4, 6], 1: [7, 5], 2: [6], 3: [7], 5: [4, 1] }; // färger som kan förväxlas, och därför aldrig ligger på samma golv
const MALAS = ['blomma', 'tulpan', 'bil', 'buss', 'ballong', 'fjaril', 'paraply', 'fisk']; // finns i alla färger
const DAGG = ['bjorn', 'panda', 'koala', 'mus', 'rav', 'varg', 'kanin', 'hund', 'gris', 'lejon', 'ko', 'elefant', 'katt'];
const FAGEL = ['fagel', 'pingvin', 'kyckling', 'hona', 'uggla'], INSEKT = ['fjaril', 'bi', 'nyckelpiga'], HAV = ['fisk', 'manet', 'krabba'];
const DJUR = [...DAGG, ...FAGEL, ...INSEKT, ...HAV, 'groda', 'skoldpadda', 'snacka'];
const FRUKT = ['apple', 'paron', 'banan', 'citron', 'apelsin', 'druvor'], FIKA = ['muffin', 'munk', 'glass', 'klubba'];
const FORDON = ['bil', 'buss', 'traktor', 'flygplan', 'bat'], VAXT = ['blomma', 'tulpan', 'trad'];
const SAKER = ['hus', 'nyckel', 'klocka', 'boll', 'paraply', 'ballong'], HIMMEL = ['sol', 'mane', 'moln'];
const ALLT = [...DJUR, ...FRUKT, ...FIKA, ...FORDON, ...VAXT, ...SAKER, ...HIMMEL, 'morot'];
// ja: stämmer. kanske: går att diskutera, och är därför aldrig med på golvet. Resten är fel svar.
const ORD = [
  { t: 'ett däggdjur', ja: DAGG, kanske: [] },
  { t: 'en fågel', ja: FAGEL, kanske: [] },
  { t: 'ett djur', ja: DJUR, kanske: [] },
  { t: 'en frukt', ja: FRUKT, kanske: ['morot'] },
  { t: 'ett fordon', ja: FORDON, kanske: ['ballong'] },
  { t: 'en insekt', ja: INSEKT, kanske: ['snacka'] },
  { t: 'ett djur som lever i havet', ja: HAV, kanske: ['pingvin', 'skoldpadda', 'groda', 'snacka', 'fagel'] },
  { t: 'något som växer i jorden', ja: [...VAXT, 'morot'], kanske: FRUKT },
  { t: 'något med hjul', ja: ['bil', 'buss', 'traktor'], kanske: ['flygplan'] },
  { t: 'något till fikat', ja: ['muffin', 'munk'], kanske: ['glass', 'klubba', ...FRUKT] },
  { t: 'ett djur som kan flyga', ja: ['fagel', 'uggla', ...INSEKT], kanske: ['kyckling', 'hona', 'pingvin'] },
  { t: 'något som inte är ett djur', ja: ALLT.filter((x) => !DJUR.includes(x)), kanske: [] },
];
const NAMN = { blomma: ['en', 'blomma'], tulpan: ['en', 'tulpan'], bil: ['en', 'bil'], buss: ['en', 'buss'], ballong: ['en', 'ballong'], fjaril: ['en', 'fjäril'], paraply: ['ett', 'paraply'], fisk: ['en', 'fisk'] };
const ETT = { 'röd': 'rött', 'blå': 'blått', gul: 'gult', 'grön': 'grönt', lila: 'lila' };
const PA = (r, a) => a[Math.floor(r() * a.length)];
const fargad = (r, x, bort = []) => (MALAS.includes(x) || x === 'fagel' ? `${x}.${PA(r, [0, 1, 2, 3, 4, 5, 6, 7].filter((f) => !bort.includes(f)))}` : x === 'apple' ? 'apple.0' : ['traktor', 'hus'].includes(x) ? `${x}.0` : ['flygplan', 'bat', 'klocka'].includes(x) ? `${x}.1` : ['krabba', 'manet', 'munk', 'muffin', 'glass', 'klubba', 'snacka'].includes(x) ? `${x}.4` : x === 'katt' ? 'katt.6' : `${x}`);
// Ett golv: { t: texten, g: bilderna, ok: vilka rutor som stämmer }. good = antal rätta rutor. svår: färg och sak måste stämma båda två.
export function golv(tiles, good, svar, senast = [], r = Math.random) {
  let t, ja, nej;
  if (svar) {
    const sak = PA(r, MALAS), f = PA(r, [0, 1, 2, 3, 5]), [art, ord] = NAMN[sak], bort = [f, ...NARA[f]];
    t = `${art} ${art === 'ett' ? ETT[FARG[f]] : FARG[f]} ${ord}`; ja = () => `${sak}.${f}`;
    // Hälften av de andra har rätt sak i fel färg, resten rätt färg på fel sak eller något helt annat
    const andra = MALAS.filter((x) => x !== sak && !(['blomma', 'tulpan'].includes(x) && ['blomma', 'tulpan'].includes(sak)));
    nej = (k) => (k % 2 ? `${sak}.${PA(r, [0, 1, 2, 3, 4, 5, 6, 7].filter((x) => !bort.includes(x)))}` : k % 4 ? `${PA(r, andra)}.${f}` : fargad(r, PA(r, ALLT.filter((x) => !MALAS.includes(x)))));
  } else {
    const o = PA(r, ORD.filter((x) => !senast.includes(x.t))), fel = ALLT.filter((x) => !o.ja.includes(x) && !o.kanske.includes(x)); t = o.t;
    const pase = (a) => { let p = []; return () => { if (!p.length) p = [...a]; return fargad(r, p.splice(Math.floor(r() * p.length), 1)[0]); }; }; ja = pase(o.ja); nej = pase(fel);
  }
  const plats = [...Array(tiles).keys()]; for (let i = tiles - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [plats[i], plats[j]] = [plats[j], plats[i]]; }
  const g = Array(tiles), ok = Array(tiles).fill(0); plats.forEach((p, k) => { if (k < good) { g[p] = ja(); ok[p] = 1; } else g[p] = nej(k); }); return { t, g, ok };
}
// Udda ute: två bilder som liknar varandra, men inte för mycket
export const PAR = [
  ['bjorn', 'bjorn.0.1'], ['bjorn', 'mus'], ['mus', 'koala'], ['panda', 'panda.0.1'], ['rav', 'varg'], ['groda', 'groda.0.1'], ['nyckelpiga', 'nyckelpiga.0.1'], ['apple.0', 'tomat'], ['klocka.1.0', 'klocka.1.2'], ['bil.2.0', 'bil.2.1'],
  ['fisk.1.1', 'fisk.1.1.1'], ['stjarna.2.0', 'stjarna.2.1'], ['ballong.0.0', 'ballong.0.2'], ['fagel.1.0', 'fagel.1.1'], ['hus.0.0', 'hus.0.2'], ['mane.2.0', 'mane.2.0.1'], ['glass.4.0', 'glass.4.1'], ['krabba.6.0', 'krabba.6.1'], ['ufo.5.0', 'ufo.5.2'], ['blomma.4.0', 'tulpan.4'],
];
export const SLAG = ALLT;
