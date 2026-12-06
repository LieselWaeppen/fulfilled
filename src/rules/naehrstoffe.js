// Nährstoffe pro Tag: Summe aus den Tagebucheinträgen, Lücken und Abdeckung gegen die Tagesziele (config.js).
// Nur Einträge mit bekanntem Lebensmittel (foodId) und Nährstoffangaben zählen; Schätzungen und eigene Einträge nicht.

import { CONFIG } from '../config.js';

export const NAEHR_IDS = Object.keys(CONFIG.naehrstoffziele);

/** Menge eines Nährstoffs in einer Menge (g oder ml) des Lebensmittels. */
export const naehrMenge = (food, nid, gramm) => ((food?.naehrstoffe?.[nid] ?? 0) * gramm) / 100;

export function nullen() {
  return Object.fromEntries(NAEHR_IDS.map((n) => [n, 0]));
}

/** @param {Array<{foodId?:string, gramm:number}>} eintraege  @param {Map<string, object>} foodsById */
export function tagesSumme(eintraege, foodsById) {
  const summe = nullen();
  for (const e of eintraege || []) {
    const f = e.foodId ? foodsById.get(e.foodId) : null;
    if (!f?.naehrstoffe) continue;
    for (const n of NAEHR_IDS) summe[n] += naehrMenge(f, n, e.gramm);
  }
  return summe;
}

/** Anteil des Tagesziels, der noch fehlt (0 bis 1). */
export function luecken(summe, ziele = CONFIG.naehrstoffziele) {
  return Object.fromEntries(NAEHR_IDS.map((n) => [n, Math.max(0, 1 - (summe[n] ?? 0) / ziele[n].ziel)]));
}

/** Abdeckung des Tagesziels (1 = 100 %, kann darüber liegen). */
export function abdeckung(summe, ziele = CONFIG.naehrstoffziele) {
  return Object.fromEntries(NAEHR_IDS.map((n) => [n, (summe[n] ?? 0) / ziele[n].ziel]));
}

export const foodsNachId = (liste) => new Map(liste.map((f) => [f.id, f]));
