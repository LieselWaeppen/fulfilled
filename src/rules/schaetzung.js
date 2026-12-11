// Gescannte Produkte (Open Food Facts) bringen oft keine Mineralstoffe und Vitamine mit. Fehlende Werte werden vom
// passenden Grundlebensmittel übernommen; was das Produkt selbst angibt, bleibt. Gerechnet beim Anzeigen, nichts gespeichert,
// deshalb gilt es auch für alte Einträge. Zuordnung über den Namen wie im Wochenblick (nur pflanzliche und fermentierte
// Lebensmittel, nie Gerichte), dazu eine Gegenprobe über die Kalorien. Annahmen des Teams, nicht aus einer Quelle.

import { NAEHR_IDS } from './naehrstoffe.js';
import { nameZuLebensmittel, kandidatenAus } from './wochenblick.js';

// Kalorien des Produkts im Verhältnis zum Grundlebensmittel. Außerhalb ist es vermutlich etwas anderes
// (trocken statt gekocht, Tee mit Orangengeschmack statt Orange).
export const KCAL_VON = 0.65;
export const KCAL_BIS = 1.5;

const istGescannt = (f) => String(f.id).startsWith('off-');

/** Dieselbe Liste; gescannte Produkte mit Lücken als ergänzte Kopie mit `geschaetztWie` (Name des Grundlebensmittels). */
export function schaetzeFehlende(lebensmittel) {
  const kandidaten = kandidatenAus(lebensmittel.filter((f) => !istGescannt(f) && !f.eigen && f.naehrstoffe));
  return lebensmittel.map((f) => {
    if (!istGescannt(f)) return f;
    const basis = nameZuLebensmittel(f.name, kandidaten);
    const verhaeltnis = basis ? f.kcal100 / basis.kcal100 : 0;
    if (!(verhaeltnis >= KCAL_VON && verhaeltnis <= KCAL_BIS)) return f;
    const fehlt = NAEHR_IDS.filter((n) => f.naehrstoffe?.[n] == null && basis.naehrstoffe[n] != null);
    if (!fehlt.length) return f;
    return { ...f, naehrstoffe: { ...f.naehrstoffe, ...Object.fromEntries(fehlt.map((n) => [n, basis.naehrstoffe[n]])) }, geschaetztWie: basis.name };
  });
}
