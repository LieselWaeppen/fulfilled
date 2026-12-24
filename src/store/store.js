// Speicher-Schnittstelle (Port, QS-10). Die Oberfläche und die Regeln kennen nur diese Schnittstelle.
// Es gibt einen lokalen Adapter (Google Drive ist gestrichen, D-44).
//
// Datenformat: siehe defaultState(). schemaVersion steigt bei jeder Änderung des Formats;
// migrate() hebt ältere Stände (auch aus Importen) auf die aktuelle Version.

import { defaultState, migrate, ImportFehler } from './schema.js';
import { passt } from './pruefung.js';

// Das Datenformat steht in schema.js; von hier aus weitergereicht, damit es eine Anlaufstelle bleibt
export { SCHEMA_VERSION, leererLernpfad, defaultState, migrate, ImportFehler } from './schema.js';

export const APP_ID = 'fulfilled';

/** Setzt Startwert der Zufallsreihenfolge und Startdatum, falls sie fehlen (erster Start, Import, nach dem Löschen). */
export function mitStartwerten(state, heute, zufall = Math.random) {
  const kopie = structuredClone(state);
  kopie.settings.seed = kopie.settings.seed || Math.floor(zufall() * 2 ** 31) + 1;
  kopie.settings.startdatum = kopie.settings.startdatum || heute;
  return kopie;
}

/** Export als JSON-Text (QS-3). */
export function exportiere(state, jetzt = new Date(), medien = {}) {
  const mit = Object.keys(medien).length ? { medien } : {};
  return JSON.stringify({ app: APP_ID, exportiertAm: jetzt.toISOString(), daten: state, ...mit }, null, 2);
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
  if (!passt(obj.daten)) throw new ImportFehler('kein_objekt'); // vor dem Hochziehen, das sich auf die Form verlässt
  return migrate(obj.daten);
}

/* ---------- Adapter ---------- */

/** Es liegt ein gespeicherter Stand vor, den diese Version nicht lesen kann. Er darf nicht überschrieben werden. */
export class LadeFehler extends Error {
  constructor(code, roh) {
    super(code);
    this.code = code; // 'zu_neu' oder 'unlesbar'
    this.roh = roh;
  }
}

export function localStorageAdapter(key = 'fulfilled.v1', storage = globalThis.localStorage) {
  return {
    key,
    /** null, wenn nichts gespeichert ist. Wirft LadeFehler, wenn etwas da ist, das sich nicht lesen lässt. */
    load() {
      let raw;
      try {
        raw = storage.getItem(key);
      } catch {
        return null; // Speicher gesperrt: Dann scheitert auch das Schreiben.
      }
      if (!raw) return null;
      try {
        return migrate(JSON.parse(raw));
      } catch (e) {
        throw new LadeFehler(e.code === 'zu_neu' ? 'zu_neu' : 'unlesbar', raw);
      }
    },
    /** Hebt den gespeicherten Stand unter eigenem Schlüssel auf und gibt erst dann den Platz frei. */
    beiseitelegen(jetzt = new Date()) {
      try {
        storage.setItem(`${key}.unlesbar-${jetzt.toISOString()}`, storage.getItem(key));
        storage.removeItem(key);
        return true;
      } catch {
        return false;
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
    /** Löscht den Stand und alles, was beiseitelegen() aufgehoben hat. */
    clear() {
      const namen = Array.from({ length: storage.length }, (_, i) => storage.key(i));
      for (const n of namen) if (n === key || n.startsWith(`${key}.unlesbar-`)) storage.removeItem(n);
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
    /** Ein anderes Fenster hat gespeichert: dessen Stand übernehmen, sonst überschriebe ihn das nächste Speichern hier. */
    nachladen() {
      const neu = adapter.load();
      if (!neu) return false;
      state = neu;
      return true;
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
