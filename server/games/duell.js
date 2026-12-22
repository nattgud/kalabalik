// Avgörandet: när det är lika i toppen trycker de inblandade om vinsten. Används av rooms.js, inte ett eget minispel.
import Snabbdrag from './snabbdrag.js';
export default class Duell extends Snabbdrag {
  static meta = { id: 'duell', name: 'Avgörandet', rule: 'Först att trycka när det står NU! vinner.', cat: 'tajming', pad: 'button', min: 2, level: 1, count: 2.4 };
  get rounds() { return this.best.some((v) => v < 9999) ? 0 : 4; } // görs om tills någon har tryckt rätt
  get fakes() { return Math.random() < 0.5 ? 1 : 0; }
  finish() { this.best.forEach((v, i) => { this.scores[i] = v < 9999 ? 1e5 - v : Math.random(); this.notes[i] = 'Avgörande'; }); }
  snap() { return { ...super.snap(), duel: 1 }; }
}
