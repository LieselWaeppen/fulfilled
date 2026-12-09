// Häufig eingetragene Lebensmittel je Mahlzeit hochsortieren. Reine Funktionen, keine Speicherung:
// die Häufigkeit wird aus den vorhandenen Tagebucheinträgen abgeleitet.

export const FENSTER_TAGE = 60; // nur die letzten 60 Tage zählen
export const MIN_TAGE = 2;      // ab so vielen Tagen mit Eintrag gilt ein Lebensmittel als „oft“

const ms = (s) => new Date(s + 'T12:00:00').getTime();

/**
 * Zählt, an wie vielen verschiedenen Tagen ein Lebensmittel zur Mahlzeit eingetragen wurde.
 * @param {Object<string, Array>} eintraege  { 'JJJJ-MM-TT': [ { mahlzeit, foodId } ] }
 * @param {string} mahlzeit  'fr' | 'mi' | 'ab' | 'sn'
 * @param {string} heute     'JJJJ-MM-TT'
 * @returns {Map<string, number>} foodId → Anzahl Tage
 */
export function haeufigkeit(eintraege, mahlzeit, heute, fenster = FENSTER_TAGE) {
  const zaehler = new Map();
  const ende = ms(heute);
  for (const [tag, liste] of Object.entries(eintraege || {})) {
    const alter = Math.round((ende - ms(tag)) / 864e5);
    if (!(alter >= 0 && alter < fenster)) continue; // zu alt oder in der Zukunft
    const gesehen = new Set();
    for (const e of liste || []) if (e && e.mahlzeit === mahlzeit && e.foodId) gesehen.add(e.foodId);
    for (const id of gesehen) zaehler.set(id, (zaehler.get(id) || 0) + 1);
  }
  return zaehler;
}

/** Ist das Lebensmittel für diese Mahlzeit oft eingetragen worden? */
export const istOft = (zaehler, id) => (zaehler.get(id) || 0) >= MIN_TAGE;

/**
 * Sortiert die Liste. `basis` ist die bisherige Reihenfolge (Name, deutsch); Gleichstand bleibt dort.
 * Mit Suche (`q` normalisiert, `praefix(f)` sagt, ob der Treffer am Namensanfang steht) zählt zuerst der
 * Namensanfang, die Häufigkeit hilft nur bei Gleichstand. Ohne Suche steht Häufiges oben.
 */
export function sortiere(liste, { q = '', zaehler = new Map(), praefix = () => false, plan = new Set() } = {}) {
  const oft = (f) => (istOft(zaehler, f.id) ? zaehler.get(f.id) : 0);
  return [...liste].sort((a, b) =>
    (q ? Number(praefix(b)) - Number(praefix(a)) : 0)
    || oft(b) - oft(a)
    || Number(plan.has(b.id)) - Number(plan.has(a.id)) // Lebensmittel aus dem Wocheneinkauf nach dem, was du wirklich isst
    || a.name.localeCompare(b.name, 'de'));
}

export const PLAN_TAGE = 7; // ein Wochenplan wirkt eine Woche lang

/** Ids der Lebensmittel im aktuellen Wocheneinkauf; leer, wenn kein Plan da oder er älter als eine Woche ist. */
export function planIds(aktuell, heute) {
  if (!aktuell || !Array.isArray(aktuell.einkauf) || !aktuell.erstellt) return new Set();
  const alter = Math.round((ms(heute) - ms(aktuell.erstellt)) / 864e5);
  return alter >= 0 && alter < PLAN_TAGE ? new Set(aktuell.einkauf.map((e) => e.id)) : new Set();
}
