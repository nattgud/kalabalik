// Lobbyns spellista: sju grupper som går att fälla ut, en sökruta och en strömbrytare för varje spel och grupp.
const $ = (s) => document.querySelector(s), esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const NIVA = ['', 'Lätt', 'Medel', 'Svårt'], vanlig = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const kort = (r) => { let u = ''; for (const m of r.match(/[^.!?]+[.!?]+\s*/g) || [r]) { u += m; if (u.length > 27) break; } return u.trim(); }; // så många meningar att det går att förstå spelet
export const GRUPPER = [
  ['jaga', 'Jaga och knuffa', 'Spring fritt och bråka med de andra'],
  ['bana', 'Banor och race', 'Hoppa, sväng och kom först'],
  ['tajming', 'Tajming', 'Tryck i precis rätt ögonblick'],
  ['klurigt', 'Klurigt', 'Frågor, minne och skarpa ögon'],
  ['lag', 'Lagspel', 'Två lag mot varandra'],
  ['rorelse', 'Rörelsespel', 'Luta, skaka och svinga mobilen'],
  ['kamera', 'Kameraspel', 'Sikta, leta och göm med mobilens kamera'],
];
const SORT = { arena: 'jaga', bana: 'bana', fart: 'bana', tajming: 'tajming', klurigt: 'klurigt', quiz: 'klurigt', minne: 'klurigt', lag: 'lag' }, EGEN = { siffror: 'klurigt' };
export const grupp = (g) => (g.kamera ? 'kamera' : g.aktiv ? 'rorelse' : g.team ? 'lag' : EGEN[g.id] || SORT[g.cat] || 'jaga');

/** api: { list(), st(), host(), valj(ids, med), spela(id), bild(id) } */
export function spellista(api) {
  const rot = $('#l-games'), sok = $('#l-sok'), oppna = new Set(); let klar = false;
  const stopp = (g) => api.hinder?.()[g.id] || '', med = (g, st = api.st()) => !stopp(g) && !st.off.includes(g.id) && (st.aktiva || !g.aktiv);
  function bygg() {
    const alla = [...api.list()].sort((a, b) => a.name.localeCompare(b.name, 'sv')); klar = true;
    rot.innerHTML = GRUPPER.map(([id, namn, om]) => {
      const spel = alla.filter((g) => grupp(g) === id); if (!spel.length) return '';
      return `<section class="grp" data-g="${id}"><div class="ghead"><button class="gopen" aria-expanded="false" aria-controls="g-${id}"><i class="pil" aria-hidden="true"></i><span><b>${namn}</b><small>${om}</small></span><em></em></button><button class="sw gsw host" role="switch" aria-label="Alla i ${namn}"><i></i></button></div><div class="gbody" id="g-${id}">${spel.map((g) => `<div class="g" data-id="${g.id}"><button class="tog" role="switch"><img alt=""><span><b>${esc(g.name)}</b><small><strong>${NIVA[g.level]}${g.min > 2 ? `, minst ${g.min}` : ''}</strong> · ${esc(kort(g.rule))}</small><small class="varfor" hidden></small></span><i class="sw" aria-hidden="true"><i></i></i></button><button class="one host" aria-label="Spela bara ${esc(g.name)}">▶</button></div>`).join('')}</div></section>`;
    }).join('');
    bilder();
  }
  async function bilder() { for (const e of rot.querySelectorAll('.g')) { await new Promise((f) => setTimeout(f, 30)); const u = await api.bild(e.dataset.id); if (u) e.querySelector('img').src = u; } }
  function rita() {
    const list = api.list(), st = api.st(); if (!list.length || !st) return; if (!klar) bygg();
    const cat = Object.fromEntries(list.map((g) => [g.id, g])), ord = vanlig(sok.value).split(/\s+/).filter(Boolean), host = api.host(); let summa = 0, funna = 0, stoppade = 0;
    for (const s of rot.children) {
      const rader = [...s.querySelectorAll('.g')]; let n = 0, syns = 0; const fria = rader.filter((e) => !stopp(cat[e.dataset.id])).length;
      for (const e of rader) {
        const g = cat[e.dataset.id], ja = med(g, st), t = e.firstChild; if (ja) n++; e.classList.toggle('off', !ja); t.setAttribute('aria-checked', ja); const st_ = stopp(g), v = e.querySelector('.varfor'); if (st_) stoppade++; e.classList.toggle('last', !!st_); t.disabled = !host || !!st_; e.querySelector('.one').disabled = !!st_; v.hidden = !st_; v.textContent = st_ && `Avstängt: ${st_}`;
        const text = vanlig(`${g.name} ${g.rule}`), hit = ord.every((o) => text.includes(o)); e.hidden = !hit; if (hit) syns++;
      }
      summa += n; funna += syns; const open = ord.length > 0 || oppna.has(s.dataset.g); s.hidden = !syns; s.classList.toggle('open', open); s.classList.toggle('off', !n);
      s.querySelector('.gopen').setAttribute('aria-expanded', open); s.querySelector('.gbody').hidden = !open; s.querySelector('em').textContent = n && n === fria ? `Alla ${n}` : n ? `${n} av ${fria}` : fria ? 'Inga' : 'Avstängda';
      const sw = s.querySelector('.gsw'); sw.setAttribute('aria-checked', n && n === fria ? 'true' : n ? 'mixed' : 'false');
    }
    $('#l-antal').textContent = (summa && summa === list.length - stoppade ? `Alla ${summa} spel är med` : summa ? `${summa} av ${list.length - stoppade} spel är med` : 'Inga spel är valda') + (stoppade ? ` · ${stoppade} går inte att spela just nu` : ''); $('#l-ingen').hidden = funna > 0;
    $('#l-alla').disabled = summa === list.length - stoppade; $('#l-inga').disabled = !summa; $('#l-sokx').hidden = !sok.value;
  }
  rot.onclick = (e) => {
    const s = e.target.closest('.grp'), g = e.target.closest('.g'); if (!s) return;
    if (e.target.closest('.gopen')) { if (sok.value) return; const id = s.dataset.g; if (!oppna.delete(id)) oppna.add(id); return rita(); }
    if (!api.host()) return;
    if (e.target.closest('.gsw')) return api.valj([...s.querySelectorAll('.g')].map((x) => x.dataset.id), e.target.closest('.gsw').getAttribute('aria-checked') !== 'true');
    if (g && e.target.closest('.one')) return api.spela(g.dataset.id);
    if (g && e.target.closest('.tog')) api.valj([g.dataset.id], g.classList.contains('off'));
  };
  sok.oninput = rita; sok.onkeydown = (e) => { if (e.key === 'Enter') sok.blur(); }; $('#l-sokx').onclick = () => { sok.value = ''; rita(); sok.focus(); };
  $('#l-alla').onclick = () => api.valj(api.list().map((g) => g.id), true); $('#l-inga').onclick = () => api.valj(api.list().map((g) => g.id), false);
  return { rita, antal: () => { const st = api.st(); return api.list().filter((g) => med(g, st)).length; } };
}
