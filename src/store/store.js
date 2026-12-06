// Speicher-Schnittstelle (Port, QS-10). Die Oberfläche und die Regeln kennen nur diese Schnittstelle.
// M1 hat einen lokalen Adapter. Ein Google-Drive-Adapter (M2) wird später ergänzt.
//
// Datenformat: siehe defaultState(). schemaVersion steigt bei jeder Änderung des Formats;
// migrate() hebt ältere Stände (auch aus Importen) auf die aktuelle Version.

import { CONFIG } from '../config.js';

export const SCHEMA_VERSION = 1;
export const APP_ID = 'fulfilled';

export function defaultState() {
  return {
    schemaVersion: SCHEMA_VERSION,
    settings: {
      budget: CONFIG.budget.standard,
      zielgewicht: null,
      zeigeGewicht: true,        // SI-7: Gewicht ausblendbar
      modus: 'auto',             // 'auto' | 'hell' | 'dunkel'
      hinweisGelesen: false,     // SI-1: Hinweis beim ersten Start
    },
    eintraege: {},               // { 'JJJJ-MM-TT': [ { id, mahlzeit, name, portion, kcal, gramm, kcal100, art, warum } ] }
    gewichte: {},                // { 'JJJJ-MM-TT': kg }
    notizen: {},                 // { 'JJJJ-MM-TT': text }
    fortschritt: {
      lektionen: {},             // { lektionId: Datum }
      programm: { erledigt: {} } // { erledigt: { '<tag>': Datum } }
    },
    strategien: [],              // siehe docs/09, ST-1
    begleitung: [],              // gemerkte "Gerade jetzt"-Momente (optional)
    hinweise: { letzterHinweis: null },
    eigeneLebensmittel: [],
  };
}

/** Hebt einen Datenstand auf die aktuelle Version. Unbekannte neuere Versionen werden abgelehnt. */
export function migrate(daten) {
  if (!daten || typeof daten !== 'object') throw new ImportFehler('kein_objekt');
  const v = daten.schemaVersion;
  if (typeof v !== 'number') throw new ImportFehler('keine_version');
  if (v > SCHEMA_VERSION) throw new ImportFehler('zu_neu');
  // Künftige Schritte: if (v < 2) { ...; } usw.
  const basis = defaultState();
  return {
    ...basis,
    ...daten,
    settings: { ...basis.settings, ...(daten.settings || {}) },
    fortschritt: {
      lektionen: { ...(daten.fortschritt?.lektionen || {}) },
      programm: { erledigt: { ...(daten.fortschritt?.programm?.erledigt || {}) } },
    },
    hinweise: { ...basis.hinweise, ...(daten.hinweise || {}) },
    schemaVersion: SCHEMA_VERSION,
  };
}

export class ImportFehler extends Error {
  constructor(code) {
    super(code);
    this.code = code;
  }
}

/** Export als JSON-Text (QS-3). */
export function exportiere(state, jetzt = new Date()) {
  return JSON.stringify({ app: APP_ID, exportiertAm: jetzt.toISOString(), daten: state }, null, 2);
}

/** Import: prüft, migriert und liefert den neuen Stand. Wirft ImportFehler. */
export function importiere(text) {
  let obj;
  try {
    obj = JSON.parse(text);
  } catch {
    throw new ImportFehler('kein_json');
  }
  if (!obj || obj.app !== APP_ID || !obj.daten) throw new ImportFehler('falsche_datei');
  return migrate(obj.daten);
}

/* ---------- Adapter ---------- */

export function localStorageAdapter(key = 'fulfilled.v1', storage = globalThis.localStorage) {
  return {
    load() {
      try {
        const raw = storage.getItem(key);
        return raw ? migrate(JSON.parse(raw)) : null;
      } catch {
        return null;
      }
    },
    save(state) {
      try {
        storage.setItem(key, JSON.stringify(state));
        return true;
      } catch {
        return false;
      }
    },
    clear() {
      storage.removeItem(key);
    },
  };
}

export function memoryAdapter(start = null) {
  let data = start ? structuredClone(start) : null;
  return {
    load: () => (data ? structuredClone(data) : null),
    save: (s) => ((data = structuredClone(s)), true),
    clear: () => (data = null),
  };
}

/* ---------- Store ---------- */

export function createStore(adapter) {
  let state = adapter.load() || defaultState();
  const hoerer = new Set();
  let speicherFehler = false;

  return {
    get: () => state,
    get speicherFehler() {
      return speicherFehler;
    },
    /** fn bekommt eine Kopie, die verändert werden darf. silent=true: speichert ohne neu zu zeichnen. */
    update(fn, { silent = false } = {}) {
      const kopie = structuredClone(state);
      fn(kopie);
      state = kopie;
      speicherFehler = !adapter.save(state);
      if (!silent) hoerer.forEach((h) => h(state));
    },
    ersetze(neu) {
      state = neu;
      speicherFehler = !adapter.save(state);
      hoerer.forEach((h) => h(state));
    },
    zuruecksetzen() {
      adapter.clear();
      state = defaultState();
      hoerer.forEach((h) => h(state));
    },
    subscribe(fn) {
      hoerer.add(fn);
      return () => hoerer.delete(fn);
    },
  };
}

/** QS-9: Persistenten Speicher anfragen, soweit der Browser das unterstützt. */
export async function persistenzAnfragen() {
  try {
    if (navigator.storage?.persist) return await navigator.storage.persist();
  } catch {
    /* nicht unterstützt */
  }
  return false;
}
