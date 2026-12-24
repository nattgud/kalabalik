// Vibration i mobilen: varje knapptryck ska kännas. iPhone saknar stöd i webbläsaren, där syns trycket bara på knappen.
import { sens } from './rorelse.js';
export const TRYCK = 30; // kortare än så känns knappt på många telefoner
export const buzz = (p = TRYCK) => { try { if (navigator.vibrate?.(p)) sens.quiet = performance.now() + (Array.isArray(p) ? p.reduce((a, b) => a + b, 0) : p) + 90; } catch {} }; // rörelsen som vibrationen själv ger ska inte räknas i Frys!
// Spelknapparna vibrerar själva redan när fingret sätts ner (pads.js). Allt annat som går att trycka på sköts här.
const own = '.actbtn,.bigbtn,.steer,.opt';
export function buzzAll() {
  document.addEventListener('click', (e) => { const b = e.target.closest?.('button,a[href],select,[role=button],input[type=checkbox],input[type=radio]'); if (b && !b.disabled && !b.matches(own)) buzz(); }, true);
  let last = 0; document.addEventListener('input', (e) => { if (e.target.type === 'range' && performance.now() - last > 60) { last = performance.now(); buzz(12); } }, true); // reglaget: ett litet knäpp medan man drar
  document.addEventListener('touchstart', () => {}, { passive: true }); // utan den visar iPhone inte att en knapp är nedtryckt (:active)
}
