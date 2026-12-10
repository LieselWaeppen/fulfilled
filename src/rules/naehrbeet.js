// Nährstoff-Beet auf „Was kochen wir?“: eine Pflanze je Nährstoff (drei Größen, keine Zahlen), über die letzten sieben Tage.
// Bewusst keine Tagesansicht (Nutzerin: „täglich finde ich triggernd“). Gleitendes Fenster, damit montags nichts auf null
// springt. Gezählt wird der Schnitt über die Tage mit Einträgen; ein vergessener Tag gilt nicht als Mangel.
// Antippen einer Pflanze zeigt drei Gerichte, in denen viel vom Nährstoff steckt.

import { CONFIG } from '../config.js';
import { NAEHR_IDS, naehrMenge, tagesSumme, abdeckung, foodsNachId } from './naehrstoffe.js';
import { addTage } from '../util/date.js';

export const VOLL_AB = 0.9;
export const MITTEL_AB = 0.4;
export const FENSTER_TAGE = 7;
export const AB_TAGEN = 3; // vorher haben alle Pflanzen dieselbe Größe, sonst wäre es doch wieder eine Tagesbilanz

export const groesse = (anteil) => (anteil >= VOLL_AB ? 'voll' : anteil >= MITTEL_AB ? 'mittel' : 'klein');

/**
 * @param {Record<string, object[]>} eintraege  je Datum  @param {string} bis  letzter Tag des Fensters (heute)
 * @returns {{tage: number, pflanzen: Array<{id: string, name: string, groesse: 'voll'|'mittel'|'klein'|null}>}}
 *   groesse ist null, solange weniger als AB_TAGEN Tage etwas Zählbares haben.
 */
export function naehrBeet(eintraege, bis, lebensmittel) {
  const nach = foodsNachId(lebensmittel);
  const summen = Array.from({ length: FENSTER_TAGE }, (_, i) => eintraege[addTage(bis, -i)] || [])
    .filter((liste) => liste.some((e) => nach.get(e.foodId)?.naehrstoffe))
    .map((liste) => tagesSumme(liste, nach));
  const tage = summen.length;
  const a = tage < AB_TAGEN ? null : abdeckung(Object.fromEntries(NAEHR_IDS.map((n) => [n, summen.reduce((s, x) => s + x[n], 0) / tage])));
  return { tage, pflanzen: NAEHR_IDS.map((id) => ({ id, name: CONFIG.naehrstoffziele[id].label, groesse: a ? groesse(a[id]) : null })) };
}

/**
 * Gerichte mit dem meisten vom Nährstoff, gerechnet mit einer Standardportion je Zutat (Annahme, keine Rezeptmengen).
 * @param {Record<string, string>} zutatenIds  Zutatenname → Lebensmittel-Id
 * @returns {Array<{g: object, aus: string}>}  aus = Zutat, die am meisten beiträgt
 */
export function gerichteFuer(nid, gerichte, zutatenIds, lebensmittel, anzahl = 3) {
  const nach = foodsNachId(lebensmittel);
  return gerichte.map((g) => {
    const teile = g.zutaten.map((z) => {
      const f = nach.get(zutatenIds[z]);
      return { z, menge: f ? naehrMenge(f, nid, f.portionen[0].menge) : 0 };
    }).sort((a, b) => b.menge - a.menge);
    return { g, aus: teile[0].z, summe: teile.reduce((s, x) => s + x.menge, 0) };
  }).sort((a, b) => b.summe - a.summe || a.g.minuten - b.g.minuten).slice(0, anzahl).map(({ g, aus }) => ({ g, aus }));
}
