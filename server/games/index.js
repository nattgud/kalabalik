// Alla minispel. Nytt spel: lägg till en fil här och en ritfil med samma namn i public/js/games.
import hinderbana from './hinderbana.js';
import rodljus from './rodljus.js';
import flaxa from './flaxa.js';
import hopprep from './hopprep.js';
import race from './race.js';
import kurva from './kurva.js';
import sumo from './sumo.js';
import fallgolv from './fallgolv.js';
import symbolgolv from './symbolgolv.js';
import bomb from './bomb.js';
import guld from './guld.js';
import snoboll from './snoboll.js';
import fotboll from './fotboll.js';
import farg from './farg.js';
import dragkamp from './dragkamp.js';
import snabbdrag from './snabbdrag.js';
import tornet from './tornet.js';
import tiosek from './tiosek.js';
import hurmanga from './hurmanga.js';
import udda from './udda.js';
import quiz from './quiz.js';
import sant from './sant.js';
import minne from './minne.js';
import siffror from './siffror.js';
import femfel from './femfel.js';
import inkognito from './inkognito.js';
import stromavbrott from './stromavbrott.js';
import stolar from './stolar.js';
import grisar from './grisar.js';
import slem from './slem.js';
import curling from './curling.js';
import skutten from './skutten.js';
import fiske from './fiske.js';
import duell from './duell.js';

const all = [hinderbana, stolar, sumo, grisar, inkognito, slem, quiz, skutten, fiske, curling, stromavbrott, fallgolv, race, fotboll, snabbdrag, sant, flaxa, bomb, farg, udda, femfel, rodljus, kurva, symbolgolv, tornet, minne, guld, hopprep, hurmanga, dragkamp, tiosek, snoboll, siffror];
export const GAMES = Object.fromEntries([...all, duell].map((G) => [G.meta.id, G])); // duell avgör vid lika och kan inte väljas
export const CATALOG = all.map((G) => G.meta);
