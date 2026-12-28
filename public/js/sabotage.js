// Sabotage på mobilen och TV:n. Reglerna finns i server/sabotage.js: servern bestämmer allt, här ritas knappen, skölden och effekterna.
// Varje sabotage har en enda bild, som används överallt: på knappen, på marken, springande över planen och ovanför den som drabbas.
import { circle, stamp, label, drawn, perf, INK } from './art.js';
import { buzz } from './buzz.js';
import { sfx } from './audio.js';
import { vand } from './vand.js';

const svg = (d) => `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 64 64" fill="none" stroke="#1d2233" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const vridpil = '<path d="M50 24A21 21 0 1 0 53 38" stroke-width="9"/><path d="M50 24A21 21 0 1 0 53 38" stroke="#ff5a43" stroke-width="4"/><path d="m54 10-2 17-15-6Z" fill="#ff5a43"/>';
// Det som springer eller flyger är vänt åt höger
const BILD = {
  banan: '<path d="M28 20C12 22 3 38 3 55c11 0 20-7 27-20Z" fill="#fff3c4"/><path d="M36 20c16 2 25 18 25 35-11 0-20-7-27-20Z" fill="#fff3c4"/><path d="M28 18C15 18 5 32 3 55c6-12 14-20 25-23Z" fill="#ffd23f"/><path d="M36 18c13 0 23 14 25 37-6-12-14-20-25-23Z" fill="#ffd23f"/><path d="M26 18c-4 14-3 30 6 43 9-13 10-29 6-43Z" fill="#ffd23f"/><path d="M32 30v18" stroke="#d9a400" stroke-width="3"/><path d="m27 20 1-14h8l1 14Z" fill="#8a6a1c"/>',
  smor: '<path d="M5 47c0-9 14-7 26-8s28 0 28 8-12 10-27 10S5 55 5 47Z" fill="#fff0a0"/><path d="M12 28 40 20l13 7v14L25 50l-13-8Z" fill="#ffd94a"/><path d="M12 28l13 7 28-8M25 35v15"/>',
  matta: '<path d="M4 50h12c5 0 5-26 15-26s8 26 15 26h14V38H50c-5 0-6-26-19-26S18 38 12 38H4Z" fill="#e0483a"/><path d="M4 44h9c6 0 7-26 18-26s10 26 17 26h12" stroke="#ffd23f" stroke-width="3"/>',
  lada: '<path d="M7 9h50v48H7Z" fill="#d79a55"/><path d="M7 21h50M7 45h50M17 45l30-24"/>',
  lera: '<path d="M4 38c0-8 8-7 13-12s14-6 21-2 21 3 22 13-10 9-15 13-17 6-24 1S4 47 4 38Z" fill="#8a5a34"/><path d="M18 37c4-4 8-4 12-2M36 44c4 1 8 0 11-3" stroke="#b98654"/>',
  klet: '<path d="M4 38c0-8 8-7 13-12s14-6 21-2 21 3 22 13-10 9-15 13-17 6-24 1S4 47 4 38Z" fill="#6fd13c"/><circle cx="23" cy="36" r="5" fill="#c4f58f" stroke-width="3"/><circle cx="41" cy="40" r="4" fill="#c4f58f" stroke-width="3"/><circle cx="37" cy="30" r="2.5" fill="#c4f58f" stroke="none"/>',
  sno: '<path d="M4 54c0-10 8-12 12-14 0-10 8-10 11-16 5-10 15-6 17 3 1 6 7 6 7 13 5 1 9 6 9 14Z" fill="#fff"/><path d="M19 45c4-3 8-2 11 0M38 34c3-1 5 0 7 2" stroke="#9cc8e8"/>',
  kyckling: '<circle cx="39" cy="13" r="4.5" fill="#ff5a45"/><circle cx="45" cy="12" r="4.5" fill="#ff5a45"/><path d="M6 25c10 5 18 3 24-1 1-10 8-12 14-11 8 2 8 9 7 16-1 15-10 19-22 19S7 45 6 25Z" fill="#fff"/><path d="m51 20 10 4-10 4Z" fill="#ffb627"/><path d="M45 20v1M20 33c5 6 10 6 15 0M24 48v9M35 48v9"/>',
  supporter: '<path d="M27 43 14 55M33 43l11 7-3 9" stroke-width="7"/><path d="m22 22 18 1-4 22H22Z" fill="#3d8bff"/><path d="M39 26 54 18M22 25 9 33" stroke-width="6"/><circle cx="34" cy="11" r="8.5" fill="#ffd2a6"/><path d="M41 21c-7 3-13 3-18-1L6 14l2 7 14 5c7 2 13 2 19-1Z" fill="#ffd23f"/><path d="M37 10v1"/>',
  sal: '<g transform="translate(1 2) scale(.93)"><path d="M4 40 2 27l10 5c10-4 20-3 27-10 3-9 9-12 15-9 8 3 9 10 5 13-5 4-5 20-19 23-14 2-28 1-36-9Z" fill="#8fa3bf"/><path d="M34 47l10 10-15-3Z" fill="#8fa3bf"/><circle cx="62" cy="19" r="2" fill="#1d2233"/><path d="M52 19v1M56 25c-3 2-5 1-7 0"/></g>',
  vag: '<path d="M2 58C2 34 14 8 38 8c14 0 22 9 22 19-5-6-12-7-16-3-7 7 0 24 18 34Z" fill="#35a5ef"/><path d="M12 50c1-16 9-30 24-32M24 52c0-8 2-14 7-19" stroke="#c9ecff"/><path d="M60 27c-5-6-12-7-16-3" stroke="#fff" stroke-width="6"/>',
  ficka: '<path d="M10 8h44v28c0 8-10 14-22 14S10 44 10 36Z" fill="#4c78c8"/><path d="M10 17h44" stroke-width="3"/><path d="m22 38 5-5 5 4 5-5 5 6-5 8-6-2-5 3Z" fill="#1d2233"/><circle cx="33" cy="55" r="7" fill="#ffd23f"/>',
  brod: '<path d="M12 56V32c-9-6-6-22 20-22s29 16 20 22v24Z" fill="#e8a85a"/><path d="M20 49V29c-6-3-4-11 12-11s18 8 12 11v20Z" fill="#fff0cf" stroke-width="3"/>',
  ogon: '<path d="M6 20l12 13L32 14l14 19 12-13-4 34H10Z" fill="#cdd6e4"/><circle cx="32" cy="42" r="5" fill="#ff5a43" stroke-width="3"/><circle cx="18" cy="43" r="3.5" fill="#3d8bff" stroke-width="3"/><circle cx="46" cy="43" r="3.5" fill="#3d8bff" stroke-width="3"/>',
  hink: '<path d="M30 10 58 26 46 50 22 34Z" fill="#ff7a5c"/><path d="M22 34C10 32 4 42 6 58c8-2 26 2 34-12Z" fill="#55b8ff"/><path d="M38 14c10-10 24 0 18 12" stroke-width="3"/>',
  sprick: '<path d="M7 7h50v50H7Z" fill="#ffc98a"/><path d="M34 7 26 24l12 8-10 10 6 15M26 24 7 30M38 32l19-6M28 42 10 52" stroke-width="4.5"/>',
  lampa: '<path d="M4 24h22l12-10h8v38h-8L26 42H4Z" fill="#9aa3b8"/><path d="M46 14h6v38h-6Z" fill="#5b6076"/><path d="m10 8 44 50" stroke="#ff3b2f" stroke-width="8"/>',
  ljus: '<path d="M24 26h16l14 32H10Z" fill="#ffe27a"/><path d="M20 8h24l-4 18H24Z" fill="#9aa3b8"/>',
  sko: '<path d="M6 22c6 5 14 4 18-4l14 14c6 4 20 2 20 14v4H6Z" fill="#ff5a43"/><path d="M6 50h52v6H6Z" fill="#fff"/><path d="m27 29 7-7M33 34l7-7" stroke="#fff"/><path d="M34 22c-2-12 12-14 12-6M40 27c12-10 20-2 14 4" stroke-width="3.5"/>',
  matt: '<path d="M6 50h10c8 0 6-18 16-18s8 18 16 18 9-8 9-16-4-14-9-20" stroke-width="15"/><ellipse cx="32" cy="36" rx="16" ry="15" fill="#6cc24a"/><path d="M6 50h10c8 0 6-18 16-18s8 18 16 18 9-8 9-16-4-14-9-20" stroke="#6cc24a" stroke-width="8"/><ellipse cx="32" cy="37" rx="9" ry="8" fill="#c9f0a8" stroke="none"/><path d="M57 22C61 10 50 4 43 8s-8 12 0 15 12 3 14-1Z" fill="#6cc24a"/><path d="M47 13v1M39 19l-7 3" stroke-width="4.5"/>',
  apa: '<circle cx="11" cy="32" r="8" fill="#e8b27a"/><circle cx="53" cy="32" r="8" fill="#e8b27a"/><circle cx="32" cy="30" r="22" fill="#8a5230"/><path d="M18 30c0-9 11-10 14-4 3-6 14-5 14 4 0 4-2 5-2 8 0 8-5 12-12 12s-12-4-12-12c0-3-2-4-2-8Z" fill="#ffd2a6" stroke-width="3"/><path d="M26 30v1M38 30v1M25 41c4 4 10 4 14 0"/>',
  fagel: '<path d="M4 30c8 3 14 0 18-4 4-10 22-12 28 0 3 14-8 24-20 24S8 44 4 30Z" fill="#3d8bff"/><path d="m49 24 12 4-12 5Z" fill="#ffb627"/><path d="M18 34c6-14 16-6 20-2-4 10-14 10-20 2Z" fill="#9cc6ff"/><path d="M43 24v1"/>',
  tjock: '<path d="M8 50c10-32 22 4 30-14 4-10 6-18 18-22" stroke-width="21"/><path d="M8 50c10-32 22 4 30-14 4-10 6-18 18-22" stroke="#ff5a43" stroke-width="13"/>',
  stot: '<path d="m32 3 6 15 15-7-6 15 15 6-15 6 6 15-15-6-6 15-6-15-15 6 6-15L2 32l15-6-6-15 15 7Z" fill="#ffd23f"/><path d="m32 20 4 8 8 4-8 4-4 8-4-8-8-4 8-4Z" fill="#ff5a43" stroke-width="3"/>',
  geting: '<ellipse cx="26" cy="17" rx="8" ry="13" fill="#e4f5ff" transform="rotate(-24 26 17)"/><ellipse cx="38" cy="17" rx="8" ry="13" fill="#e4f5ff" transform="rotate(20 38 17)"/><path d="m2 39 9-5v10Z" fill="#1d2233"/><ellipse cx="33" cy="39" rx="24" ry="14" fill="#ffd23f"/><path d="M22 28v22M32 26v26" stroke-width="6"/><path d="m44 33 7 3M49 40v1"/>',
  vitlok: '<path d="M30 6c0 12-1 14-9 19C10 31 5 38 8 47c4 11 14 11 24 11s20 0 24-11c3-9-2-16-13-22-8-5-7-8-7-17Z" fill="#fff6e8"/><path d="M32 24c-9 10-10 22-6 33M34 24c8 10 9 22 5 33" stroke="#b9a5c9" stroke-width="3"/>',
  sapa: '<rect x="6" y="28" width="46" height="26" rx="11" fill="#ff9ecb"/><path d="M18 41h22" stroke="#fff"/><circle cx="46" cy="18" r="9" fill="#dff3ff" stroke-width="3"/><circle cx="28" cy="14" r="6" fill="#dff3ff" stroke-width="3"/><circle cx="57" cy="34" r="5" fill="#dff3ff" stroke-width="3"/>',
  vind: '<path d="M6 24h32c10 0 10-14 1-14-5 0-7 4-6 7M6 36h44c11 0 11 15 1 15-5 0-7-4-6-7M6 48h22" stroke-width="11"/><path d="M6 24h32c10 0 10-14 1-14-5 0-7 4-6 7M6 36h44c11 0 11 15 1 15-5 0-7-4-6-7M6 48h22" stroke="#bfe8ff" stroke-width="5"/>',
  storning: '<rect x="5" y="14" width="54" height="38" rx="6" fill="#5b6076"/><rect x="11" y="20" width="42" height="26" fill="#1d2233" stroke-width="2"/><path d="M13 25h12M31 25h20M13 32h22M41 32h10M13 39h8M27 39h22" stroke="#fff" stroke-width="4" stroke-linecap="butt"/><path d="M24 14 16 4M38 14l8-10M20 58h24"/>',
  sopa: '<path d="M54 5 30 34" stroke-width="10"/><path d="M54 5 30 34" stroke="#d79a55" stroke-width="4"/><path d="m22 26 16 14-12 19C18 58 8 50 5 40Z" fill="#ffd23f"/><path d="m18 34-6 10M25 39l-6 11M31 43l-6 11" stroke-width="3"/>',
  olja: '<circle cx="34" cy="26" r="21" fill="#5b4bc4"/><circle cx="31" cy="15" r="2.5" fill="#1d2233"/><circle cx="41" cy="16" r="2.5" fill="#1d2233"/><circle cx="36" cy="24" r="2.5" fill="#1d2233"/><path d="M13 28c8-5 14 5 21 1s14-1 21 0c0 9-4 11-7 14v9c0 6-8 6-8 0v-5c-4 1-6 1-9 0v7c0 6-8 6-8 0V42c-6-4-9-8-10-14Z" fill="#1d2233"/><path d="M20 33c4-1 6 2 9 3" stroke="#8d94aa" stroke-width="3"/>',
  mas: '<path d="M3 34c8-1 12-4 17-8 8-14 27-12 30-2 2 14-6 23-20 24-11 0-19-5-27-14Z" fill="#fff"/><path d="m49 21 13 4-12 5Z" fill="#ffb627"/><path d="M12 34c8-10 20-8 26 0-7 8-18 8-26 0Z" fill="#8fa3bf"/><path d="M43 22v1M28 48v9M36 47v10"/>',
  duva: '<path d="M3 42c8-1 12-5 15-10 5-9 12-9 19-10 0-11 6-15 12-13 7 2 7 9 5 14 0 20-9 28-23 28-10 0-20-2-28-9Z" fill="#a9b4cc"/><path d="m54 16 8 4-8 4Z" fill="#ffb627"/><path d="M16 40c6-8 17-9 23-3-4 9-16 11-23 3Z" fill="#7d8aa8"/><path d="M48 16v1M28 51v8M37 50v9"/>',
  tomat: '<circle cx="32" cy="37" r="21" fill="#ff5a45"/><path d="M32 18c-4-6-11-5-13-2 5 1 8 4 13 4s8-3 13-4c-2-3-9-4-13 2Zm0 0V8" fill="#3fae5a"/>',
  fluga: '<path d="M22 34 8 28M22 41 7 43M24 48l-9 9M42 34l14-6M42 41l15 2M40 48l9 9" stroke-width="3.5"/><ellipse cx="20" cy="26" rx="9" ry="16" fill="#e4f5ff" transform="rotate(38 20 26)"/><ellipse cx="44" cy="26" rx="9" ry="16" fill="#e4f5ff" transform="rotate(-38 44 26)"/><ellipse cx="32" cy="40" rx="11" ry="16" fill="#434c68"/><circle cx="32" cy="20" r="9" fill="#434c68"/><circle cx="26" cy="16" r="5.5" fill="#ff5a43"/><circle cx="38" cy="16" r="5.5" fill="#ff5a43"/>',
  konfetti: '<g stroke-width="3"><path d="m10 8 10 4-4 10-10-4Z" fill="#ff5a43"/><path d="m36 5 11 2-2 11-11-2Z" fill="#ffd23f"/><path d="m50 24 9 6-6 9-9-6Z" fill="#3d8bff"/><path d="m24 26 11 1-1 11-11-1Z" fill="#7be08a"/><path d="m8 40 10-5 5 10-10 5Z" fill="#c58bff"/><path d="m38 44 10 5-5 10-10-5Z" fill="#ff9ecb"/></g>',
  rok: '<path d="M14 54C2 54 0 38 12 36 8 22 24 16 30 24c4-14 26-10 24 6 10 4 8 24-6 24Z" fill="#e6e9f0"/><path d="M20 42c-2-7 8-9 10-3M38 36c2-6 10-4 9 2" stroke="#9aa3b8"/>',
  jacka: '<path d="M22 7h20l14 9 6 30-11 3-4-17v25H17V32l-4 17-11-3 6-30Z" fill="#3a6ea5"/><path d="M22 7l10 13L42 7M32 20v37M22 42h4M38 42h4"/>',
  sot: '<path d="M6 34c-2-10 8-10 10-18s14-10 20-5 16 1 18 12 8 14 1 21-12 14-22 12-10 2-17-3S8 44 6 34Z" fill="#2c3040"/><path d="M20 26c4-5 9-6 14-4M26 44c5 3 11 2 15-2" stroke="#6b7288"/>',
  stank: '<path d="M32 5C37 5 36 15 40 16S50 6 55 10 48 21 50 25 61 27 61 33 51 37 49 41 57 50 53 54 42 48 38 49 36 60 31 60 26 50 22 49 12 57 8 53 15 43 14 38 3 34 3 29 13 26 15 22 7 12 11 8 21 16 25 15 27 5 32 5Z" fill="#c13bd6"/><circle cx="26" cy="27" r="4.5" fill="#eea0f7" stroke="none"/>',
  byt: '<path d="M8 22h40M36 8l14 14-14 14" stroke-width="12"/><path d="M8 22h40M36 8l14 14-14 14" stroke="#ffd23f" stroke-width="5"/><path d="M56 46H18M28 34 14 46l14 12" stroke-width="12"/><path d="M56 46H18M28 34 14 46l14 12" stroke="#ff5a43" stroke-width="5"/>',
  ror: `<path d="M32 4v18c0 8-4 12-12 12H4" stroke-width="20"/><path d="M32 4v18c0 8-4 12-12 12H4" stroke="#6fc3ff" stroke-width="12"/><g transform="translate(22 20) scale(.68)">${vridpil}</g>`,
  pil: `<path d="M22 40V8M8 22 22 8l14 14" stroke-width="13"/><path d="M22 40V8M8 22 22 8l14 14" stroke="#3d8bff" stroke-width="6"/><g transform="translate(22 20) scale(.68)">${vridpil}</g>`,
};
const SKOLD = '<path d="M32 6 54 14v16c0 14-9 23-22 28C19 53 10 44 10 30V14Z" fill="#8fd3ff"/>';
// [vad det heter, hur det skickas, vad den drabbade får läsa, ordet på skärmen, färg, ljud]
const ALLT = {
  banan: ['Bananskal', 'framför', 'Du halkade på ett bananskal!', 'Halk!', '#ffd23f', 'halk'], smor: ['Smör på golvet', 'framför', 'Du halkade på smör!', 'Halk!', '#ffe27a', 'halk'], matta: ['En skrynklig matta', 'framför', 'Du snubblade på mattan!', 'Snubbel!', '#ff8a6b', 'bump'], lada: ['En låda', 'framför', 'Du sprang in i en låda!', 'Duns!', '#e8b27a', 'hit'],
  lera: ['Lerpöl', 'framför', 'Lera! Det går segt', 'Slafs!', '#c98f5a', 'splatt'], klet: ['Klibbigt slem', 'framför', 'Du fastnade i slemmet!', 'Klibb!', '#9bf06b', 'splatt'], sno: ['En snöhög', 'framför', 'Du fastnade i snön!', 'Puff!', '#fff', 'puff'],
  kyckling: ['En höna', 'mot', 'En höna sprang på dig!', 'Pock!', '#fff', 'kluck'], supporter: ['En supporter', 'mot', 'En supporter sprang in på planen!', 'Hoppsan!', '#ffd23f', 'bump'], sal: ['En säl', 'mot', 'En säl puttade undan dig!', 'Ork ork!', '#cfe0f5', 'prutt'], vag: ['En våg', 'mot', 'En våg sköljde över dig!', 'Plask!', '#7fd0ff', 'splash'],
  ficka: ['Hål i fickan', 'på', 'Hål i fickan! Plocka upp mynten', 'Klirr!', '#ffd23f', 'coin'], brod: ['En brödbit', 'till ankungarna hos', 'Din sista ankunge sprang efter en brödbit!', 'Smask!', '#ffd9a0', 'good'], ogon: ['En för stor krona', 'på', 'Du ser inget! Du går snett', 'Oj!', '#e4ebf5', 'boo'], hink: ['En hink vatten', 'över', 'Vatten! Din färg sköljdes bort', 'Plask!', '#7fd0ff', 'splash'],
  sprick: ['Sprickor i golvet', 'framför', 'Golvet spricker framför dig!', 'Knak!', '#ffc98a', 'hit'], lampa: ['Trasig ficklampa', 'hos', 'Lampan slocknade! Den tänds snart igen', 'Klick!', '#ffe27a', 'off'], ljus: ['Rampljus', 'på', 'Rampljuset! Den som knuffar dig får poäng', '', '#ffe27a', 'bell'],
  sko: ['Ett löst skosnöre', 'på', 'Skosnöret gick upp!', 'Snubbel!', '#ff8a6b', 'bump'], matt: ['En stor måltid', 'till', 'Ormen är mätt och blev långsam!', 'Rap!', '#b6f08f', 'prutt'], apa: ['En apa', 'på lianen hos', 'En apa skakade din lian!', 'Uh-uh-ah!', '#e8b27a', 'boo'], fagel: ['En fågel', 'mot', 'En fågel puttade dig åt sidan!', 'Pip!', '#9cc6ff', 'kluck'],
  tjock: ['Ett tjockt spår', 'på', 'Du och ditt spår blev tjocka!', 'Plopp!', '#ff8a6b', 'pop'], stot: ['En stöt', 'på brädet hos', 'Någon stötte till ditt bräde!', 'Duns!', '#ffd23f', 'hit'], geting: ['En geting', 'mot', 'En geting! Håll balansen', 'Bzzz!', '#ffd23f', 'brr'], vitlok: ['Vitlök', 'framför', 'Usch, vitlök! Du ryggade tillbaka', 'Usch!', '#fff6e8', 'boo'], sapa: ['Såpa', 'på repet hos', 'Repet är såpigt! Du tappade greppet', 'Slirk!', '#ffb8da', 'halk'],
  vind: ['En vindpust', 'mot', 'En vindpust tog tag i dig!', 'Swisch!', '#cfefff', 'swish'], storning: ['Störningar', 'på skärmen hos', 'Störningar! Siktet hoppar', 'Krrrsch!', '#fff', 'brr'], sopa: ['En sopborste', 'mot', 'Någon sopade isen! Siktet går snett', 'Sop sop!', '#ffd23f', 'puff'], olja: ['Oljigt klot', 'till', 'Klotet är oljigt! Siktet glider', 'Slirk!', '#a99cf5', 'halk'], mas: ['En mås', 'mot kroken hos', 'En mås drog upp din krok!', 'Kraa!', '#fff', 'boo'], duva: ['En duva', 'på klossen hos', 'En duva gungar din kloss!', 'Kurr!', '#cfd8ea', 'kluck'],
  tomat: ['En tomat', 'på', 'Tomat från publiken!', 'Splatt!', '#ff5a45', 'splatt'], fluga: ['En fluga', 'till', 'En fluga!', 'Bzzz!', '#cfd8ea', 'brr'], konfetti: ['Konfetti', 'över', 'Konfetti!', 'Poff!', '#ff9ecb', 'pop'], rok: ['En rökpuff', 'över kopparna hos', 'Rök!', 'Puff!', '#e6e9f0', 'puff'], jacka: ['En jacka', 'över ledtrådarna hos', 'Någon slängde en jacka!', 'Flaks!', '#8fb8e8', 'swish'], sot: ['Sot', 'på knapparna hos', 'Sot på knapparna!', 'Puff!', '#9aa3b8', 'puff'], stank: ['En färgklick', 'på kameran hos', 'Färg på kameran!', 'Splatt!', '#eea0f7', 'splatt'],
  byt: ['Två tal byter plats', 'hos', 'Två tal bytte plats!', 'Hoppsan!', '#ffd23f', 'swish'], ror: ['Ett rör vrids', 'hos', 'Ett rör vreds fel!', 'Gnissel!', '#8fd3ff', 'halk'], pil: ['En pil vrids', 'hos', 'En av dina pilar vreds!', 'Hoppsan!', '#8fd3ff', 'swish'],
};
const LOPARE = { kyckling: 34, supporter: 38, sal: 44, vag: 85 }; // samma som i server/sabotage.js
const RAD = { tomat: 'Torka!', konfetti: 'Sopa bort!', rok: 'Vifta bort!', sot: 'Torka!', stank: 'Torka!', jacka: 'Dra bort jackan!', fluga: 'Smäll till flugan!' }; // det som täcker svaren, och vad man ska göra åt det
export const DARRTID = 1.2, SNETT = 1.6; // samma som i server/sabotage.js
const TAPP = 1000; // ms, samma som i server/sabotage.js
export const skak = (d) => { if (!d || d.a === undefined) return 0; const t = (performance.now() - d.t0) / 1000; return t < 0 || t >= DARRTID ? 0 : d.sida * d.a * (0.6 * Math.sin(t / DARRTID * Math.PI * 6) + 0.55 * Math.sin(t / DARRTID * Math.PI)); };
// Så många radianer snett styrningen går just nu
export const snett = (d) => { if (!d?.snett) return 0; const t = (performance.now() - d.t0) / 1000; return t < 0 || t >= SNETT ? 0 : d.sida * (0.75 + 0.25 * Math.sin(t * 7)); };

const el = (cls, html = '') => { const e = document.createElement('div'); e.className = cls; e.innerHTML = html; return e; };
export class Sabotage {
  constructor({ rot, pad, pads, skicka, vem }) {
    this.pads = pads; this.pad = pad; this.skicka = skicka; this.vem = vem; this.klet = null;
    this.b = document.createElement('button'); this.b.className = 'sab'; this.b.hidden = true; this.b.innerHTML = `<svg class="mat" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="44"/><circle class="m" cx="50" cy="50" r="44"/></svg><i></i><span>Sabba!</span>`;
    this.m = this.b.querySelector('.m'); this.s = el('sabs', svg(SKOLD)); this.s.hidden = true; this.t = el('sabt'); this.t.hidden = true; rot.append(this.b, this.s, this.t);
    this.b.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); this.tryck(); });
  }
  stang() { this.b.hidden = this.s.hidden = this.t.hidden = true; this.full = false; document.body.classList.remove('sabq'); this.pads.skak = null; this.torrt(); }
  text(t, god) { this.t.textContent = t; this.t.className = 'sabt' + (god ? ' god' : ''); this.t.hidden = false; this.t.style.animation = 'none'; void this.t.offsetWidth; this.t.style.animation = ''; clearTimeout(this.tt); this.tt = setTimeout(() => { this.t.hidden = true; }, 1900); }
  matare(k, sek) { const m = this.m; m.style.transition = 'none'; m.style.strokeDashoffset = 276.5 * (1 - k); void m.getBoundingClientRect(); if (sek > 0) { m.style.transition = `stroke-dashoffset ${sek}s linear`; m.style.strokeDashoffset = 276.5 * 0.03; } }
  tryck() {
    buzz(); if (!this.full) { this.b.classList.remove('nej'); void this.b.offsetWidth; this.b.classList.add('nej'); return; }
    this.skicka({}, (r) => { if (r?.ok) { sfx('swish'); this.text(`${ALLT[r.typ][0]} ${ALLT[r.typ][1]} ${this.vem(r.vem)}!`, true); } else if (r?.why) this.text(r.why, true); });
  }
  // Meddelande från servern
  fran(d) {
    if (d.m === 'borta') { this.b.hidden = this.s.hidden = true; this.full = false; } else if (d.m === 'ladda') { this.full = false; this.b.hidden = false; document.body.classList.toggle('sabq', !!RAD[d.typ] || ['byt', 'ror', 'pil'].includes(d.typ)); this.b.className = 'sab'; this.b.querySelector('i').innerHTML = svg(BILD[d.typ]); this.b.setAttribute('aria-label', `Sabotage: ${ALLT[d.typ][0]}`); const kvar = d.kvar ?? d.s; this.matare(1 - kvar / d.s, kvar); }
    else if (d.m === 'full') { const ny = !this.full; this.full = true; this.b.hidden = false; this.b.className = 'sab full'; this.matare(1, 0); if (ny) buzz([45, 50, 45]); }
    else if (d.m === 'skydd') this.s.hidden = !d.pa; else if (d.m === 'bonus') { this.text(`Rätt knuffat! ${d.text}`, true); buzz(40); }
    else if (d.m === 'traff') { const sagt = ALLT[d.typ][2]; this.text(d.egen ? `${sagt} Din egen fälla!` : d.av >= 0 ? `${sagt} (${this.vem(d.av)})` : sagt); buzz([70, 40, 90]); if (d.sida) this.pads.skak = { t0: performance.now(), a: d.a, sida: d.sida, snett: d.a === undefined }; if (d.typ === 'ror' || d.typ === 'pil') this.pads.klur?.rubba(d.k); if (RAD[d.typ]) this.tack(d.typ, d.id, d.d); }
  }

  // Det som täcker svaren tills man fått bort det. Medan det är kvar kan man inte råka svara: rutan tar emot alla tryck tills fingret har lyfts och en kort stund till.
  tack(sak, id, max) {
    this.torrt(); const d = el('tomat ' + sak); this.pad.append(d); const w = Math.max(2, d.offsetWidth), h = Math.max(2, d.offsetHeight), k = (this.klet = { id, d, t0: performance.now(), key: this.pads.p?.key, typ: this.pads.p?.type, nere: new Set(), klar: 0 }); this.pads.sparr = true;
    const gor = sak === 'fluga' ? this.fluga(k, w, h) : sak === 'jacka' ? this.jacka(k, w, h) : this.torka(k, sak, w, h); d.append(el('tork', RAD[sak]));
    const har = (e) => { const [a, b] = vand.horn(d), [px, py] = vand.punkt(e.clientX, e.clientY); return [px - a, py - b]; };
    d.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); k.nere.add(e.pointerId); try { d.setPointerCapture(e.pointerId); } catch {} if (!k.klar) gor(...har(e), true); });
    d.addEventListener('pointermove', (e) => { e.stopPropagation(); if (!k.klar && (k.nere.has(e.pointerId) || (e.pointerType === 'mouse' && gor.svep))) gor(...har(e), false); });
    for (const n of ['pointerup', 'pointercancel']) d.addEventListener(n, (e) => { e.stopPropagation(); k.nere.delete(e.pointerId); gor.slapp?.(); if (k.klar) this.slapp(k); }); d.addEventListener('click', (e) => { e.stopPropagation(); e.preventDefault(); });
    k.tid = setTimeout(() => this.nastan(k), Math.max(300, max - 350));
  }
  // Kladd, rök och konfetti: gnids bort med fingret. När 60 % är borta försvinner resten
  torka(k, sak, w, h) {
    const cv = document.createElement('canvas'), c = cv.getContext('2d'), r = Math.min(w, h) * 0.52, X = w / 2, Y = h / 2, bx = Math.min(1.7, Math.max(1, w / h * 0.8)), by = Math.min(1.7, Math.max(1, h / w * 0.8)); cv.width = w; cv.height = h; k.d.append(cv); const C = 9, R = 7, rent = new Set(), rutor = [];
    const klick = (fyll, kant, glans, vag, n) => { c.fillStyle = fyll; c.strokeStyle = kant; c.lineWidth = 6; c.beginPath(); for (let i = 0; i <= 150; i++) { const a = i / 150 * 6.2832, q = r * (0.9 - vag + vag * Math.sin(a * n + 1) + 0.04 * Math.sin(a * 11)); c[i ? 'lineTo' : 'moveTo'](X + Math.cos(a) * q * bx, Y + Math.sin(a) * q * by); } c.closePath(); c.fill(); c.stroke(); c.fillStyle = glans; for (let i = 0; i < 9; i++) { const a = i * 2.4, q = r * 0.16 * Math.sqrt(i + 1); c.beginPath(); c.ellipse(X + Math.cos(a) * q * 1.6, Y + Math.sin(a) * q * 1.3, r * 0.07, r * 0.045, a, 0, 7); c.fill(); } };
    if (sak === 'rok') for (let i = 0; i < 26; i++) { const a = i * 2.4, q = r * 0.17 * Math.sqrt(i); c.beginPath(); c.arc(X + Math.cos(a) * q * bx, Y + Math.sin(a) * q * by, r * 0.3, 0, 7); c.fillStyle = ['#dfe3ec', '#cfd5e2', '#eef0f5'][i % 3]; c.fill(); }
    else if (sak === 'konfetti') for (let i = 0; i < 230; i++) { const a = i * 2.4, q = r * 0.068 * Math.sqrt(i + 1); c.save(); c.translate(X + Math.cos(a) * q * bx, Y + Math.sin(a) * q * by); c.rotate(i * 1.7); c.fillStyle = ['#ff5a43', '#ffd23f', '#3d8bff', '#7be08a', '#c58bff', '#ff9ecb'][i % 6]; c.fillRect(-r * 0.09, -r * 0.055, r * 0.18, r * 0.11); c.restore(); }
    else klick(...(sak === 'sot' ? ['#2c3040', '#14161f', '#565d74', 0.06, 9] : sak === 'stank' ? ['#c13bd6', '#7c1f8c', '#eea0f7', 0.13, 8] : ['#e8402f', '#a81f14', '#ff8a6b', 0.1, 7]));
    for (let y = 0; y < R; y++) for (let x = 0; x < C; x++) if (Math.hypot((x + 0.5) / C - 0.5, (y + 0.5) / R - 0.5) < 0.42) rutor.push([(x + 0.5) / C * w, (y + 0.5) / R * h]);
    const bort = r * 0.42; c.globalCompositeOperation = 'destination-out'; c.lineWidth = bort * 2; c.lineCap = 'round'; let f = null;
    const gor = (x, y, ny) => {
      if (ny) f = null; c.beginPath(); c.moveTo(...(f || [x, y])); c.lineTo(x + 0.1, y); c.stroke();
      const [fx, fy] = f || [x, y], n = Math.ceil(Math.hypot(x - fx, y - fy) / (bort * 0.5)) || 1; for (let i = 0; i <= n; i++) rutor.forEach(([rx, ry], j) => { if (Math.hypot(rx - fx - (x - fx) * i / n, ry - fy - (y - fy) * i / n) < bort) rent.add(j); }); f = [x, y]; if (rent.size >= rutor.length * 0.6) this.nastan(k);
    };
    gor.svep = true; gor.slapp = () => { f = null; }; return gor;
  }
  lagg(k, sak, z) { const b = el('sak', svg(BILD[sak])); b.style.width = b.style.height = z + 'px'; k.d.append(b); return (x, y, rot = 0) => { b.style.transform = `translate(${x - z / 2}px, ${y - z / 2}px) rotate(${rot}deg)`; }; }
  // Flugan kryper över bilden tills man träffar den. En miss skrämmer den en bit åt sidan
  fluga(k, w, h) {
    const z = Math.min(w, h) * 0.42, satt = this.lagg(k, 'fluga', z); let x = w * 0.5, y = h * 0.5, a = Math.random() * 6.28; satt(x, y); const kryp = () => { if (this.klet !== k || k.klar) return; a += (Math.random() - 0.5) * 0.7; const v = Math.min(w, h) * 0.018; x += Math.cos(a) * v; y += Math.sin(a) * v; if (x < z / 2 || x > w - z / 2) { a = Math.PI - a; x = Math.max(z / 2, Math.min(w - z / 2, x)); } if (y < z / 2 || y > h - z / 2) { a = -a; y = Math.max(z / 2, Math.min(h - z / 2, y)); } satt(x, y, a * 57.3 + 90); setTimeout(kryp, 40); }; kryp();
    return (px, py, ny) => { if (!ny) return; if (Math.hypot(px - x, py - y) < z * 0.62) { sfx('splatt'); this.nastan(k); } else a = Math.atan2(y - py, x - px); };
  }
  // Jackan dras bort med fingret
  jacka(k, w, h) {
    const z = Math.max(w, h) * 0.8, satt = this.lagg(k, 'jacka', Math.min(z, Math.min(w, h) * 1.5)); let f = null, x = 0, y = 0; satt(w / 2, h / 2);
    return (px, py, ny) => { if (ny || !f) f = [px - x, py - y]; x = px - f[0]; y = py - f[1]; satt(w / 2 + x, h / 2 + y, x / w * 25); if (Math.hypot(x, y) > Math.min(w, h) * 0.32) this.nastan(k); };
  }
  nastan(k) { if (k.klar || this.klet !== k) return; k.klar = 1; clearTimeout(k.tid); k.d.classList.add('borta'); buzz(25); this.slapp(k); }
  slapp(k) { clearTimeout(k.sl); if (!k.nere.size) k.sl = setTimeout(() => { if (this.klet !== k) return; this.pads.nyss += Math.max(0, performance.now() - k.t0 - TAPP); this.skicka({ ren: k.id }); this.torrt(); }, 250); } // det kostar högst en sekund, resten räknas inte som tänketid
  torrt() { const k = this.klet; if (!k) return; clearTimeout(k.tid); clearTimeout(k.sl); k.d.remove(); this.klet = null; this.pads.sparr = false; }
  // Kommer en ny fråga eller ett besked är det borta. Ritas samma fråga om läggs den tillbaka överst.
  nyPad(p) { const k = this.klet; if (!k) return; if (!p || p.type !== k.typ || p.key !== k.key) this.torrt(); else if (!k.d.isConnected) this.pad.append(k.d); }
}

// ---------- På spelbilden ----------
// Samma bild som på knappen, målad en gång per storlek. sp: spegelvänd (springer åt vänster)
const IM = {}; const hamta = (typ) => { if (!IM[typ]) { IM[typ] = new Image(); IM[typ].src = 'data:image/svg+xml,' + encodeURIComponent(svg(BILD[typ])); } return IM[typ]; };
function mala(c, typ, x, y, z, sp) { const im = hamta(typ); if (!im.complete || !im.naturalWidth) return; z = Math.round(z / 4) * 4; stamp(c, `sab${typ}${z}${sp ? 'v' : ''}`, x, y, z, z, (q) => { if (sp) q.scale(-1, 1); q.drawImage(im, -z / 2, -z / 2, z, z); }); }
const brus = (c, x, y, w, h, n) => { for (let i = 0; i < n; i++) { c.fillStyle = i % 3 ? '#fff' : INK; c.globalAlpha = 0.75; c.fillRect(x + (Math.random() - 0.5) * w, y + (Math.random() - 0.5) * h, w * (0.08 + Math.random() * 0.2), h * 0.05); } c.globalAlpha = 1; };
// Den som drabbats just nu: bilden hoppar fram ovanför huvudet. Några få har en egen plats
function drabbad(c, S, typ, i, t, plats) {
  const o = plats(i); if (!o) return; const [x, y, r0] = o, r = Math.max(22, r0), fram = Math.min(1, t / 0.15), z = Math.max(r * 1.7, 56 * (S.nk || 1)) * (fram < 1 ? fram * 1.25 : 1), gung = Math.sin(t * 9) * r * 0.08; c.save(); c.translate(x, y); c.rotate(-(S.rot || 0));
  if (typ === 'ogon') mala(c, typ, gung * 0.6, -r * 0.35 * fram - r * (1 - fram) * 2, r * 1.9); else if (typ === 'geting') { const a = t * 5; mala(c, typ, Math.cos(a) * r * 1.5, -r * 0.7 + Math.sin(a * 1.7) * r * 0.5, z * 0.75, Math.sin(a) > 0); } else if (typ === 'fagel') { const s = x < S.W / 2 ? -1 : 1; mala(c, typ, s * r * (1.6 + Math.max(0, t - 0.4) * 5), -r * 0.2 + gung, z, s > 0); }
  else if (typ === 'storning') { brus(c, 0, 0, r * 3.4, r * 3, perf.lite ? 14 : 26); if (i === S.me) for (let k = 0; k < 5; k++) { c.globalAlpha = 0.3; c.fillStyle = '#fff'; c.fillRect(-S.W, (Math.random() - 0.5) * S.H * 1.6, S.W * 2, 6 + Math.random() * 22); } c.globalAlpha = 1; } else mala(c, typ, 0, -r * 1.35 - z * 0.5 + gung, z);
  c.restore();
}
export function ritaSabotage(c, S) {
  const X = S.s?.X; if (!X) return; const nu = S.t * 1000, typ = X.y, plats = (i) => drawn.at.get(S.seats[i]); hamta(typ);
  for (const [x, y, r, t0, snart] of X.b || []) { // fällor: faller ner, ligger still och blinkar när de snart är borta
    const t = Math.max(0, Math.min(1, 1 - (t0 - nu) / 500)), over = S.seats.some((s) => { const o = drawn.at.get(s); return o && Math.hypot(o[0] - x, o[1] - y) < o[2] * 0.9; });
    c.save(); c.translate(x, y); c.rotate(-(S.rot || 0)); c.beginPath(); c.ellipse(0, r * 0.75, r * (0.5 + t * 0.6), r * 0.35, 0, 0, 7); c.fillStyle = 'rgba(29,34,51,.2)'; c.fill(); c.globalAlpha = over ? 0.4 : snart && Math.floor(nu / 130) % 2 ? 0.35 : 1; c.translate(0, -(1 - t) * 260); c.rotate((1 - t) * 5); mala(c, typ, 0, 0, r * 2.7); c.restore(); c.globalAlpha = 1;
  }
  for (const i of X.s) { // skölden: en ljusblå bubbla
    if (i === X.l) continue; const o = plats(i); if (!o) continue; const r = Math.round(Math.max(24, o[2]) * 1.42); stamp(c, 'bubbla' + r, o[0], o[1] - o[2] * 0.12, r * 2 + 12, r * 2 + 12, (q) => { circle(q, 0, 0, r, 'rgba(143,211,255,.24)', INK, 9); circle(q, 0, 0, r, null, '#bfe8ff', 5); q.beginPath(); q.arc(0, 0, r * 0.76, 3.5, 4.4); q.strokeStyle = '#fff'; q.lineWidth = Math.max(5, r * 0.11); q.lineCap = 'round'; q.stroke(); });
  }
  if (X.l !== undefined) { const o = plats(X.l); if (o) { const [x, y, r] = o, w = r * 1.9; c.beginPath(); c.moveTo(x - 26, y - 620); c.lineTo(x + 26, y - 620); c.lineTo(x + w, y + r); c.lineTo(x - w, y + r); c.closePath(); c.fillStyle = `rgba(255,232,120,${0.3 + 0.1 * Math.sin(S.t * 14)})`; c.fill(); c.beginPath(); c.ellipse(x, y + r, w, w * 0.4, 0, 0, 7); c.fillStyle = 'rgba(255,232,120,.45)'; c.fill(); c.strokeStyle = '#ffd23f'; c.lineWidth = 6; c.stroke(); label(c, X.l === S.me ? 'Akta dig!' : 'Knuffa!', x, y - r * 2.1, Math.round(40 * (S.nk || 1)), '#ffe27a', S.px); } }
  for (const [i, t0, x, y] of X.e || []) { const t = Math.max(0, nu - t0) / 1000; if (i >= 0) drabbad(c, S, typ, i, t, plats); else mala(c, typ, x, y - Math.max(0, 1 - t * 4) * 120, 84 * (S.big || 1)); }
  for (const [, x0, y, v, t0] of X.h || []) {
    const t = (nu - t0) / 1000, hall = v > 0 ? 1 : -1, b = LOPARE[typ]; if (t > 6) continue;
    if (t < 0.5) { const f = Math.min(1, 1 - t * 2); c.globalAlpha = f * (0.24 + 0.1 * Math.sin(nu / 45)); c.fillStyle = typ === 'vag' ? '#1f7fd0' : '#ff5a45'; c.fillRect(0, y - b - 6, S.W, b * 2 + 12); c.globalAlpha = f * 0.9; for (let x = 130; x < S.W; x += 210) { c.beginPath(); c.moveTo(x + 26 * hall, y); c.lineTo(x - 14 * hall, y - 22); c.lineTo(x - 14 * hall, y + 22); c.closePath(); c.fillStyle = '#fff'; c.fill(); } c.globalAlpha = 1; }
    if (t >= 0) { const x = x0 + v * t; if (typ === 'vag') { mala(c, typ, x, y - 34, b * 2.1, hall < 0); mala(c, typ, x - 14 * hall, y + 44, b * 2.1, hall < 0); } else mala(c, typ, x, y - (typ === 'sal' ? 0 : Math.abs(Math.sin(t * 17)) * 16), b * 3.6, hall < 0); }
  }
}
// En händelse från servern: { typ, i: den som drabbas (eller får bonus) }
export function sabotageHandelse(e, S) {
  if (e.typ === 'kommer') { const t = S.s?.X?.y; return S.sfx({ kyckling: 'kluck', vag: 'splash' }[t] || 'swish'); } if (e.typ === 'skal') return S.sfx('swish');
  const o = drawn.at.get(S.seats[e.i]), [x, y, r] = o || [e.x ?? -999, e.y ?? -999, 40], [, , , ord, farg, ljud] = e.typ === 'bonus' ? [0, 0, 0, e.text, '#7dffa8', 'good'] : ALLT[e.typ]; S.sfx(ljud); S.fx.burst(x, y, farg, 14, 300); if (!ord || RAD[e.typ]) return; /* det som täcker svaren får inget ord: det skulle täcka frågan på TV:n */ const v = S.rot || 0, d = r * (e.typ === 'bonus' ? 1.7 : 3.4); S.fx.text(x - Math.sin(v) * d, y - Math.cos(v) * d, ord, farg, Math.round(44 * (S.nk || 1)), v);
}
