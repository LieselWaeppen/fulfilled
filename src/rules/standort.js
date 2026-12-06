// Standortbestimmung (Formular): wann sie fällig ist und wie sie ausgewertet wird.
// Fällig: nach der ersten Woche (7 erledigte Aufgaben oder 7 Tage seit Start), dann ab Tag 30, danach alle 12 Wochen.
// Die Auswertung bewertet nicht; sie nennt nur, wo die nächsten Wochen Schwerpunkte setzen.

import { CONFIG } from '../config.js';
import { diffTage } from '../util/date.js';
import { erledigteAnzahl } from './programm.js';

export function faellig(state, heute, cfg = CONFIG.standort) {
  if (state.settings.standortVerschoben === heute) return false;
  const eintraege = state.standort || [];
  const start = state.settings.startdatum;
  const seitStart = start ? diffTage(start, heute) : 0;
  if (!eintraege.length) return erledigteAnzahl(state.fortschritt.programm) >= cfg.nachErledigten || seitStart >= cfg.ersteNachTagen;
  if (eintraege.length === 1) return seitStart >= cfg.zweiteNachTagen && diffTage(eintraege[0].datum, heute) >= 7;
  return diffTage(eintraege.at(-1).datum, heute) >= cfg.danachAlleTage;
}

/**
 * @param {Record<string, number|null>} antworten  { aussageId: 1..5 | null }
 * @returns {{beantwortet: number, schwerpunkte: string[], staerken: string[]}}
 */
export function auswertung(antworten, aussagen) {
  const werte = aussagen
    .filter((a) => Number.isInteger(antworten[a.id]) && antworten[a.id] >= 1 && antworten[a.id] <= 5)
    .map((a) => ({ bereich: a.bereich, wert: a.umgekehrt ? 6 - antworten[a.id] : antworten[a.id] }))
    .sort((x, y) => x.wert - y.wert);
  return {
    beantwortet: werte.length,
    schwerpunkte: werte.slice(0, 2).map((w) => w.bereich),
    staerken: werte.slice(-2).reverse().map((w) => w.bereich),
  };
}
