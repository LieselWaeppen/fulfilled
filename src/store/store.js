// Speicher-Schnittstelle (Port, QS-10). Die Oberfläche und die Regeln kennen nur diese Schnittstelle.
// Es gibt einen lokalen Adapter (Google Drive ist gestrichen, D-44).
//
// Datenformat: siehe defaultState(). schemaVersion steigt bei jeder Änderung des Formats;
// migrate() hebt ältere Stände (auch aus Importen) auf die aktuelle Version.

import { CONFIG } from '../config.js';

export const SCHEMA_VERSION = 3;
export const APP_ID = 'fulfilled';

export function leererLernpfad() {
  return {
    quiz: [],          // [ { datum, tag, abBlock, stufen: { bereich: 1..4 }, fokus: [bereich] } ]
    spaeter: null,     // Datum, an dem Einführung oder Quiz verschoben wurden
    entwurf: null,     // angefangene Einführung oder Quiz: { teil, i, stufen, fokus }
    bloecke: {},       // begonnene Bausteine: { '<nr>': { bereich, stufe } }
    rueckmeldung: {},  // { '<nr>': 'leicht' | 'passt' | 'viel' }
    buehne: [],        // [ { nr, datum } ]; ältere Einträge tragen noch fest, mikro, ende, fehlte oder zu
    rueckblicke: [],   // [ { nr, datum, haken, antworten } ]
    saetze: [],        // [ { nr, datum, antworten: [6 Texte] } ]
  };
}

export function defaultState() {
  return {
    schemaVersion: SCHEMA_VERSION,
    settings: {
      budget: CONFIG.budget.standard,
      zielgewicht: null,
      koerpergroesse: null,      // cm, nur für die Regel zur Warnschwelle, wird nicht angezeigt
      zeigeGewicht: true,        // SI-7: Gewicht ausblendbar
      modus: 'auto',             // 'auto' | 'hell' | 'dunkel'
      hinweisGelesen: false,     // SI-1: Hinweis beim ersten Start
      reihenfolge: 'zufall',     // 'zufall' (Aufgaben pro Woche gemischt) oder 'fest'
      seed: 0,                   // Startwert für die Zufallsreihenfolge (wird beim ersten Start gesetzt)
      startdatum: null,          // erster Nutzungstag
      standortVerschoben: null,  // Datum, an dem die Standortbestimmung auf morgen verschoben wurde
    },
    eintraege: {},               // { 'JJJJ-MM-TT': [ { id, mahlzeit, name, portion, kcal, gramm, kcal100, art, warum } ] }
    gewichte: {},                // { 'JJJJ-MM-TT': kg }
    notizen: {},                 // { 'JJJJ-MM-TT': text }
    fortschritt: {
      lektionen: {},             // { lektionId: Datum }
      programm: { erledigt: {} }, // { erledigt: { '<aufgabeId>': Datum } }
      challenges: { aktiv: null, abgeschlossen: [] }, // aktiv: { id, start, done: { '<index>': Datum } }
    },
    standort: [],                // frühere Standortbestimmung (bis Version 2), wird nur noch aufbewahrt
    lernpfad: leererLernpfad(),
    einschub: null,              // angehefteter Einschub: { id, seit }
    stattfinden: { funde: [] },  // „Hier warst du“: [ { id, datum, rubrik, titel, text, medium: 'bild' | 'ton' | null } ]; Medien in IndexedDB
    strategien: [],              // siehe docs/09, ST-1
    begleitung: [],              // gemerkte "Gerade jetzt"-Momente (optional)
    hinweise: { letzterHinweis: null },
    eigeneLebensmittel: [],
    planer: { form: 'vegan', ausgeschlossen: [], saison: true, aktuell: null }, // Wocheneinkauf-Planer
    kochen: { klassiker: [], heute: null }, // „Was kochen wir?“: [ { id, name } ], { datum, name, beilage }
    wg: { einzug: {}, stimmen: {}, heute: null }, // „Entdecken“: { '<runde>': gast }, { gast: 'bleibt' | 'besuch' | 'aus' }, { datum, name, beilage }
  };
}

/** Hebt einen Datenstand auf die aktuelle Version. Unbekannte neuere Versionen werden abgelehnt. */
export function migrate(daten) {
  if (!daten || typeof daten !== 'object') throw new ImportFehler('kein_objekt');
  const v = daten.schemaVersion;
  if (typeof v !== 'number') throw new ImportFehler('keine_version');
  if (v > SCHEMA_VERSION) throw new ImportFehler('zu_neu');
  const basis = defaultState();
  // v1 -> v2: Fortschritt der Aufgaben nach Id statt nach Tagnummer ("3" -> "p1-003")
  const erledigt = {};
  for (const [k, d] of Object.entries(daten.fortschritt?.programm?.erledigt || {})) {
    erledigt[/^\d+$/.test(k) ? `p1-${String(k).padStart(3, '0')}` : k] = d;
  }
  return {
    ...basis,
    ...daten,
    settings: { ...basis.settings, ...(daten.settings || {}) },
    fortschritt: {
      lektionen: { ...(daten.fortschritt?.lektionen || {}) },
      programm: { erledigt },
      challenges: {
        aktiv: daten.fortschritt?.challenges?.aktiv ?? null,
        abgeschlossen: [...(daten.fortschritt?.challenges?.abgeschlossen || [])],
      },
    },
    standort: Array.isArray(daten.standort) ? daten.standort : [],
    // v2 -> v3: Lernpfad ergänzt
    lernpfad: { ...leererLernpfad(), ...(daten.lernpfad || {}) },
    kochen: {
      klassiker: Array.isArray(daten.kochen?.klassiker) ? daten.kochen.klassiker : [],
      heute: daten.kochen?.heute ?? null,
    },
    wg: { einzug: { ...(daten.wg?.einzug || {}) }, stimmen: { ...(daten.wg?.stimmen || {}) }, heute: daten.wg?.heute ?? null },
    stattfinden: { funde: Array.isArray(daten.stattfinden?.funde) ? daten.stattfinden.funde : [] },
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

/** Setzt Startwert der Zufallsreihenfolge und Startdatum, falls sie fehlen (erster Start, Import, nach dem Löschen). */
export function mitStartwerten(state, heute, zufall = Math.random) {
  const kopie = structuredClone(state);
  kopie.settings.seed = kopie.settings.seed || Math.floor(zufall() * 2 ** 31) + 1;
  kopie.settings.startdatum = kopie.settings.startdatum || heute;
  return kopie;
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
