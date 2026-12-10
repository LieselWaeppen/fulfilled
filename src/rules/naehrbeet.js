// Nährstoff-Beet im Tagebuch: eine Pflanze je Nährstoff (drei Größen, keine Zahlen), über die letzten sieben Tage.
// Bewusst keine Tagesansicht (Nutzerin: „täglich finde ich triggernd“). Gleitendes Fenster, damit montags nichts auf null
// springt. Gezählt wird der Schnitt über die Tage mit Einträgen; ein vergessener Tag gilt nicht als Mangel.
// Anregungen kommen aus Stufe 1 (hunger.js), passend zu Ernährungsform, Ausschlüssen und Saison des Wocheneinkaufs.

import { CONFIG } from '../config.js';
import { NAEHR_IDS, tagesSumme, abdeckung, foodsNachId } from './naehrstoffe.js';
import { stufe1 } from './hunger.js';
import { zulaessig } from './planer.js';
import { addTage } from '../util/date.js';

export const VOLL_AB = 0.9;
export const MITTEL_AB = 0.4;
export const FENSTER_TAGE = 7;
export const AB_TAGEN = 3; // vorher zeigt das Beet nichts, sonst wäre es doch wieder eine Tagesbilanz

export const groesse = (anteil) => (anteil >= VOLL_AB ? 'voll' : anteil >= MITTEL_AB ? 'mittel' : 'klein');

/**
 * @param {Record<string, object[]>} eintraege  je Datum  @param {string} bis  letzter Tag des Fensters (heute)
 * @returns {{tage: number, pflanzen: Array<{id: string, name: string, groesse: 'voll'|'mittel'|'klein'}>}}
 *   pflanzen ist leer, solange weniger als AB_TAGEN Tage etwas Zählbares haben.
 */
export function naehrBeet(eintraege, bis, lebensmittel) {
  const nach = foodsNachId(lebensmittel);
  const summen = Array.from({ length: FENSTER_TAGE }, (_, i) => eintraege[addTage(bis, -i)] || [])
    .filter((liste) => liste.some((e) => nach.get(e.foodId)?.naehrstoffe))
    .map((liste) => tagesSumme(liste, nach));
  const tage = summen.length;
  if (tage < AB_TAGEN) return { tage, pflanzen: [] };
  const schnitt = Object.fromEntries(NAEHR_IDS.map((n) => [n, summen.reduce((s, x) => s + x[n], 0) / tage]));
  const a = abdeckung(schnitt);
  return { tage, pflanzen: NAEHR_IDS.map((id) => ({ id, name: CONFIG.naehrstoffziele[id].label, groesse: groesse(a[id]) })) };
}

/** Bis zu zwei Lebensmittel, in denen viel vom Nährstoff steckt. */
export function anregungen(nid, lebensmittel, { form, ausgeschlossen, monat } = {}) {
  const nur = Object.fromEntries(NAEHR_IDS.map((n) => [n, n === nid ? 1 : 0]));
  return stufe1(lebensmittel.filter((f) => zulaessig(f, { form, ausgeschlossen, monat })), nur, 2).map((x) => x.name);
}
