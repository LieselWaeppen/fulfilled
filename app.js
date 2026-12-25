const M = {};
// src/config.js
M["src/config.js"] = (() => {
// Zentrale Einstellungen. Alle Zahlen hier sind Setzungen aus der Knowledge Base
// (docs/04-ampel-regel.md, docs/05-sicherheitsregeln.md), nicht wissenschaftlich belegt.
// Änderungen gehören in den Entscheidungslog (docs/entscheidungen.md).

const CONFIG = {
  ampel: {
    gruenBis: 1.0,          // kcal pro g, wie verzehrt
    gelbBis: 2.4,
    getraenkGruenBis: 10,   // kcal pro 100 ml
    getraenkGelbBis: 40,
  },
  // Ampel für Rezepte: nach kcal je Portion, nicht nach Energiedichte (D-166)
  rezeptAmpel: { leichtUnter: 450, solideBis: 650 },
  budget: {
    standard: 1800,
    warnschwelle: 1200,     // Warnschwelle, keine medizinische Grenze (SI-2)
    min: 500,
    minOhneUntergrenze: 300, // nur Eingabeprüfung gegen Tippfehler, keine Schutzgrenze
    max: 6000,
  },
  gewichtsindexGrenze: 25,  // darüber gilt keine Warnschwelle beim Budget (Nutzerin, 2026-12-06)
  hinweis: {                // Muster-Hinweis SI-5
    tageInFolge: 3,
    minMahlzeiten: 2,
    kgProWoche: 1,
    wochenFuerGewicht: 2,
    tageZwischenHinweisen: 7,
  },
  kommentarStufen: [0, 28, 120, 300], // ab wie vielen Tagen seit Start welche Stufe der Notfallkarte gilt (Vorschlag)
  // Tagesziele für die Nährstoffdeckung: DGE-Referenzwerte für 25 bis unter 51 Jahre, jeweils der höhere Wert
  // von Frauen und Männern; Zink bei mittlerer Phytatzufuhr. Geprüft 2026-12-10 (docs/17-naehrstoffziele.md).
  naehrstoffziele: {
    ballaststoffe: { label: 'Ballaststoffe', einheit: 'g', ziel: 30 },
    eiweiss: { label: 'Eiweiß', einheit: 'g', ziel: 57 },
    kalzium: { label: 'Kalzium', einheit: 'mg', ziel: 1000 },
    eisen: { label: 'Eisen', einheit: 'mg', ziel: 16 },
    magnesium: { label: 'Magnesium', einheit: 'mg', ziel: 350 },
    kalium: { label: 'Kalium', einheit: 'mg', ziel: 4000 },
    zink: { label: 'Zink', einheit: 'mg', ziel: 14 },
    vitamin_c: { label: 'Vitamin C', einheit: 'mg', ziel: 110 },
    folat: { label: 'Folat', einheit: 'µg', ziel: 300 },
  },
  planer: {                 // Wocheneinkauf-Planer
    tage: 7,
    abdeckungZiel: 0.9,     // Ziel: 90 % jedes Nährstoffs, mit möglichst wenig Kalorien
    maxPortionenProLebensmittelUndTag: 3,
    maxNatriumPro100g: 500, // keine Salzbomben (mg Natrium pro 100 g)
    maxProKategorieUndTag: { fleisch: 1, fisch: 1, ei: 1, milch: 2, nuesse: 1, getreide: 5, huelsen: 2, obst: 3, gemuese: 6 },
    ausgeschlosseneKategorien: ['suesses', 'fette', 'getraenke', 'fertig'],
    // Zutaten, Gewürze und Dinge, die man nicht in Portionen isst, sowie Innereien (nur selten)
    ausgeschlosseneIds: ['roggenmehl', 'vollkornmehl', 'weizenmehl', 'weizenkeime', 'weizenkleie', 'haferkleie', 'zitrone', 'limette', 'meerrettich', 'ingwer', 'knoblauch',
      'schnittlauch', 'basilikum', 'dill', 'minze', 'petersilie', 'rhabarber', 'kokosnuss', 'natto', 'miso', 'rinderleber', 'haehnchenleber',
      'gruenkohl', 'gruenkohl_gekocht', 'hummer', 'krabben', 'kaninchen', 'ente', 'wild', 'aal', 'sardellen'],
    auffuellen: { maxPortionenProLebensmittelUndTag: 4, maxProKategorieUndTag: { fleisch: 2, fisch: 1, ei: 2, milch: 3, nuesse: 2, getreide: 8, huelsen: 3, obst: 4, gemuese: 8 } },
    brot: { ids: ['vollkornbrot', 'roggenbrot', 'pumpernickel'], scheibenProTag: 2, mindestensProTag: 2 }, // Abendbrot (Wunsch der Nutzerin, 2026-12-06): jeden Tag Brot, solange das Budget es hergibt
    seltene: { rinderleber: 1, haehnchenleber: 1 }, // höchstens so viele Portionen pro Woche
  },
  pauseSekunden: 600,       // 10-Minuten-Pause (SB-4)
  hilfe: {                  // SI-6
    name: 'Beratungstelefon zu Essstörungen (BIÖG, früher BZgA)',
    telefon: '0221 892031',
    zeiten: 'Mo–Do 10–22 Uhr, Fr–So 10–18 Uhr',
    kosten: 'Kosten wie ein Gespräch ins Kölner Ortsnetz',
    quelle: 'https://www.bundesgesundheitsministerium.de/service/begriffe-von-a-z/e/essstoerungen',
    geprueft: '2026-12-06 (Stand der Seite: 30.10.2026)',
  },
};

return { CONFIG };
})();
// src/store/schema.js
M["src/store/schema.js"] = (() => {
// Datenformat: Ausgangsstand, Hochziehen alter Stände, Importfehler.

const { CONFIG } = M["src/config.js"];

const SCHEMA_VERSION = 3;

function leererLernpfad() {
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

function defaultState() {
  return {
    schemaVersion: SCHEMA_VERSION,
    settings: {
      budget: CONFIG.budget.standard,
      zielgewicht: null,
      koerpergroesse: null,      // cm, nur für die Regel zur Warnschwelle, wird nicht angezeigt
      zeigeGewicht: true,        // SI-7: Gewicht ausblendbar
      zeigeTaille: true,         // Taillenumfang ausblendbar, unabhängig vom Gewicht
      modus: 'auto',             // 'auto' | 'hell' | 'dunkel'
      hinweisGelesen: false,     // SI-1: Hinweis beim ersten Start
      reihenfolge: 'zufall',     // 'zufall' (Aufgaben pro Woche gemischt) oder 'fest'
      seed: 0,                   // Startwert für die Zufallsreihenfolge (wird beim ersten Start gesetzt)
      startdatum: null,          // erster Nutzungstag
      standortVerschoben: null,  // Datum, an dem die Standortbestimmung auf morgen verschoben wurde
    },
    budgetVerlauf: [],           // [ { ab: 'JJJJ-MM-TT' oder '', wert } ]: seit wann welches Tagesbudget galt
    eintraege: {},               // { 'JJJJ-MM-TT': [ { id, mahlzeit, name, portion, kcal, gramm, kcal100, art, warum } ] }
    gewichte: {},                // { 'JJJJ-MM-TT': kg }
    taille: {},                  // { 'JJJJ-MM-TT': cm }: Taillenumfang
    notizen: {},                 // { 'JJJJ-MM-TT': text }
    fortschritt: {
      lektionen: {},             // { lektionId: Datum }
      programm: { erledigt: {}, verfallen: {}, gezeigt: null }, // { erledigt, verfallen: { '<aufgabeId>': Datum }, gezeigt: { id, datum } }
      challenges: { aktiv: null, abgeschlossen: [] }, // aktiv: { id, start, done: { '<index>': Datum } }
    },
    aufgabenSpur: { vorgenommen: {}, bewegt: {}, serien: [] }, // { '<aufgabeId>': Datum }: „Das probier ich“, „Da hat sich was bewegt“; serien: [ { id, datum, schritte: [Datum], bewegt } ]
    stimmung: {},                // { 'JJJJ-MM-TT': { wert: 1..5, zeit: 'HH:MM' } }
    ereignisse: {},              // { 'JJJJ-MM-TT': text }: „Heute war was los“
    standort: [],                // frühere Standortbestimmung (bis Version 2), wird nur noch aufbewahrt
    lernpfad: leererLernpfad(),
    einschub: null,              // angehefteter Einschub: { id, seit }
    stattfinden: { funde: [] },  // „Hier warst du“: [ { id, datum, rubrik, titel, text, medium: 'bild' | 'ton' | null } ]; Medien in IndexedDB
    strategien: [],              // siehe docs/09, ST-1
    begleitung: [],              // gemerkte "Gerade jetzt"-Momente (optional)
    hinweise: { letzterHinweis: null },
    eigeneLebensmittel: [],
    planer: { form: 'vegan', ausgeschlossen: [], saison: true, aktuell: null }, // Wocheneinkauf-Planer
    kochen: { klassiker: [], heute: null }, // „Was kochen wir?“: [ { id, name } ], { datum, name, beilage, rezeptId?, quelle?: 'wg' | 'weihnachten' | 'klassiker' | 'ideen' }
    wg: { einzug: {}, stimmen: {}, heute: null, haken: {} }, // „Entdecken“: { '<runde>': gast }, { gast: 'bleibt' | 'besuch' | 'aus' }, { datum, name, beilage }, { '<runde>': [abgehakter Posten der WG-Rubrik im Wocheneinkauf, der nicht im Plan steht] }
  };
}

/**
 * Füllt fehlende oder leere (null) Felder mit dem Ausgangswert auf. Hat ein Feld eine andere Form als erwartet
 * (Text statt Liste), wird der Stand abgelehnt: sonst hielte er die App bei jedem Start an.
 */
function fuelle(basis, daten) {
  const voll = { ...basis, ...(daten || {}) };
  for (const [k, vorgabe] of Object.entries(basis)) {
    if (vorgabe === null) continue;
    voll[k] ??= vorgabe;
    if (typeof vorgabe === 'object' && (typeof voll[k] !== 'object' || Array.isArray(voll[k]) !== Array.isArray(vorgabe))) throw new ImportFehler('kein_objekt');
  }
  return voll;
}

/** Hebt einen Datenstand auf die aktuelle Version. Unbekannte neuere Versionen werden abgelehnt. */
function migrate(daten) {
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
    ...fuelle(basis, { ...daten, standort: null, kochen: null, wg: null, stattfinden: null }), // diese vier stehen unten
    settings: fuelle(basis.settings, daten.settings),
    planer: fuelle(basis.planer, daten.planer),
    fortschritt: {
      lektionen: { ...(daten.fortschritt?.lektionen || {}) },
      programm: { erledigt, verfallen: { ...(daten.fortschritt?.programm?.verfallen || {}) }, gezeigt: daten.fortschritt?.programm?.gezeigt ?? null },
      challenges: {
        aktiv: daten.fortschritt?.challenges?.aktiv ?? null,
        abgeschlossen: [...(daten.fortschritt?.challenges?.abgeschlossen || [])],
      },
    },
    aufgabenSpur: { vorgenommen: { ...(daten.aufgabenSpur?.vorgenommen || {}) }, bewegt: { ...(daten.aufgabenSpur?.bewegt || {}) }, serien: [...(daten.aufgabenSpur?.serien || [])] },
    stimmung: { ...(daten.stimmung || {}) },
    ereignisse: { ...(daten.ereignisse || {}) },
    standort: Array.isArray(daten.standort) ? daten.standort : [],
    // v2 -> v3: Lernpfad ergänzt
    lernpfad: fuelle(basis.lernpfad, daten.lernpfad),
    kochen: {
      klassiker: Array.isArray(daten.kochen?.klassiker) ? daten.kochen.klassiker : [],
      heute: daten.kochen?.heute ?? null,
    },
    wg: { einzug: { ...(daten.wg?.einzug || {}) }, stimmen: { ...(daten.wg?.stimmen || {}) }, heute: daten.wg?.heute ?? null,
      haken: Object.fromEntries(Object.entries(daten.wg?.haken || {}).filter(([, v]) => Array.isArray(v)).map(([k, v]) => [k, v.filter((x) => typeof x === 'string')])) },
    stattfinden: { funde: Array.isArray(daten.stattfinden?.funde) ? daten.stattfinden.funde : [] },
    hinweise: { ...basis.hinweise, ...(daten.hinweise || {}) },
    schemaVersion: SCHEMA_VERSION,
  };
}

class ImportFehler extends Error {
  constructor(code) {
    super(code);
    this.code = code;
  }
}

return { SCHEMA_VERSION, leererLernpfad, defaultState, migrate, ImportFehler };
})();
// src/store/pruefung.js
M["src/store/pruefung.js"] = (() => {
// Prüft beim Import, ob die Werte einer Sicherung die Form haben, mit der die Ansichten rechnen (D-268).
// Nur für den Import: Was schon auf dem Gerät liegt, wird nie deswegen abgelehnt.
// Fehlende und leere Werte sind erlaubt, außer bei muss(). Texte maskieren die Ansichten selbst mit esc().

const zahl = (v) => Number.isFinite(v) || (typeof v === 'string' && /^-?\d+(\.\d+)?$/.test(v));
const text = (v) => typeof v === 'string';
const positiv = (v) => Number.isFinite(v) && v >= 0;
const von = (min, max) => (v) => Number.isInteger(v) && v >= min && v <= max;

const muss = (form) => ({ muss: form });
const liste = (form) => ({ liste: form });
const je = (form) => ({ je: form }); // Objekt mit freien Schlüsseln, meist Tagen
const felder = (form) => ({ felder: form });

const FORM = felder({
  settings: felder({ budget: zahl, zielgewicht: zahl, koerpergroesse: zahl, seed: zahl }),
  budgetVerlauf: liste(felder({ ab: text, wert: zahl })),
  eintraege: je(liste(felder({ name: text, kcal: zahl, kcal100: muss(positiv), gramm: zahl }))),
  gewichte: je(zahl),
  taille: je(zahl),
  stimmung: je(felder({ wert: von(1, 5) })),
  fortschritt: felder({ challenges: felder({ abgeschlossen: liste() }) }),
  aufgabenSpur: felder({ serien: liste(felder({ schritte: liste(text) })) }),
  lernpfad: felder({ quiz: liste(felder({ stufen: muss(je(von(0, 4))), fokus: muss(liste(text)) })),
    entwurf: felder({ i: muss(von(0, 7)), stufen: muss(je(von(0, 4))), fokus: muss(liste(text)) }), bloecke: je(felder({ stufe: von(1, 4) })),
    buehne: liste(felder({})), rueckblicke: liste(felder({})), saetze: liste(felder({ antworten: muss(liste()) })),
  }),
  begleitung: liste(felder({})),
  stattfinden: felder({ funde: liste(felder({ datum: muss(text) })) }),
  strategien: liste(felder({ titel: text, dauer_min: zahl, situationen: liste(text), nutzungen: liste(felder({})) })),
  eigeneLebensmittel: liste(felder({
    id: muss(text), name: muss(text), kcal100: muss(positiv), naehrstoffe: je(zahl),
    portionen: muss(liste(felder({ label: text, menge: muss(zahl) }))),
  })),
  planer: felder({ ausgeschlossen: liste(text), aktuell: felder({ einkauf: liste(felder({ id: muss(text), portionen: zahl })), schnitt: felder({ kcal: zahl, basisKcal: zahl, abdeckung: je(zahl) }) }) }),
  kochen: felder({ klassiker: liste(felder({ name: muss(text) })) }),
});

const istObjekt = (v) => typeof v === 'object' && !Array.isArray(v);

/** true, wenn `v` zur Form passt. */
function passt(v, form = FORM) {
  if (!form) return true;
  if (form.muss) return v !== null && v !== undefined && passt(v, form.muss);
  if (v === null || v === undefined) return true;
  if (typeof form === 'function') return form(v);
  if ('liste' in form) return Array.isArray(v) && v.every((x) => !form.liste || passt(x, muss(form.liste)));
  if (!istObjekt(v)) return false;
  if (form.je) return Object.values(v).every((x) => passt(x, form.je));
  return Object.entries(form.felder).every(([k, f]) => passt(v[k], f));
}

return { passt };
})();
// src/store/store.js
M["src/store/store.js"] = (() => {
// Speicher-Schnittstelle (Port, QS-10). Die Oberfläche und die Regeln kennen nur diese Schnittstelle.
// Es gibt einen lokalen Adapter (Google Drive ist gestrichen, D-44).
//
// Datenformat: siehe defaultState(). schemaVersion steigt bei jeder Änderung des Formats;
// migrate() hebt ältere Stände (auch aus Importen) auf die aktuelle Version.

const { defaultState, migrate, ImportFehler } = M["src/store/schema.js"];
const { passt } = M["src/store/pruefung.js"];

// Das Datenformat steht in schema.js; von hier aus weitergereicht, damit es eine Anlaufstelle bleibt


const APP_ID = 'fulfilled';

/** Setzt Startwert der Zufallsreihenfolge und Startdatum, falls sie fehlen (erster Start, Import, nach dem Löschen). */
function mitStartwerten(state, heute, zufall = Math.random) {
  const kopie = structuredClone(state);
  kopie.settings.seed = kopie.settings.seed || Math.floor(zufall() * 2 ** 31) + 1;
  kopie.settings.startdatum = kopie.settings.startdatum || heute;
  return kopie;
}

/** Export als JSON-Text (QS-3). */
function exportiere(state, jetzt = new Date(), medien = {}) {
  const mit = Object.keys(medien).length ? { medien } : {};
  return JSON.stringify({ app: APP_ID, exportiertAm: jetzt.toISOString(), daten: state, ...mit }, null, 2);
}

/** Import: prüft, migriert und liefert den neuen Stand. Wirft ImportFehler. */
function importiere(text) {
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
class LadeFehler extends Error {
  constructor(code, roh) {
    super(code);
    this.code = code; // 'zu_neu' oder 'unlesbar'
    this.roh = roh;
  }
}

function localStorageAdapter(key = 'fulfilled.v1', storage = globalThis.localStorage) {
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

function memoryAdapter(start = null) {
  let data = start ? structuredClone(start) : null;
  return {
    load: () => (data ? structuredClone(data) : null),
    save: (s) => ((data = structuredClone(s)), true),
    clear: () => (data = null),
  };
}

/* ---------- Store ---------- */

function createStore(adapter) {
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
async function persistenzAnfragen() {
  try {
    if (navigator.storage?.persist) return await navigator.storage.persist();
  } catch {
    /* nicht unterstützt */
  }
  return false;
}

return { APP_ID, mitStartwerten, exportiere, importiere, LadeFehler, localStorageAdapter, memoryAdapter, createStore, persistenzAnfragen, SCHEMA_VERSION: M["src/store/schema.js"].SCHEMA_VERSION, leererLernpfad: M["src/store/schema.js"].leererLernpfad, defaultState: M["src/store/schema.js"].defaultState, migrate: M["src/store/schema.js"].migrate, ImportFehler: M["src/store/schema.js"].ImportFehler };
})();
// src/rules/rezepte.js
M["src/rules/rezepte.js"] = (() => {
// Rezeptkatalog (content/rezepte.json): ein Rezept je id, egal von wo aus ein Gericht darauf verweist
// (eigene Gerichte g…, Weihnachten w…, Hülsen-WG h…). Gerichtlisten tragen nur Name, Zutaten und die id.

const rezeptVon = (rezepte, id) => (rezepte || []).find((r) => r.id === id);

/** Hängt Zeit, Mengen, Schritte und kcal aus dem Katalog an die Gerichte (gerichte, weihnachten, winter). */
function mitRezepten(kochen, rezepte) {
  const nach = new Map((rezepte || []).map((r) => [r.id, r]));
  const an = (liste) => (liste || []).map((g) => (nach.has(g.id) ? { ...nach.get(g.id), ...g } : g));
  return { ...kochen, gerichte: an(kochen.gerichte), weihnachten: an(kochen.weihnachten), winter: an(kochen.winter) };
}

return { rezeptVon, mitRezepten };
})();
// src/content.js
M["src/content.js"] = (() => {
// Lädt die Inhaltsdateien (Aufgaben, Lektionen, Situationen, Ideen, Lebensmittel).
// Neue Aufgaben-Wellen: Datei in content/tasks/ anlegen und in TASK_DATEIEN eintragen (und in sw.js).

const { mitRezepten } = M["src/rules/rezepte.js"];

const TASK_DATEIEN = ['content/tasks/phase-1.json'];

// Beim Ausliefern liegen alle Startinhalte in einer Datei (tools/buendeln.mjs setzt sie hier ein, Issue #30).
const PAKET = 'content/start.json';
let paket;

async function json(pfad) {
  if (PAKET) {
    const inhalt = (await (paket ??= hole(PAKET)))[pfad];
    if (inhalt) return inhalt;
  }
  return hole(pfad);
}

async function hole(pfad) {
  const r = await fetch(pfad);
  if (!r.ok) throw new Error(`${pfad}: ${r.status}`);
  return r.json();
}

/** Was der Start nicht braucht, kommt danach. Ohne Erfolg bleibt die Suche bei der eigenen Liste. */
async function ladeNachschlag(inhalte) {
  try {
    inhalte.bls = await json('data/bls.json');
  } catch { /* beim nächsten Start wieder */ }
  try {
    inhalte.rezepte = [...inhalte.rezepte, ...(await json('content/rezepte-wg.json')).rezepte];
  } catch { /* beim nächsten Start wieder */ }
}

async function ladeInhalte() {
  const [lektionen, situationen, ideen, lebensmittel, einstieg, buehne, rueckblick, lernpfad, bausteine, kochen, wg, rezepte, einschuebe, stattfinden, stattfindenOffen, einladung, verantwortung, weihnachten, ...taskDateien] = await Promise.all([
    json('content/lessons.json'),
    json('content/situations.json'),
    json('content/strategies-start.json'),
    json('data/foods.json'),
    json('content/einstieg.json'),
    json('content/buehne.json'),
    json('content/rueckblick.json'),
    json('content/lernpfad.json'),
    json('content/bausteine.json'),
    json('content/gerichte.json'),
    json('content/wg.json'),
    json('content/rezepte.json'),
    json('content/einschuebe.json'),
    json('content/stattfinden.json'),
    json('content/stattfinden-offen.json'),
    json('content/einladung.json'),
    json('content/verantwortung.json'),
    json('content/weihnachten.json'),
    ...TASK_DATEIEN.map(json),
  ]);
  const aufgaben = taskDateien.flatMap((d) => d.aufgaben).sort((a, b) => a.tag - b.tag);
  return {
    aufgaben,
    lektionen: lektionen.lektionen,
    situationen,
    ideen: ideen.ideen,
    lebensmittel: lebensmittel.lebensmittel,
    bls: null, // groß: kommt nach dem ersten Bild (ladeNachschlag)
    einstieg,
    buehne,
    rueckblick,
    lernpfad,
    bausteine: bausteine.bausteine,
    kochen: mitRezepten(kochen, rezepte.rezepte),
    rezepte: [...rezepte.rezepte, ...rezepte.zurListe],
    wg,
    einschuebe: einschuebe.einschuebe,
    stattfinden: stattfinden.ideen,
    stattfindenOffen: stattfindenOffen.ideen,
    einladung: einladung.arten,
    verantwortung,
    weihnachten,
  };
}

return { ladeNachschlag, ladeInhalte };
})();
// src/i18n/de.js
M["src/i18n/de.js"] = (() => {
// Alle Texte der Oberfläche (QS-6). Kein Fließtext im Code. Eine zweite Sprache wäre eine zweite Datei.
// Sprache: gewöhnlich, ohne Schuldwörter, ohne Fachjargon. Siehe docs/07 (Prinzipien).
const DE = {
  'app.name': 'Fulfilled',
  'vielfalt.flagge': 'Progress-Pride-Flagge: Du gehörst dazu',
  'vielfalt.titel': 'Für Vielfalt, gegen Hass',
  'vielfalt.text': 'Fulfilled ist für alle da: egal, woher du kommst, wie dein Körper ist oder was er kann, wen du liebst und als wer du lebst. Sie ist nicht für dich, wenn du damit ein Problem hast.\nJeder Mensch ist wertvoll und gehört dazu. Sei genau so, wie es dir guttut.',
  'vielfalt.knopf': 'Genau so!',
  'nav.heute': 'Heute', 'nav.tagebuch': 'Tagebuch', 'nav.jetzt': 'Jetzt', 'nav.ich': 'Ich',
  'fehler.inhalte': 'Die Inhalte konnten nicht geladen werden.',
  'statt.machen': 'Etwas machen', 'statt.mensch': 'Mit jemandem', 'statt.frei': 'Einfach so',
  'statt.titel': 'Wo möchte ich heute stattfinden?', 'statt.text': 'Drei Ideen. Nimm eine, oder lass dir andere zeigen.', 'statt.text_albern': 'Mit allem, was wabbelt, knorpelt und absteht.', 'statt.text_chaos': 'Eine Karte, ein geheimer Auftrag.',
  'statt.rubrik.alles': 'Überrasch mich', 'statt.rubrik.rueckzug': 'Bei mir', 'statt.rubrik.foto': 'Foto', 'statt.rubrik.ton': 'Ton', 'statt.rubrik.lachen': 'Lachen', 'statt.rubrik.albern': 'Albernes', 'statt.rubrik.wort': 'Wort', 'statt.rubrik.spur': 'Spur', 'statt.rubrik.chaos': 'Chaos',
  'statt.weit.0': 'nur für dich', 'statt.weit.1': 'eine Person bekommt es mit', 'statt.weit.2': 'draußen, vor Leuten', 'statt.weit.3': 'vor Leuten, aber nur du weißt warum',
  'statt.probieren': 'Das probier ich', 'statt.weitere': 'Andere drei', 'statt.da_war_ich': 'Da war ich', 'statt.anders': 'Doch was anderes',
  'statt.foto_machen': 'Foto machen', 'statt.aufnehmen': 'Aufnehmen', 'statt.stopp': 'Stopp', 'statt.erst_stopp': 'Erst die Aufnahme stoppen.', 'statt.datei': 'Datei wählen',
  'statt.kein_mikro': 'Kein Zugriff auf das Mikrofon. Du kannst eine Datei wählen oder es einfach so machen.', 'statt.dein_wort': 'Wenn du magst: was du gesagt hast', 'statt.dein_foto': 'Dein Foto',
  'statt.geheim': 'Geheim', 'statt.auftrag': 'Dein geheimer Auftrag', 'statt.auftrag_text': 'Nur du liest ihn.', 'statt.ziehen': 'Karte ziehen', 'statt.erfuellt': 'Auftrag erfüllt', 'statt.andere_karte': 'Andere Karte',
  'statt.hier_warst_du': 'Hier warst du', 'statt.entfernen': '{name} entfernen', 'statt.entfernen_frage': 'Diesen Eintrag mit Foto oder Aufnahme löschen?', 'statt.nicht_gespeichert': 'Foto oder Aufnahme ließ sich nicht speichern.',
  'einschub.wahl': 'Außer der Reihe?', 'einschub.wartet_wahl': 'Deine Aufgabe wartet so lange.', 'einschub.angeheftet': 'Läuft gerade und steht auf „Heute“.', 'einschub.nimm': 'Nimm, was gerade passt.',
  'einschub.anheften': 'Bis auf Weiteres anheften', 'einschub.titel': 'Einschub: {name}', 'einschub.wartet': 'Deine Aufgabe wartet.',
  'einschub.oeffnen': 'Öffnen', 'einschub.beenden': 'Einschub beenden',
  'home.morgen': 'Guten Morgen', 'home.tag': 'Hallo', 'home.abend': 'Guten Abend',
  'home.uebrig': 'kcal übrig', 'home.drueber': 'kcal drüber',
  'home.noch_nichts': 'Noch nichts eingetragen. Fang einfach mit dem nächsten Bissen an.',
  'home.neuanfang': 'Jede Mahlzeit ist ein neuer Anfang.',
  'home.eintragen': 'Essen eintragen', 'home.abschnitt.tun': 'Tun', 'home.abschnitt.essen': 'Essen', 'home.abschnitt.lernen': 'Lernen',
  'wirkung.knopf': 'Das hat was verändert', 'wirkung.stand': 'Das hat was verändert.',
  'home.gemacht_bewegt': 'Da warst du · das hat was verändert',
  'home.erledigt_markieren': 'Als erledigt markieren', 'home.tag_nr': 'Aufgabe {n}', 'home.gemacht': 'Da warst du', 'home.spaeter': 'Später', 'home.notiz_aendern': 'Notiz ändern', 'home.notiz_neu': 'Notiz dazuschreiben', 'home.notiz_zu': 'Notiz einklappen',
  'home.notiz_platzhalter': 'Optional: Gedanken notieren …',
  'home.programm_ende': 'Du hast alle vorhandenen Aufgaben durch. Neue Aufgaben folgen.',
  'home.lektion': 'Lektion · 2 Min', 'home.nochmal': 'Nochmal lesen', 'home.start': 'Starten',
  'home.lektion_erledigt': 'Heute gelesen', 'home.lektion_offen': 'Lektion noch nicht gelesen',
  'home.statt_marke': 'Spielraum', 'home.statt_text': 'Du bestimmst, wie du heute vorkommst: ganz für dich, mit einer Spur oder vor anderen.', 'home.statt_knopf': 'Ideen ansehen',
  'standort.nicht_heute': 'Heute nicht', 'standort.schliessen': 'Schließen',
  'karte.start_titel': 'Hier anfangen', 'karte.start_text': 'Kurze Einführung und acht Szenen. Daraus entsteht dein Weg.',
  'karte.quiz_titel': 'Standort neu ansehen', 'karte.quiz_text': 'Acht Szenen. Was sich verschoben hat, fließt in die nächsten Wochen ein.',
  'karte.woche_titel': 'Wie war die Woche?', 'karte.woche_bereich': 'Es geht um „{name}“.', 'karte.woche_text': 'Danach richtet sich, wie es in diesem Bereich weitergeht.',
  'karte.woche.leicht': 'Zu leicht', 'karte.woche.passt': 'Passt', 'karte.woche.viel': 'Zu viel',
  'karte.saetze_text': 'Sechs Sätze zu Ende schreiben. So wird sichtbar, wie sich dein Denken bewegt.',
  'karte.buehne_text': 'Die Sitzung ist einberufen.', 'karte.buehne_knopf': 'Vorhang auf',
  'karte.rueckblick_text': 'Absicht, Plan, Tun, Wirkung.',
  'start.intro_nr': 'Einführung {n} von {m}', 'start.quiz_nr': 'Szene {n} von {m}', 'start.zurueck': 'Zurück', 'start.weiter': 'Weiter',
  'start.zum_quiz': 'Zu den Szenen', 'start.spaeter': 'Später', 'start.weiss_nicht': 'Weiß ich nicht',
  'start.fokus_titel': 'Was soll Vorrang haben?', 'start.fokus_text': 'Bis zu zwei. Oder keine, dann beginnt es dort, wo du am meisten neu anfängst.',
  'start.ergebnis': 'Ergebnis zeigen', 'start.hier': 'Hier fängst du an', 'start.hier_text': 'Kein Zeugnis, nur der Startpunkt je Bereich. Passt etwas nicht, ändere es.',
  'start.aendern': 'ändern', 'start.aendern_fuer': 'Stufe für {name} ändern', 'start.themen': 'Deine nächsten Themen',
  'start.themen_text': 'Die ersten vier Wochen sind das Ankommen, danach geht es so weiter.', 'start.woche': 'Woche {n}', 'start.vorrang': 'Vorrang', 'start.los': 'So loslegen',
  'buehne.titel': 'Die Bühne', 'buehne.regie': 'Du führst Regie.', 'buehne.mikro': 'Wer bekommt das Mikro?', 'buehne.was_wird': 'Chefin, was wird?',
  'buehne.weiter': 'Weiter', 'buehne.fertig': 'Fertig', 'buehne.vorhang': 'Vorhang zu',
  'buehne.keine_therapie': 'Ein Spiel zum Hinhören, keine Therapie. Wenn etwas zu nah geht, mach zu. Hilfe und Beratung findest du unter „Ich“.',
  'rueckblick.titel': 'Rückblick', 'rueckblick.text': 'Ein Wort je Zeile reicht. Alles ist freiwillig.', 'rueckblick.haken': 'Wo passte es nicht zusammen?',
  'saetze.titel': 'Sätze zu Ende schreiben', 'saetze.text': 'Schreib, was zuerst kommt. Es gibt kein richtig oder falsch.',
  'saetze.erste': 'Gemerkt. Beim nächsten Mal siehst du beide Fassungen untereinander.', 'saetze.damals': 'am {datum}', 'saetze.heute': 'heute',
  'weg.titel': 'Mein Weg',
  'weg.bereich.spueren.text': 'Hunger, Durst, Müdigkeit: Je früher du ein Signal bemerkst, desto mehr Möglichkeiten hast du noch.',
  'weg.bereich.spueren.akzeptanz.titel': 'Bemerken', 'weg.bereich.spueren.akzeptanz.frage': 'Was meldet sich?',
  'weg.bereich.spueren.akzeptanz.text': 'Die Impulse auf „Heute“ laden dich ein, auf Signale deines Körpers zu achten. Auch „nichts“ ist eine Antwort.',
  'weg.bereich.spueren.wirkung.titel': 'Antworten', 'weg.bereich.spueren.wirkung.frage': 'Was machst du damit?',
  'weg.bereich.spueren.wirkung.text': 'Die Impulse auf „Heute“ laden dich ein, auf ein Signal mit etwas Kleinem zu antworten und zu schauen, was sich ändert.',
  'weg.bereich.gefuehle.text': 'Probier aus, was passiert, wenn du dem Gefühl einen Namen gibst. Danach wählst du, was folgt, Essen eingeschlossen.',
  'weg.bereich.gefuehle.akzeptanz.titel': 'Zulassen', 'weg.bereich.gefuehle.akzeptanz.frage': 'Was darf da sein?',
  'weg.bereich.gefuehle.akzeptanz.text': 'Die Impulse auf „Heute“ laden dich ein, ein Gefühl da sein zu lassen, ohne es gleich loswerden zu müssen.',
  'weg.bereich.gefuehle.wirkung.titel': 'Wählen', 'weg.bereich.gefuehle.wirkung.frage': 'Was folgt darauf?',
  'weg.bereich.gefuehle.wirkung.text': 'Die Impulse auf „Heute“ laden dich ein, selbst zu wählen, was nach dem Gefühl kommt. Essen ist dabei eine mögliche Wahl.',
  'weg.bereich.team.text': 'In dir sprechen mehrere Stimmen, und die lauteste hat nicht automatisch recht. Du führst die Runde.',
  'weg.bereich.team.akzeptanz.titel': 'Zuhören', 'weg.bereich.team.akzeptanz.frage': 'Wer meldet sich?',
  'weg.bereich.team.akzeptanz.text': 'Die Impulse auf „Heute“ laden dich ein, die Stimmen in dir zu hören, auch die unbequemen. Keine muss verschwinden.',
  'weg.bereich.team.wirkung.titel': 'Regie führen', 'weg.bereich.team.wirkung.frage': 'Wem gibst du das Wort?',
  'weg.bereich.team.wirkung.text': 'Die Impulse auf „Heute“ laden dich ein, zu bestimmen, wer gerade reden darf und wer Pause hat.',
  'weg.bereich.alltag.text': 'Vieles läuft von selbst. Ein kleiner Wenn-dann-Plan setzt genau an der Stelle an, an der du etwas anders haben willst.',
  'weg.bereich.alltag.akzeptanz.titel': 'Hinsehen', 'weg.bereich.alltag.akzeptanz.frage': 'Wie läuft der Tag wirklich?',
  'weg.bereich.alltag.akzeptanz.text': 'Die Impulse auf „Heute“ laden dich ein, deinen Alltag so anzuschauen, wie er ist, nicht wie er sein sollte.',
  'weg.bereich.alltag.wirkung.titel': 'Umbauen', 'weg.bereich.alltag.wirkung.frage': 'Welche Stelle änderst du?',
  'weg.bereich.alltag.wirkung.text': 'Die Impulse auf „Heute“ laden dich ein, eine einzelne Stelle im Tag anders zu machen und zu prüfen, ob es passt.',
  'weg.bereich.kueche.text': 'Probier aus, was sich ändert, wenn etwas Frisches sichtbar und vorbereitet bereitliegt.',
  'weg.bereich.kueche.akzeptanz.titel': 'Schmecken', 'weg.bereich.kueche.akzeptanz.frage': 'Was isst du gern?',
  'weg.bereich.kueche.akzeptanz.text': 'Die Impulse auf „Heute“ laden dich ein, zu bemerken, was dir schmeckt und was dir bekommt, ohne Urteil.',
  'weg.bereich.kueche.wirkung.titel': 'Vorbereiten', 'weg.bereich.kueche.wirkung.frage': 'Was stellst du bereit?',
  'weg.bereich.kueche.wirkung.text': 'Die Impulse auf „Heute“ laden dich ein, dir etwas zurechtzulegen, das dir später die Wahl leichter machen soll.',
  'weg.bereich.bewegung.text': 'Bewegung und Pause gehören zusammen. Hier zählt, was sich angenehm anfühlt, nicht was am meisten leistet.',
  'weg.bereich.bewegung.akzeptanz.titel': 'Annehmen', 'weg.bereich.bewegung.akzeptanz.frage': 'Was geht heute, was nicht?',
  'weg.bereich.bewegung.akzeptanz.text': 'Die Impulse auf „Heute“ laden dich ein, deinen Körper so zu nehmen, wie er heute ist.',
  'weg.bereich.bewegung.wirkung.titel': 'Losgehen', 'weg.bereich.bewegung.wirkung.frage': 'Was probierst du?',
  'weg.bereich.bewegung.wirkung.text': 'Die Impulse auf „Heute“ laden dich ein, eine kleine Bewegung oder eine Pause auszuwählen, die dir angenehm ist.',
  'weg.bereich.menschen.text': 'Bemerkungen von anderen können lange nachhallen. Es hilft, vorher zu wissen, was du stehen lässt und wo du gehst.',
  'weg.bereich.menschen.akzeptanz.titel': 'Wahrnehmen', 'weg.bereich.menschen.akzeptanz.frage': 'Was bleibt hängen?',
  'weg.bereich.menschen.akzeptanz.text': 'Die Impulse auf „Heute“ laden dich ein, zu merken, was Bemerkungen anderer in dir auslösen. Das darf so sein.',
  'weg.bereich.menschen.wirkung.titel': 'Grenze setzen', 'weg.bereich.menschen.wirkung.frage': 'Was lässt du stehen?',
  'weg.bereich.menschen.wirkung.text': 'Die Impulse auf „Heute“ laden dich ein, auszuprobieren, wo du antwortest, wo du schweigst und wo du gehst.',
  'weg.bereich.wichtig.text': 'Such dir etwas aus, das dir gefällt, und gib ihm diese Woche Platz. Freude braucht keine Begründung.',
  'weg.bereich.wichtig.akzeptanz.titel': 'Würdigen', 'weg.bereich.wichtig.akzeptanz.frage': 'Was war okay?',
  'weg.bereich.wichtig.akzeptanz.text': 'Die Impulse auf „Heute“ laden dich ein, zu sehen, was schon da ist und dir guttut.',
  'weg.bereich.wichtig.wirkung.titel': 'Platz schaffen', 'weg.bereich.wichtig.wirkung.frage': 'Wofür sorgst du?',
  'weg.bereich.wichtig.wirkung.text': 'Die Impulse auf „Heute“ laden dich ein, etwas, das dir wichtig ist, eine feste Stelle zu geben.',
  'weg.akzeptanz': 'Selbstakzeptanz', 'weg.wirksamkeit': 'Selbstwirksamkeit',
  'weg.w1.titel': 'Körper spüren und neugierig sein',
  'weg.w1.text': 'Noch geht es nicht darum, etwas zu verbessern. Du schaust nach, was da ist, und probierst Kleines aus, um zu sehen, was passiert.',
  'weg.w1.akzeptanz.titel': 'Spüren', 'weg.w1.akzeptanz.frage': 'Was meldet der Körper?',
  'weg.w1.akzeptanz.text': 'Die Impulse auf „Heute“ laden dich ein, auf deinen Körper zu achten und zu bemerken, was in dir mitredet. Ob du etwas spürst, ist egal.',
  'weg.w1.wirkung.titel': 'Ausprobieren', 'weg.w1.wirkung.frage': 'Was geht heute?',
  'weg.w1.wirkung.text': 'Die Impulse auf „Heute“ laden dich ein, Kleines auszuprobieren. So findest du nach und nach heraus, was dir liegt und was du selbst anstoßen kannst.',
  'weg.w2.titel': 'Gefühle bemerken und dazwischengehen',
  'weg.w2.text': 'Gefühle dürfen da sein. Du schaust, was gerade los ist, und probierst aus, ob zwischen Gefühl und Handlung etwas Platz hat.',
  'weg.w2.akzeptanz.titel': 'Benennen', 'weg.w2.akzeptanz.frage': 'Was ist gerade da?',
  'weg.w2.akzeptanz.text': 'Die Impulse auf „Heute“ laden dich ein, dem, was gerade da ist, einen Namen zu geben. Jede Antwort gilt, auch „nichts“.',
  'weg.w2.wirkung.titel': 'Dazwischengehen', 'weg.w2.wirkung.frage': 'Was schiebst du dazwischen?',
  'weg.w2.wirkung.text': 'Die Impulse auf „Heute“ laden dich ein, zwischen Gefühl und Handlung etwas Eigenes zu setzen. Danach entscheidest du frei.',
  'weg.w3.titel': 'Rückhalt',
  'weg.w3.text': 'Manche Momente werden eng. Du schaust, was dich trägt, und legst dir etwas zurecht, bevor du es brauchst.',
  'weg.w3.akzeptanz.titel': 'Merken', 'weg.w3.akzeptanz.frage': 'Was ist, wie es ist?',
  'weg.w3.akzeptanz.text': 'Die Impulse auf „Heute“ laden dich ein, zu bemerken, wo es gerade schwer geht und was dir Halt gibt. Du musst nichts davon bewerten.',
  'weg.w3.wirkung.titel': 'Bereitlegen', 'weg.w3.wirkung.frage': 'Was hast du zur Hand?',
  'weg.w3.wirkung.text': 'Die Impulse auf „Heute“ laden dich ein, dir Bewegungen und Auswege zurechtzulegen. Wann du sie nutzt, entscheidest du.',
  'weg.w4.titel': 'Bilanz',
  'weg.w4.text': 'Vier Wochen sind eine gute Stelle zum Hinschauen: was dir etwas bringt, was es kostet und was du weiterführen willst.',
  'weg.w4.akzeptanz.titel': 'Anerkennen', 'weg.w4.akzeptanz.frage': 'Was bringt es, was kostet es?',
  'weg.w4.akzeptanz.text': 'Die Impulse auf „Heute“ laden dich ein, beides nebeneinander zu sehen. Was du bisher tust, hat Gründe.',
  'weg.w4.wirkung.titel': 'Zeigen', 'weg.w4.wirkung.frage': 'Wo trittst du hervor?',
  'weg.w4.wirkung.text': 'Die Impulse auf „Heute“ laden dich ein, dich in kleinen Momenten zu zeigen oder eine Grenze zu proben.',
  'weg.quiz_nochmal': 'Fragen neu beantworten',
  'home.plan': 'Wocheneinkauf planen',
  'wg.entdecken': 'Entdecken', 'wg.zur_wg': 'Zur WG', 'wg.eingezogen': 'Neu eingezogen: {gast}', 'wg.zimmer_frei': 'Zimmer frei: vier Bewerbungen',
  'wg.titel': 'Die Hülsen-WG', 'wg.titel_offen': 'Vegane WG: Zimmer frei', 'wg.text': 'Jeden Freitag zieht jemand auf Probe ein. Ihr entscheidet, wer bleibt.',
  'wg.text_offen': 'Alle zwei Wochen, jeweils ab Freitag, dürft ihr jemanden einziehen lassen. Oder auch nicht.', 'wg.bis': 'Diese Runde geht bis {datum}',
  'wg.beworben': 'Es haben sich beworben', 'wg.einziehen': 'Einziehen', 'wg.weitere': 'Andere Bewerbungen zeigen', 'wg.war_da': 'war schon da: {stimme}',
  'wg.was_kochen': 'Was kochen wir mit dem Gast?', 'wg.steht_heute': 'Steht für heute', 'wg.dazu': 'Zu den Rezeptklassikern hinzufügen', 'wg.ist_klassiker': 'Zu den Rezeptklassikern hinzugefügt', 'wg.klassiker_voll': 'Die Rezeptklassiker sind voll.',
  'wg.achtung': 'Achtung:', 'wg.hinweise_luecken': 'Die Hinweise sind nicht vollständig. Bei Allergien zählt die Zutatenliste.', 'wg.tausch': 'Nebenbei tauschen:', 'wg.frage': 'Mitbewohnerfrage', 'wg.versammlung': 'Hausversammlung',
  'wg.stimme.bleibt': 'Bleibt', 'wg.stimme.besuch': 'Kommt zu Besuch', 'wg.stimme.aus': 'Zieht aus',
  'wg.echo.bleibt': 'Zimmer vergeben.', 'wg.echo.besuch': 'Gern gesehen, ohne Schlüssel.', 'wg.echo.aus': 'Auch ein Ergebnis. Jetzt wisst ihr es.',
  'wg.meldung': 'Seit Freitag wohnt ein neuer Gast bei euch.', 'wg.meldung_zettel': 'Für den Einkauf am Samstag: {posten}.',
  'wg.zettel': 'Das darf am Samstag auf den Zettel', 'wg.zettel_text': 'Zutaten zu den Gerichten des Gasts. Die Liste ist ein Vorschlag, nichts davon kommt von selbst in den Wocheneinkauf. Was ihr schon im Haus habt, lasst ihr weg.',
  'wg.zettel_text_gast': 'Der Gast selbst. Was zu den Gerichten sonst noch gehört, steht nicht fest. Was ihr schon im Haus habt, lasst ihr weg.',
  'wg.wer_wohnt': 'Wer wohnt bei euch?', 'wg.noch_niemand': 'Noch keine Abstimmung.',
  'woche.titel': 'Diese Woche im Beet', 'woche.eins': 'verschiedene Pflanze', 'woche.viele': 'verschiedene Pflanzen',
  'woche.satz.0': 'Noch leer. Es beginnt mit der ersten Pflanze.', 'woche.satz.1': 'Ein Anfang. Jede neue Pflanze zählt einmal.', 'woche.satz.2': 'Das Beet füllt sich.',
  'woche.satz.3': 'Schon ziemlich bunt.', 'woche.satz.4': 'Viel Vielfalt diese Woche. Mehr muss es nicht sein.',
  'woche.mehr': 'Was ginge noch?', 'woche.mehr_text': 'Drei Anregungen, die diese Woche noch fehlen. Zutaten vom WG-Gast kommen zuerst.',
  'woche.tag.wg': 'WG-Gast', 'woche.tag.fermentiert': 'fermentiert', 'woche.tag.praebiotisch': 'Ballaststoff-Futter',
  'wg.b12': 'Bei veganer Ernährung gehört ein B12-Präparat dazu (DGE 2024).',
  'kochen.titel': 'Was kochen wir?', 'kochen.weitere': 'Andere drei',
  'kochen.reiter.ideen': 'Aus dem Beet', 'kochen.reiter.vorrat': 'Was ist da?', 'kochen.reiter.klassiker': 'Klassiker',
  'kochen.text.ideen': 'Tippt eine Pflanze an: drei Gerichte, in denen viel davon steckt.', 'kochen.text.vorrat': 'Tippt an, was vorne im Kühlschrank oder im Vorrat steht.',
  'rezepte.ansehen': 'Rezept ansehen',
  'rezepte.portionen': 'Menge: {n}', 'rezepte.auch_mit': 'Auch mit {zutat}', 'rezepte.zutaten': 'Zutaten', 'rezepte.schritte': 'So geht’s',
  'rezepte.je_portion': '{n} kcal je Portion', 
  'rezepte.allergene': 'Allergene in den Zutaten: {liste}.', 'rezepte.allergene_oft': 'Je nach Produkt auch: {liste}.',
  'rezepte.eigen': 'Eigenes Kurzrezept, noch nicht nachgekocht.',
  'kochen.reiter.weihnachten': 'Weihnachten', 'kochen.text.weihnachten': 'Für die Tage rund ums Fest: warm, vegan, für zwei. Nachgekocht haben wir noch nichts.',
  'kochen.reiter.winter': 'Winter', 'kochen.text.winter': 'Für Januar und Februar: warmes Wintergemüse, vegan, für zwei. Nachgekocht haben wir noch nichts.',
  'kochen.text.klassiker': 'Eure eigenen Gerichte, dazu eine Beilage aus der Saison.',
  'kochen.frisch': 'Frisches dazu:', 'kochen.nehmen': 'Das machen wir', 'kochen.marke': '{n} Min', 'kochen.dauer': 'etwa {n} Minuten', 'kochen.heute': 'Heute', 'kochen.quelle.wg': 'WG', 'kochen.quelle.weihnachten': 'Weihnachten', 'kochen.quelle.winter': 'Winter', 'kochen.quelle.klassiker': 'Klassiker', 'kochen.quelle.ideen': 'Rezept',
  'kochen.anders': 'Doch was anderes', 'kochen.fehlt': 'es fehlt: {liste}', 'kochen.alles_da': 'alles da',
  'kochen.antippen': 'Tippt ein, zwei Sachen an.', 'kochen.andere_beilage': 'Andere Beilage', 'kochen.abwandeln': 'Mal anders?',
  'kochen.wie_immer': 'Wie immer', 'kochen.mal_anders': 'Mal anders:', 'kochen.entfernen': '{name} entfernen',
  'kochen.neu_erstes': 'Was kocht ihr oft?', 'kochen.neu_weitere': 'Was kocht ihr noch oft?', 'kochen.dazu': 'Zu den Klassikern',
  'plan.titel': 'Wocheneinkauf', 'plan.zurueck': 'Zurück',
  'plan.text': 'Plant eine Woche mit möglichst vielen Nährstoffen bei möglichst wenig Kalorien und füllt dann mit sättigenden Lebensmitteln bis zu deinem Tagesbudget ({kcal} kcal) auf. Die Mengen sind auf ganze Packungen abgestimmt, damit bei frischer Ware möglichst nichts übrig bleibt.',
  'plan.form': 'Ernährungsform', 'plan.form.alles': 'Alles', 'plan.form.vegetarisch': 'Vegetarisch', 'plan.form.vegan': 'Vegan',
  'plan.ausschliessen': 'Lebensmittel ausschließen', 'plan.suche_platzhalter': 'Name eingeben …', 'plan.ausgeschlossen': 'Ausgeschlossen (antippen zum Zulassen):',
  'plan.planen': 'Woche planen', 'plan.neu': 'Neu planen', 'plan.fertig': 'Woche geplant',
  'plan.hinweis': 'Die Tagesziele für Nährstoffe folgen den Referenzwerten der DGE für Erwachsene und sind nicht auf dich persönlich zugeschnitten. Das ist eine Berechnung, keine Ernährungsberatung.', 'plan.liste': 'Einkaufsliste', 'plan.kopieren': 'Kopieren', 'plan.kopiert': 'Liste kopiert', 'plan.nichts_angehakt': 'Hake zuerst an, was mit auf die Liste soll', 'plan.kopieren_fehler': 'Kopieren hat nicht geklappt',
  'plan.saison': 'Saison', 'plan.saison.an': 'Saison beachten ({monat})', 'plan.saison.tag': 'Saison',
  'plan.saison.text': 'Frisches Obst und Gemüse nur, wenn es in Deutschland gerade Saison hat (frisch oder aus dem Lager). Südfrüchte, Tiefkühl, Dose und Trockenware gehen immer. Der Kalender ist eine Annahme.',
  'plan.wg': 'Von der WG: {gast}',
  'plan.geplant': 'geplant: {menge} ({n}× {portion})', 'plan.alle_auf': 'Alle aufklappen', 'plan.alle_zu': 'Alle einklappen',
  'off.knopf': 'Online suchen', 'off.laedt': 'Suche bei Open Food Facts …', 'off.fehler': 'Open Food Facts ist gerade nicht erreichbar. Lokale Treffer bleiben nutzbar.',
  'off.offline': 'Du bist offline. Lokale Treffer bleiben nutzbar.', 'off.titel': 'Aus Open Food Facts ({n})',
  'off.datenschutz': 'Online sendet nur deinen Suchbegriff oder die Barcode-Zahl an Open Food Facts. Gewählte Produkte werden danach auch offline gefunden.',
  'off.knopf_barcode': 'Barcode nachschlagen', 'off.barcode_tipp': 'Klappt das Scannen nicht, tipp die Zahl unter den Strichen ins Suchfeld.',
  'scan.knopf': 'Barcode scannen', 'scan.titel': 'Barcode scannen', 'scan.abbrechen': 'Abbrechen', 'scan.start': 'Kamera startet …', 'scan.suche': 'Halt den Strichcode ruhig ins Bild.',
  'scan.keine_kamera': 'Kein Zugriff auf die Kamera. Du kannst sie in den Einstellungen erlauben oder die Zahl unter den Strichen eintippen.', 'scan.nicht_geladen': 'Der Scanner lässt sich gerade nicht laden. Die Zahl unter den Strichen geht immer.',
  'off.unbekannt': 'Zu diesem Barcode gibt es keine brauchbaren Angaben. Du kannst es als eigenes Lebensmittel anlegen.', 'off.zahl': 'Die Zahl passt noch nicht ganz. Schau, ob eine Ziffer fehlt oder vertauscht ist.',
  'quelle.lizenz': 'Lizenz (ODbL)',
  'off.quelle': 'Quelle: Open Food Facts (Datenbank unter ODbL), von Freiwilligen gepflegt. Werte können falsch sein; Verpackung gilt.',
  'quelle.off': 'Quelle: Open Food Facts (ODbL), von Freiwilligen gepflegt, Werte ohne Gewähr.', 'quelle.produkt': 'Produktseite',
  'quelle.bls': 'Quelle: Bundeslebensmittelschlüssel 4.0, Max Rubner-Institut (CC BY 4.0), Werte gerundet.',
  'quelle.bls_daten': 'Datensatz', 'bls.titel': 'Weitere aus dem Bundeslebensmittelschlüssel ({n})', 'bls.weitere': 'Noch {n} weitere. Ein zweites Wort grenzt ein.',
  'quelle.usda': 'Quelle: USDA FoodData Central (SR Legacy), deutsche Namen und Portionen geschätzt.', 'quelle.eigen': 'Quelle: eigene Angabe.', 'quelle.schaetzung': 'Quelle: Näherungswert von Hand, ohne Nährstoffe.',
  'kat.obst': 'Obst', 'kat.gemuese': 'Gemüse und Pilze', 'kat.getreide': 'Getreide und Brot', 'kat.huelsen': 'Hülsenfrüchte', 'kat.fleisch': 'Fleisch', 'kat.fisch': 'Fisch und Meeresfrüchte',
  'kat.ei': 'Eier', 'kat.milch': 'Milch und Milchprodukte', 'kat.nuesse': 'Nüsse und Samen', 'kat.getraenke': 'Getränke', 'kat.fette': 'Fette und Saucen', 'kat.suesses': 'Süßes und Snacks', 'kat.fertig': 'Fertiggerichte',
  'hunger.stufe1': 'Stufe 1: Das braucht dein Körper', 'hunger.stufe1_text': 'Lebensmittel, die heute noch fehlende Nährstoffe pro Kalorie am besten füllen.',
  'hunger.stufe2': 'Stufe 2: Sättigend bei wenig Kalorien', 'hunger.stufe2_text': 'Viel Eiweiß und Ballaststoffe, viel Volumen für wenig Energie.',
  'hunger.stufe3': 'Stufe 3: Genuss bei wenig Kalorien', 'hunger.stufe3_text': 'Das, was am meisten Genuss gibt, in kleiner Menge.',
  'hunger.grund': 'liefert {n}', 'hunger.eintragen': 'Eintragen', 'hunger.noch': 'Ich habe noch Hunger', 'hunger.reicht': 'Das reicht mir',
  'hunger.ende': 'Das war die letzte Stufe. Wenn du noch Hunger hast, ist Essen weiterhin deine Wahl.',
  'hunger.hinweis': 'Sättigung und Genuss sind Näherungen aus den Daten und meiner Einschätzung, keine Messwerte.',
  'typ.wahrnehmen': 'Wahrnehmen', 'typ.ausprobieren': 'Ausprobieren', 'typ.nachdenken': 'Nachdenken',
  'typ.selbstmitgefuehl': 'Freundlich sein', 'typ.wichtig': 'Wichtig', 'typ.genuss': 'Genuss', 'typ.rueckblick': 'Rückblick',
  'typ.s.glueck': 'Macht mich glücklich', 'typ.s.fokus': 'Darauf kann ich mich fokussieren', 'typ.s.beruhigen': 'Beruhigt mich',
  'typ.s.energie': 'Gibt mir Energie', 'typ.s.ersatzhandlung': 'Statt Essen', 'typ.s.ventil': 'Dampf ablassen', 'typ.s.wichtig': 'Ist mir wichtig', 'typ.s.satz': 'Ein Satz an mich',
  'sit.abends': 'Abends', 'sit.muede': 'Müde', 'sit.stress': 'Stress', 'sit.langeweile': 'Langeweile', 'sit.heisshunger': 'Heißhunger', 'sit.unterwegs': 'Unterwegs', 'sit.kommentar': 'Kommentar zum Körper',
  'hinweis.titel': 'Ein ehrlicher Hinweis',
  'hinweis.grund.energie': 'Du hast an mehreren Tagen hintereinander sehr wenig Energie eingetragen',
  'hinweis.grund.gewicht': 'Dein Gewicht ist zuletzt um etwa {kg} kg pro Woche gesunken',
  'hinweis.und': 'und',
  'hinweis.text': 'Wenn dich das Essen gerade belastet oder es dir schwerfällt, kann ein Gespräch helfen.',
  'hinweis.ok': 'Danke, ausblenden', 'hinweis.keine_diagnose': 'Das ist keine Diagnose und kein Urteil.',
  'willkommen.titel': 'Willkommen bei Fulfilled',
  'willkommen.text1': 'Fulfilled ist ein Begleiter zum Hinschauen: Was esse ich, warum, und was tut mir gut? Es ist ein Lernwerkzeug, kein medizinischer Rat.',
  'willkommen.text2': 'Die Ampel zeigt Energiedichte, nicht gut oder schlecht. Rot heißt: viel Energie auf wenig Raum.',
  'willkommen.text3': 'Deine Daten bleiben auf diesem Gerät. Sichere sie regelmäßig unter „Ich“ mit „Exportieren“, denn der Browser kann Daten löschen.',
  'willkommen.ok': 'Verstanden',
  'diary.heute': 'Heute', 'diary.loeschen': 'Eintrag löschen', 'diary.hinzufuegen': '+ Hinzufügen',
  'diary.zurueck': 'Zurück', 'diary.vor': 'Weiter', 'diary.portion': 'Portion', 'diary.anzahl': 'Anzahl',
  'diary.warum': 'Warum isst du gerade? (optional)', 'diary.eintragen': 'Eintragen', 'diary.weiter': 'Weiter',
  'diary.suchen': 'Suchen', 'diary.eigenes': '+ Eigenes Lebensmittel', 'diary.nichts_gefunden': 'Nichts gefunden.',
  'diary.eingetragen': 'Eingetragen', 'diary.eintragen_weiter': 'Eintragen und nächstes',
  'wieder.titel': 'Frühere Mahlzeiten', 'wieder.einzeln': 'Einzelne Lebensmittel', 'wieder.text': '{mahlzeit} vom {datum}: Tippe an, was diesmal nicht dabei ist.',
  'wieder.schon': 'Eingetragen: {namen}', 'wieder.fertig': 'Fertig',
  'diary.bearbeiten': 'Eintrag bearbeiten', 'diary.menge': 'Menge ({einheit})', 'diary.mahlzeit': 'Mahlzeit', 'diary.aendern': 'Ändern',
  'diary.menge_ungueltig': 'Bitte eine Menge zwischen 1 und {max} angeben.', 'diary.geaendert': 'Geändert',
  'frage.ja': 'Ja', 'frage.nein': 'Abbrechen', 'frage.loeschen': 'Löschen', 'frage.speichern': 'Trotzdem speichern', 'frage.ersetzen': 'Ersetzen', 'frage.neu': 'Neu beginnen', 'frage.ok': 'OK', 'frage.weiter': 'Weiter',
  'diary.loeschen_frage': 'Diesen Eintrag löschen?', 'diary.abbrechen': 'Abbrechen',
  'diary.treffer': '{n} Treffer', 'diary.such_hinweis': 'Häufige Lebensmittel. Tippe, um unter {n} zu suchen.',
  'naehrbeet.titel': 'Deine letzten sieben Tage', 'naehrbeet.tipp': 'Tippt eine Pflanze an.',
  'naehrbeet.waechst_noch': 'Wie groß die Pflanzen sind, zeigt sich, sobald an {n} Tagen etwas im Tagebuch steht (bisher {m}). Heute zählt ab morgen mit.',
  'naehrbeet.voll': 'gut dabei', 'naehrbeet.mittel': 'wächst', 'naehrbeet.klein': 'noch klein',
  'naehrbeet.satz.voll': 'Davon war in den letzten sieben Tagen ordentlich was dabei.', 'naehrbeet.satz.mittel': 'In den letzten sieben Tagen war schon einiges davon dabei, da geht noch was.',
  'naehrbeet.satz.klein': 'In den letzten sieben Tagen war wenig davon dabei.', 'naehrbeet.satz.offen': 'Wie es in den letzten sieben Tagen aussah, zeigt sich nach drei Tagen mit Einträgen.',
  'naehrbeet.gerichte': 'Viel {name} steckt in:', 'naehrbeet.durch': 'vor allem durch {zutat}', 'naehrbeet.grob': 'Größe: grober Schnitt aus dem Tagebuch, heute zählt ab morgen mit.',
  'naehrbeet.geschaetzt': 'Fehlende Werte geschätzt: {liste}.', 'naehrbeet.geschaetzt_wie': '{name} wie {wie}',
  'naehr.keine': 'Für dieses Lebensmittel liegen keine Nährstoffangaben vor.', 'naehr.pro_menge': 'In {g} g',
  'naehr.ballaststoffe': 'Ballaststoffe', 'naehr.eiweiss': 'Eiweiß', 'naehr.kalzium': 'Kalzium', 'naehr.eisen': 'Eisen', 'naehr.magnesium': 'Magnesium', 'naehr.kalium': 'Kalium',
  'mahlzeit.fr': 'Frühstück', 'mahlzeit.mi': 'Mittagessen', 'mahlzeit.ab': 'Abendessen', 'mahlzeit.sn': 'Snacks',
  'warum.hunger': 'Hunger', 'warum.appetit': 'Appetit', 'warum.stress': 'Stress', 'warum.langeweile': 'Langeweile',
  'warum.gesellschaft': 'Gesellschaft', 'warum.belohnung': 'Trost', 'warum.gewohnheit': 'Gewohnheit',
  'ampel.hinweis.g': 'Leicht: viel Volumen für wenig Energie.',
  'ampel.hinweis.y': 'Solide: eine gute Basis, bewusst portioniert.',
  'ampel.hinweis.r': 'Dicht: viel Energie auf wenig Raum. Bewusst gewählt ist das in Ordnung.',
  'eigen.name': 'Name', 'eigen.gramm': 'Menge der Portion (g oder ml)', 'eigen.kcal': 'Kalorien dieser Portion',
  'eigen.art': 'Art', 'eigen.art_essen': 'Lebensmittel', 'eigen.art_trinken': 'Getränk',
  'eigen.ampel_berechnet': 'Die Ampel wird aus Menge und Kalorien berechnet.',
  'eigen.unvollstaendig': 'Bitte Name, Menge und Kalorien angeben.',
  'learn.beleg': 'Grundlage:', 'learn.zurueck': 'Zurück', 'learn.weiter': 'Weiter', 'learn.fertig': 'Fertig',
  'einladung.titel': 'Du bist eingeladen.', 'einladung.text': 'Such dir was aus. Oder mehreres.',
  'einladung.mach_ich': 'Mach ich', 'einladung.anderes': 'Zeig mir was anderes', 'einladung.zurueck': 'Zurück', 'einladung.viel_freude': 'Viel Vergnügen.',
  'now.titel': 'Gerade jetzt', 'now.einleitung': 'Nimm dir einen Moment. Was passt am ehesten?',
  'now.ohne_situation': 'Keine davon, ich möchte einfach hinschauen',
  'now.schritt': 'Schritt {n} von 3',
  'now.erleben': 'Was erlebst du gerade?', 'now.hunger': 'Hunger', 'now.gefuehl': 'Wie fühlst du dich?', 'now.energie': 'Und deine Energie?',
  'now.weiter': 'Weiter',
  'now.wichtig': 'Was ist dir jetzt wichtig?', 'now.eigenes_wort': 'Oder dein eigenes Wort',
  'now.waehlen': 'Was wählst du?', 'now.dir_wichtig': 'Dir ist wichtig: {w}', 'now.idee': 'Idee zum Ausprobieren',
  'now.timer_titel': 'Eine kurze Pause', 'now.timer_text': 'Du musst nichts tun. Atme, trink etwas oder mach, was dir einfällt.',
  'now.timer_vorbei': 'Pause beenden', 'now.timer_vorbei_toast': 'Die Pause ist vorbei.',
  'now.essen_eintragen': 'Essen eintragen',
  'meditation.angeleitet': 'Angeleitet', 'meditation.weiter': 'Weiter', 'meditation.genug': 'Genug für jetzt', 'meditation.ende': 'Schön, dass du dir das genommen hast.',
  'klang.titel': 'Klang', 'klang.still': 'Still', 'klang.puls': 'Puls', 'klang.regen': 'Regen', 'klang.netz': 'Windspiel und Amsel gibt es mit Netz.', 'klang.windspiel': 'Windspiel', 'klang.amsel': 'Amsel', 'now.schritt_von': '{n} von {m}',
  'now.nochmal_text': 'Der Impuls ist noch da. Das ist in Ordnung. Du darfst neu wählen, auch Essen.', 'now.nochmal': 'Neu wählen',
  'now.kommentar_danach': 'Danach auffangen', 'now.hunger_nichts': 'Spüre ich gerade nicht', 'now.hunger_doch': 'Doch, ich schätze es ein',
  'now.merken': 'Für mich merken', 'now.schliessen': 'Schließen', 'now.gemerkt': 'Gemerkt', 'now.fertig': 'Fertig',
  'me.gewicht': 'Gewicht', 'me.gewicht_aus': 'Die Gewichtsanzeige ist ausgeblendet.', 'me.einblenden': 'Einblenden',
  'me.ausblenden': 'Ausblenden', 'me.verlauf': 'Gewichtsverlauf', 'me.kg_heute': 'kg heute', 'me.speichern': 'Speichern',
  'me.start': 'Start', 'me.aktuell': 'Aktuell', 'me.ziel': 'Ziel', 'me.differenz': 'Differenz',
  'me.gewicht_leer': 'Trage dein Gewicht ein. Du siehst Start, Verlauf, Ziel und Differenz.',
  'me.wert_letztes': 'Zuletzt {wert} übernehmen', 'me.gewicht_weniger': '0,1 kg weniger', 'me.gewicht_mehr': '0,1 kg mehr',
  'me.gewicht_ungueltig': 'Bitte ein gültiges Gewicht eingeben.',
  'me.taille': 'Taillenumfang', 'me.taille_aus': 'Der Taillenumfang ist ausgeblendet.', 'me.cm_heute': 'cm heute', 'me.cm_tag': 'cm an diesem Tag',
  'me.taille_leer': 'Wenn du magst: Maßband zwischen Rippen und Hüftknochen, locker ausgeatmet.',
  'me.taille_weniger': '0,5 cm weniger', 'me.taille_mehr': '0,5 cm mehr', 'me.taille_ungueltig': 'Bitte einen gültigen Umfang in cm eingeben.',
  'me.strategien': 'Meine Strategien',
  'me.strategien_text': 'Was macht dich glücklich, worauf kannst du dich fokussieren, was beruhigt dich? Sammle es hier. Es erscheint in „Gerade jetzt“.',
  'me.strategien_leer': 'Noch nichts gesammelt. Füge etwas hinzu oder übernimm eine Idee.',
  'me.strategie_neu': '+ Neue Strategie', 'me.strategie_bearbeiten': 'Strategie bearbeiten', 'me.ideen': 'Ideen zum Übernehmen', 'me.bearbeiten': 'Bearbeiten',
  'me.budget': 'Tagesbudget', 'me.budget_label': 'Kalorien pro Tag', 'me.zielgewicht': 'Zielgewicht in kg (optional)',
  'me.abschnitt.hilfe': 'Hilfe', 'me.abschnitt.app': 'Die App',
  'install.titel': 'App installieren', 'install.knopf': 'Installieren', 'install.weiter': 'Trotzdem installieren', 'install.erst_export': 'Erst exportieren',
  'install.speicher': 'Der Browser und die installierte App können getrennte Speicher haben. Was du hier schon eingetragen hast, wäre dort dann nicht da. Exportiere vorher eine Sicherung und importiere sie in der installierten App.',
  'install.anleitung_ios': 'Öffne Fulfilled in Safari. Tippe unten auf „Teilen“ (das Quadrat mit dem Pfeil nach oben), scrolle im Menü und wähle „Zum Home-Bildschirm“. Dann „Hinzufügen“.',
  'install.anleitung_android': 'Tippe oben rechts auf die drei Punkte und wähle „App installieren“ oder „Zum Startbildschirm hinzufügen“.',
  'install.anleitung_desktop': 'In Chrome oder Edge erscheint in der Adressleiste ein Installationssymbol (Bildschirm mit Pfeil). Safari am Mac: Menü „Ablage“, „Zum Dock hinzufügen“. In Firefox lässt sich die App nicht installieren.',
  'me.hilfe': 'Hilfe und Beratung', 'me.hilfe_text': 'Wenn dich Essen, Gewicht oder Körper belasten, gibt es Menschen, die zuhören.',
  'me.hilfe_quelle': 'Quelle:', 'me.hilfe_seite': 'Bundesgesundheitsministerium', 'me.geprueft': 'geprüft am',
  'me.darstellung': 'Darstellung', 'modus.auto': 'Automatisch', 'modus.hell': 'Hell', 'modus.dunkel': 'Dunkel',
  'me.daten': 'Deine Daten', 'me.daten_text': 'Alles bleibt auf diesem Gerät. Exportiere regelmäßig eine Sicherung, Fotos und Aufnahmen sind dabei. Die Datei ist nicht verschlüsselt.',
  'me.export': 'Exportieren', 'me.import': 'Importieren', 'me.alles_loeschen': 'Alle Daten löschen',
  'me.feedback': 'App-Feedback exportieren', 'me.feedback_text': 'Zeigt, was du an welchem Tag genutzt hast, und deine Klickwege mit Uhrzeit, auch abgebrochene. Ohne Lebensmittel, Gewicht und deine Texte.', 'me.feedback_exportiert': 'App-Feedback wurde heruntergeladen',
  'tag.frage': 'Wie geht es dir heute?', 'tag.offen': 'Was liegt in der Luft?', 'tag.los': 'Heute war was los', 'tag.los_platzhalter': 'Ein paar Worte, wenn du magst',
  'tag.stufe.1': 'schwer', 'tag.stufe.2': 'eher schwer', 'tag.stufe.3': 'mittel', 'tag.stufe.4': 'eher gut', 'tag.stufe.5': 'gut',
  'tag.frage_frueher': 'Wie ging es dir?', 'tag.los_frueher': 'Da war was los', 'me.kg_tag': 'kg an diesem Tag', 'me.liste_auf': 'Letzte Einträge zeigen ({n})', 'me.liste_zu': 'Einträge ausblenden',
  'nachtragen.stattfinden': 'Wo hast du an dem Tag stattgefunden?', 'nachtragen.stattfinden_knopf': 'Nachtragen', 'nachtragen.markiert': 'nachgetragen', 'nachtragen.leer': 'Schreib kurz, wo du warst.',
  'nachtragen.hinweis': 'Du trägst für einen früheren Tag nach.', 'nachtragen.essen': '{n} kcal eingetragen',
  'verlauf.titel': 'Dein Verlauf', 'verlauf.hinweis': 'Jede Kurve ist auf ihre eigene Spanne gestreckt: Vergleiche die Form, nicht die Höhe. Tippe auf einen Tag.',
  'verlauf.stimmung': 'Stimmung', 'verlauf.kcal': 'Kalorien', 'verlauf.wirkung': 'Wirkung', 'verlauf.gewicht': 'Gewicht', 'verlauf.taille': 'Taille', 'verlauf.glatt.14': '2-Wochen-Schnitt', 'verlauf.budget': 'Budget {n}', 'verlauf.zurueck': 'Früherer Zeitraum', 'verlauf.vor': 'Späterer Zeitraum', 'verlauf.glatt.28': '4-Wochen-Schnitt', 'verlauf.zeit.woche': 'Woche', 'verlauf.zeit.monat': 'Monat', 'verlauf.zeit.quartal': 'Quartal', 'verlauf.zeit.jahr': 'Jahr', 'verlauf.zeit.alles': 'Alles', 'verlauf.einzeln': 'Einzeln',
  'verlauf.einheit.stimmung': '{n} von 5', 'verlauf.einheit.kcal': '{n} kcal', 'verlauf.einheit.wirkung': '{n}× in 7 Tagen', 'verlauf.einheit.gewicht': '{n} kg', 'verlauf.einheit.taille': '{n} cm', 'verlauf.leer': 'nichts erfasst',
  'verlauf.legende': 'Unter den Kurven: Punkt aus der App, Raute außer der Reihe.', 'verlauf.ereignis.serie': 'Challenge geschafft', 'verlauf.ereignis.jetzt': '„Gerade jetzt“ genutzt',
  'me.kein_rat': 'Fulfilled ist ein Lern- und Begleitwerkzeug, kein medizinischer Rat.',
  'me.reihenfolge': 'Reihenfolge der Aufgaben', 'me.reihenfolge_text': 'Zufall: Innerhalb jeder Woche kommen die Aufgaben gemischt. Fest: immer in der vorgesehenen Reihenfolge.',
  'me.reihenfolge.zufall': 'Zufall', 'me.reihenfolge.fest': 'Fest', 'me.neu_mischen': 'Neu mischen', 'me.gemischt': 'Neu gemischt',
  'me.test': 'Zum Testen', 'me.test_text': 'Setzt den heutigen Stand auf gestern, damit sofort die nächste Aufgabe und Lektion kommt.',
  'me.test_naechste': 'Nächste Aufgabe', 'me.test_weiter': 'Weiter zur nächsten',
  'me.test_weihnacht': 'Weihnachtsfassung ansehen', 'me.test_weihnacht_aus': 'Weihnachtsfassung beenden', 'me.test_weihnacht_text': 'Zeigt die ganze Weihnachtsfassung (Baum, Schnee, Wetter, Karten), auch außerhalb des 24. bis 26. Dezember, bis zum Neuladen. Es wird nichts gespeichert.',
  'me.groesse': 'Körpergröße in cm (nur für die Regel zur Warnschwelle, wird nicht angezeigt)', 'me.groesse_ungueltig': 'Bitte eine Größe zwischen 100 und 240 cm angeben.',
  'me.ohne_schwelle': 'Für dich gilt beim Budget derzeit keine Warnschwelle, so wie du es festgelegt hast.',
  'me.s_titel': 'Titel', 'me.s_typ': 'Art', 'me.s_dauer': 'Dauer in Minuten (optional)', 'me.s_situationen': 'Wann passt das?',
  'me.s_notiz': 'Notiz', 'me.s_favorit': 'Favorit', 'me.loeschen': 'Löschen',
  'me.budget_ungueltig': 'Bitte einen Wert zwischen {min} und {max} eingeben.', 'me.gespeichert': 'Gespeichert',
  'me.uebernommen': 'Übernommen', 'me.s_titel_fehlt': 'Bitte einen Titel eingeben.', 'me.s_loeschen_frage': 'Diese Strategie löschen?',
  'me.export_warnung': 'Die Sicherungsdatei ist nicht verschlüsselt. Wer sie bekommt, kann deine Einträge, Werte und Notizen lesen.', 'me.export_warnung_medien': 'Die Sicherungsdatei ist nicht verschlüsselt. Wer sie bekommt, kann deine Einträge, Werte und Notizen lesen, und mit Fotos und Aufnahmen auch deine Bilder ansehen und deine Stimme hören.', 'me.export_mit': 'Mit Fotos und Aufnahmen', 'me.export_ohne': 'Ohne', 'me.exportiert_ohne': 'Sicherung ohne Fotos und Aufnahmen heruntergeladen', 'me.exportiert_medien': 'Sicherung mit Fotos und Aufnahmen ({n}) wurde heruntergeladen', 'me.exportiert_luecke': 'Sicherung heruntergeladen, aber {n} Fotos oder Aufnahmen fehlen darin', 'me.importiert_luecke': 'Sicherung importiert, {n} Fotos oder Aufnahmen ließen sich nicht übernehmen', 'me.exportiert': 'Sicherung wurde heruntergeladen', 'me.loeschen_1': 'Wirklich alle Daten auf diesem Gerät löschen? Exportiere vorher eine Sicherung.',
  'me.loeschen_2': 'Letzte Bestätigung: Alles unwiderruflich löschen?', 'me.geloescht': 'Alle Daten gelöscht',
  'me.import_frage': 'Den aktuellen Stand durch die Sicherung ersetzen?', 'me.importiert': 'Sicherung importiert',
  'me.import_medium_weg': '1 Foto oder Aufnahme gehört nicht zur Sicherung und wird dabei vom Gerät gelöscht.', 'me.import_medien_weg': '{n} Fotos oder Aufnahmen gehören nicht zur Sicherung und werden dabei vom Gerät gelöscht.',
  'budget.warnung': 'Dein Budget liegt unter {schwelle} kcal. Das ist weniger, als viele Menschen im Alltag brauchen. Prüfe, ob das für dich passt. Trotzdem speichern?',
  'speicher.titel': 'Gerade lässt sich nichts speichern',
  'speicher.text': 'Der Speicher auf diesem Gerät ist voll oder gesperrt. Was du jetzt einträgst, ist nach dem Schließen der App weg. Unter „Ich“ kannst du deinen Stand mit „Exportieren“ sichern.',
  'sperre.titel': 'Deine Daten sind noch da',
  'sperre.grund.zu_neu': 'Sie stammen von einer neueren Version der App. Diese ältere Version kann sie nicht lesen. Lade die Seite mit Internetverbindung neu.',
  'sperre.grund.unlesbar': 'Der gespeicherte Stand auf diesem Gerät lässt sich nicht lesen.',
  'sperre.sicher': 'Es wurde nichts überschrieben. Lade dir am besten eine Sicherung herunter.',
  'sperre.neu_laden': 'Neu laden', 'sperre.sichern': 'Sicherung herunterladen', 'sperre.neu_beginnen': 'Neu beginnen',
  'sperre.neu_frage': 'Mit leerem Stand neu beginnen? Der bisherige Stand wird auf diesem Gerät beiseitegelegt, die App zeigt ihn aber nicht mehr an.',
  'sperre.neu_fehler': 'Der bisherige Stand ließ sich nicht beiseitelegen. Es wurde nichts geändert.',
  'import.fehler.kein_json': 'Die Datei ist kein gültiges JSON.',
  'import.fehler.falsche_datei': 'Das ist keine Fulfilled-Sicherung.',
  'import.fehler.zu_neu': 'Die Sicherung stammt von einer neueren Version der App.',
  'import.fehler.keine_version': 'In der Datei fehlt die Versionsangabe.',
  'import.fehler.kein_objekt': 'Die Datei hat ein unerwartetes Format.',
  'import.fehler.unbekannt': 'Die Sicherung konnte nicht gelesen werden.',
};
/** Text holen; {name} in der Vorlage wird durch vars.name ersetzt. Fehlt ein Schlüssel, erscheint er selbst. */
function t(key, vars = {}) {
  const text = DE[key] ?? key;
  return text.replace(/\{(\w+)\}/g, (_, k) => (k in vars ? String(vars[k]) : `{${k}}`));
}
const SCHLUESSEL = Object.keys(DE);
const TEXTE = DE;

return { t, SCHLUESSEL, TEXTE };
})();
// src/rules/ampel.js
M["src/rules/ampel.js"] = (() => {
// Ampel-Regel (docs/04-ampel-regel.md). Reine Funktionen, keine Seiteneffekte.
// Die Farbe sagt Energiedichte aus, nicht "gesund" oder "ungesund".

const { CONFIG } = M["src/config.js"];

/** Form und Wort ergänzen die Farbe, damit die Ampel nie nur über Farbe wirkt (QS-5). */
const AMPEL = {
  g: { form: 'kreis', wort: 'leicht' },
  y: { form: 'raute', wort: 'solide' },
  r: { form: 'dreieck', wort: 'dicht' },
};

// Rundung vermeidet Gleitkomma-Überraschungen an den Grenzen (z. B. 2,4 × 100).
const grenze = (v) => Math.round(v * 100 * 1000) / 1000;

/**
 * @param {number} kcalPro100 Energie pro 100 g (Lebensmittel) bzw. pro 100 ml (Getränk), wie verzehrt
 * @param {'lebensmittel'|'getraenk'|'milch'} art Milch und Pflanzendrinks folgen der Hauptregel
 * @returns {'g'|'y'|'r'}
 */
function ampel(kcalPro100, art = 'lebensmittel', cfg = CONFIG.ampel) {
  if (!Number.isFinite(kcalPro100) || kcalPro100 < 0) {
    throw new RangeError('kcalPro100 muss eine Zahl ≥ 0 sein');
  }
  if (art === 'getraenk') {
    if (kcalPro100 <= cfg.getraenkGruenBis) return 'g';
    if (kcalPro100 <= cfg.getraenkGelbBis) return 'y';
    return 'r';
  }
  if (kcalPro100 <= grenze(cfg.gruenBis)) return 'g';
  if (kcalPro100 <= grenze(cfg.gelbBis)) return 'y';
  return 'r';
}

/** Verteilung der Tageskalorien auf die Ampelfarben (nach Kalorienanteil). */
function verteilung(eintraege) {
  const r = { g: 0, y: 0, r: 0, summe: 0 };
  for (const e of eintraege) {
    const f = ampel(e.kcal100, e.art);
    r[f] += e.kcal;
    r.summe += e.kcal;
  }
  return r;
}

/** Ampel für ein Rezept nach kcal je Portion (D-166); dieselben Formen und Wörter wie beim Lebensmittel. */
function ampelPortion(kcal, cfg = CONFIG.rezeptAmpel) {
  if (!Number.isFinite(kcal) || kcal < 0) throw new RangeError('kcal muss eine Zahl ≥ 0 sein');
  return kcal < cfg.leichtUnter ? 'g' : kcal <= cfg.solideBis ? 'y' : 'r';
}

return { AMPEL, ampel, verteilung, ampelPortion };
})();
// src/util/icons.js
M["src/util/icons.js"] = (() => {
// Eigener Icon-Satz (Ersatz für Emojis). 24 × 24, abgerundete Linien, eine Quelle für alle Stile.
// Geschlossene Formen tragen class="f": In den Stilen "Duoton" und "Plakette" werden sie leicht gefüllt.
// Namen sind inhaltlich (ampel, herz, …), damit Inhaltsdateien sie ohne Emoji referenzieren können.

const PFADE = {
  haus: '<path class="f" d="M5 10.5V20h5v-6h4v6h5v-9.5L12 4z"/><path d="M3 11.5L12 4l9 7.5"/>',
  buch: '<path class="f" d="M5 5.5A2.5 2.5 0 0 1 7.5 3H18a1 1 0 0 1 1 1v13H7.5A2.5 2.5 0 0 0 5 19.5z"/><path d="M5 19.5A2.5 2.5 0 0 0 7.5 22H19v-5"/>',
  moment: '<circle class="f" cx="12" cy="12" r="3"/><circle cx="12" cy="12" r="8.5"/>',
  gluehbirne: '<path class="f" d="M12 3a6 6 0 0 0-3.6 10.8c.7.6 1.1 1.3 1.1 2.2h5c0-.9.4-1.6 1.1-2.2A6 6 0 0 0 12 3z"/><path d="M9.5 18.5h5M10.5 21h3"/>',
  person: '<circle class="f" cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  ampel: '<rect class="f" x="8" y="2.5" width="8" height="19" rx="3"/><circle cx="12" cy="7" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="12" cy="17" r="1.3"/>',
  teller: '<circle class="f" cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4.5"/>',
  wolke: '<path class="f" d="M7 18a4 4 0 0 1-.6-7.95 5.5 5.5 0 0 1 10.6-1.3A4.7 4.7 0 0 1 17 18z"/>',
  herz: '<path class="f" d="M12 20.5s-8-4.7-8.5-10A4.6 4.6 0 0 1 12 7.2a4.6 4.6 0 0 1 8.5 3.3c-.5 5.3-8.5 10-8.5 10z"/>',
  blatt: '<path class="f" d="M5 19C5 10 10 5 20 5c0 10-5 15-13 15"/><path d="M5 19l8-8"/>',
  lupe: '<circle class="f" cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L21 21"/>',
  spiegel: '<ellipse class="f" cx="12" cy="10" rx="6" ry="7.5"/><path d="M12 17.5V21M8.5 21h7"/>',
  regen: '<path class="f" d="M7 15a4 4 0 0 1-.6-7.95 5.5 5.5 0 0 1 10.6-1A3.7 3.7 0 0 1 17 15z"/><path d="M8 18l-1 3M12 18l-1 3M16 18l-1 3"/>',
  gewitter: '<path class="f" d="M7 14a4 4 0 0 1-.6-7.95 5.5 5.5 0 0 1 10.6-1A3.6 3.6 0 0 1 17 14z"/><path d="M12.5 14l-2.5 4h3.5l-2.5 4"/>',
  // Die Sonne endet vor der Wolke, nichts überlagert sich
  heiter: '<path d="M6.16 11.62A3.2 3.2 0 1 1 10.74 7.35M3.2 9H1.8M4.61 5.61L3.62 4.62M8 4.2V2.8M11.39 5.61l.99-.99"/><path class="f" d="M8.92 19.98a3.44 3.44 0 0 1-.52-6.84 4.73 4.73 0 0 1 9.12-1.12 4.04 4.04 0 0 1 0 7.96z"/>',
  sonne: '<circle class="f" cx="12" cy="12" r="4.5"/><path d="M12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M5.3 18.7l1.8-1.8M16.9 7.1l1.8-1.8"/>',
  windsack: '<path d="M4 3v19M2 22h4"/><path class="f" d="M4 5l5.500.9v6.200L4 13z"/><path class="f" d="M9.500 5.900l5 .8v4.600l-5 .8z"/><path class="f" d="M14.500 6.700l5.500.9v2.800l-5.500.9z"/>',
  mond: '<path class="f" d="M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5z"/>',
  herunter: '<path d="M12 4v11M7.5 11l4.5 4.500 4.500-4.500"/><path d="M5 19.500h14"/>',
  spross: '<path d="M12 21V11"/><path class="f" d="M12 11C12 7 9 5 5 5c0 4 2 6 7 6z"/><path class="f" d="M12 15c0-3 2-5.5 7-5.5 0 3.500-2 5.500-7 5.500z"/>',
  berg: '<path class="f" d="M3 20l6.500-11 4 6.500 2-3L21 20z"/>',
  sofa: '<path d="M5 11V8a3 3 0 0 1 3-3h8a3 3 0 0 1 3 3v3"/><path class="f" d="M3 14a2 2 0 0 1 4 0v1.500h10V14a2 2 0 0 1 4 0v5H3z"/><path d="M6 19v1.500M18 19v1.500"/>',
  batterie: '<rect class="f" x="3" y="8" width="16" height="8" rx="2"/><path d="M21.500 11v2M6.500 12h3"/>',
  wind: '<path d="M3 9h10.500a3 3 0 1 0-3-3"/><path d="M3 14h14a3 3 0 1 1-3 3"/>',
  leute: '<circle class="f" cx="9" cy="8" r="3"/><circle class="f" cx="17" cy="9" r="2.500"/><path d="M3 20a6 6 0 0 1 12 0"/><path d="M15.500 14.500A5 5 0 0 1 21 20"/>',
  massband: '<circle class="f" cx="10" cy="11" r="7"/><circle cx="10" cy="11" r="2"/><path d="M10 18h11v-4M14 18v-2M18 18v-2"/>',
  waage: '<rect class="f" x="3.500" y="3.500" width="17" height="17" rx="4"/><path d="M8 9.500a5 5 0 0 1 8 0"/><path d="M12 12l2-2.500"/>',
  stern: '<path class="f" d="M12 3l2.400 5.600L20 11l-5.600 2.400L12 19l-2.400-5.600L4 11l5.600-2.400z"/>',
  haken: '<path d="M5 12.500l4.500 4.500L19 7.500"/>',
  minus: '<path d="M5 12h14"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  pfeil_hoch: '<path d="M6 15l6-6 6 6"/>',
  pfeil_runter: '<path d="M6 9l6 6 6-6"/>',
  kreuz: '<path d="M6 6l12 12M18 6L6 18"/>',
  links: '<path d="M14.5 6l-6 6 6 6"/>',
  rechts: '<path d="M9.5 6l6 6-6 6"/>',
  schloss: '<rect class="f" x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  schild: '<path class="f" d="M12 3l7 3v5c0 5-3 8.500-7 10-4-1.500-7-5-7-10V6z"/><path d="M9 12l2 2 4-4"/>',
  stift: '<path class="f" d="M4 20l1-4L16.500 4.500a2.100 2.100 0 0 1 3 3L8 19z"/><path d="M14.500 6.500l3 3"/>',
  kochmuetze: '<path class="f" d="M7 15a4 4 0 1 1 1-7.900 4.500 4.500 0 0 1 8 0A4 4 0 1 1 17 15v5H7z"/><path d="M7 17h10"/>',
  korb: '<path class="f" d="M4 9h16l-1.500 10a2 2 0 0 1-2 1.700H7.500a2 2 0 0 1-2-1.700z"/><path d="M8 9l3-5M16 9l-3-5"/>',
  hilfe: '<circle class="f" cx="12" cy="12" r="9"/><path d="M9.500 9.500a2.500 2.500 0 1 1 3.500 2.300c-.7.400-1 1-1 1.700M12 17v.1"/>',
  foto: '<path class="f" d="M4 8h3.5L9 5.5h6L16.5 8H20a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z"/><circle cx="12" cy="13" r="3.5"/>',
  mikrofon: '<rect class="f" x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21M9 21h6"/>',
  lachen: '<circle class="f" cx="12" cy="12" r="9"/><path d="M7.5 13.5a4.5 4.5 0 0 0 9 0zM8.5 9.5v.1M15.500 9.5v.1"/>',
  albern: '<circle class="f" cx="12" cy="12" r="9"/><path d="M8.500 9.500v.1M15.500 9.500v.1M7.500 14h9M11 14v2.5a2 2 0 0 0 4 0V14"/>',
  sprechblase: '<path class="f" d="M4 5.5h16a1 1 0 0 1 1 1V16a1 1 0 0 1-1 1h-9l-5 4v-4H4a1 1 0 0 1-1-1V6.5a1 1 0 0 1 1-1z"/>',
  spur: '<ellipse class="f" cx="8" cy="8" rx="2.8" ry="4"/><path d="M6.5 15h3"/><ellipse class="f" cx="16" cy="13" rx="2.8" ry="4"/><path d="M14.5 20h3"/>',
  stopp: '<rect class="f" x="6" y="6" width="12" height="12" rx="2"/>',
  karten: '<rect x="4" y="6" width="11" height="15" rx="2" transform="rotate(-9 9.5 13.5)"/><rect class="f" x="9.5" y="4" width="11" height="15" rx="2" transform="rotate(8 15 11.5)"/>',
  // Vorrat aus den Zeichen der Bühne; die Bühne selbst zeigt weiter System-Emojis (D-95)
  augenrollen: '<circle class="f" cx="12" cy="12" r="10"/><circle cx="8" cy="10.5" r="3.2" fill="#fff" stroke-width="1.1"/><circle cx="16" cy="10.5" r="3.2" fill="#fff" stroke-width="1.1"/><circle cx="8" cy="8.8" r="1.5" fill="currentColor" stroke="none"/><circle cx="16" cy="8.8" r="1.5" fill="currentColor" stroke="none"/><path d="M8.5 17.5l7-1.5"/>',
  schmelzen: '<path class="f" d="M12 3a9 9 0 0 1 9 9c0 3-1 4-2.5 5s-1 3-3 3-1.5-2-3.5-1.5S9 21.5 6.5 20 3 16 3 12a9 9 0 0 1 9-9z"/><path d="M8.5 9.5v.1M15 9v.1M8 14c1.5-1 2.5 1.5 4 .5s2.5-.5 4 0"/>',
  pst: '<circle class="f" cx="12" cy="12" r="9"/><path d="M8.5 9v.1M15.5 9v.1M9 15h1.5M13.5 15H15"/><rect x="10.8" y="12" width="2.4" height="8" rx="1.2"/>',
  aengstlich: '<circle class="f" cx="12" cy="12" r="9"/><path d="M7 9l3-1.5M17 9l-3-1.5M9 11.5v.1M15 11.5v.1M8.5 16.5c2-2.5 5-2.5 7 0"/>',
  staunen: '<circle class="f" cx="12" cy="12" r="9"/><path d="M9 9.5v.1M15 9.5v.1"/><circle cx="12" cy="15" r="2.2"/>',
  ausdruckslos: '<circle class="f" cx="12" cy="12" r="9"/><path d="M7 10h3M14 10h3M8.5 15.5h7"/>',
  kaese: '<path class="f" d="M3 11l13-6c3 1 5 3 5 6v8H3z"/><path d="M3 11h18"/><circle cx="8" cy="15" r="1.4"/><circle cx="15.5" cy="16" r="1"/>',
  spaghetti: '<path class="f" d="M3 13h18a9 7 0 0 1-18 0z"/><path d="M6 13c0-3 3-5 6-5s6 2 6 5M9 13c0-1.5 1.3-2.5 3-2.5s3 1 3 2.5M17 3l-3 7"/>',
  frage: '<path d="M8.5 8.5a3.5 3.5 0 1 1 5 3.2c-1 .5-1.5 1.3-1.5 2.8M12 19v.1"/>',
  ausruf: '<path d="M12 4v11M12 19v.1"/>',
  socke: '<path class="f" d="M9 3h7v9l-6.5 6.5a3.5 3.5 0 0 1-5-5L9 9z"/><path d="M9 6h7"/>',
  schulterzucken: '<circle class="f" cx="12" cy="6" r="3"/><path d="M8 21v-7h8v7M8 14l-3 3-2-6M16 14l3 3 2-6"/>',
  konfetti: '<path class="f" d="M3 21l5-12 7 7z"/><path d="M13 8c0-2 1-3 3-3M16 11c2 0 3-1 5 0M19 3v.1M11 4v.1M21 15v.1M18 8v.1"/>',
  klemmbrett: '<rect class="f" x="5" y="5" width="14" height="16" rx="2"/><rect x="9" y="3" width="6" height="4" rx="1"/><path d="M8.5 11h7M8.5 15h5"/>',
  salat: '<path class="f" d="M3 12h18a9 8 0 0 1-18 0z"/><path d="M6 12c-1-3 1-5 4-4 0-3 4-4 5-1 3-1 5 2 3 5"/>',
  zzz: '<path d="M4 13h6l-6 7h6M12 8h5l-5 6h5M16 3h4l-4 4h4"/>',
  daumen: '<path class="f" d="M7 11l4-8c2 0 3 1.5 2.5 3.5L13 9h5.5a2 2 0 0 1 2 2.4l-1.4 7a2 2 0 0 1-2 1.6H7z"/><path d="M3 11h4v9H3z"/>',
  landkarte: '<path class="f" d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2z"/><path d="M9 4v14M15 6v14"/>',
  laub: '<path class="f" d="M4 14c0-6 5-9 11-10-1 6-3 11-9 11z"/><path d="M3 18l8-9"/><path class="f" d="M12 20c1-4 4-6 8-6-1 4-3 6-8 6z"/>',
  schuh: '<path class="f" d="M3 8l4 1c1 2 3 2.5 5 2l6 3c2 .5 3 1.5 3 3v1H3z"/><path d="M3 15h18M12 11l-1 2M15 12.5l-1 2"/>',
  keks: '<circle class="f" cx="12" cy="12" r="9"/><path d="M8 9v.1M14 7.5v.1M15.5 13v.1M9 15.5v.1M12 11.5v.1M13 17v.1"/>',
  jubel: '<circle class="f" cx="12" cy="9" r="3"/><path d="M8 21v-5h8v5M8 16L4 7M16 16l4-9M2 3.5l1.5 1M22 3.5l-1.5 1"/>',
  kaffee: '<path class="f" d="M4 9h13v6a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5z"/><path d="M17 11h1.5a2.5 2.5 0 0 1 0 5H17M8 3v3M12 3v3"/>',
  handschlag: '<path class="f" d="M3 8l4-2 5 2 5-2 4 2v7l-3 1-5 4-6-4-4-1z"/><path d="M12 8l-4 3.5c1 1.5 3 1.5 4 0l1.5-1 4.5 4.5"/>',
  loeffel: '<ellipse class="f" cx="15.5" cy="8.5" rx="4" ry="5.5" transform="rotate(45 15.5 8.5)"/><path d="M12 12l-8 8"/>',
  teekanne: '<path class="f" d="M6 10h10v5a4 4 0 0 1-4 4h-2a4 4 0 0 1-4-4z"/><path d="M16 11c3-1 4 0 4 1.5S19 16 15.5 16M6 14L3 9M9 10c0-2 4-2 4 0M11 6v2"/>',
  teetasse: '<path class="f" d="M4 10h16a8 8 0 0 1-16 0z"/><path d="M6 21h12M9 3c-1 1.5 1 2.5 0 4M14 3c-1 1.5 1 2.5 0 4"/>',
  krone: '<path class="f" d="M3 7l4.5 4L12 4l4.5 7L21 7l-2 12H5z"/><path d="M5.5 16h13"/>',
  // Weihnachtsfassung: leeres Wetter statt Windsack
  schneemann: '<circle class="f" cx="12" cy="17" r="5"/><circle class="f" cx="12" cy="9.2" r="3.3"/><path d="M8.6 6.6h6.8M10 6.6V3.6h4v3"/><path d="M7.3 15.2L3.8 13.2M16.7 15.2l3.5-2"/><path d="M11 9v.1M13 9v.1M12 15.2v.1M12 18v.1"/>',
  wuerfel: '<rect class="f" x="4" y="4" width="16" height="16" rx="3"/><path d="M8.5 8.5v.1M15.5 8.5v.1M12 12v.1M8.5 15.5v.1M15.5 15.5v.1"/>',
};

/** Liefert ein <svg> als Zeichenkette. Farbe kommt aus currentColor, Stil aus der Elternklasse. */
function icon(name, { groesse = 24, klasse = '' } = {}) {
  const inhalt = PFADE[name];
  if (!inhalt) throw new RangeError(`Unbekanntes Icon: ${name}`);
  return `<svg class="ic ${klasse}" viewBox="0 0 24 24" width="${groesse}" height="${groesse}" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${inhalt}</svg>`;
}

return { PFADE, icon };
})();
// src/util/html.js
M["src/util/html.js"] = (() => {
// Kleine Helfer für HTML-Zeichenketten. Nutzereingaben immer mit esc() ausgeben.

const { AMPEL } = M["src/rules/ampel.js"];
const { icon } = M["src/util/icons.js"];

const esc = (s) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

/** Ampel mit Form und Wort, nie nur Farbe (QS-5). */
const ampelZeichen = (farbe) =>
  `<i class="dot ${farbe}" aria-hidden="true"></i><span>${AMPEL[farbe].wort}</span>`;

function ampelBalken(v) {
  if (!v.summe) return '<div class="bar" role="img" aria-label="Noch nichts eingetragen"></div>';
  const p = (x) => ((x / v.summe) * 100).toFixed(1);
  return `<div class="bar" role="img" aria-label="Verteilung nach Ampel"><i class="g" style="width:${p(v.g)}%"></i><i class="y" style="width:${p(v.y)}%"></i><i class="r" style="width:${p(v.r)}%"></i></div>`;
}

const legende = () =>
  `<div class="legend"><span><i class="dot g" aria-hidden="true"></i>leicht</span><span><i class="dot y" aria-hidden="true"></i>solide</span><span><i class="dot r" aria-hidden="true"></i>dicht</span></div>`;

function ring(kcal, ziel) {
  const p = Math.min(1, kcal / ziel), r = 56, C = 2 * Math.PI * r;
  return `<svg viewBox="0 0 132 132" width="132" height="132" aria-hidden="true"><circle cx="66" cy="66" r="${r}" fill="none" class="s-spur" stroke-width="12"/><circle cx="66" cy="66" r="${r}" fill="none" style="stroke:${kcal > ziel ? 'var(--y)' : 'var(--brand)'}" stroke-width="12" stroke-linecap="round" stroke-dasharray="${(C * p).toFixed(1)} ${C.toFixed(1)}" transform="rotate(-90 66 66)"/></svg>`;
}

const sheet = (titel, inhalt, schliessen) =>
  `<div class="sheet" data-act="${schliessen}"><div class="box" role="dialog" aria-modal="true"><div class="row sp"><h2 class="m0">${titel}</h2><button class="link" data-act="${schliessen}" aria-label="Schließen">${icon('kreuz', { groesse: 20 })}</button></div>${inhalt}</div></div>`;

const pille = (act, daten, text, an) =>
  `<button class="pill ${an ? 'on' : ''}" data-act="${act}" ${Object.entries(daten).map(([k, v]) => `data-${k}="${esc(v)}"`).join(' ')} aria-pressed="${!!an}">${text}</button>`;

return { esc, ampelZeichen, ampelBalken, legende, ring, sheet, pille };
})();
// src/util/frage.js
M["src/util/frage.js"] = (() => {
// Rückfrage als Fenster der App, statt des Systemdialogs `confirm`.
// Gleiches Aussehen wie der Willkommenshinweis, im Browser-Fenster des Claude-Programms sichtbar und testbar.
// Der sichere Knopf ("Abbrechen") hat den Fokus; Escape und ein Klick daneben antworten mit "nein".

const { t } = M["src/i18n/de.js"];
const { esc } = M["src/util/html.js"];
const { icon } = M["src/util/icons.js"];

/**
 * @param {string} text
 * @param {{titel?: string, jaIcon?: string, ja?: string, nein?: string|null, gefahr?: boolean, dritte?: string}} opt  nein: null = nur ein Knopf (Hinweis)
 * @returns {Promise<boolean|'dritte'>}  „dritte“ nur, wenn ein dritter Knopf angegeben ist
 */
function frage(text, { ja = t('frage.ja'), nein = t('frage.nein'), gefahr = false, dritte = '', jaIcon = '', titel = '' } = {}) {
  if (document.querySelector('.frage')) return Promise.resolve(false); // eine Rückfrage zur Zeit
  return new Promise((fertig) => {
    const vorher = document.activeElement;
    const el = document.createElement('div');
    el.className = 'sheet frage';
    el.innerHTML = `<div class="box" role="alertdialog" aria-modal="true" ${titel ? 'aria-labelledby="frage-titel" ' : ''}aria-describedby="frage-text">
      ${titel ? `<h2 id="frage-titel">${esc(titel)}</h2>` : ''}
      <p id="frage-text" class="mu14">${esc(text)}</p>
      <div class="row wrap s-rechts">
        ${nein === null ? '' : `<button type="button" class="ghost frage-nein">${esc(nein)}</button>`}
        ${dritte ? `<button type="button" class="ghost frage-dritte">${esc(dritte)}</button>` : ''}
        <button type="button" class="${gefahr ? 'danger ' : ''}frage-ja">${esc(ja)}${jaIcon ? ` ${icon(jaIcon, { groesse: 18 })}` : ''}</button></div></div>`;
    const zu = (antwort) => {
      document.removeEventListener('keydown', taste, true);
      el.remove();
      vorher?.focus?.();
      fertig(antwort);
    };
    const taste = (e) => { if (e.key === 'Escape') { e.stopPropagation(); zu(false); } };
    el.addEventListener('click', (e) => {
      if (e.target === el) zu(false);
      else if (e.target.closest('.frage-ja')) zu(true);
      else if (e.target.closest('.frage-nein')) zu(false);
      else if (e.target.closest('.frage-dritte')) zu('dritte');
    });
    document.addEventListener('keydown', taste, true);
    document.body.appendChild(el);
    (el.querySelector('.frage-nein') || el.querySelector('.frage-ja')).focus();
  });
}

return { frage };
})();
// src/util/ui.js
M["src/util/ui.js"] = (() => {
// Bausteine der Oberfläche, nach docs/design-guide.html. Titel und Inhalt sind fertiges HTML:
// Nutzereingaben vorher mit esc() behandeln.

const { t } = M["src/i18n/de.js"];
const { icon } = M["src/util/icons.js"];
const { esc } = M["src/util/html.js"];

/** Karte nach Kapitel 3: Marke, Überschrift, dann Inhalt. `art` ergänzt eine Variante (z. B. „einschub“). */
const karte = ({ art = '', marke = '', titel = '', inhalt = '' }) =>
  `<div class="card${art ? ' ' + art : ''}">${marke ? `<span class="tag">${marke}</span>` : ''}${titel ? `<h3>${titel}</h3>` : ''}${inhalt}</div>`;

/** Oben auf jeder Seite, solange das Gerät nichts speichert (Speicher voll oder gesperrt). */
const speicherHinweis = (fehler) => (fehler ? `<div class="hinweis" role="alert"><b>${t('speicher.titel')}</b><p class="mv6">${t('speicher.text')}</p></div>` : '');

/** Der eine erklärende Satz einer Karte. */
const satz = (text) => `<p class="mv8">${text}</p>`;

/** Knopf nach Kapitel 4: art '' = dunkelgrün, 'ghost' = hellgrün, 'link' = Textlink; mehrere durch Leerzeichen,
 *  auch Abstandsklassen aus app.css (mt8 …). */
const knopf = (act, text, { art = '', daten = {}, zusatz = '' } = {}) =>
  `<button${art ? ` class="${art}"` : ''} data-act="${act}"${Object.entries(daten).map(([k, v]) => ` data-${k}="${esc(v)}"`).join('')}${zusatz ? ' ' + zusatz : ''}>${text}</button>`;

/** Kopf einer Unterseite: Überschrift links, „Zurück“ zu „Heute“ rechts. */
const seitenkopf = (titel, { symbol = '', art = '', inhalt = '' } = {}) =>
  karte({ art, inhalt: `<div class="row sp"><h2 class="m0">${symbol ? icon(symbol, { groesse: 22 }) + ' ' : ''}${titel}</h2>${knopf('main:nav', t('plan.zurueck'), { art: 'link', daten: { v: 'home' } })}</div>${inhalt}` });

/** Wirkung (D-184): leiser Knopf, nach dem Tippen ein Hinweis, kein Rückweg. `hinweis: false`, wenn die Ansicht es selbst sagt. */
const wirkung = (bewegt, act, { daten = {}, hinweis = true } = {}) => (bewegt
  ? (hinweis ? `<div class="mute">${t('wirkung.stand')}</div>` : '')
  : knopf(act, t('wirkung.knopf'), { art: 'link', daten }));

/** Text als JSON-Datei auf dem Gerät speichern. */
function herunterladen(text, name) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  a.download = name;
  a.click();
  URL.revokeObjectURL(a.href);
}

/** Vor dem Neuzeichnen aufrufen, danach das Ergebnis: Felder mit data-behalten="<Schlüssel>" behalten, was getippt und
 *  noch nicht gespeichert ist. Hat sich der gespeicherte Wert inzwischen geändert, gilt der (D-264). */
function behalten(wurzel) {
  const felder = () => [...wurzel.querySelectorAll('[data-behalten]')];
  const getippt = felder().filter((x) => x.value !== x.defaultValue).map((x) => [x.dataset.behalten, x.defaultValue, x.value]);
  return () => {
    for (const x of felder()) {
      const alt = getippt.find(([k, gespeichert]) => k === x.dataset.behalten && gespeichert === x.defaultValue);
      if (alt) x.value = alt[2];
    }
  };
}

return { karte, speicherHinweis, satz, knopf, seitenkopf, wirkung, herunterladen, behalten };
})();
// src/views/sperre.js
M["src/views/sperre.js"] = (() => {
// Sperrseite: Der gespeicherte Stand ist nicht lesbar. Bis zu einer bewussten Wahl wird nichts geschrieben.

const { t } = M["src/i18n/de.js"];
const { APP_ID } = M["src/store/store.js"];
const { frage } = M["src/util/frage.js"];
const { herunterladen } = M["src/util/ui.js"];

/** Inhalt der Sicherungsdatei: lesbare Stände im Export-Format (später importierbar), sonst unverändert. */
function sicherung(roh) {
  try {
    return JSON.stringify({ app: APP_ID, daten: JSON.parse(roh) }, null, 2);
  } catch {
    return roh;
  }
}

function render(code) {
  return `<div class="card" role="alert"><h2>${t('sperre.titel')}</h2><p>${t('sperre.grund.' + code)}</p><p>${t('sperre.sicher')}</p>
    <div class="mt12 row wrap"><button id="sperre-laden">${t('sperre.neu_laden')}</button><button class="ghost" id="sperre-sichern">${t('sperre.sichern')}</button></div>
    ${code === 'unlesbar' ? `<div class="mt16"><button class="danger" id="sperre-neu">${t('sperre.neu_beginnen')}</button></div>` : ''}</div>`;
}

function zeige(fehler, adapter) {
  document.getElementById('app').innerHTML = render(fehler.code);
  document.getElementById('sperre-laden').onclick = () => location.reload();
  document.getElementById('sperre-sichern').onclick = () => herunterladen(sicherung(fehler.roh), 'fulfilled-gerettet.json');
  const neu = document.getElementById('sperre-neu');
  if (neu) neu.onclick = async () => {
    if (!(await frage(t('sperre.neu_frage'), { ja: t('frage.neu'), gefahr: true }))) return;
    if (adapter.beiseitelegen()) location.reload();
    else await frage(t('sperre.neu_fehler'), { ja: t('frage.ok'), nein: null });
  };
}

return { sicherung, render, zeige };
})();
// src/util/date.js
M["src/util/date.js"] = (() => {
// Datumsfunktionen auf Basis lokaler Kalendertage (Format JJJJ-MM-TT).

const iso = (d) => {
  const z = d.getTimezoneOffset() * 60000;
  return new Date(d - z).toISOString().slice(0, 10);
};

const heute = () => iso(new Date());

/** Weihnachtsfassung: 24. bis 26. Dezember, jedes Jahr. */
const istWeihnachten = (tag = heute()) => /^\d{4}-12-2[456]$/.test(tag);

/** Weihnachtsfassung aktiv: an den drei Tagen oder durch den Testschalter in „Ich“ (bis zum Neuladen). */
const weihnachtsfassung = (ui = {}) => istWeihnachten() || !!ui.weihnachtTest;
const parse = (s) => new Date(s + 'T12:00:00');

function addTage(s, n) {
  const d = parse(s);
  d.setDate(d.getDate() + n);
  return iso(d);
}

const diffTage = (a, b) => Math.round((parse(b) - parse(a)) / 864e5);

const langesDatum = (s) =>
  parse(s).toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long' });

const kurzesDatum = (s) =>
  parse(s).toLocaleDateString('de-DE', { day: 'numeric', month: 'short' });

return { iso, heute, istWeihnachten, weihnachtsfassung, parse, addTage, diffTage, langesDatum, kurzesDatum };
})();
// src/util/tageswechsel.js
M["src/util/tageswechsel.js"] = (() => {
// Blättern durch die Tage, gleich in Tagebuch, „Heute“ und „Ich“. Der gewählte Tag steht in ui.tag.

const { t } = M["src/i18n/de.js"];
const { esc } = M["src/util/html.js"];
const { icon } = M["src/util/icons.js"];
const { addTage, heute, langesDatum } = M["src/util/date.js"];

const gewaehlt = (ui) => ui?.tag || heute();

/** Der Essens-Dialog (Eintragen, Ändern) gehört zum Tag: ist er um Mitternacht noch offen, verfällt er mit ihm (D-263). */
const dialogVerfaellt = (ui, jetzt = heute()) => ui.modal?.von === 'diary' && ui.heute !== jetzt;

/**
 * Die App bleibt oft über Nacht offen: Wer bei „heute“ stand, steht danach beim neuen Tag;
 * ein bewusst gewählter früherer Tag bleibt. ui.heute merkt, welcher Tag zuletzt als heute galt.
 */
function tagNachziehen(ui, jetzt = heute()) {
  if (ui.heute === jetzt) return false;
  if (dialogVerfaellt(ui, jetzt)) ui.modal = null;
  if (!ui.tag || ui.tag === ui.heute) ui.tag = jetzt;
  ui.heute = jetzt;
  return true;
}

/** Zwei Pfeile mit dem, was gerade zu sehen ist, dazwischen. */
function blaetterleiste(mitte, act, { zurueck = 'diary.zurueck', vor = 'diary.vor', amAnfang = false, amEnde = false } = {}) {
  const pfeil = (n, zeichen, name, aus) => `<button class="ghost" data-act="${act}" data-n="${n}" ${aus ? 'disabled' : ''} aria-label="${t(name)}">${icon(zeichen, { groesse: 20 })}</button>`;
  return `<div class="mv6 row sp">${pfeil(-1, 'links', zurueck, amAnfang)}<b>${mitte}</b>${pfeil(1, 'rechts', vor, amEnde)}</div>`;
}

function tageswechsel(tag, act) {
  const istHeute = tag === heute();
  return blaetterleiste(istHeute ? t('diary.heute') : esc(langesDatum(tag)), act, { amEnde: istHeute });
}

/** Nie in die Zukunft. */
const blaettern = ({ ui, setUi }, el) => {
  const neu = addTage(gewaehlt(ui), +el.dataset.n);
  setUi({ tag: neu > heute() ? heute() : neu });
};

return { gewaehlt, dialogVerfaellt, tagNachziehen, blaetterleiste, tageswechsel, blaettern };
})();
// src/util/schnee.js
M["src/util/schnee.js"] = (() => {
// Schnee der Weihnachtsfassung (24. bis 26. Dezember, D-239). Sparsam gebaut:
// 30 Bilder pro Sekunde, vorgezeichnete Kristalle, höchstens 90 Flocken, 60 Sekunden Schneefall bei jedem Wechsel der Ansicht. Die Schneehöhe wandert mit: eine neue Ansicht beginnt mit etwa so viel Schnee, wie in der letzten lag.
// Danach liegt die Schneedecke still auf den Karten und nichts rechnet mehr. Bei „Bewegung reduzieren“ gibt es nur die Decke.
// Nichts wird gespeichert. Der Schnee liegt über der Seite, fängt aber keine Klicks ab.

const SPALTE = 4, MAXH = 7, FPS = 30, LAUFZEIT = 60, MAXFLOCKEN = 90, GROESSEN = [3.4, 4.4, 5.4, 6.4], RAND = 18;

/** Neue Höhen-Spalten für eine Karte dieser Breite. */
const neueHoehen = (breite) => new Float32Array(Math.max(1, Math.floor((breite - 2 * RAND) / SPALTE)));

/** Schnee in Spalte i ablegen, die Nachbarn bekommen die Hälfte; höchstens MAXH. */
function lege(h, i, mehr) {
  if (i < 0 || i >= h.length) return;
  for (const j of [-1, 0, 1]) if (h[i + j] !== undefined) h[i + j] = Math.min(MAXH, h[i + j] + (j === 0 ? mehr : mehr * 0.5));
}

/** Durchschnittliche Schneehöhe über alle Karten und Spalten einer Ansicht. */
function mitteHoehe(karten) {
  let summe = 0, n = 0;
  for (const h of karten || []) if (h) for (const v of h) { summe += v; n++; }
  return n ? summe / n : 0;
}

/** Schneeschichten für neue Karten, ungefähr so hoch wie der Durchschnitt der letzten Ansicht, leicht wellig. */
function deckeAus(breiten, mittel, zufall = Math.random) {
  return breiten.map((b) => {
    const h = neueHoehen(b); let v = 0.7 + zufall() * 0.6;
    for (let i = 0; i < h.length; i++) { v = Math.min(1.3, Math.max(0.3, v + (zufall() - 0.5) * 0.25)); h[i] = Math.min(MAXH, mittel * v); }
    return h;
  });
}

let cv = null, aktiv = false, ansicht = '', flocken = [], glint = [], haufen = {}, decke = 0;
let schmutz = new Set(), windT = 0, lauf = 0, geweht = true, laeuft = false, t0 = 0, acc = 0, sp = null, dpr = 1, neuZ = 0, gebunden = false;
const ruhig = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const dunkel = () => document.documentElement.dataset.mode === 'dark';

function gross() { dpr = devicePixelRatio || 1; cv.width = innerWidth * dpr; cv.height = innerHeight * dpr; sp = null; }

// Kristalle einmal mit Schein zeichnen, danach nur noch verschieben und drehen
function sprites() {
  const d = dunkel(); if (sp && sp.dunkel === d) return sp.liste;
  const liste = GROESSEN.map((L) => {
    const w = Math.ceil((L + 7) * 2 * dpr), c0 = document.createElement('canvas'); c0.width = c0.height = w; const c = c0.getContext('2d');
    c.translate(w / 2, w / 2); c.scale(dpr, dpr); c.beginPath();
    for (let i = 0; i < 6; i++) { c.rotate(Math.PI / 3); c.moveTo(0, 0); c.lineTo(L, 0); c.moveTo(L * 0.58, 0); c.lineTo(L * 0.8, L * 0.26); c.moveTo(L * 0.58, 0); c.lineTo(L * 0.8, -L * 0.26); }
    c.lineCap = 'round'; c.shadowColor = d ? 'rgba(255,255,255,.9)' : 'rgba(70,70,70,.6)'; c.shadowBlur = d ? 5 : 4;
    c.strokeStyle = '#fff'; c.lineWidth = 1; c.stroke(); c.beginPath(); c.arc(0, 0, L * 0.2, 0, 6.28); c.fillStyle = '#fff'; c.fill();
    return { cv: c0, w: w / dpr };
  });
  sp = { dunkel: d, liste }; return liste;
}

const karten = () => [...document.querySelectorAll('#app .card')].filter((el) => !el.closest('.sheet')).map((el, i) => ({ i, r: el.getBoundingClientRect() }))
  .filter((k) => k.r.width > 0 && k.r.bottom > 0 && k.r.top < innerHeight);
function spalten(k) {
  const h = (haufen[ansicht] ??= []);
  const n = neueHoehen(k.r.width).length;
  if (!h[k.i] || h[k.i].length !== n) { const neu = new Float32Array(n); if (h[k.i]) neu.set(h[k.i].subarray(0, Math.min(h[k.i].length, n))); h[k.i] = neu; if (ruhig()) neu.fill(3); }
  return h[k.i];
}
const spalteBei = (k, x) => Math.floor((x - k.r.left - RAND) / SPALTE);
const flocke = (x, y, o = {}) => ({ x, y, sz: Math.floor(Math.random() * GROESSEN.length), vy: 30 + Math.random() * 32, ph: Math.random() * 6.28, vx: 0, rot: Math.random() * 6.28, spin: (Math.random() - 0.5) * 2.4, al: 0.55 + Math.random() * 0.45, glanz: Math.random() < 0.22, ...o });

function windstoss() { windT = 0.0001; weiter(); }
function schritt(dt, ks) {
  if (lauf > 0) {
    lauf -= dt;
    if (flocken.length < MAXFLOCKEN && Math.random() < dt * 16) flocken.push(flocke(Math.random() * innerWidth, -6));
    for (const k of ks) if (flocken.length < MAXFLOCKEN + 40 && Math.random() < dt * k.r.width / 40) flocken.push(flocke(k.r.left + RAND + Math.random() * (k.r.width - 2 * RAND), k.r.top - 10, { eig: k.i }));
    if (lauf < 6 && !geweht) { geweht = true; windstoss(); }
    if (Math.random() < dt * 3.5 && ks.length) { const k = ks[Math.floor(Math.random() * ks.length)], h = spalten(k), i = Math.floor(Math.random() * h.length); if (h[i] > 0.8) glint.push({ i: k.i, dx: i * SPALTE, hoch: h[i], s: 3 + Math.random() * 3.5, age: 0, life: 0.7 + Math.random() * 0.6 }); }
  }
  for (const g of glint) g.age += dt; glint = glint.filter((g) => g.age < g.life);
  let w = 0; const DAUER = 4;
  if (windT) { windT += dt; if (windT > DAUER) windT = 0; else w = Math.sin((windT / DAUER) * Math.PI); }
  for (const f of flocken) {
    f.rot += f.spin * dt; f.ph += dt * 1.6; f.vx += (w * 230 - f.vx) * Math.min(1, dt * 1.5);
    f.t = (f.t || 0) + dt; if (f.t > 22) { f.tot = true; continue; } // Sicherung: keine Flocke lebt ewig
    if (f.weht) f.vy += 70 * dt; // verwehter Schnee sinkt wieder
    if (lauf <= 0) { f.al -= dt * 0.35; if (f.al <= 0.02) { f.tot = true; continue; } } // nach dem Schneefall blenden die Flocken in etwa drei Sekunden aus
    const y0 = f.y; f.x += (Math.sin(f.ph) * 9 + f.vx) * dt; f.y += (f.vy + w * 14) * dt;
    if (f.weht) { if (f.x > innerWidth + 10 || f.x < -10) { f.tot = true; continue; } } else if (f.x > innerWidth + 10) f.x = -10; else if (f.x < -10) f.x = innerWidth + 10;
    for (const k of (f.eig !== undefined ? ks.filter((q) => q.i === f.eig) : ks)) {
      const r = k.r; if (f.x < r.left + RAND || f.x > r.right - RAND) continue;
      const hh = spalten(k), i = Math.min(hh.length - 1, Math.max(0, spalteBei(k, f.x)));
      if (y0 < r.top - hh[i] && f.y >= r.top - hh[i]) { if (!f.weht) { lege(hh, i, 0.7); schmutz.add(k.i); } f.tot = true; break; }
      if (f.eig === undefined && f.y > r.top && f.y < r.bottom) { f.tot = true; break; }
    }
    if (f.y > innerHeight + 8) f.tot = true;
  }
  flocken = flocken.filter((f) => !f.tot);
  if (w > 0.05) for (const k of ks) { const h = spalten(k); for (let i = 0; i < h.length; i++) { if (h[i] > 0.2 && Math.random() < dt * w * 9 * (i % 7 === 3 ? 0.15 : 1)) { const ab = Math.min(h[i], 0.9 + Math.random()); h[i] -= ab; schmutz.add(k.i); if (flocken.length < MAXFLOCKEN + 80) flocken.push(flocke(k.r.left + RAND + i * SPALTE, k.r.top - h[i] - 1, { vy: -10 + Math.random() * 18, vx: 120 + Math.random() * 160, weht: true, glanz: false })); } } }
}

// Funkeln: vierzackiger Stern, weiß mit feinem goldenem Rand
function glanz(c, x, y, s, a) {
  c.save(); c.globalAlpha = Math.max(0, Math.min(1, a)); c.translate(x, y); c.beginPath();
  c.moveTo(0, -s); c.quadraticCurveTo(s * 0.16, -s * 0.16, s, 0); c.quadraticCurveTo(s * 0.16, s * 0.16, 0, s); c.quadraticCurveTo(-s * 0.16, s * 0.16, -s, 0); c.quadraticCurveTo(-s * 0.16, -s * 0.16, 0, -s); c.closePath();
  c.fillStyle = '#fff'; c.strokeStyle = 'rgba(214,150,20,.85)'; c.lineWidth = 0.9; c.fill(); c.stroke(); c.restore();
}
function zeichne(ks) {
  const c = cv.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, innerWidth, innerHeight);
  const s = sprites();
  for (const f of flocken) {
    const q = s[f.sz]; c.save(); c.translate(f.x, f.y); c.rotate(f.rot); c.globalAlpha = f.al; c.drawImage(q.cv, -q.w / 2, -q.w / 2, q.w, q.w); c.restore();
    if (f.glanz) glanz(c, f.x + GROESSEN[f.sz] * 0.6, f.y - GROESSEN[f.sz] * 0.6, 2.2 + 2.2 * Math.abs(Math.sin(f.ph * 2.2)), Math.abs(Math.sin(f.ph * 2.2)));
  }
  for (const g of glint) { const k = ks.find((q) => q.i === g.i); if (k) glanz(c, k.r.left + RAND + g.dx, k.r.top - g.hoch, g.s, Math.sin((g.age / g.life) * Math.PI)); }
}

// Die liegengebliebene Schneeschicht gehört zur Karte: ein kleines Feld direkt an ihrer Oberkante scrollt mit der Seite
// (kein Hinterherhinken) und wird nur neu gezeichnet, wenn sich die Schicht ändert.
const alleKarten = () => [...document.querySelectorAll('#app .card')].filter((el) => !el.closest('.sheet'));
function malDecke(el, h) {
  let c = el.querySelector(':scope > .decke');
  if (!c) { c = document.createElement('canvas'); c.className = 'decke'; c.setAttribute('aria-hidden', 'true'); el.appendChild(c); }
  const w = h.length * SPALTE, H = MAXH + 2;
  if (c._w !== w || c._d !== dpr) { c.width = w * dpr; c.height = H * dpr; c.style.width = w + 'px'; c.style.height = H + 'px'; c._w = w; c._d = dpr; }
  const g = c.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, H);
  g.lineWidth = 1; g.strokeStyle = 'rgba(70,70,70,.32)'; g.fillStyle = '#fff'; g.beginPath(); g.moveTo(0, H - 0.5);
  for (let i = 0; i < h.length; i++) g.lineTo(i * SPALTE + SPALTE / 2, H - 0.5 - h[i]);
  g.lineTo(w, H - 0.5); g.closePath(); g.fill(); g.stroke();
}
function pflegeDecken(alle = false) {
  if (!aktiv) return;
  alleKarten().forEach((el, i) => {
    const h = haufen[ansicht]?.[i]; const hatCanvas = !!el.querySelector(':scope > .decke');
    if (!h || !h.some((v) => v > 0.2)) { if (hatCanvas) el.querySelector(':scope > .decke').remove(); return; }
    if (alle || !hatCanvas || schmutz.has(i)) malDecke(el, h);
  });
  schmutz.clear();
}

// Die Schleife läuft nur, solange etwas in Bewegung ist; danach zeichnen Scrollen und neues Zeichnen die stille Decke neu
const bewegt = () => lauf > 0 || flocken.length || windT || glint.length;
function schleife(t) {
  if (!aktiv) { laeuft = false; return; }
  if (!t0) t0 = t; acc += t - t0; t0 = t;
  if (acc >= 1000 / FPS - 1) { const dt = Math.min(0.1, acc / 1000); acc = 0; const ks = karten(); schritt(dt, ks); zeichne(ks); if (schmutz.size) pflegeDecken(); }
  if (bewegt()) requestAnimationFrame(schleife); else { laeuft = false; t0 = 0; }
}
function weiter() { if (aktiv && !laeuft && !ruhig()) { laeuft = true; t0 = 0; requestAnimationFrame(schleife); } }
function neuZeichnen() {
  if (!aktiv || laeuft || neuZ) return;
  neuZ = requestAnimationFrame(() => { neuZ = 0; if (!aktiv || laeuft) return; const ks = karten(); ks.forEach(spalten); alleKarten().forEach((el, i) => { if (!(haufen[ansicht] ??= [])[i] && ruhig()) spalten({ i, r: { width: el.offsetWidth } }); }); pflegeDecken(true); zeichne(ks); });
}
function schneien() { lauf = LAUFZEIT; geweht = false; weiter(); }

/** Nach jedem Zeichnen der App aufrufen: an = Weihnachtsfassung aktiv, name = aktuelle Ansicht. */
function schneeSteuern(an, name) {
  if (typeof document === 'undefined') return;
  cv ??= document.getElementById('schnee'); if (!cv) return;
  if (!an) { if (aktiv) { aktiv = false; cv.classList.remove('on'); flocken = []; glint = []; haufen = {}; decke = 0; laeuft = false; } return; }
  if (!gebunden) { gebunden = true; addEventListener('resize', () => { if (aktiv) { gross(); neuZeichnen(); } }); }
  const frisch = !aktiv;
  if (frisch) { aktiv = true; ansicht = ''; cv.classList.add('on'); gross(); }
  const neu = frisch || name !== ansicht;
  if (name !== ansicht) {
    if (ansicht && haufen[ansicht]) decke = mitteHoehe(haufen[ansicht]); // die Schneehöhe wandert mit
    ansicht = name; flocken = []; glint = [];
    if (!haufen[name]) haufen[name] = deckeAus(alleKarten().map((el) => el.offsetWidth), ruhig() ? 3 : decke);
  }
  pflegeDecken(true); // die Karten sind nach jedem Zeichnen neu: Schicht wieder anlegen
  if (neu) { if (ruhig()) neuZeichnen(); else schneien(); } // bei jedem Wechsel der Ansicht schneit es wieder
  else neuZeichnen();
}

return { neueHoehen, lege, mitteHoehe, deckeAus, schneeSteuern };
})();
// src/rules/offsuche.js
M["src/rules/offsuche.js"] = (() => {
// Online-Suche in Open Food Facts (Datenbank unter ODbL, Quellenangabe nötig; Wunsch der Nutzerin, 2026-12-06).
// Nur der Suchbegriff oder die Barcode-Zahl geht ins Netz, keine Daten aus der App. Hier steht die reine Logik (URL bauen, Treffer
// in unser Lebensmittel-Format umrechnen und auf Plausibilität prüfen); der Abruf selbst steckt in teile/essen-eintragen.js.
// Die Daten bei Open Food Facts stammen von Freiwilligen und können falsch sein; offensichtlich unstimmige Treffer fliegen raus.

const OFF_QUELLE = { typ: 'off', name: 'Open Food Facts', lizenz: 'ODbL 1.0', url: 'https://world.openfoodfacts.org' };
const FELDER = 'code,product_name,product_name_de,brands,nutriments,serving_quantity,categories_tags';

const offUrl = (q, anzahl = 30) =>
  `https://search.openfoodfacts.org/search?q=${encodeURIComponent(q)}&page_size=${anzahl}&langs=de&fields=${FELDER}`;

/** Die Zahl unter den Strichen: 8, 12, 13 oder 14 Ziffern, Leerzeichen erlaubt. Sonst null (dann ist es ein Suchwort). */
function alsBarcode(q) {
  const z = String(q ?? '').replace(/\s+/g, '');
  return /^(\d{8}|\d{12,14})$/.test(z) ? z : null;
}

/** Prüfziffer (GTIN): fängt vertippte oder falsch eingelesene Zahlen ab, bevor etwas ins Netz geht. */
function pruefzifferStimmt(code) {
  const z = [...code].map(Number), letzte = z.pop();
  const summe = z.reverse().reduce((s, x, i) => s + x * (i % 2 ? 1 : 3), 0);
  return (10 - (summe % 10)) % 10 === letzte;
}

/** Aus den Treffern der Kamera die erste Zahl mit gültiger Prüfziffer; sonst null. */
function codeAusTreffern(treffer) {
  for (const x of treffer || []) {
    const code = alsBarcode(x?.text);
    if (code && pruefzifferStimmt(code)) return code;
  }
  return null;
}

// Version 2 der Schnittstelle: Version 3.6 liefert die Nährwerte in anderer Form (leeres "nutriments"), geprüft 2026-12-10.
// Open Food Facts erlaubt 15 Abrufe je Minute; abgerufen wird nur auf Knopfdruck.
const barcodeUrl = (code) => `https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(code)}.json?fields=${FELDER}`;

/** Antwort zum Barcode als Lebensmittel; null, wenn unbekannt oder ohne brauchbare Werte. */
function produktAusAntwort(antwort) {
  return antwort?.product ? produktZuLebensmittel({ ...antwort.product, code: antwort.product.code || antwort.code }) : null;
}

const zahl = (x) => (Number.isFinite(Number(x)) && x !== null && x !== '' ? Number(x) : null);
const rund = (x, stellen = 1) => (x === null ? null : Math.round(x * 10 ** stellen) / 10 ** stellen);
const mg = (g) => (g === null ? null : rund(g * 1000, 1)); // OFF liefert Mineralstoffe in g pro 100 g

/** Ein Treffer von Open Food Facts als Lebensmittel; null, wenn Name oder Kalorien fehlen oder die Werte nicht zusammenpassen. */
function produktZuLebensmittel(p) {
  const n = p?.nutriments;
  const name = String(p?.product_name_de || p?.product_name || '').trim();
  if (!name || !p.code || !n) return null;
  let kcal = zahl(n['energy-kcal_100g']);
  if (kcal === null && zahl(n['energy-kj_100g']) !== null) kcal = zahl(n['energy-kj_100g']) / 4.184;
  if (kcal === null || kcal < 0 || kcal > 900) return null;
  const eiweiss = zahl(n.proteins_100g), kh = zahl(n.carbohydrates_100g), fett = zahl(n.fat_100g);
  if (eiweiss !== null && kh !== null && fett !== null) {
    const rechnerisch = 4 * eiweiss + 4 * kh + 9 * fett; // Gegenprobe: Kalorien müssen ungefähr zu den Nährwerten passen
    if (Math.abs(rechnerisch - kcal) > Math.max(30, 0.3 * kcal)) return null;
  }
  const marke = (Array.isArray(p.brands) ? p.brands : String(p.brands || '').split(','))[0]?.replace(/^[a-z]{2}:/, '').replace(/_/g, ' ').trim();
  const art = (p.categories_tags || []).includes('en:beverages') ? 'getraenk' : 'lebensmittel';
  const einheit = art === 'getraenk' ? 'ml' : 'g';
  const portionen = [{ label: `100 ${einheit}`, menge: 100 }];
  const serving = zahl(p.serving_quantity);
  if (serving && serving >= 5 && serving <= 1000 && serving !== 100) portionen.push({ label: `1 Portion (${rund(serving, 0)} ${einheit})`, menge: serving });
  const na = zahl(n.sodium_100g) ?? (zahl(n.salt_100g) === null ? null : zahl(n.salt_100g) / 2.5);
  return {
    id: `off-${p.code}`,
    name: marke && !name.toLowerCase().includes(marke.toLowerCase()) ? `${name} (${marke})` : name,
    art,
    kcal100: rund(kcal, 0),
    portionen,
    kategorie: 'fertig', // verpackte Ware: zählt im Tagebuch, wird aber nicht für Vorschläge verwendet
    naehrstoffe: {
      eiweiss: rund(eiweiss), fett: rund(fett), kohlenhydrate: rund(kh), zucker: rund(zahl(n.sugars_100g)), ballaststoffe: rund(zahl(n.fiber_100g)),
      kalzium: mg(zahl(n.calcium_100g)), eisen: mg(zahl(n.iron_100g)), magnesium: mg(zahl(n.magnesium_100g)), kalium: mg(zahl(n.potassium_100g)),
      natrium: mg(na),
    },
    quelle: { ...OFF_QUELLE, code: String(p.code), url: `https://world.openfoodfacts.org/product/${encodeURIComponent(p.code)}` },
  };
}

/** Antwort der Suche in Lebensmittel umrechnen, ohne Dubletten (gleicher Name und gleiche Kalorien). */
function trefferAusAntwort(antwort) {
  const gesehen = new Set(), aus = [];
  for (const h of antwort?.hits || []) {
    const f = produktZuLebensmittel(h);
    if (!f) continue;
    const schluessel = f.name.toLowerCase() + '|' + f.kcal100;
    if (gesehen.has(schluessel)) continue;
    gesehen.add(schluessel);
    aus.push(f);
  }
  return aus;
}

/** Kurzbezeichnung der Quelle für die Liste. */
function quelleKurz(f) {
  if (f.quelle?.typ === 'off') return 'Open Food Facts';
  if (f.quelle?.typ === 'usda') return 'USDA';
  if (f.quelle?.typ === 'bls') return 'BLS';
  if (f.eigen) return 'Eigenes';
  return 'Schätzung';
}

return { OFF_QUELLE, offUrl, alsBarcode, pruefzifferStimmt, codeAusTreffern, barcodeUrl, produktAusAntwort, produktZuLebensmittel, trefferAusAntwort, quelleKurz };
})();
// src/util/scanner.js
M["src/util/scanner.js"] = (() => {
// Kamera-Scanner für Strichcodes. Das Bild bleibt auf dem Gerät; zurück kommt nur die Zahl.
// Das iPhone bringt keine Erkennung für Webseiten mit, deshalb liegt sie in vendor/zxing/ und wird erst beim ersten Öffnen geladen.

const { t } = M["src/i18n/de.js"];
const { codeAusTreffern } = M["src/rules/offsuche.js"];

const datei = (name) => new URL('../../vendor/zxing/' + name, new URL("src/util/scanner.js", document.baseURI).href).href;
let bibliothek = null;

function lade() {
  bibliothek ??= new Promise((ok, fehler) => {
    const s = document.createElement('script');
    s.src = datei('reader.js');
    s.onload = () => {
      // Ohne diese Zeile lüde die Bibliothek ihre zweite Datei von einem fremden Server
      globalThis.ZXingWASM.prepareZXingModule({ overrides: { locateFile: (pfad, vor) => (pfad.endsWith('.wasm') ? datei('zxing_reader.wasm') : vor + pfad) } });
      ok(globalThis.ZXingWASM);
    };
    s.onerror = () => { bibliothek = null; s.remove(); fehler(new Error('scanner')); };
    document.head.appendChild(s);
  });
  return bibliothek;
}

/** Öffnet die Kamera, bis ein Strichcode erkannt oder abgebrochen wird. @returns {Promise<string|null>} */
function scanne() {
  if (document.querySelector('.scanner')) return Promise.resolve(null);
  return new Promise((fertig) => {
    const vorher = document.activeElement;
    const el = document.createElement('div');
    el.className = 'sheet frage scanner';
    el.innerHTML = `<div class="box" role="dialog" aria-modal="true" aria-label="${t('scan.titel')}">
      <h2 class="mt0">${t('scan.titel')}</h2><video playsinline muted autoplay></video>
      <p class="mute" role="status">${t('scan.start')}</p><button type="button" class="ghost block">${t('scan.abbrechen')}</button></div>`;
    const video = el.querySelector('video'), meldung = el.querySelector('[role=status]');
    let stream = null, offen = true, uhr = null;
    const zu = (code) => {
      if (!offen) return;
      offen = false;
      clearTimeout(uhr);
      stream?.getTracks().forEach((x) => x.stop());
      document.removeEventListener('keydown', taste, true);
      document.removeEventListener('visibilitychange', weg);
      el.remove();
      vorher?.focus?.();
      fertig(code);
    };
    const taste = (e) => { if (e.key === 'Escape') { e.stopPropagation(); zu(null); } };
    const weg = () => { if (document.hidden) zu(null); }; // Kamera nie im Hintergrund laufen lassen
    el.addEventListener('click', (e) => { if (e.target === el || e.target.closest('button')) zu(null); });
    document.addEventListener('keydown', taste, true);
    document.addEventListener('visibilitychange', weg);
    document.body.appendChild(el);
    el.querySelector('button').focus();

    (async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 } }, audio: false });
      } catch {
        meldung.textContent = t('scan.keine_kamera');
        return;
      }
      if (!offen) { stream.getTracks().forEach((x) => x.stop()); return; }
      video.srcObject = stream;
      video.play().catch(() => {});
      let zx;
      try { zx = await lade(); } catch { meldung.textContent = t('scan.nicht_geladen'); return; }
      meldung.textContent = t('scan.suche');
      const leinwand = document.createElement('canvas'), stift = leinwand.getContext('2d', { willReadFrequently: true });
      const schau = async () => {
        if (!offen) return;
        if (video.videoWidth) {
          leinwand.width = video.videoWidth;
          leinwand.height = video.videoHeight;
          stift.drawImage(video, 0, 0);
          try {
            const treffer = await zx.readBarcodes(stift.getImageData(0, 0, leinwand.width, leinwand.height), { formats: ['EAN13', 'EAN8', 'UPCA'], tryHarder: true, maxNumberOfSymbols: 1 });
            const code = codeAusTreffern(treffer);
            if (code) { zu(code); return; }
          } catch { meldung.textContent = t('scan.nicht_geladen'); return; }
        }
        uhr = setTimeout(schau, 200);
      };
      schau();
    })();
  });
}

return { scanne };
})();
// src/rules/haeufig.js
M["src/rules/haeufig.js"] = (() => {
// Häufig eingetragene Lebensmittel je Mahlzeit hochsortieren. Reine Funktionen, keine Speicherung:
// die Häufigkeit wird aus den vorhandenen Tagebucheinträgen abgeleitet.

const FENSTER_TAGE = 60; // nur die letzten 60 Tage zählen
const MIN_TAGE = 2;      // ab so vielen Tagen mit Eintrag gilt ein Lebensmittel als „oft“

const ms = (s) => new Date(s + 'T12:00:00').getTime();

/**
 * Zählt, an wie vielen verschiedenen Tagen ein Lebensmittel zur Mahlzeit eingetragen wurde.
 * @param {Object<string, Array>} eintraege  { 'JJJJ-MM-TT': [ { mahlzeit, foodId } ] }
 * @param {string} mahlzeit  'fr' | 'mi' | 'ab' | 'sn'
 * @param {string} heute     'JJJJ-MM-TT'
 * @returns {Map<string, number>} foodId → Anzahl Tage
 */
function haeufigkeit(eintraege, mahlzeit, heute, fenster = FENSTER_TAGE) {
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
const istOft = (zaehler, id) => (zaehler.get(id) || 0) >= MIN_TAGE;

/**
 * Sortiert die Liste. `basis` ist die bisherige Reihenfolge (Name, deutsch); Gleichstand bleibt dort.
 * Mit Suche (`q` normalisiert, `praefix(f)` sagt, ob der Treffer am Namensanfang steht) zählt zuerst der
 * Namensanfang, die Häufigkeit hilft nur bei Gleichstand. Ohne Suche steht Häufiges oben.
 */
function sortiere(liste, { q = '', zaehler = new Map(), praefix = () => false, plan = new Set() } = {}) {
  const oft = (f) => (istOft(zaehler, f.id) ? zaehler.get(f.id) : 0);
  return [...liste].sort((a, b) =>
    (q ? Number(praefix(b)) - Number(praefix(a)) : 0)
    || oft(b) - oft(a)
    || Number(plan.has(b.id)) - Number(plan.has(a.id)) // Lebensmittel aus dem Wocheneinkauf nach dem, was du wirklich isst
    || a.name.localeCompare(b.name, 'de'));
}

const PLAN_TAGE = 7; // ein Wochenplan wirkt eine Woche lang

/** Ids der Lebensmittel im aktuellen Wocheneinkauf; leer, wenn kein Plan da oder er älter als eine Woche ist. */
function planIds(aktuell, heute) {
  if (!aktuell || !Array.isArray(aktuell.einkauf) || !aktuell.erstellt) return new Set();
  const alter = Math.round((ms(heute) - ms(aktuell.erstellt)) / 864e5);
  return alter >= 0 && alter < PLAN_TAGE ? new Set(aktuell.einkauf.map((e) => e.id)) : new Set();
}

return { FENSTER_TAGE, MIN_TAGE, haeufigkeit, istOft, sortiere, PLAN_TAGE, planIds };
})();
// src/rules/bls.js
M["src/rules/bls.js"] = (() => {
// Offline-Ergänzung: Bundeslebensmittelschlüssel 4.0 (app/data/bls.json, erzeugt mit tools/build-bls.py).
// Die Einträge erscheinen nur bei einer Suche und stehen hinter der kuratierten Liste. Reine Funktionen.

const BLS_AB = 2;        // ab so vielen Zeichen wird mitgesucht
const BLS_HOECHSTENS = 40; // mehr Treffer zeigt die Liste nicht, sonst wird sie träge

const PORTIONEN = [100, 50, 250];
const PORTIONEN_GETRAENK = [200, 100, 300];

/** Kompakte Zeilen zu Lebensmitteln wie in foods.json. `normal` macht Namen suchbar. */
function blsLebensmittel(daten, normal) {
  const [, , , ...naehr] = daten?.felder || [];
  return (daten?.z || []).map(([code, name, kcal, ...werte]) => {
    // P: alkoholische, N: alkoholfreie Getränke (dort auch Pulver, die wie Essen rechnen)
    const art = code[0] === 'P' || (code[0] === 'N' && kcal <= 150) ? 'getraenk' : 'lebensmittel';
    const einheit = art === 'getraenk' ? 'ml' : 'g';
    return {
      id: 'bls-' + code, name, art, kcal100: kcal, such: normal(name),
      portionen: (art === 'getraenk' ? PORTIONEN_GETRAENK : PORTIONEN).map((menge) => ({ label: `${menge} ${einheit}`, menge })),
      naehrstoffe: Object.fromEntries(naehr.map((n, i) => [n, werte[i] ?? null])),
      quelle: { typ: 'bls' },
    };
  });
}

// Je kleiner, desto eher ist die Grundform gemeint: keine Speise (Gruppen X, Y), keine Zubereitung „mit/aus“
const umweg = (f) => (/^bls-[XY]/.test(f.id) ? 2 : 0) + (/ mit |\(aus /.test(f.such) ? 1 : 0);

/** Alle Wörter müssen vorkommen. Zuerst Grundformen, dann Treffer am Namensanfang, dann die kürzeren. */
function sucheBls(liste, q, hoechstens = BLS_HOECHSTENS) {
  if (q.length < BLS_AB) return { treffer: [], weitere: 0 };
  const worte = q.split(/\s+/);
  const alle = liste.filter((f) => worte.every((w) => f.such.includes(w)))
    .sort((a, b) => umweg(a) - umweg(b) || Number(b.such.startsWith(q)) - Number(a.such.startsWith(q)) || a.name.length - b.name.length || a.name.localeCompare(b.name, 'de'));
  return { treffer: alle.slice(0, hoechstens), weitere: Math.max(0, alle.length - hoechstens) };
}

return { BLS_AB, BLS_HOECHSTENS, blsLebensmittel, sucheBls };
})();
// src/util/text.js
M["src/util/text.js"] = (() => {
// Textvergleich für die Suche.

// Suche ohne Groß-/Kleinschreibung und ohne Umlaute: "kase" findet "Käse"
const normal = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ß/g, 'ss');

return { normal };
})();
// src/teile/essen-suche.js
M["src/teile/essen-suche.js"] = (() => {
// Lebensmittel finden und als Zeile zeigen.

const { t } = M["src/i18n/de.js"];
const { esc, ampelZeichen } = M["src/util/html.js"];
const { ampel } = M["src/rules/ampel.js"];
const { quelleKurz, alsBarcode } = M["src/rules/offsuche.js"];
const { blsLebensmittel } = M["src/rules/bls.js"];
const { normal } = M["src/util/text.js"];

const WARUM = ['hunger', 'appetit', 'stress', 'langeweile', 'gesellschaft', 'belohnung', 'gewohnheit'];

/** Portionsname mit seiner Menge, denn „Portion“ kann alles heißen. Steht die Menge schon im Namen, bleibt er. */
const portionText = (p, einheit) => (new RegExp(`(^|[^\\d,.])${p.menge} ?${einheit}\\b`).test(p.label) ? p.label : `${p.label} (${String(p.menge).replace('.', ',')} ${einheit})`);

const NAEHRSTOFFE = [['ballaststoffe', 'g'], ['eiweiss', 'g'], ['kalzium', 'mg'], ['eisen', 'mg'], ['magnesium', 'mg'], ['kalium', 'mg']];

const passt = (f, q) => normal(f.name).includes(q) || (f.synonyme || []).some((s) => normal(s).includes(q))
  || (f.quelle?.typ === 'bls' && !!f.quelle.beschreibung && normal(f.quelle.beschreibung).includes(q)) || (!!f.quelle?.code && f.quelle.code === alsBarcode(q));

function naehrstoffZeile(f, gramm) {
  if (!f.naehrstoffe) return `<div class="mute">${t('naehr.keine')}</div>`;
  const teile = NAEHRSTOFFE.map(([k, einheit]) => {
    const v = f.naehrstoffe[k];
    return `${t('naehr.' + k)} ${v === null || v === undefined ? '–' : String(Math.round((v * gramm) / 10) / 10).replace('.', ',') + ' ' + einheit}`;
  });
  return `<div class="mute">${t('naehr.pro_menge', { g: Math.round(gramm) })}: ${teile.join(' · ')}</div>`;
}

// Die BLS-Zeilen werden erst beim ersten Gebrauch ausgepackt und dann behalten
const blsSpeicher = new WeakMap();

function bls(inhalte) {
  if (!inhalte.bls) return [];
  if (!blsSpeicher.has(inhalte.bls)) blsSpeicher.set(inhalte.bls, blsLebensmittel(inhalte.bls, normal));
  return blsSpeicher.get(inhalte.bls);
}

function alleLebensmittel(state, inhalte, online = []) {
  return [...state.eigeneLebensmittel, ...inhalte.lebensmittel, ...online.filter((o) => !state.eigeneLebensmittel.some((e) => e.id === o.id))];
}

// Zum Nachschlagen einer Id: auch BLS-Einträge
const findeLebensmittel = (state, inhalte, id, online) => alleLebensmittel(state, inhalte, online).find((x) => x.id === id) || bls(inhalte).find((x) => x.id === id);

const lizenzLink = () => `<a href="https://opendatacommons.org/licenses/odbl/1-0/" target="_blank" rel="noopener noreferrer">${t('quelle.lizenz')}</a>`;

/** Quellenzeile unter dem Lebensmittel: woher die Werte stammen. */
function quellenZeile(f) {
  const q = f.quelle;
  if (q?.typ === 'off' && /^https:\/\//.test(q.url)) return `${t('quelle.off')} <a href="${esc(q.url)}" target="_blank" rel="noopener noreferrer">${t('quelle.produkt')}</a> · ${lizenzLink()}`;
  if (q?.typ === 'usda') return t('quelle.usda');
  if (q?.typ === 'bls') return `${t('quelle.bls')} <a href="https://doi.org/10.25826/Data20251217-134202-0" target="_blank" rel="noopener noreferrer">${t('quelle.bls_daten')}</a> · <a href="https://creativecommons.org/licenses/by/4.0/deed.de" target="_blank" rel="noopener noreferrer">CC BY 4.0</a>`;
  if (f.eigen) return t('quelle.eigen');
  return t('quelle.schaetzung');
}

function foodZeile(f) {
  const p = f.portionen[0];
  return `<button class="food" data-act="diary:waehle" data-id="${esc(f.id)}">${ampelZeichen(ampel(f.kcal100, f.art))}<span class="grow"><b>${esc(f.name)}</b><div class="mute">${esc(p.label)} · <span class="m0 tag">${esc(quelleKurz(f))}</span></div></span><span>${Math.round((f.kcal100 * p.menge) / 100)} kcal</span></button>`;
}

return { WARUM, portionText, NAEHRSTOFFE, passt, naehrstoffZeile, blsSpeicher, bls, alleLebensmittel, findeLebensmittel, lizenzLink, quellenZeile, foodZeile };
})();
// src/rules/eintrag.js
M["src/rules/eintrag.js"] = (() => {
// Tagebucheinträge ändern: Menge, Mahlzeit, Warum. Die Kalorien werden aus kcal100 und Menge neu berechnet.
// Der Eintrag behält Namen, Ampel-Grundlage (kcal100, art) und Id.

const MAHLZEITEN = ['fr', 'mi', 'ab', 'sn'];
// Vielfache einer Portion, die sich antippen lassen
const FAKTOREN = [0.5, 1, 1.5, 2, 3];
const MIN_MENGE = 1;
const MAX_MENGE = 5000;

class EintragFehler extends Error {
  constructor(code) {
    super(code);
    this.code = code;
  }
}

/** Beschriftung der Menge: "1,5× 1 Scheibe", wenn sie einer Portion entspricht, sonst "120 g". */
function mengenText(food, gramm, art = 'lebensmittel') {
  const einheit = art === 'getraenk' ? 'ml' : 'g';
  const zahl = String(Math.round(gramm * 10) / 10).replace('.', ',');
  for (const p of food?.portionen || []) {
    for (const mul of FAKTOREN) {
      if (Math.abs(p.menge * mul - gramm) < 0.01) return (mul !== 1 ? String(mul).replace('.', ',') + '× ' : '') + p.label;
    }
  }
  return `${zahl} ${einheit}`;
}

/**
 * @param {object} eintrag  bestehender Eintrag
 * @param {{gramm: number, mahlzeit: string, warum?: string|null, food?: object|null}} neu
 * @returns neue Kopie
 */
function aendere(eintrag, { gramm, mahlzeit, warum = null, food = null }) {
  if (!Number.isFinite(gramm) || gramm < MIN_MENGE || gramm > MAX_MENGE) throw new EintragFehler('menge');
  if (!MAHLZEITEN.includes(mahlzeit)) throw new EintragFehler('mahlzeit');
  return {
    ...eintrag,
    mahlzeit,
    gramm,
    kcal: Math.round((eintrag.kcal100 * gramm) / 100),
    portion: mengenText(food, gramm, eintrag.art),
    warum: warum || null,
  };
}

return { MAHLZEITEN, FAKTOREN, MIN_MENGE, MAX_MENGE, EintragFehler, mengenText, aendere };
})();
// src/rules/wieder.js
M["src/rules/wieder.js"] = (() => {
// Schneller eintragen (D-269): frühere Mahlzeiten und die letzte Menge aus dem Tagebuch ableiten. Nichts wird zusätzlich gespeichert.

const { FAKTOREN, MAHLZEITEN } = M["src/rules/eintrag.js"];
const { FENSTER_TAGE } = M["src/rules/haeufig.js"];
const { addTage } = M["src/util/date.js"];

const MAX_FRUEHERE = 3;

const wer = (e) => e.foodId || e.name;

/** Tage vor `tag` im Zeitfenster, neueste zuerst. */
const tageVor = (eintraege, tag) => {
  const ab = addTage(tag, -FENSTER_TAGE);
  return Object.keys(eintraege || {}).filter((d) => d < tag && d >= ab).sort().reverse();
};

/**
 * Frühere Mahlzeiten, in denen ein gesuchtes Lebensmittel vorkam, neueste zuerst, egal ob Frühstück oder Abendessen.
 * Gleich heißt: dieselben Lebensmittel; dann zählt die neueste. Einzelne Lebensmittel fehlen, die findet die Suche selbst,
 * ebenso, was an `tag` in der Mahlzeit `ziel` schon vollständig steht.
 * @param {(e: object) => boolean} trifft
 * @returns {{tag: string, mahlzeit: string, liste: object[]}[]}
 */
function fruehereMahlzeiten(eintraege, ziel, tag, trifft, max = MAX_FRUEHERE) {
  const da = schonDa(eintraege, ziel, tag), gesehen = new Set(), aus = [];
  for (const d of [tag, ...tageVor(eintraege, tag)]) {
    for (const mahlzeit of [...MAHLZEITEN].reverse()) {
      if (d === tag && mahlzeit === ziel) continue;
      const liste = (eintraege?.[d] || []).filter((e) => e.mahlzeit === mahlzeit);
      const wen = [...new Set(liste.map(wer))];
      const schluessel = wen.sort().join('|');
      if (wen.length < 2 || !liste.some(trifft) || gesehen.has(schluessel) || wen.every((x) => da.has(x))) continue;
      gesehen.add(schluessel);
      aus.push({ tag: d, mahlzeit, liste });
      if (aus.length === max) return aus;
    }
  }
  return aus;
}

const schonDa = (eintraege, mahlzeit, tag) => new Set((eintraege?.[tag] || []).filter((e) => e.mahlzeit === mahlzeit).map(wer));

/** Ids der Einträge, die vorausgewählt sind: alles, was heute in dieser Mahlzeit noch fehlt. */
function vorauswahl(eintraege, mahlzeit, tag, liste) {
  const da = schonDa(eintraege, mahlzeit, tag);
  return liste.filter((e) => !da.has(wer(e))).map((e) => e.id);
}

/** Portion und Vielfaches, die genau diese Menge ergeben; sonst die Menge selbst. */
function portionZu(food, gramm) {
  if (Number.isFinite(gramm)) {
    for (const [portionIdx, p] of food.portionen.entries()) {
      const mul = FAKTOREN.find((x) => Math.abs(p.menge * x - gramm) < 0.01);
      if (mul) return { portionIdx, mul, gramm: null };
    }
    return { portionIdx: 0, mul: 1, gramm };
  }
  return { portionIdx: 0, mul: 1, gramm: null };
}

/** Zuletzt eingetragene Menge, am Tag selbst oder davor. */
function letzteMenge(eintraege, foodId, tag) {
  for (const d of [tag, ...tageVor(eintraege, tag)]) {
    const e = eintraege?.[d]?.findLast((x) => x.foodId === foodId);
    if (e) return e.gramm;
  }
  return undefined;
}

return { MAX_FRUEHERE, fruehereMahlzeiten, vorauswahl, portionZu, letzteMenge };
})();
// src/teile/essen-aendern.js
M["src/teile/essen-aendern.js"] = (() => {
// Vorhandenen Eintrag ändern.

const { t } = M["src/i18n/de.js"];
const { esc, ampelZeichen, sheet, pille } = M["src/util/html.js"];
const { ampel } = M["src/rules/ampel.js"];
const { icon } = M["src/util/icons.js"];
const { frage } = M["src/util/frage.js"];
const { aendere, EintragFehler, MAX_MENGE, MAHLZEITEN, FAKTOREN } = M["src/rules/eintrag.js"];
const { portionZu } = M["src/rules/wieder.js"];
const { findeLebensmittel, portionText, WARUM } = M["src/teile/essen-suche.js"];

function editModal({ state, inhalte, ui }) {
  const m = ui.modal;
  const e = (state.eintraege[m.tag] || []).find((x) => x.id === m.id);
  if (!e) return '';
  const f = m.food, einheit = e.art === 'getraenk' ? 'ml' : 'g';
  const kcal = Number.isFinite(m.gramm) ? Math.round((e.kcal100 * m.gramm) / 100) : 0;
  const portionen = f ? `<label>${t('diary.portion')}</label><div>${f.portionen.map((p, i) => pille('diary:editPortion', { i }, esc(portionText(p, einheit)), m.portionIdx === i)).join('')}</div>
      <label>${t('diary.anzahl')}</label><div>${FAKTOREN.map((x) => pille('diary:editMul', { m: x }, String(x).replace('.', ',') + '×', m.mul === x)).join('')}</div>` : '';
  const body = `<div class="s-flach card"><div class="row">${ampelZeichen(ampel(e.kcal100, e.art))}<div class="grow"><b>${esc(e.name)}</b></div></div></div>
    ${portionen}
    <label for="eg">${t('diary.menge', { einheit })}</label><input id="eg" type="number" inputmode="decimal" min="1" max="${MAX_MENGE}" value="${Number.isFinite(m.gramm) ? m.gramm : ''}" data-input="diary:editGramm">
    <label>${t('diary.mahlzeit')}</label><div>${MAHLZEITEN.map((x) => pille('diary:editMahlzeit', { m: x }, t('mahlzeit.' + x), m.mahlzeit === x)).join('')}</div>
    <label>${t('diary.warum')}</label><div>${WARUM.map((w) => pille('diary:editWarum', { w }, t('warum.' + w), m.warum === w)).join('')}</div>
    <button class="mt14 block" id="editSpeichern" data-act="diary:editSpeichern">${t('diary.aendern')} · <span id="editKcal">${kcal}</span> kcal</button>
    <div class="row sp"><button class="link" data-act="diary:editLoeschen">${t('diary.loeschen')}</button><button class="link" data-act="diary:schliessen">${t('diary.abbrechen')}</button></div>`;
  return sheet(`${icon('stift', { groesse: 22 })} ${t('diary.bearbeiten')}`, body, 'diary:schliessen');
}

const aendernAktionen = {
  bearbeiten: ({ state, inhalte, ui, setUi }, el) => {
    const e = (state.eintraege[ui.tag] || []).find((x) => x.id === el.dataset.id);
    if (!e) return;
    const f = e.foodId ? findeLebensmittel(state, inhalte, e.foodId) : null;
    // passende Portion und Vielfaches vorauswählen, falls die Menge einer Portion entspricht
    const p = f && Number.isFinite(e.gramm) ? portionZu(f, e.gramm) : null, passt = p && p.gramm === null;
    setUi({ modal: { von: 'diary', typ: 'edit', id: e.id, tag: ui.tag, food: f, kcal100: e.kcal100, gramm: e.gramm, portionIdx: passt ? p.portionIdx : null, mul: passt ? p.mul : null, mahlzeit: e.mahlzeit, warum: e.warum || null } });
  },
  editPortion: ({ ui, setUi }, el) => {
    const m = ui.modal, i = +el.dataset.i, mul = m.mul || 1;
    setUi({ modal: { ...m, portionIdx: i, mul, gramm: m.food.portionen[i].menge * mul } });
  },
  editMul: ({ ui, setUi }, el) => {
    const m = ui.modal, mul = +el.dataset.m, i = m.portionIdx ?? 0;
    setUi({ modal: { ...m, portionIdx: i, mul, gramm: m.food.portionen[i].menge * mul } });
  },
  editMahlzeit: ({ ui, setUi }, el) => setUi({ modal: { ...ui.modal, mahlzeit: el.dataset.m } }),
  editWarum: ({ ui, setUi }, el) => setUi({ modal: { ...ui.modal, warum: ui.modal.warum === el.dataset.w ? null : el.dataset.w } }),
  editSpeichern: ({ store, state, ui, setUi, toast }) => {
    const m = ui.modal;
    const alt = (state.eintraege[m.tag] || []).find((x) => x.id === m.id);
    try {
      const neu = aendere(alt, { gramm: m.gramm, mahlzeit: m.mahlzeit, warum: m.warum, food: m.food });
      store.update((s) => { s.eintraege[m.tag] = s.eintraege[m.tag].map((x) => (x.id === m.id ? neu : x)); }, { silent: true });
      setUi({ modal: null });
      toast(t('diary.geaendert'));
    } catch (e) {
      if (e instanceof EintragFehler) toast(t('diary.menge_ungueltig', { max: MAX_MENGE }));
      else throw e;
    }
  },
  editLoeschen: async ({ store, ui, setUi }) => {
    const m = ui.modal;
    if (!(await frage(t('diary.loeschen_frage'), { ja: t('frage.loeschen'), gefahr: true }))) return;
    store.update((s) => { s.eintraege[m.tag] = (s.eintraege[m.tag] || []).filter((x) => x.id !== m.id); }, { silent: true });
    setUi({ modal: null });
  },
};

const aendernEingaben = {
  editGramm: ({ ui }, el) => { // ohne Neuzeichnen, damit die Eingabe nicht springt
    const m = ui.modal;
    m.gramm = el.value === '' ? NaN : Number(el.value.replace(',', '.'));
    const k = document.getElementById('editKcal');
    if (k) k.textContent = Number.isFinite(m.gramm) ? Math.round((m.kcal100 * m.gramm) / 100) : 0;
  },
};

return { editModal, aendernAktionen, aendernEingaben };
})();
// src/teile/essen-wieder.js
M["src/teile/essen-wieder.js"] = (() => {
// Frühere Mahlzeiten in der Suche: eine ansehen, Zutaten abwählen, auf einmal eintragen (D-269).

const { t } = M["src/i18n/de.js"];
const { esc } = M["src/util/html.js"];
const { icon } = M["src/util/icons.js"];
const { heute, kurzesDatum } = M["src/util/date.js"];
const { normal } = M["src/util/text.js"];
const { fruehereMahlzeiten, vorauswahl } = M["src/rules/wieder.js"];

const summe = (liste) => liste.reduce((s, e) => s + e.kcal, 0);
const namen = (liste) => liste.map((e) => e.name).join(', ');
// In der Übersicht reicht „Linsen“ statt „Linsen, gekocht“
const kurz = (liste) => [...new Set(liste.map((e) => String(e.name).split(',')[0]))].join(', ');
const vonTag = (state, m) => (state.eintraege[m.wieder.tag] || []).filter((e) => e.mahlzeit === m.wieder.mahlzeit);

/** Kennung und Uhrzeit eines neuen Eintrags. Uhrzeit nur beim Eintragen für heute; nachgetragen wäre sie falsch. */
const neueKennung = (tag) => ({
  id: Date.now().toString(36) + Math.random().toString(36).slice(2, 5),
  ...(tag === heute() ? { zeit: new Date().toTimeString().slice(0, 5) } : {}),
});

/** Bei der Suche über den Treffern: frühere Mahlzeiten mit diesem Lebensmittel. `q` normalisiert, `ids` die Treffer der Suche. */
function wiederListe(state, m, tag, q, ids) {
  if (q.length < 2) return '';
  const alle = fruehereMahlzeiten(state.eintraege, m.mahlzeit, tag, (e) => ids.has(e.foodId) || normal(e.name).includes(q));
  if (!alle.length) return '';
  return `<h3 class="mt12">${t('wieder.titel')}</h3>${alle.map((x) => `<button class="food" data-act="diary:wieder" data-tag="${esc(x.tag)}" data-m="${x.mahlzeit}"><span class="grow"><b>${esc(kurz(x.liste))}</b><div class="mute">${t('mahlzeit.' + x.mahlzeit)} · ${esc(kurzesDatum(x.tag))}</div></span><span>${esc(summe(x.liste))} kcal</span></button>`).join('')}<h3 class="mt12">${t('wieder.einzeln')}</h3>`;
}

/** Was in dieser Runde schon eingetragen wurde, mit „Fertig“. */
function schonEingetragen(state, m, tag) {
  const liste = (state.eintraege[tag] || []).filter((e) => m.runde?.includes(e.id));
  return liste.length ? `<div class="row sp mb10" role="status"><span class="mute grow">${t('wieder.schon', { namen: esc(namen(liste)) })}</span><button class="link" data-act="diary:schliessen">${t('wieder.fertig')}</button></div>` : '';
}

function wiederAnsicht(state, m) {
  const liste = vonTag(state, m), an = liste.filter((e) => m.wieder.an.includes(e.id));
  return `<p class="mute">${t('wieder.text', { mahlzeit: t('mahlzeit.' + m.wieder.mahlzeit), datum: esc(kurzesDatum(m.wieder.tag)) })}</p>
    ${liste.map((e) => { const drin = an.includes(e); return `<button class="opt ${drin ? 'ok' : ''}" data-act="diary:wiederWahl" data-id="${esc(e.id)}" aria-pressed="${drin}">${icon(drin ? 'haken' : 'plus', { groesse: 18 })}<span class="grow"><b>${esc(e.name)}</b><span class="s-block mute">${esc(e.portion)}</span></span><span>${esc(e.kcal)} kcal</span></button>`; }).join('')}
    <button class="mt14 block" data-act="diary:wiederEintragen" ${an.length ? '' : 'disabled'}>${t('diary.eintragen')} · ${esc(summe(an))} kcal</button>
    <button class="link block" data-act="diary:zurueckZurListe">${t('diary.zurueck')}</button>`;
}

const wiederAktionen = {
  wieder: ({ state, ui, setUi }, el) => {
    const m = ui.modal, wieder = { tag: el.dataset.tag, mahlzeit: el.dataset.m };
    wieder.an = vorauswahl(state.eintraege, m.mahlzeit, ui.tag, vonTag(state, { wieder }));
    setUi({ modal: { ...m, wieder } });
  },
  wiederWahl: ({ ui, setUi }, el) => {
    const m = ui.modal, id = el.dataset.id, an = m.wieder.an;
    setUi({ modal: { ...m, wieder: { ...m.wieder, an: an.includes(id) ? an.filter((x) => x !== id) : [...an, id] } } });
  },
  wiederEintragen: ({ store, ui, setUi, toast }) => {
    const m = ui.modal;
    const neu = vonTag(store.get(), m).filter((e) => m.wieder.an.includes(e.id))
      .map(({ zeit, ...e }) => ({ ...e, ...neueKennung(ui.tag), mahlzeit: m.mahlzeit, warum: null }));
    if (!neu.length) return;
    store.update((s) => { (s.eintraege[ui.tag] = s.eintraege[ui.tag] || []).push(...neu); }, { silent: true });
    setUi({ modal: null });
    toast(t('diary.eingetragen'));
  },
};

return { neueKennung, wiederListe, schonEingetragen, wiederAnsicht, wiederAktionen };
})();
// src/teile/essen-eintragen.js
M["src/teile/essen-eintragen.js"] = (() => {
// Dialog „Eintragen“: suchen, scannen, Portion wählen, eigenes Lebensmittel.

const { t } = M["src/i18n/de.js"];
const { esc, ampelZeichen, legende, sheet, pille } = M["src/util/html.js"];
const { ampel } = M["src/rules/ampel.js"];
const { heute } = M["src/util/date.js"];
const { scanne } = M["src/util/scanner.js"];
const { offUrl, trefferAusAntwort, alsBarcode, pruefzifferStimmt, barcodeUrl, produktAusAntwort } = M["src/rules/offsuche.js"];
const { haeufigkeit, istOft, sortiere, planIds } = M["src/rules/haeufig.js"];
const { sucheBls } = M["src/rules/bls.js"];
const { normal } = M["src/util/text.js"];
const { passt, bls, alleLebensmittel, findeLebensmittel, lizenzLink, quellenZeile, foodZeile, WARUM, naehrstoffZeile, portionText } = M["src/teile/essen-suche.js"];
const { MIN_MENGE, MAX_MENGE, mengenText, MAHLZEITEN, FAKTOREN } = M["src/rules/eintrag.js"];
const { portionZu, letzteMenge } = M["src/rules/wieder.js"];
const { editModal } = M["src/teile/essen-aendern.js"];
const { wiederListe, wiederAnsicht, wiederAktionen, schonEingetragen, neueKennung } = M["src/teile/essen-wieder.js"];

// Die Menge in g oder ml: getippt, sonst Portion mal Anzahl
const menge = (m) => m.gramm ?? m.pick.portionen[m.portionIdx || 0].menge * (m.mul || 1);
const kcalFuer = (f, gramm) => (Number.isFinite(gramm) ? Math.round((f.kcal100 * gramm) / 100) : 0);

function eintragenDialog({ state, inhalte, ui }) {
  const m = ui.modal;
  if (m.typ === 'edit') return editModal({ state, inhalte, ui });
  // Die Mahlzeit ist nur ein Vorschlag nach der Uhrzeit und in jedem Schritt umschaltbar
  const mahlzeit = `<div class="mv8" role="group" aria-label="${t('diary.mahlzeit')}">${MAHLZEITEN.map((x) => pille('diary:mahlzeit', { m: x }, t('mahlzeit.' + x), m.mahlzeit === x)).join('')}</div>`;
  let body;
  if (m.wieder) body = wiederAnsicht(state, m);
  else if (m.pick) {
    const f = m.pick, p = f.portionen[m.portionIdx || 0], mul = m.mul || 1;
    const gramm = menge(m), kcal = kcalFuer(f, gramm), farbe = ampel(f.kcal100, f.art), einheit = f.art === 'getraenk' ? 'ml' : 'g';
    body = `<div class="s-flach card"><div class="row">${ampelZeichen(farbe)}<div class="grow"><b>${esc(f.name)}</b></div></div>
      <div class="mt6 mute">${t('ampel.hinweis.' + farbe)}</div>${f.hinweis ? `<div class="mt6 mute">${esc(f.hinweis)}</div>` : ''}<div class="mt6 mute">${quellenZeile(f)}</div>
      <div class="mt6" id="neuNaehr">${naehrstoffZeile(f, gramm || 0)}</div></div>
      ${f.portionen.length > 1 ? `<label>${t('diary.portion')}</label><div>${f.portionen.map((q, i) => pille('diary:portion', { i }, esc(portionText(q, einheit)), (m.portionIdx || 0) === i)).join('')}</div>` : `<div class="mute">${t('diary.portion')}: ${esc(portionText(p, einheit))}</div>`}
      <label>${t('diary.anzahl')}</label><div>${FAKTOREN.map((x) => pille('diary:mul', { m: x }, String(x).replace('.', ',') + '×', m.gramm == null && mul === x)).join('')}</div>
      <label for="neuGramm">${t('diary.menge', { einheit })}</label><input id="neuGramm" type="number" inputmode="decimal" min="${MIN_MENGE}" max="${MAX_MENGE}" value="${Number.isFinite(gramm) ? gramm : ''}" data-input="diary:neuGramm">
      <label>${t('diary.warum')}</label><div>${WARUM.map((w) => pille('diary:warum', { w }, t('warum.' + w), m.warum === w)).join('')}</div>
      <button class="mt14 block" data-act="diary:speichern">${t('diary.eintragen')} · <span id="neuKcal">${kcal}</span> kcal</button>
      <button class="mt8 ghost block" data-act="diary:speichernWeiter">${t('diary.eintragen_weiter')}</button>
      <button class="link block" data-act="diary:zurueckZurListe">${t('diary.zurueck')}</button>`;
  } else if (m.eigenes) {
    body = `<label for="en">${t('eigen.name')}</label><input id="en" value="${esc(m.entwurf?.name || '')}">
      <label for="eg">${t('eigen.gramm')}</label><input id="eg" type="number" inputmode="numeric" value="${esc(m.entwurf?.gramm || '')}">
      <label for="ek">${t('eigen.kcal')}</label><input id="ek" type="number" inputmode="numeric" value="${esc(m.entwurf?.kcal || '')}">
      <label for="ea">${t('eigen.art')}</label><select id="ea"><option value="lebensmittel" ${m.entwurf?.art !== 'getraenk' ? 'selected' : ''}>${t('eigen.art_essen')}</option><option value="getraenk" ${m.entwurf?.art === 'getraenk' ? 'selected' : ''}>${t('eigen.art_trinken')}</option></select>
      <div class="mt8 mute">${t('eigen.ampel_berechnet')}</div>
      <button class="mt14 block" data-act="diary:eigenesWeiter">${t('diary.weiter')}</button>
      <button class="link block" data-act="diary:zurueckZurListe">${t('diary.zurueck')}</button>`;
  } else {
    const q = normal((m.q || '').trim());
    const o = m.online || { status: 'leer', treffer: [] };
    const alle = alleLebensmittel(state, inhalte);
    // ohne Suche: häufige, eigene, von dir oft zur Mahlzeit eingetragene und aus dem aktuellen Wocheneinkauf; Häufiges oben, dann der Wocheneinkauf;
    // mit Suche: alle, Treffer am Namensanfang zuerst, Häufigkeit nur bei Gleichstand
    const zaehler = haeufigkeit(state.eintraege, m.mahlzeit, heute());
    const plan = planIds(state.planer?.aktuell, heute());
    const liste = sortiere(q ? alle.filter((f) => passt(f, q)) : alle.filter((f) => f.haeufig || f.eigen || istOft(zaehler, f.id) || plan.has(f.id)),
      { q, zaehler, plan, praefix: (f) => normal(f.name).startsWith(q) });
    const ids = new Set(alle.map((f) => f.id));
    // Nichts doppelt: Gewähltes steht schon oben, ebenso was die gewohnte Liste aus dem BLS hat
    for (const f of inhalte.lebensmittel) if (f.quelle?.bls_code) ids.add('bls-' + f.quelle.bls_code);
    const mehr = sucheBls(bls(inhalte).filter((f) => !ids.has(f.id)), q);
    const online = o.q === (m.q || '').trim() ? o.treffer.filter((f) => !ids.has(f.id)) : []; // nur Treffer zur aktuellen Eingabe
    const code = alsBarcode(m.q);
    const passend = o.q === (m.q || '').trim(); // Meldungen gehören nur zur aktuellen Eingabe
    const offStatus = passend ? { laedt: t('off.laedt'), fehler: t('off.fehler'), offline: t('off.offline'), unbekannt: t('off.unbekannt'), zahl: t('off.zahl') }[o.status] || '' : '';
    body = `${schonEingetragen(state, m, ui.tag)}<button class="mb10 ghost block btn-icon" data-act="diary:scannen">${t('scan.knopf')}</button>
      <label for="suche" class="mute">${t('diary.suchen')}</label><input id="suche" data-input="diary:suche" value="${esc(m.q || '')}" autocomplete="off">
      <div class="mute such-hinweis">${q ? t('diary.treffer', { n: liste.length + mehr.treffer.length + mehr.weitere }) : t('diary.such_hinweis', { n: (alle.length + bls(inhalte).filter((f) => !ids.has(f.id)).length).toLocaleString('de-DE') })}</div>${wiederListe(state, m, ui.tag, q, new Set(liste.map((f) => f.id)))}
      <div class="mv8 row wrap"><button class="link" data-act="diary:eigenes">${t('diary.eigenes')}</button>
        <button class="ghost" data-act="diary:online" ${q && o.status !== 'laedt' ? '' : 'disabled'}>${t(code ? 'off.knopf_barcode' : 'off.knopf')}</button></div>
      <div class="mb6 mute">${t('off.barcode_tipp')} ${t('off.datenschutz')}</div>
      ${offStatus ? `<div class="mute" role="status">${offStatus}</div>` : ''}
      ${liste.map(foodZeile).join('') || (online.length || mehr.treffer.length ? '' : `<div class="mute">${t('diary.nichts_gefunden')}</div>`)}
      ${mehr.treffer.length ? `<h3 class="mt12">${t('bls.titel', { n: mehr.treffer.length + mehr.weitere })}</h3>${mehr.treffer.map(foodZeile).join('')}${mehr.weitere ? `<div class="mute">${t('bls.weitere', { n: mehr.weitere })}</div>` : ''}<div class="mt6 mute">${t('quelle.bls')}</div>` : ''}
      ${online.length ? `<h3 class="mt12">${t('off.titel', { n: online.length })}</h3>${online.map(foodZeile).join('')}<div class="mt6 mute">${t('off.quelle')} ${lizenzLink()}</div>` : ''}${legende()}`;
  }
  return sheet(t('diary.eintragen'), mahlzeit + body, 'diary:schliessen');
}

/** Zustand „Essen eintragen“, frisch geöffnet. Nur hier stehen die inneren Felder des Dialogs. */
const neuerEintrag = (mahlzeit, mehr = {}) => ({ von: 'diary', typ: 'add', mahlzeit, q: '', pick: null, ...mehr });

// Was im Formular „Eigenes Lebensmittel“ steht, damit Neuzeichnen nichts verwirft
const getippt = () => {
  const wert = (id) => globalThis.document?.getElementById(id)?.value ?? '';
  return { name: wert('en'), gramm: wert('eg'), kcal: wert('ek'), art: wert('ea') };
};

/** Vorschlag nach der Uhrzeit: nachmittags Snacks, spätabends auch. */
const mahlzeitZur = (stunde = new Date().getHours()) => (stunde < 11 ? 'fr' : stunde < 15 ? 'mi' : stunde < 18 ? 'sn' : stunde < 20 ? 'ab' : 'sn');

// Gewähltes Lebensmittel mit der Menge vom letzten Mal, sonst mit der ersten Portion
const gewaehltes = (state, tag, f) => ({ pick: f, ...portionZu(f, letzteMenge(state.eintraege, f.id, tag)), warum: null });

const eintragenAktionen = {
  ...wiederAktionen,
  neu: ({ setUi }, el) => setUi({ modal: neuerEintrag(el.dataset.m) }),
  mahlzeit: ({ ui, setUi }, el) => setUi({ modal: { ...ui.modal, mahlzeit: el.dataset.m, entwurf: ui.modal.eigenes ? getippt() : null } }),
  waehle: ({ state, inhalte, ui, setUi }, el) => {
    const f = findeLebensmittel(state, inhalte, el.dataset.id, ui.modal.online?.treffer);
    if (f) setUi({ modal: { ...ui.modal, ...gewaehltes(state, ui.tag, f) } });
  },
  // `lies` ist nur für den Test da: ohne Kamera
  scannen: async (ctx, el, ereignis, lies = scanne) => {
    const code = await lies();
    const { ui, setUi, state, inhalte } = ctx;
    if (!code || ui.modal?.typ !== 'add') return;
    // Schon einmal gewählt: aus dem Gerät, auch ohne Netz
    const bekannt = alleLebensmittel(state, inhalte).find((f) => f.quelle?.code === code);
    if (bekannt) { setUi({ modal: { ...ui.modal, q: code, ...gewaehltes(state, ui.tag, bekannt) } }); return; }
    setUi({ modal: { ...ui.modal, q: code, pick: null, eigenes: false } });
    await eintragenAktionen.online(ctx);
  },
  online: async ({ ui, setUi }) => {
    const q = (ui.modal?.q || '').trim();
    if (!q) return;
    const melde = (status) => setUi({ modal: { ...ui.modal, online: { status, q, treffer: [] } } });
    const code = alsBarcode(q);
    if (code && !pruefzifferStimmt(code)) { melde('zahl'); return; }
    if (navigator.onLine === false) { melde('offline'); return; }
    melde('laedt');
    let neu, produkt = null;
    try {
      const r = await fetch(code ? barcodeUrl(code) : offUrl(q), { signal: AbortSignal.timeout(12000) });
      if (code && r.status === 404) neu = { status: 'unbekannt', q, treffer: [] };
      else {
        if (!r.ok) throw new Error('http ' + r.status);
        if (code) {
          produkt = produktAusAntwort(await r.json());
          neu = { status: produkt ? 'fertig' : 'unbekannt', q, treffer: produkt ? [produkt] : [] };
        } else neu = { status: 'fertig', q, treffer: trefferAusAntwort(await r.json()) };
      }
    } catch { neu = { status: 'fehler', q, treffer: [] }; }
    if (!ui.modal || ui.modal.typ !== 'add' || ui.modal.pick || (ui.modal.q || '').trim() !== q) return;
    // Ein Barcode meint genau ein Produkt: direkt zur Portion
    setUi({ modal: { ...ui.modal, online: neu, ...(produkt ? { pick: produkt, portionIdx: 0, mul: 1, gramm: null, warum: null } : {}) } });
  },
  portion: ({ ui, setUi }, el) => setUi({ modal: { ...ui.modal, portionIdx: +el.dataset.i, gramm: null } }),
  mul: ({ ui, setUi }, el) => setUi({ modal: { ...ui.modal, mul: +el.dataset.m, gramm: null } }),
  warum: ({ ui, setUi }, el) => setUi({ modal: { ...ui.modal, warum: ui.modal.warum === el.dataset.w ? null : el.dataset.w } }),
  zurueckZurListe: ({ ui, setUi }) => setUi({ modal: { ...ui.modal, pick: null, eigenes: false, wieder: null } }),
  eigenes: ({ ui, setUi }) => setUi({ modal: { ...ui.modal, eigenes: true, entwurf: null } }),
  eigenesWeiter: ({ ui, setUi, store, toast }) => {
    const name = document.getElementById('en').value.trim();
    const gramm = +document.getElementById('eg').value;
    const kcal = +document.getElementById('ek').value;
    const art = document.getElementById('ea').value;
    if (!name || !(gramm > 0) || !(kcal >= 0) || document.getElementById('ek').value === '') {
      toast(t('eigen.unvollstaendig'));
      return;
    }
    const f = { id: 'eigen-' + Date.now().toString(36), name, art, kcal100: (kcal / gramm) * 100, portionen: [{ label: `${gramm} ${art === 'getraenk' ? 'ml' : 'g'}`, menge: gramm }], eigen: true };
    store.update((s) => { s.eigeneLebensmittel.unshift(f); }, { silent: true });
    setUi({ modal: { ...ui.modal, eigenes: false, pick: f, portionIdx: 0, mul: 1, gramm: null, warum: null } });
  },
  speichernWeiter: (ctx) => eintragenAktionen.speichern(ctx, null, null, true),
  speichern: ({ store, ui, setUi, toast }, el, ereignis, weiter = false) => {
    const m = ui.modal, f = m.pick, p = f.portionen[m.portionIdx || 0], mul = m.mul || 1;
    const gramm = menge(m);
    if (!(gramm >= MIN_MENGE && gramm <= MAX_MENGE)) { toast(t('diary.menge_ungueltig', { max: MAX_MENGE })); return; }
    const eintrag = {
      ...neueKennung(ui.tag),
      mahlzeit: m.mahlzeit, foodId: f.id, name: f.name, portion: m.gramm == null ? (mul !== 1 ? String(mul).replace('.', ',') + '× ' : '') + p.label : mengenText(f, gramm, f.art),
      gramm, kcal: kcalFuer(f, gramm), kcal100: f.kcal100, art: f.art, warum: m.warum || null,
    };
    store.update((s) => {
      (s.eintraege[ui.tag] = s.eintraege[ui.tag] || []).push(eintrag);
      // Aus Open Food Facts gewählt: lokal merken, damit es künftig auch offline in der Suche steht
      // Aus Netz oder BLS Gewähltes bleibt auf dem Gerät: steht danach oben und zählt bei den Nährstoffen
      if ((f.quelle?.typ === 'off' || f.id.startsWith('bls-')) && !s.eigeneLebensmittel.some((x) => x.id === f.id)) { const { such, ...rest } = f; s.eigeneLebensmittel.unshift({ ...rest, eigen: true }); }
    }, { silent: true });
    setUi({ modal: weiter ? neuerEintrag(m.mahlzeit, { runde: [...(m.runde || []), eintrag.id] }) : null });
    if (weiter) document.querySelector('.sheet .box')?.scrollTo(0, 0);
    toast(t('diary.eingetragen'));
  },
};

const eintragenEingaben = {
  neuGramm: ({ ui }, el) => { // ohne Neuzeichnen, damit die Eingabe nicht springt
    const m = ui.modal;
    m.gramm = el.value === '' ? NaN : Number(el.value.replace(',', '.'));
    const k = document.getElementById('neuKcal');
    if (k) k.textContent = kcalFuer(m.pick, m.gramm);
    const n = document.getElementById('neuNaehr');
    if (n) n.innerHTML = naehrstoffZeile(m.pick, m.gramm || 0);
    // Die getippte Menge gilt, keine Anzahl mehr
    document.querySelectorAll('[data-act="diary:mul"]').forEach((x) => x.classList.remove('on'));
  },
  suche: ({ ui, setUi }, el) => {
    const pos = el.selectionStart;
    setUi({ modal: { ...ui.modal, q: el.value } });
    const neu = document.getElementById('suche');
    if (neu) { neu.focus(); neu.setSelectionRange(pos, pos); }
  },
};

return { eintragenDialog, neuerEintrag, mahlzeitZur, eintragenAktionen, eintragenEingaben };
})();
// src/rules/zufall.js
M["src/rules/zufall.js"] = (() => {
// Kleiner, wiederholbarer Zufallsgenerator (damit Reihenfolgen stabil bleiben, solange der Startwert gleich ist).

/** mulberry32: liefert Zahlen in [0, 1). */
function mulberry32(start) {
  let a = start | 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Zeichenkette zu einer Zahl (djb2). */
function hashText(text) {
  let h = 5381;
  for (let i = 0; i < text.length; i++) h = ((h << 5) + h + text.charCodeAt(i)) | 0;
  return h;
}

/** Fisher-Yates mit festem Startwert; verändert die Eingabe nicht. */
function mische(liste, seed) {
  const r = mulberry32(seed);
  const a = [...liste];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Wählt reproduzierbar ein Element (pro Tag und Startwert stabil). */
function waehle(liste, seed, schluessel) {
  if (!liste.length) return null;
  return liste[Math.floor(mulberry32(hashText(String(schluessel)) + seed)() * liste.length)];
}

return { mulberry32, hashText, mische, waehle };
})();
// src/rules/programm.js
M["src/rules/programm.js"] = (() => {
// Programmtag (IN-3): Die Aufgabe folgt der Reihenfolge, nicht dem Kalender.
// Wer Tage auslässt, bekommt trotzdem die nächste Aufgabe in Reihenfolge.
// Was an einem Tag dastand und nicht gemacht wurde, verfällt still mit dem Tag; Tage ohne die App verbrauchen nichts (D-260).
// Pro Kalendertag wird höchstens eine Aufgabe als erledigt gezählt.
// Zufall: Innerhalb jeder Woche werden die Aufgaben gemischt; Rückblicke (fest) bleiben am Ende der Woche.
// Fortschritt wird nach Aufgaben-Id gespeichert (nicht nach Position), damit Mischen ihn nicht verschiebt.

const { mische } = M["src/rules/zufall.js"];

/**
 * @param {Array<{id:string, tag:number, woche?:number, fest?:boolean}>} aufgaben
 * @param {{seed?: number, modus?: 'zufall'|'fest'}} opt
 * @returns Aufgaben in der Reihenfolge, in der sie ausgespielt werden, mit position (1-basiert)
 */
function reihenfolge(aufgaben, { seed = 1, modus = 'zufall' } = {}) {
  const sortiert = [...aufgaben].sort((a, b) => a.tag - b.tag);
  if (modus !== 'zufall') return sortiert.map((a, i) => ({ ...a, position: i + 1 }));
  const wochen = new Map();
  for (const a of sortiert) {
    const w = a.woche ?? 0;
    if (!wochen.has(w)) wochen.set(w, []);
    wochen.get(w).push(a);
  }
  const folge = [];
  for (const [w, liste] of wochen) {
    folge.push(...mische(liste.filter((a) => !a.fest), seed + w * 7919), ...liste.filter((a) => a.fest));
  }
  return folge.map((a, i) => ({ ...a, position: i + 1 }));
}

/**
 * @param {{erledigt: Record<string,string>, verfallen?: Record<string,string>, gezeigt?: {id:string, datum:string}|null}} programm
 *   erledigt und verfallen: { "<id>": "<Datum>" }, gezeigt: was zuletzt auf „Heute“ stand
 * @param {Array<{id:string}>} folge  Ergebnis von reihenfolge()
 * @param {string} heute  JJJJ-MM-TT
 */
function aufgabeHeute(programm, folge, heute) {
  const erledigt = programm?.erledigt || {};
  const heuteId = Object.entries(erledigt).find(([, d]) => d === heute)?.[0];
  if (heuteId) return { aufgabe: folge.find((x) => x.id === heuteId) || null, erledigt: true, fertig: false };
  const verfallen = programm?.verfallen || {}, g = programm?.gezeigt;
  const frei = (x) => !(x.id in erledigt) && !(x.id in verfallen);
  const offen = (g?.datum === heute && folge.find((x) => x.id === g.id && frei(x))) || folge.find(frei);
  return { aufgabe: offen || null, erledigt: false, fertig: !offen };
}

/** Aufgabe eines früheren Tages, zum Nachtragen: nur was an dem Tag dastand.
 *  Kurz nach Mitternacht steht die von gestern noch unter „gezeigt“, weil der neue Tag noch nicht begonnen hat. */
function aufgabeAm(programm, folge, tag) {
  const an = (spur) => Object.entries(spur || {}).find(([, d]) => d === tag)?.[0];
  const getan = an(programm?.erledigt), g = programm?.gezeigt;
  const id = getan ?? an(programm?.verfallen) ?? (g?.datum === tag ? g.id : undefined);
  return { aufgabe: folge.find((x) => x.id === id) || null, erledigt: !!getan, fertig: false };
}

/** Beginnt den Tag auf „Heute“: Nicht Gemachtes von früher verfällt. Mit einem Einschub wartet die Aufgabe. */
function beginneTag(programm, folge, heute, wartet = false) {
  const g = programm.gezeigt;
  if (g?.datum >= heute) return programm;
  const offen = g && !(g.id in programm.erledigt);
  if (offen && wartet) return { ...programm, gezeigt: { id: g.id, datum: heute } };
  const neu = { ...programm, gezeigt: null, verfallen: { ...programm.verfallen, ...(offen ? { [g.id]: g.datum } : {}) } };
  const { aufgabe } = aufgabeHeute(neu, folge, heute);
  return { ...neu, gezeigt: aufgabe && { id: aufgabe.id, datum: heute } };
}

function erledige(programm, id, heute) {
  const verfallen = { ...(programm?.verfallen || {}) };
  delete verfallen[id];
  return { ...programm, verfallen, erledigt: { ...(programm?.erledigt || {}), [id]: heute } };
}

function macheRueckgaengig(programm, id) {
  const erledigt = { ...(programm?.erledigt || {}) };
  delete erledigt[id];
  return { ...programm, erledigt };
}

return { reihenfolge, aufgabeHeute, aufgabeAm, beginneTag, erledige, macheRueckgaengig };
})();
// src/rules/lektion.js
M["src/rules/lektion.js"] = (() => {
// Lektion des Tages: eine pro Tag. Läuft ein Wochenbaustein, kommt zuerst die Lektion zu seinem Bereich;
// sonst zufällig aus den ungelesenen, bevorzugt passend zur aktuellen Woche.
// Wurde heute schon eine gelesen, bleibt sie als erledigt stehen.

const { waehle } = M["src/rules/zufall.js"];

/**
 * @param {Array<{id:string, wochen?:number[], bereich?:string}>} lektionen
 * @param {Record<string,string>} gelesen  { lektionId: Datum }
 * @returns {{lektion: object, gelesenHeute: boolean}}
 */
function lektionHeute(lektionen, gelesen, heute, { seed = 1, woche = 1, bereich = null } = {}) {
  const heuteGelesen = lektionen.find((l) => gelesen[l.id] === heute);
  if (heuteGelesen) return { lektion: heuteGelesen, gelesenHeute: true };
  const ungelesen = lektionen.filter((l) => !gelesen[l.id]);
  const zumBereich = bereich && ungelesen.find((l) => l.bereich === bereich);
  if (zumBereich) return { lektion: zumBereich, gelesenHeute: false };
  const passend = ungelesen.filter((l) => l.wochen?.includes(woche));
  const kandidaten = passend.length ? passend : ungelesen.length ? ungelesen : lektionen;
  return { lektion: waehle(kandidaten, seed, heute), gelesenHeute: false };
}

return { lektionHeute };
})();
// src/rules/lernpfad.js
M["src/rules/lernpfad.js"] = (() => {
// Lernpfad über 1000 Programmtage (docs/13). Reine Regeln ohne Oberfläche.
// Programmtag = Aufgaben vor heute (erledigt oder verfallen) + 1. Tage ohne die App verschieben nur.
// Tage 1 bis 28 sind das Ankommen, danach Wochen-Bausteine je Bereich und Stufe.

const { mische } = M["src/rules/zufall.js"];

const MAX_TAGE = 1000;
const ANKOMMEN = 28;
const BAUSTEIN_TAGE = 7;
const SCHWELLE = 6; // Bausteine eines Bereichs bis zur nächsten Stufe
const ANZAHL_BAUSTEINE = Math.ceil((MAX_TAGE - ANKOMMEN) / BAUSTEIN_TAGE);
const QUIZ_ERSTMALS = 29; // Programmtag der ersten Wiederholung, danach alle 12 Wochen
const QUIZ_ABSTAND = 84;
const RUECKMELDUNG_TAGE = 3; // so viele Tage der nächsten Woche bleibt die Frage zur letzten offen

const programmtag = (programm, heute) =>
  Math.min(MAX_TAGE, Object.values({ ...programm?.verfallen, ...programm?.erledigt }).filter((d) => d !== heute).length + 1);

const aufgabenId = (tag) => `w-${String(tag).padStart(4, '0')}`;

/** Nummer des Bausteins (ab 0) zu einem Programmtag; im Ankommen -1. */
const bausteinVon = (tag) => (tag <= ANKOMMEN ? -1 : Math.floor((tag - ANKOMMEN - 1) / BAUSTEIN_TAGE));

const tageVon = (i) => Array.from({ length: BAUSTEIN_TAGE }, (_, k) => ANKOMMEN + 1 + i * BAUSTEIN_TAGE + k).filter((d) => d <= MAX_TAGE);
const vorbei = (programm, d) => !!(programm.erledigt[aufgabenId(d)] || programm.verfallen?.[aufgabenId(d)]);
const bausteinBegonnen = (programm, i) => tageVon(i).some((d) => vorbei(programm, d));
const bausteinFertig = (programm, i) => i >= 0 && tageVon(i).every((d) => vorbei(programm, d));

function fertigeBausteine(programm) {
  let n = 0;
  while (n < ANZAHL_BAUSTEINE && bausteinFertig(programm, n)) n++;
  return n;
}

/**
 * Reihenfolge: Schwerpunkt, anderer, Schwerpunkt, anderer. Niedrige Stufen zuerst.
 * Begonnene Bausteine (lernpfad.bloecke) bleiben, wie sie waren.
 * @returns {{folge: object[], stand: Record<string,{stufe:number, schritte:number, wochen:number}>}}
 */
function simuliere(lernpfad, bereiche, anzahl) {
  const stand = Object.fromEntries(bereiche.map((id) => [id, { stufe: 1, schritte: 0, wochen: 0 }]));
  const gesehen = {}; // je Bereich und Stufe der letzte Teil, damit beim Zurückgehen nichts wiederkommt
  let vorne = [], andere = [], v = 0, a = 0;
  const ordne = (fokus) => {
    const nachStufe = [...bereiche].sort((x, y) => stand[x].stufe - stand[y].stufe);
    vorne = fokus.length ? fokus : nachStufe.slice(0, 2);
    andere = nachStufe.filter((id) => !vorne.includes(id));
  };
  const wende = (q) => {
    for (const id of bereiche) {
      const s = q.stufen[id] || stand[id].stufe; // „Weiß ich nicht“ lässt den Bereich, wo er ist
      if (s !== stand[id].stufe) Object.assign(stand[id], { stufe: s, schritte: 0 });
    }
    ordne(q.fokus.filter((id) => bereiche.includes(id)));
  };
  ordne([]);
  const folge = [];
  for (let i = 0; i <= anzahl; i++) {
    for (const q of lernpfad.quiz) if (q.abBlock === i) wende(q);
    if (i === anzahl) break;
    const fest = lernpfad.bloecke[i];
    const geplant = i % 2 === 0 ? vorne[v++ % vorne.length] : andere[a++ % andere.length];
    const bereich = fest && stand[fest.bereich] ? fest.bereich : geplant;
    const z = stand[bereich];
    const stufe = fest?.stufe ?? z.stufe;
    const teil = (gesehen[`${bereich}-${stufe}`] || 0) + 1;
    gesehen[`${bereich}-${stufe}`] = teil;
    folge.push({ i, bereich, stufe, teil, vorne: vorne.includes(bereich) });
    // Stand nach diesem Baustein, abhängig von der Rückmeldung (ohne Antwort gilt „passt“)
    const r = lernpfad.rueckmeldung[i];
    z.wochen++;
    z.schritte++;
    if (r === 'viel') Object.assign(z, { stufe: Math.max(1, stufe - 1), schritte: 0 });
    else if (r === 'leicht' || (z.schritte >= SCHWELLE && z.stufe < 4)) Object.assign(z, { stufe: Math.min(4, stufe + 1), schritte: 0 });
  }
  return { folge, stand };
}

const bereicheVon = (inhalte) => inhalte.einstieg.fragen.map((f) => f.bereich);
const bereichName = (inhalte, id) => inhalte.einstieg.fragen.find((f) => f.bereich === id)?.name ?? id;

/** Aufgaben der Tage 29 bis 1000 im selben Format wie die Ankommens-Aufgaben. */
function lernAufgaben(lernpfad, inhalte) {
  const { folge } = simuliere(lernpfad, bereicheVon(inhalte), ANZAHL_BAUSTEINE);
  const L = inhalte.lernpfad;
  return folge.flatMap((b) => tageVon(b.i).map((tag, k) => {
    const rueck = k === BAUSTEIN_TAGE - 1;
    // Ausgeschriebener Baustein; sind alle Teile der Stufe gesehen, beginnen sie von vorn. Sonst der vorläufige Wochenauftrag.
    const teil = ((b.teil - 1) % SCHWELLE) + 1;
    const eigen = inhalte.bausteine?.[`${b.bereich}-${b.stufe}-${teil}`]?.[k];
    return {
      id: aufgabenId(tag), tag, position: tag, woche: 1 + (b.i % 4), typ: rueck ? 'rueckblick' : 'ausprobieren',
      text: eigen ?? (rueck ? L.rueckblick : L.auftraege[b.bereich][b.stufe - 1]),
      baustein: b,
    };
  }));
}

/* ---------- Wiederkehrendes: je eine offene Runde, Verpasstes wird nicht nachgeholt ---------- */

const buehneNr = (tag) => (tag < 3 ? 0 : Math.floor((tag - 3) / 7) + 1);
const rueckblickNr = (tag) => Math.floor(tag / 28);
const saetzeNr = (tag) => (tag < 2 ? 0 : Math.floor((tag - 2) / 168) + 1);

const offen = (liste, nr) => (nr > 0 && !liste.some((x) => x.nr === nr) ? nr : null);

function faellig(lernpfad, tag) {
  return {
    buehne: offen(lernpfad.buehne, buehneNr(tag)),
    rueckblick: offen(lernpfad.rueckblicke, rueckblickNr(tag)),
    saetze: offen(lernpfad.saetze, saetzeNr(tag)),
  };
}

/** Quiz: sofort, solange es fehlt; später ab Tag 29 und alle 12 Wochen. */
function quizFaellig(lernpfad, tag) {
  const letztes = lernpfad.quiz.at(-1);
  if (!letztes) return true;
  const naechstes = letztes.tag < QUIZ_ERSTMALS ? QUIZ_ERSTMALS : letztes.tag + QUIZ_ABSTAND;
  return tag >= naechstes;
}

/** Rückmeldung zur zuletzt abgeschlossenen Woche, bis drei Tage der nächsten vorbei sind; danach still weg (D-264). */
function rueckmeldungOffen(lernpfad, programm) {
  const n = fertigeBausteine(programm);
  if (!n || lernpfad.rueckmeldung[n - 1] || tageVon(n).filter((d) => vorbei(programm, d)).length >= RUECKMELDUNG_TAGE) return null;
  return n - 1;
}

/* ---------- Bühne ---------- */

/** Gleiche Nummer ergibt dasselbe Drehbuch. Zuerst die geschriebenen Szenen, danach aus Teilen zusammengesetzt. */
function drehbuch(B, seed, nr) {
  const n = nr - 1;
  const szene = B.szenen[n];
  if (szene) return [['Ansage', szene.ansage], ...szene.zeilen];
  const einstiege = mische(B.einstiege, seed + Math.floor(n / B.einstiege.length));
  const namen = Object.keys(B.organe);
  const wahl = [0, 1, 2].map((i) => namen[(n + i) % namen.length]);
  const w = B.wortwechsel[(n + seed) % B.wortwechsel.length];
  return [
    ['Ansage', einstiege[n % einstiege.length]],
    ...wahl.map((name, i) => [name, B.organe[name][(n + i * 3) % B.organe[name].length]]),
    ['Kritiker', w[0]], [wahl[0], w[1]], ['Kritiker', w[2]],
  ];
}

/** Ein Schritt je Satz; Reaktionen hängen am Satz davor. */
function schritte(zeilen) {
  const liste = [];
  for (const z of zeilen) {
    if (Array.isArray(z)) liste.push({ wer: z[0], satz: z[1], reaktionen: [] });
    else liste.at(-1).reaktionen.push(z.r);
  }
  return liste;
}

/** Reaktionen auf die Entscheidung: je Ende mehrere Fassungen, reihum nach Sitzung. */
const nachklangFuer = (B, ende, nr) => B.nachklang[ende][(nr - 1) % B.nachklang[ende].length];

const mikroAntwort = (B, stimme, nr) => B.mikro[stimme][(nr - 1) % B.mikro[stimme].length];

return { MAX_TAGE, ANKOMMEN, BAUSTEIN_TAGE, SCHWELLE, ANZAHL_BAUSTEINE, programmtag, aufgabenId, bausteinVon, bausteinBegonnen, bausteinFertig, fertigeBausteine, simuliere, bereicheVon, bereichName, lernAufgaben, faellig, quizFaellig, rueckmeldungOffen, drehbuch, schritte, nachklangFuer, mikroAntwort };
})();
// src/teile/ritual.js
M["src/teile/ritual.js"] = (() => {
// Ausgangszustand des Dialogs für Bühne, Rückblick und Sätze.

const oeffne = (typ, nr) => ({ von: 'rituale', typ, nr, felder: {}, schritt: 1, nach: 0, mikro: null, ende: null, haken: null, gespeichert: false });

return { oeffne };
})();
// src/rules/neuer-start.js
M["src/rules/neuer-start.js"] = (() => {
// Einführung und Quiz (Mein Weg): womit ein Durchlauf beginnt.

/** Angefangenes fortsetzen, sonst neuer Ablauf; ohne Einführung, wenn schon einmal ausgefüllt wurde. */
function neuerStart(state) {
  if (state.lernpfad.entwurf) return structuredClone(state.lernpfad.entwurf);
  const letztes = state.lernpfad.quiz.at(-1);
  return { teil: letztes ? 'quiz' : 'intro', i: 0, stufen: { ...(letztes?.stufen || {}) }, fokus: [...(letztes?.fokus || [])] };
}

return { neuerStart };
})();
// src/rules/hinweise.js
M["src/rules/hinweise.js"] = (() => {
// Muster-Hinweis (SI-5, docs/05-sicherheitsregeln.md). Freundlicher Hinweis, kein Alarm.
// Er erscheint nur, wenn
//  (a) die letzten N abgeschlossenen Tage hintereinander mindestens M erfasste Mahlzeiten
//      UND weniger Energie als die Warnschwelle hatten, oder
//  (b) das Gewicht über etwa zwei Wochen mehr als kgProWoche pro Woche gesunken ist.
// Höchstens einmal pro Woche. Keine Diagnose.

const { CONFIG } = M["src/config.js"];
const { addTage, diffTage } = M["src/util/date.js"];

function tagesWerte(eintraege, tag) {
  const liste = eintraege[tag] || [];
  const slots = new Set(liste.map((e) => e.mahlzeit));
  return { kcal: liste.reduce((s, e) => s + e.kcal, 0), mahlzeiten: slots.size };
}

function energieMuster(eintraege, heute, warnschwelle, cfg) {
  for (let i = 1; i <= cfg.tageInFolge; i++) {
    const w = tagesWerte(eintraege, addTage(heute, -i)); // heute zählt nicht: der Tag ist noch offen
    if (w.mahlzeiten < cfg.minMahlzeiten || w.kcal >= warnschwelle) return false;
  }
  return true;
}

function gewichtMuster(gewichte, heute, cfg) {
  const tage = Object.keys(gewichte).sort();
  const neu = [...tage].reverse().find((d) => diffTage(d, heute) >= 0 && diffTage(d, heute) <= 7);
  if (!neu) return null;
  const sollAlt = addTage(neu, -7 * cfg.wochenFuerGewicht);
  // ein Wert nahe zwei Wochen früher (± 3 Tage)
  const kandidaten = tage.filter((d) => Math.abs(diffTage(d, sollAlt)) <= 3);
  if (!kandidaten.length) return null;
  const alt = kandidaten.sort((a, b) => Math.abs(diffTage(a, sollAlt)) - Math.abs(diffTage(b, sollAlt)))[0];
  const wochen = diffTage(alt, neu) / 7;
  if (wochen <= 0) return null;
  const proWoche = (gewichte[alt] - gewichte[neu]) / wochen;
  return proWoche > cfg.kgProWoche ? proWoche : null;
}

/**
 * @param {{eintraege: object, gewichte: object, heute: string, warnschwelle?: number, letzterHinweis?: string|null}} p
 * @returns {{zeigen: boolean, gruende: string[], kgProWoche?: number, gedrosselt?: boolean}}
 */
function musterHinweis({ eintraege, gewichte, heute, warnschwelle = CONFIG.budget.warnschwelle, letzterHinweis = null }, cfg = CONFIG.hinweis) {
  const gruende = [];
  if (energieMuster(eintraege, heute, warnschwelle, cfg)) gruende.push('energie');
  const proWoche = gewichtMuster(gewichte, heute, cfg);
  if (proWoche !== null) gruende.push('gewicht');
  if (!gruende.length) return { zeigen: false, gruende };
  if (letzterHinweis && diffTage(letzterHinweis, heute) < cfg.tageZwischenHinweisen) {
    return { zeigen: false, gruende, gedrosselt: true };
  }
  return { zeigen: true, gruende, kgProWoche: proWoche === null ? undefined : Math.round(proWoche * 10) / 10 };
}

return { musterHinweis };
})();
// src/rules/gewichtsindex.js
M["src/rules/gewichtsindex.js"] = (() => {
// Gewichtsindex (Gewicht geteilt durch Größe zum Quadrat), nur intern für die Regel zur Kalorien-Warnschwelle.
// Er wird in der App nie angezeigt und nicht beim Namen genannt (Sperrliste, Entscheidung D-53).
// Entscheidung der Nutzerin (2026-12-06): Keine Warnschwelle nach unten, solange der Index über 25 liegt.

const { CONFIG } = M["src/config.js"];

/** @returns {number|null} null, wenn Größe oder Gewicht fehlen oder unplausibel sind */
function gewichtsindex(kg, cm) {
  if (!(kg > 20 && kg < 400 && cm >= 100 && cm <= 240)) return null;
  const m = cm / 100;
  return kg / (m * m);
}

function neuestesGewicht(gewichte) {
  const tage = Object.keys(gewichte || {}).sort();
  return tage.length ? gewichte[tage.at(-1)] : null;
}

/**
 * Gilt für die Nutzerin gerade keine Warnschwelle beim Tagesbudget?
 * Nur wenn Größe und Gewicht bekannt sind und der Index über der Grenze liegt; sonst bleibt die Warnschwelle.
 */
function ohneUntergrenze(state, grenze = CONFIG.gewichtsindexGrenze) {
  const i = gewichtsindex(neuestesGewicht(state.gewichte), state.settings.koerpergroesse);
  return i !== null && i > grenze;
}

return { gewichtsindex, neuestesGewicht, ohneUntergrenze };
})();
// src/rules/allergene.js
M["src/rules/allergene.js"] = (() => {
// Allergene eines Rezepts, abgelesen aus seinen Zutatenzeilen (kein Etikett, keine Spuren).
// „sicher“: steckt in der Zutat selbst. „oft“: je nach Produkt, deshalb zum Nachsehen.

const REGELN = [
  ['Gluten',
    /nudeln|dinkel|grünkern|graupen|roggen|bulgur|couscous|gnocchi|brot|brötchen|bagel|croissant|wraps?\b|toast|mehl\b|grieß|semmelbrösel|hefeteig|blätterteig|seitan|hafer|pumpernickel|fischstäbchen|sojasauce/,
    /falafel|misopaste|aufschnitt|cornflakes|müsli/],
  ['Soja', /soja|tofu|tempeh|edamame|misopaste/, /pflanzencreme|schokolade|aufschnitt|käsealternative/],
  ['Sesam', /sesam|tahin|hummus|za'atar/, /falafel|fladenbrot|bagel/],
  ['Erdnuss', /erdnuss/, null],
  ['Nüsse', /nüsse|mandel|cashew|pistazien|macadamia/, /käsealternative/],
  ['Sellerie', /sellerie/, /brühe|tk-gemüse|currypulver|currypaste|garam masala/],
  ['Senf', /senf/, /currypulver|gyrosgewürz/],
  ['Lupine', /lupine/, null],
  ['Milch', /(^|[\s(])(milch|buttermilch|joghurt|magerquark|hüttenkäse|mozzarella|emmentaler|schmand|frischkäse|ziegenkäse|ricotta|sahne|butter|eis)\b/, /croissant|schokolade/],
  ['Ei', /(^|\s)(ei|eier)\b/, /gnocchi/],
  ['Fisch', /fisch|makrele|sardinen/, /kimchi/],
  ['Krebstiere', /garnelen/, /kimchi/],
  ['Weichtiere', /muscheln|kalmar/, null],
  ['Sulfite', null, /balsamico|rosinen|cranberr|(aprikosen?|feigen), getrocknet|getrocknete aprikose/],
];

// Wörter, die ein Allergen nur im Namen tragen. Kein Lookbehind in den Regeln: ältere iPhones brechen daran beim Laden ab.
const klar = (m) => String(m).toLowerCase().replace(/reisnudeln|fischsauce/g, '').replace(/tintenfisch/g, 'kalmar').replace(/erdnüsse/g, 'erdnuss');

/** @returns {{sicher: string[], oft: string[]}} Namen in fester Reihenfolge; was sicher drin ist, steht nicht noch einmal unter „oft“. */
function allergene(mengen = []) {
  const zeilen = mengen.map(klar);
  const trifft = (regel) => !!regel && zeilen.some((z) => regel.test(z));
  const sicher = REGELN.filter(([, r]) => trifft(r)).map(([name]) => name);
  return { sicher, oft: REGELN.filter(([name, , r]) => !sicher.includes(name) && trifft(r)).map(([name]) => name) };
}

return { allergene };
})();
// src/teile/kochwahl.js
M["src/teile/kochwahl.js"] = (() => {
// Die heutige Kochwahl, auf „Heute“ und bei „Was kochen wir?“.

const { t } = M["src/i18n/de.js"];
const { esc } = M["src/util/html.js"];
const { heute } = M["src/util/date.js"];
const { knopf } = M["src/util/ui.js"];
const { allergene } = M["src/rules/allergene.js"];

const frisches = (text) => `<div class="frisch"><b>${t('kochen.frisch')}</b> ${esc(text)}</div>`;

const rezeptLink = (id) => knopf('kochen:rezept', t('rezepte.ansehen'), { art: 'link', daten: { id } });

/** Allergene aus der Zutatenliste, leer ohne Treffer. */
function allergenZeile(mengen) {
  const { sicher, oft } = allergene(mengen);
  const teile = [sicher.length && t('rezepte.allergene', { liste: sicher.join(', ') }), oft.length && t('rezepte.allergene_oft', { liste: oft.join(', ') })].filter(Boolean);
  return teile.length ? `<p class="mute">${teile.join(' ')}</p>` : '';
}

/** Heutige Wahl, sonst null (gestern Gewähltes verfällt). */
const wahlHeute = (state) => (state.kochen.heute?.datum === heute() ? state.kochen.heute : null);

/** Woher ein Gericht kommt: Klassiker und WG werden mitgespeichert, sonst zeigt die Rezept-Kennung den Weg (w Weihnachten, n Winter, h WG). */
const quelleVon = (id = '') => (id[0] === 'w' ? 'weihnachten' : id[0] === 'n' ? 'winter' : id[0] === 'h' || id[0] === 'k' ? 'wg' : 'ideen');
const QUELLEN = ['wg', 'weihnachten', 'winter', 'klassiker', 'ideen'];
const marke = (w) => t(QUELLEN.includes(w.quelle) ? 'kochen.quelle.' + w.quelle : 'kochen.heute');

const wahlInhalt = (w) => `<span class="tag">${marke(w)}</span><h3>${esc(w.name)}</h3>${frisches(w.beilage)}${/^[eghknw]\d+$/.test(w.rezeptId || '')
  ? `<div>${rezeptLink(w.rezeptId)}</div>` : ''}`;

return { frisches, rezeptLink, allergenZeile, wahlHeute, quelleVon, wahlInhalt };
})();
// src/rules/wg.js
M["src/rules/wg.js"] = (() => {
// Die WG („Entdecken“): fünf Runden Hülsen-WG (je eine Woche), danach alle 14 Tage vier Bewerbungen. Reine Funktionen.
// Die Runden hängen am Kalender, damit Saisonales zur Jahreszeit passt, und wechseln freitags. Es gibt kein Ende.

const { addTage, diffTage } = M["src/util/date.js"];

const RUNDENLAENGE = 14;
const BEWERBUNGEN = 4;
const STIMMEN = ['bleibt', 'besuch', 'aus'];

/** Nummer der Runde am Datum; vor dem ersten Termin gilt die erste Runde. */
function rundeVon(wg, datum) {
  if (datum >= wg.weiterAb) return wg.huelsen.length + Math.floor(diffTage(wg.weiterAb, datum) / RUNDENLAENGE);
  let r = 0;
  while (r + 1 < wg.huelsen.length && wg.huelsen[r + 1].ab <= datum) r++;
  return r;
}

const istOffen = (wg, r) => r >= wg.huelsen.length;

const beginn = (wg, r) => (istOffen(wg, r) ? addTage(wg.weiterAb, (r - wg.huelsen.length) * RUNDENLAENGE) : wg.huelsen[r].ab);

/** Letzter Tag der Runde. */
const rundeBis = (wg, r) => addTage(r + 1 < wg.huelsen.length ? wg.huelsen[r + 1].ab : istOffen(wg, r) ? beginn(wg, r + 1) : wg.weiterAb, -1);

/** Tage seit dem Einzug der Runde am Datum (0 = Wechseltag); die erste Runde zählt erst ab ihrem Beginn. */
function tageSeitWechsel(wg, datum) {
  const r = rundeVon(wg, datum);
  return datum < beginn(wg, r) ? null : diffTage(beginn(wg, r), datum);
}

/** Meldung „Neuer Gast“: am Wechseltag und bis zum Samstag, an dem eingekauft wird (Freitag und Samstag). */
const NEU_BIS_TAG = 1;
function neuerGast(wg, datum) {
  const r = rundeVon(wg, datum), n = tageSeitWechsel(wg, datum);
  return r > 0 && n !== null && n <= NEU_BIS_TAG;
}

const monatDer = (wg, r) => Number(addTage(beginn(wg, r), 6).slice(5, 7));
const da = (monate, monat) => !monate.length || monate.includes(monat);

/**
 * Bewerbungen einer offenen Runde, "seite" blättert weiter. Wer selten dran war und kurz Saison hat, kommt zuerst;
 * auf der ersten Seite stehen vier verschiedene Bereiche.
 */
function bewerbungen(wg, r, seite = 0) {
  const gezeigt = new Map(wg.bewerber.map((b) => [b.name, 0]));
  let erste = [], rest = [];
  for (let i = wg.huelsen.length; i <= r; i++) {
    const monat = monatDer(wg, i);
    const frei = wg.bewerber.map((b, n) => ({ b, n })).filter((x) => da(x.b.monate, monat))
      .sort((a, c) => gezeigt.get(a.b.name) - gezeigt.get(c.b.name) || (a.b.monate.length || 13) - (c.b.monate.length || 13)
        || ((a.n * 37 + i * 11) % 101) - ((c.n * 37 + i * 11) % 101))
      .map((x) => x.b);
    erste = [];
    for (const b of frei) if (erste.length < BEWERBUNGEN && !erste.some((x) => x.bereich === b.bereich)) erste.push(b);
    erste.forEach((b) => gezeigt.set(b.name, gezeigt.get(b.name) + 1));
    rest = frei.filter((b) => !erste.includes(b));
  }
  if (!seite || !rest.length) return erste;
  return Array.from({ length: BEWERBUNGEN }, (_, i) => rest[((seite - 1) * BEWERBUNGEN + i) % rest.length]);
}

/** Zwei verschiedene Frischebeilagen: zu Süßem Obst, sonst Salat oder Rohkost, passend zum Monat. */
function beilage(wg, r, gast, suess, n) {
  const frei = wg.beilagen[suess ? 'suess' : 'herzhaft'].filter((b) => da(b.monate, monatDer(wg, r)) && !b.text.includes(gast.slice(0, 5)));
  return frei[(r + n * Math.floor(frei.length / 2)) % frei.length].text;
}

/** Wer in der Runde wohnt; in offenen Runden null, solange niemand eingezogen ist. */
function gastDer(wg, r, einzug = {}) {
  if (!istOffen(wg, r)) return wg.huelsen[r];
  const b = wg.bewerber.find((x) => x.name === einzug[r]);
  if (!b) return null;
  return {
    gast: b.name,
    steckbrief: '',
    bereich: b.bereich,
    hinweis: b.hinweis,
    gerichte: b.gerichte.map((g, n) => ({ name: g.name, rezeptId: g.rezeptId, beilage: beilage(wg, r, b.name, g.suess, n) })),
    tausch: '',
    frage: wg.fragen[r % wg.fragen.length],
  };
}

const klein = (s) => String(s).toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').replace(/[^a-z0-9 ,]/g, '').trim();

/** Passendes Lebensmittel zu einem Namen (Id, Name, Name vor dem Komma oder Synonym), sonst undefined. */
function lebensmittelZu(name, lebensmittel = []) {
  const n = klein(name);
  if (!n) return undefined;
  return lebensmittel.find((f) => f.id === n.replace(/ /g, '_') || klein(f.name) === n || klein(f.name).split(',')[0] === n || (f.synonyme || []).some((s) => klein(s) === n));
}

/**
 * Zutaten eines Gasts (für die Anregungen im Beet, "Was ginge noch?"). Hülsen-Runden tragen eine eigene Zutatenliste (Annahme, nicht
 * nachgekocht); bei Bewerbern nur der Gast selbst, die Zutaten der Gerichte sind nicht erfasst.
 * @returns {Array<{id?: string, name: string}>} mit Id, wenn es das Lebensmittel in den Daten gibt, sonst nur mit Namen
 */
function zutatenDer(gast, lebensmittel = []) {
  if (!gast) return [];
  const nach = new Map(lebensmittel.map((f) => [f.id, f]));
  const posten = Array.isArray(gast.zutaten) ? gast.zutaten.map((z) => (z.id ? (nach.has(z.id) ? { id: z.id, name: nach.get(z.id).name } : null) : z.name ? { name: z.name } : null)).filter(Boolean)
    : [(() => { const f = lebensmittelZu(gast.gast, lebensmittel); return f ? { id: f.id, name: f.name } : { name: gast.gast }; })()];
  const gesehen = new Set();
  return posten.filter((p) => { const k = p.id || klein(p.name); if (gesehen.has(k)) return false; gesehen.add(k); return true; });
}

return { RUNDENLAENGE, BEWERBUNGEN, STIMMEN, rundeVon, istOffen, beginn, rundeBis, tageSeitWechsel, NEU_BIS_TAG, neuerGast, bewerbungen, gastDer, lebensmittelZu, zutatenDer };
})();
// src/teile/entdecken-karte.js
M["src/teile/entdecken-karte.js"] = (() => {
// Karte zur Hülsen-WG auf „Heute“.

const { t } = M["src/i18n/de.js"];
const { esc } = M["src/util/html.js"];
const { heute } = M["src/util/date.js"];
const { icon } = M["src/util/icons.js"];
const { rundeVon, gastDer, neuerGast, zutatenDer } = M["src/rules/wg.js"];

/**
 * Karte auf "Heute": nur wer eingezogen ist, kein Gericht. Die zwei Möglichkeiten stehen auf der Seite.
 * Freitag und Samstag nach dem Wechsel steht dabei die Meldung „Neuer Gast“ und, was auf den Zettel für den Samstagseinkauf darf.
 */
function entdeckenKarte(state, inhalte, tag = heute()) {
  const wg = inhalte.wg, r = rundeVon(wg, tag);
  const g = gastDer(wg, r, state.wg.einzug);
  const neu = g && neuerGast(wg, tag);
  const zettel = neu ? zutatenDer(g, inhalte.lebensmittel || []).map((p) => p.name.split(',')[0]).slice(0, 5) : [];
  const meldung = neu ? `<p role="status"><b>${t('wg.meldung')}</b>${zettel.length ? ' ' + t('wg.meldung_zettel', { posten: esc(zettel.join(', ')) }) : ''}</p>` : '';
  return `<div class="card"><span class="tag">${t('wg.entdecken')}</span><h3>${g ? t('wg.eingezogen', { gast: esc(g.gast) }) : t('wg.zimmer_frei')}</h3>${meldung}
    <button class="block ghost btn-icon" data-act="main:nav" data-v="entdecken">${icon('sofa', { groesse: 18 })} ${t('wg.zur_wg')}</button></div>`;
}

return { entdeckenKarte };
})();
// src/teile/einschub.js
M["src/teile/einschub.js"] = (() => {
// Einschübe (Rückschlag, Reise, Feier): angeheftete Karte, Dialog und Klicks.

const { t } = M["src/i18n/de.js"];
const { esc, sheet } = M["src/util/html.js"];
const { heute } = M["src/util/date.js"];
const { karte, knopf } = M["src/util/ui.js"];

// Einschübe (docs/13): Einstieg unter „Jetzt“ (now.js); angeheftet stehen sie oben auf „Heute“.
const einschubVon = (inhalte, id) => inhalte.einschuebe?.find((e) => e.id === id) ?? inhalte.weihnachten?.einschuebe?.find((e) => e.id === id);

function einschubKarte(state, inhalte) {
  const e = einschubVon(inhalte, state.einschub?.id);
  if (!e) return '';
  return karte({ art: 'einschub', marke: t('einschub.titel', { name: esc(e.name) }), inhalt: `<p class="mv6">${t('einschub.wartet')}</p>
    <div class="row wrap">${knopf('home:einschubOeffnen', t('einschub.oeffnen'), { art: 'ghost', daten: { id: e.id } })}${knopf('home:einschubBeenden', t('einschub.beenden'), { art: 'link' })}</div>` });
}

function einschubDialog(state, e) {
  const teile = e.teile.map((x) => `<div class="einschub-teil"><span class="tag">${esc(x.wann)}</span><div>${esc(x.text)}</div></div>`).join('');
  const knopf = state.einschub?.id === e.id
    ? `<button class="block ghost" data-act="home:einschubBeenden">${t('einschub.beenden')}</button>`
    : `<button class="block" data-act="home:einschubAnheften" data-id="${esc(e.id)}">${t('einschub.anheften')}</button>`;
  return sheet(esc(e.name), `<p class="mute">${esc(e.unter)} ${t('einschub.nimm')}</p>${teile}${knopf}`, 'home:einschubSchliessen');
}

const einschubAktionen = {
  einschubOeffnen: ({ setUi }, el) => setUi({ modal: { von: 'home', typ: 'einschub', id: el.dataset.id } }),
  einschubSchliessen: ({ setUi }) => setUi({ modal: null }),
  einschubAnheften: ({ store, setUi }, el) => {
    setUi({ modal: null });
    store.update((s) => { s.einschub = { id: el.dataset.id, seit: heute() }; });
    window.scrollTo(0, 0);
  },
  einschubBeenden: ({ store, setUi }) => {
    setUi({ modal: null });
    store.update((s) => { s.einschub = null; });
  },
};

return { einschubVon, einschubKarte, einschubDialog, einschubAktionen };
})();
// src/teile/tagesaufgabe.js
M["src/teile/tagesaufgabe.js"] = (() => {
// Tagesaufgabe auf „Heute“.

const { reihenfolge, aufgabeHeute, aufgabeAm, beginneTag, erledige, macheRueckgaengig } = M["src/rules/programm.js"];
const { lernAufgaben, bausteinVon, bereichName } = M["src/rules/lernpfad.js"];
const { t } = M["src/i18n/de.js"];
const { esc } = M["src/util/html.js"];
const { gewaehlt } = M["src/util/tageswechsel.js"];
const { heute } = M["src/util/date.js"];
const { icon } = M["src/util/icons.js"];
const { karte, satz, wirkung } = M["src/util/ui.js"];

// Ankommen (Tage 1 bis 28), danach die Bausteine des Lernpfads
const folgeVon = (state, inhalte) => [
  ...reihenfolge(inhalte.aufgaben, { seed: state.settings.seed, modus: state.settings.reihenfolge }),
  ...lernAufgaben(state.lernpfad, inhalte),
];

// Ein begonnener Baustein bleibt, wie er ist, auch wenn sich Quiz oder Rückmeldung ändern
const haltBausteinFest = (s, aufgabe) => {
  const b = aufgabe?.baustein;
  if (b) s.lernpfad.bloecke[bausteinVon(aufgabe.tag)] ??= { bereich: b.bereich, stufe: b.stufe };
};

/** Vor dem Zeichnen von „Heute“: einmal je Tag die Aufgabe des Tages festhalten. */
function tagBeginnen(store, inhalte, t0 = heute()) {
  const state = store.get(), alt = state.fortschritt.programm;
  if (alt.gezeigt?.datum >= t0) return;
  const folge = folgeVon(state, inhalte);
  const programm = beginneTag(alt, folge, t0, !!state.einschub);
  store.update((s) => {
    s.fortschritt.programm = programm;
    if (alt.gezeigt?.id in programm.verfallen) haltBausteinFest(s, folge.find((x) => x.id === alt.gezeigt.id));
  }, { silent: true });
}

const gemacht = (text) => `<b class="gemacht">${icon('haken', { groesse: 18, klasse: 'nackt' })} ${text}</b>`;

// Tagesaufgabe wie die Karten bei „Stattfinden“: ansehen, „Das probier ich“, dann „Da war ich“
function aufgabeKarte(state, inhalte, ui, a, t0, wartet) {
  if (!a.aufgabe) return karte({ art: 'mute', inhalt: t('home.programm_ende') });
  const x = a.aufgabe, b = x.baustein;
  const offen = !a.erledigt && ui.aufgabeOffen === x.id;
  const notizDa = !!state.notizen[t0];
  const notiz = x.frage && (offen || (a.erledigt && ui.notizOffen))
    ? `<label for="notiz">${esc(x.frage)}</label><textarea id="notiz" data-input="home:notiz" placeholder="${t('home.notiz_platzhalter')}">${esc(state.notizen[t0] || '')}</textarea>` : '';
  const bewegt = !!state.aufgabenSpur.bewegt[x.id];
  const fuss = a.erledigt
    ? `<div class="mt8 row sp">${gemacht(t(bewegt ? 'home.gemacht_bewegt' : 'home.gemacht'))}${x.frage ? `<button class="link" data-act="home:notizFalte" aria-expanded="${!!ui.notizOffen}">${t(ui.notizOffen ? 'home.notiz_zu' : notizDa ? 'home.notiz_aendern' : 'home.notiz_neu')}</button>` : ''}</div>
      ${wirkung(bewegt, 'home:bewegt', { daten: { id: x.id }, hinweis: false })}`
    : offen
      ? `<button class="mt12 block" data-act="home:aufgabe">${t('statt.da_war_ich')}</button><button class="link block" data-act="home:aufgabeZu">${t('home.spaeter')}</button>`
      : `<button class="ghost" data-act="home:aufgabeOffen" data-id="${esc(x.id)}">${t('statt.probieren')}</button>`;
  return karte({ art: wartet ? 'aufgabe wartet' : 'aufgabe', marke: t('home.tag_nr', { n: x.position }), titel: t('typ.' + x.typ), inhalt: `
    ${b ? `<div class="mute">${esc(bereichName(inhalte, b.bereich))} · ${esc(inhalte.einstieg.stufen[b.stufe - 1].name)}</div>` : ''}
    ${satz(esc(x.text))}${a.erledigt ? fuss + notiz : notiz + fuss}` });
}

const aufgabenAktionen = {
  aufgabeOffen: ({ store, setUi, ui }, el) => {
    store.update((s) => { s.aufgabenSpur.vorgenommen[el.dataset.id] ??= gewaehlt(ui); }, { silent: true });
    setUi({ aufgabeOffen: el.dataset.id });
  },
  bewegt: ({ store, ui }, el) => store.update((s) => { s.aufgabenSpur.bewegt[el.dataset.id] = gewaehlt(ui); }),
  notizFalte: ({ ui, setUi }) => setUi({ notizOffen: !ui.notizOffen }),
  aufgabeZu: ({ setUi }) => setUi({ aufgabeOffen: null }),
  aufgabe: ({ store, state, inhalte, ui }) => {
    if (ui) Object.assign(ui, { aufgabeOffen: null, notizOffen: false });
    const t0 = gewaehlt(ui);
    const a = (t0 < heute() ? aufgabeAm : aufgabeHeute)(state.fortschritt.programm, folgeVon(state, inhalte), t0);
    if (!a.aufgabe) return;
    store.update((s) => {
      if (a.erledigt) delete s.aufgabenSpur.bewegt[a.aufgabe.id];
      s.fortschritt.programm = a.erledigt ? macheRueckgaengig(s.fortschritt.programm, a.aufgabe.id) : erledige(s.fortschritt.programm, a.aufgabe.id, t0);
      if (!a.erledigt) haltBausteinFest(s, a.aufgabe);
    });
  },
};

const aufgabenEingaben = {
  notiz: ({ store, ui }, el) => store.update((s) => { s.notizen[gewaehlt(ui)] = el.value; }, { silent: true }),
};

return { folgeVon, tagBeginnen, gemacht, aufgabeKarte, aufgabenAktionen, aufgabenEingaben };
})();
// src/rules/darm.js
M["src/rules/darm.js"] = (() => {
// Darm-Kennzeichen für Lebensmittel, nach Id (Tabellen wie in saison.js, damit ein neuer Lauf von tools/build-foods.mjs sie nicht überschreibt).
// Annahmen des Teams, am 2026-12-13 grob gegen Quellen gehalten (docs/15, Abschnitt Beet), und kein Heilversprechen.
//  - fermentiert: gärt oder wird mit Kulturen hergestellt. Ob lebende Kulturen enthalten sind, hängt vom Produkt ab
//    (pasteurisiert oder erhitzt: meist keine mehr); das sagt dieses Kennzeichen nicht.
//  - praebiotisch: typische Quellen von Inulin und Fructanen (Zwiebelgewächse, Spargel, Artischocke, Chicorée),
//    Galacto-Oligosacchariden (Hülsenfrüchte) und Beta-Glucanen (Hafer, Gerste). Reicht nicht als Ernährungsempfehlung.

const FERMENTIERT = new Set(['joghurt_natur', 'joghurt_fettarm', 'joghurt_griechisch', 'buttermilch', 'sauerkraut', 'miso', 'tempeh', 'natto']);

const PRAEBIOTISCH = new Set([
  'zwiebel', 'knoblauch', 'lauch', 'fruehlingszwiebel', 'spargel', 'artischocke', 'chicoree', 'haferflocken', 'graupen',
  'linsen', 'rote_linsen', 'kichererbsen', 'kidneybohnen', 'weisse_bohnen', 'schwarze_bohnen', 'pintobohnen', 'limabohnen', 'erbsen_getrocknet', 'sojabohnen', 'lupinen',
]);

const istFermentiert = (id) => FERMENTIERT.has(id);
const istPraebiotisch = (id) => PRAEBIOTISCH.has(id);

return { FERMENTIERT, PRAEBIOTISCH, istFermentiert, istPraebiotisch };
})();
// src/rules/saison.js
M["src/rules/saison.js"] = (() => {
// Saisonkalender für Deutschland (Wunsch der Nutzerin, 2026-12-06).
// Eingetragen sind frische Lebensmittel mit klarer Saison, Monate 1 bis 12. Gemeint ist: aus Freiland oder Gewächshaus
// in Deutschland ODER aus dem Lager (Äpfel, Kohl, Wurzelgemüse) bzw. bei Südfrüchten die Haupterntezeit der Handelsware.
// Alles, was nicht in der Tabelle steht, gilt als ganzjährig verfügbar (Lagerware, Importware wie Banane oder Avocado,
// Tiefkühl, Dose, Trockenware, Milch, Fleisch, Fisch). Gegen den Saisonkalender des BZfE abgelesen am 2026-12-13
// (docs/16); was dort nicht steht, bleibt Annahme. Hier änderbar.

const m = (...teile) => teile.flatMap((t) => (Array.isArray(t) ? Array.from({ length: t[1] - t[0] + 1 }, (_, i) => t[0] + i) : [t]));
const WINTER_KOHL = m([9, 12], [1, 3]);

const SAISON = {
  // Obst
  erdbeeren: m([5, 8]), himbeeren: m([6, 9]), heidelbeeren: m([7, 9]), brombeeren: m([7, 9]), johannisbeeren: m([6, 8]), stachelbeeren: m([6, 7]),
  kirschen: m([6, 8]), aprikose: m([7, 8]), pfirsich: m([7, 9]), nektarine: m([7, 9]), pflaume: m([7, 10]), weintrauben: m([9, 10]), feige: m([9, 10]),
  apfel: m(8, 9, 10, 11, 12, 1, 2, 3, 4), birne: m([8, 12], 1), wassermelone: m([6, 9]), honigmelone: m([6, 9]), cantaloupe: m([6, 9]),
  mandarine: m([11, 12], 1, 2), clementine: m([11, 12], 1, 2), orange: m([12, 12], [1, 4]), grapefruit: m([10, 12], [1, 4]), kiwi: m([11, 12], [1, 5]),
  kaki: m([10, 12], 1), granatapfel: m([10, 12], 1),
  // Gemüse und Pilze
  spargel: m([4, 6]), spargel_gekocht: m([4, 6]), radieschen: m([4, 10]), kohlrabi: m([4, 10]), rucola: m([4, 10]), fruehlingszwiebel: m([4, 9]),
  kopfsalat: m([5, 10]), eisbergsalat: m([5, 10]), mangold: m([5, 10]), gurke: m([5, 9]), spinat: m([3, 11]), spinat_gekocht: m([3, 11]),
  blumenkohl: m([5, 11]), blumenkohl_gekocht: m([5, 11]), brokkoli: m([6, 11]), brokkoli_gekocht: m([6, 11]), zucchini: m([6, 10]), zucchini_gekocht: m([6, 10]),
  fenchel: m([6, 10]), pak_choi: m([6, 10]), tomate: m([6, 10]), pfifferlinge: m([6, 10]), paprika_rot: m([7, 10]), paprika_gruen: m([7, 10]), paprika_gelb: m([7, 10]),
  aubergine: m([7, 10]), gruene_bohnen: m([7, 10]), radicchio: m([6, 11]), endivie: m([8, 11]), mais: m([7, 10]), maiskolben: m([7, 10]),
  kuerbis: m([9, 12]), kuerbis_gekocht: m([9, 12]), weisskohl: WINTER_KOHL, rotkohl: WINTER_KOHL, wirsing: WINTER_KOHL, chinakohl: m([5, 12], 1, 2),
  pastinake: m([9, 12], [1, 3]), rosenkohl: m([10, 12], [1, 3]), rosenkohl_gekocht: m([10, 12], [1, 3]), steckrueben: m([10, 12], [1, 3]), chicoree: m([10, 12], [1, 4]),
  gruenkohl: m([11, 12], 1, 2), gruenkohl_gekocht: m([11, 12], 1, 2),
};

const MONATE = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];

/** true, wenn das Lebensmittel im Monat (1 bis 12) Saison hat oder ganzjährig verfügbar ist. Ohne Monat immer true. */
function inSaison(id, monat) {
  const s = SAISON[id];
  return !s || !monat || s.includes(monat);
}

/** true, wenn das Lebensmittel eine Saison hat und sie jetzt ist (für die Markierung in der Liste). */
const hatSaisonJetzt = (id, monat) => !!SAISON[id] && !!monat && SAISON[id].includes(monat);

/** Monat 1 bis 12 aus einem Datum JJJJ-MM-TT. */
const monatVon = (datum) => Number(String(datum).slice(5, 7)) || undefined;

return { SAISON, MONATE, inSaison, hatSaisonJetzt, monatVon };
})();
// src/rules/naehrstoffe.js
M["src/rules/naehrstoffe.js"] = (() => {
// Nährstoffe pro Tag: Summe aus den Tagebucheinträgen, Lücken und Abdeckung gegen die Tagesziele (config.js).
// Nur Einträge mit bekanntem Lebensmittel (foodId) und Nährstoffangaben zählen; Schätzungen und eigene Einträge nicht.

const { CONFIG } = M["src/config.js"];

const NAEHR_IDS = Object.keys(CONFIG.naehrstoffziele);

/** Menge eines Nährstoffs in einer Menge (g oder ml) des Lebensmittels. */
const naehrMenge = (food, nid, gramm) => ((food?.naehrstoffe?.[nid] ?? 0) * gramm) / 100;

function nullen() {
  return Object.fromEntries(NAEHR_IDS.map((n) => [n, 0]));
}

/** @param {Array<{foodId?:string, gramm:number}>} eintraege  @param {Map<string, object>} foodsById */
function tagesSumme(eintraege, foodsById) {
  const summe = nullen();
  for (const e of eintraege || []) {
    const f = e.foodId ? foodsById.get(e.foodId) : null;
    if (!f?.naehrstoffe) continue;
    for (const n of NAEHR_IDS) summe[n] += naehrMenge(f, n, e.gramm);
  }
  return summe;
}

/** Anteil des Tagesziels, der noch fehlt (0 bis 1). */
function luecken(summe, ziele = CONFIG.naehrstoffziele) {
  return Object.fromEntries(NAEHR_IDS.map((n) => [n, Math.max(0, 1 - (summe[n] ?? 0) / ziele[n].ziel)]));
}

/** Abdeckung des Tagesziels (1 = 100 %, kann darüber liegen). */
function abdeckung(summe, ziele = CONFIG.naehrstoffziele) {
  return Object.fromEntries(NAEHR_IDS.map((n) => [n, (summe[n] ?? 0) / ziele[n].ziel]));
}

const foodsNachId = (liste) => new Map(liste.map((f) => [f.id, f]));

return { NAEHR_IDS, naehrMenge, nullen, tagesSumme, luecken, abdeckung, foodsNachId };
})();
// src/rules/planer-masse.js
M["src/rules/planer-masse.js"] = (() => {
// Portion und Kalorien eines Lebensmittels im Planer.

const portion = (f) => f.portionen[0];

const kcalP = (f) => (f.kcal100 * portion(f).menge) / 100;

return { portion, kcalP };
})();
// src/rules/einkauf.js
M["src/rules/einkauf.js"] = (() => {
// Handelsübliche Mengen für die Einkaufsliste: aus Gramm (Summe der Portionen) wird, was man im Laden kauft.
// Drei Arten: Stückware ("6 Stück"), Packung/Dose/Becher ("2 × 500 g") und lose Ware in 250-g-Schritten ("750 g").
// Packungsgrößen und Gewichte sind Annahmen (übliche Größen im deutschen Supermarkt), keine Messwerte.
// Viele Beilagen stehen in der Liste als gekochte Portion; "trocken" rechnet auf das Gewicht der trockenen Ware um.

const S = (g, name = 'Stück') => ({ typ: 'stueck', g, name });
const P = (g, name = 'Packung', trocken = 1) => ({ typ: 'packung', g, name, trocken });
const L = (schritt = 250) => ({ typ: 'lose', schritt });

// Standard je Kategorie, wenn für ein Lebensmittel nichts Eigenes steht
const STANDARD = {
  obst: L(250), gemuese: L(250), getreide: P(500), huelsen: P(250), fleisch: P(250), fisch: P(250),
  ei: S(1, 'Ei'), milch: P(250), nuesse: P(200), getraenke: P(1000, 'Flasche'), fette: P(250), suesses: P(100), fertig: P(500),
};

const TABELLE = {
  // Obst: Stückware, Beeren in Schalen
  apfel: S(180), birne: S(170), banane: S(120), orange: S(150), mandarine: S(80), clementine: S(75), pfirsich: S(150), nektarine: S(140),
  pflaume: S(65), kiwi: S(75), kaki: S(170), granatapfel: S(280), grapefruit: S(230), aprikose: S(35), feige: S(50), mango: S(320), avocado: S(200),
  erdbeeren: P(250, 'Schale'), himbeeren: P(125, 'Schale'), heidelbeeren: P(125, 'Schale'), brombeeren: P(125, 'Schale'), johannisbeeren: P(250, 'Schale'),
  stachelbeeren: P(250, 'Schale'), kirschen: L(250), weintrauben: L(250), wassermelone: L(500), honigmelone: S(900), cantaloupe: S(700),
  ananas: S(900), papaya: S(500), apfelmus: P(360, 'Glas'), rosinen: P(250), trockenaprikosen: P(200), trockenpflaumen: P(250), trockenfeigen: P(250), datteln: P(200), cranberries: P(125),
  // Gemüse
  karotte: L(500), kartoffel_gekocht: L(1000), pellkartoffel: L(1000), suesskartoffel: L(500), zwiebel: L(500),
  gurke: S(400), tomate: L(500), paprika_rot: S(180), paprika_gruen: S(180), paprika_gelb: S(180), aubergine: S(300), zucchini: S(250), zucchini_gekocht: S(250),
  brokkoli: S(450), brokkoli_gekocht: S(450), blumenkohl: S(900), blumenkohl_gekocht: S(900), kohlrabi: S(250), fenchel: S(250), lauch: S(200), sellerie: S(500), chicoree: S(100),
  weisskohl: S(1200), rotkohl: S(1200), wirsing: S(900), chinakohl: S(900), pak_choi: S(250), gruenkohl: P(500), gruenkohl_gekocht: P(500), rosenkohl: L(500), rosenkohl_gekocht: L(500),
  spinat: P(250, 'Beutel'), spinat_gekocht: P(450, 'Packung (Tiefkühl)'), rucola: P(100, 'Beutel'), kopfsalat: S(300, 'Kopf'), eisbergsalat: S(500, 'Kopf'),
  endivie: S(300, 'Kopf'), radicchio: S(200, 'Kopf'), mangold: P(500, 'Bund'), radieschen: S(100, 'Bund'), rote_bete: L(500), rote_bete_gekocht: P(500, 'Packung'),
  kuerbis: L(1000), kuerbis_gekocht: L(1000), spargel: L(500), spargel_gekocht: L(500), pastinake: L(500), steckrueben: L(1000), rettich: S(300),
  champignons: P(250, 'Schale'), pfifferlinge: L(250), shiitake: P(150, 'Schale'), austernpilze: P(150, 'Schale'), portobello: P(250, 'Schale'),
  mais: P(285, 'Dose'), maiskolben: S(300, 'Kolben'), erbsen: P(450, 'Packung (Tiefkühl)'), gruene_bohnen: L(500), sauerkraut: P(500, 'Beutel'),
  tomaten_dose: P(400, 'Dose'), fruehlingszwiebel: S(100, 'Bund'), artischocke: S(300), okra: P(300),
  // Getreide: gekochte Beilagen auf trockene Ware umgerechnet, Brot als Laib/Packung
  reis_weiss: P(500, 'Packung', 0.4), reis_vollkorn: P(500, 'Packung', 0.4), wildreis: P(250, 'Packung', 0.4), nudeln: P(500, 'Packung', 0.45), nudeln_vollkorn: P(500, 'Packung', 0.45),
  reisnudeln: P(250, 'Packung', 0.4), couscous: P(500, 'Packung', 0.4), bulgur: P(500, 'Packung', 0.4), quinoa: P(500, 'Packung', 0.4), hirse: P(500, 'Packung', 0.4),
  dinkel: P(500, 'Packung', 0.4), graupen: P(500, 'Packung', 0.4), buchweizen: P(500, 'Packung', 0.4), amaranth: P(500, 'Packung', 0.4),
  haferflocken: P(500), muesli: P(500), cornflakes: P(500), vollkornbrot: P(500, 'Laib'), roggenbrot: P(750, 'Laib'), pumpernickel: P(500, 'Packung'), weissbrot: P(500, 'Laib'),
  knaeckebrot: P(250), reiswaffel: P(100), fladenbrot: P(300), tortilla: P(320), bagel: S(90), broetchen: S(60, 'Brötchen'), baguette: S(250), brezel: S(100), croissant: S(60),
  // Hülsenfrüchte: Dose (Abtropfgewicht ca. 240 g) oder trocken
  kichererbsen: P(240, 'Dose'), kidneybohnen: P(240, 'Dose'), weisse_bohnen: P(240, 'Dose'), schwarze_bohnen: P(240, 'Dose'), pintobohnen: P(240, 'Dose'), limabohnen: P(240, 'Dose'),
  linsen: P(500, 'Packung', 0.4), rote_linsen: P(500, 'Packung', 1), erbsen_getrocknet: P(500, 'Packung', 0.4), sojabohnen: P(240, 'Dose'), lupinen: P(200, 'Glas'),
  tofu: P(200), tempeh: P(200), edamame: P(400, 'Packung (Tiefkühl)'), hummus: P(200, 'Becher'), falafel: P(200),
  // Eier
  ei_gekocht: S(55, 'Ei'), ruehrei: S(55, 'Ei'), spiegelei: S(55, 'Ei'), eigelb: S(17, 'Ei'), eiklar: S(33, 'Ei'),
  // Milch
  milch_voll: P(1000, 'Packung'), milch_fettarm: P(1000), milch_mager: P(1000), sojadrink: P(1000), buttermilch: P(500, 'Becher'), ziegenmilch: P(1000), mandelmilch: P(1000), kokosmilch: P(400, 'Dose'),
  joghurt_natur: P(500, 'Becher'), joghurt_fettarm: P(500, 'Becher'), joghurt_griechisch: P(500, 'Becher'), quark_mager: P(500, 'Becher'), huettenkaese: P(200, 'Becher'), ricotta: P(250, 'Becher'),
  mozzarella: P(125, 'Kugel'), feta: P(200), parmesan: P(100), camembert: P(125), brie: P(125), ziegenkaese: P(150), gorgonzola: P(150), gouda: P(200), emmentaler: P(200), edamer: P(200), cheddar: P(200), schmelzkaese: P(200),
  frischkaese: P(200, 'Becher'), butter: P(250), sahne: P(200, 'Becher'), schmand: P(200, 'Becher'),
  // Fleisch und Fisch: frisch von der Theke oder aus SB-Packungen, auf 100 g genau (Annahme); Aufschnitt und Konserven in Packungen
  haehnchenbrust: L(100), pute: L(100), rinderhack: L(100), schweinehack: L(100), schweinefilet: L(100), rinderbraten: L(100), rindersteak: L(100), rinderfilet: L(100), schweinekotelett: L(100), lamm: L(100), kalb: L(100),
  schinken: P(100), salami: P(100), putenaufschnitt: P(100), mortadella: P(100), lyoner: P(100), corned_beef: P(200, 'Dose'), bratwurst: P(300), wiener: P(250), haehnchenfluegel: P(1000), speck: P(100), leberwurst: P(200),
  lachs: L(100), thunfisch: P(150, 'Dose'), sardinen: P(120, 'Dose'), forelle: S(300), kabeljau: L(100), seelachs: L(100), scholle: L(100), zander: L(100), heilbutt: L(100), barsch: L(100), makrele: S(300),
  thunfisch_frisch: L(100), hering: P(200, 'Glas'), hering_frisch: S(150), garnelen: L(250), fischstaebchen: P(450), miesmuscheln: L(250), tintenfisch: L(100), raeucherlachs: P(100), karpfen: L(100),
  // Nüsse und Samen
  mandeln: P(200), walnuesse: P(200), haselnuesse: P(200), cashew: P(200), erdnuesse: P(200), pistazien: P(150), macadamia: P(150), pekan: P(150), paranuesse: P(200), nuesse_gemischt: P(200),
  sonnenblumenkerne: P(250), leinsamen: P(250), chiasamen: P(250), kuerbiskerne: P(200), sesam: P(200), hanfsamen: P(200), pinienkerne: P(100), maronen: P(200),
  erdnussbutter: P(350, 'Glas'), mandelmus: P(250, 'Glas'), tahini: P(250, 'Glas'), kokosraspel: P(200),
};

/** Menge in Gramm auf Wunsch lesbar: 750 g, 1,5 kg. */
function grammText(g) {
  if (g >= 1000) return `${String(Math.round(g / 10) / 100).replace('.', ',')} kg`;
  return `${Math.round(g)} g`;
}

const mehrzahl = { Packung: 'Packungen', Dose: 'Dosen', Becher: 'Becher', Glas: 'Gläser', Schale: 'Schalen', Beutel: 'Beutel', Laib: 'Laibe', Flasche: 'Flaschen',
  Kugel: 'Kugeln', Bund: 'Bund', Kopf: 'Köpfe', Kolben: 'Kolben', Stück: 'Stück', Ei: 'Eier', Brötchen: 'Brötchen', 'Packung (Tiefkühl)': 'Packungen (Tiefkühl)' };

/**
 * @param {{id:string, kategorie:string, art?:string}} f
 * @param {number} gramm Summe der geplanten Portionen in g (bei gekochten Beilagen: gekochtes Gewicht)
 * @returns {{text:string, anzahl:number, gekauftGramm:number}}  text z. B. "2 × Packung à 500 g" oder "6 Stück"
 */
function handelsmenge(f, gramm) {
  const r = TABELLE[f.id] ?? STANDARD[f.kategorie] ?? L(250);
  if (r.typ === 'stueck') {
    const n = Math.max(1, Math.ceil(gramm / r.g - 0.25)); // höchstens ein Viertel Stück weniger als geplant
    const gekauft = n * r.g;
    const einheit = n === 1 ? r.name : mehrzahl[r.name] ?? r.name;
    return { text: `${n} ${einheit}`, anzahl: n, gekauftGramm: gekauft };
  }
  if (r.typ === 'lose') {
    const g = Math.max(r.schritt, Math.ceil(gramm / r.schritt) * r.schritt);
    return { text: grammText(g), anzahl: 1, gekauftGramm: g };
  }
  const bedarf = gramm * r.trocken;
  const n = Math.max(1, Math.ceil(bedarf / r.g - 0.15)); // bis 15 % einer Packung Überschuss ist ok, sonst eine mehr
  const ml = f.art === 'getraenk' || /milch|drink/.test(f.id);
  const groesse = ml && r.g >= 1000 ? `${r.g / 1000} l` : r.g >= 1000 ? grammText(r.g) : `${r.g} ${ml ? 'ml' : 'g'}`;
  const einheit = n === 1 ? r.name : mehrzahl[r.name] ?? r.name;
  return { text: `${n} × ${r.name} à ${groesse}`.replace(`${n} × ${r.name}`, `${n} ${einheit}`), anzahl: n, gekauftGramm: n * r.g / r.trocken };
}

const FRISCHES_BROT = new Set(['vollkornbrot', 'roggenbrot', 'weissbrot', 'broetchen', 'baguette', 'croissant', 'fladenbrot', 'bagel', 'tortilla', 'brezel']);

/** Hält die Ware lange (Trockenware, Nüsse, Brot-Alternativen ohne Frische), sodass ein Rest in der Packung aufgehoben werden kann? */
function haltbar(f) {
  if (f.kategorie === 'nuesse') return true;
  if (f.kategorie === 'getreide') return !FRISCHES_BROT.has(f.id);
  const r = TABELLE[f.id];
  return !!r && r.typ === 'packung' && r.trocken < 1;
}

/** Anteil der gekauften Menge, der nicht zur Planung passt (zu viel oder zu wenig), 0 bis 1. */
function restAnteil(f, gramm) {
  if (!(gramm > 0)) return 0;
  const h = handelsmenge(f, gramm);
  return Math.abs(h.gekauftGramm - gramm) / h.gekauftGramm;
}

return { grammText, handelsmenge, haltbar, restAnteil };
})();
// src/rules/planer-packungen.js
M["src/rules/planer-packungen.js"] = (() => {
// Packungsgerecht planen: Von einer handelsüblichen Packung soll nichts weggeworfen werden müssen. Eine lokale Suche
// verschiebt nach dem Greedy einzelne Portionen, bis die Wochenmengen möglichst gut zu ganzen Packungen passen
// (rules/einkauf.js). Tageskalorien und Nährstoffabdeckung bleiben dabei nahe am Stand davor.

const { CONFIG } = M["src/config.js"];
const { NAEHR_IDS, naehrMenge } = M["src/rules/naehrstoffe.js"];
const { mulberry32 } = M["src/rules/zufall.js"];
const { haltbar, restAnteil } = M["src/rules/einkauf.js"];
const { portion, kcalP } = M["src/rules/planer-masse.js"];

// ---------------------------------------------------------------------------------------------------------
// Packungsgerecht planen (Wunsch der Nutzerin, 2026-12-06): Von einer handelsüblichen Packung soll nichts
// weggeworfen werden müssen. Nach dem Greedy verschiebt eine lokale Suche einzelne Portionen (eine mehr oder weniger
// an einem Tag), bis die Wochenmengen möglichst genau zu ganzen Packungen, Stücken oder Schritten passen (rules/einkauf.js).
// Frische Ware zählt voll, Haltbares (Reis, Nüsse, Trockenware) nur zu einem Fünftel, weil man den Rest aufheben kann.
// Nebenbedingungen: Tageskalorien bleiben nahe am Ziel, Nährstoffabdeckung sinkt nicht unter den Stand vor der Suche,
// Obergrenzen je Lebensmittel und Kategorie gelten weiter. Mehrere Versuche mit anderem Zufallswert, der beste gewinnt.
// ---------------------------------------------------------------------------------------------------------

const GEWICHT_HALTBAR = 0.2, KCAL_SPIELRAUM = 100, VERSUCHE = 4, RUNDEN = 3;

function packungsgerecht({ rohTage, kandidaten }, { kcalMax, kcalZiel, seed }) {
  const c = CONFIG.planer, af = c.auffuellen, ziele = CONFIG.naehrstoffziele;
  const nach = new Map(kandidaten.map((f) => [f.id, f]));
  const zaehler = rohTage.map((d) => new Map(d.heute)); // Tag -> id -> Portionen
  const kcalPro = new Map(), naehrPro = new Map(), gewicht = new Map(), restCache = new Map();
  for (const f of kandidaten) {
    kcalPro.set(f.id, kcalP(f));
    naehrPro.set(f.id, NAEHR_IDS.map((n) => naehrMenge(f, n, portion(f).menge) / ziele[n].ziel));
    gewicht.set(f.id, haltbar(f) ? GEWICHT_HALTBAR : 1);
  }
  const rest = (id, portionen) => {
    if (portionen <= 0) return 0;
    const k = id + '|' + portionen;
    if (!restCache.has(k)) restCache.set(k, gewicht.get(id) * restAnteil(nach.get(id), portionen * portion(nach.get(id)).menge));
    return restCache.get(k);
  };
  const tageStand = zaehler.map((m) => {
    let kcal = 0; const nut = NAEHR_IDS.map(() => 0);
    for (const [id, n] of m) { kcal += n * kcalPro.get(id); naehrPro.get(id).forEach((v, i) => { nut[i] += n * v; }); }
    return { kcal, nut };
  });
  const bezug = tageStand.map((d) => (kcalZiel > 0 ? kcalZiel : d.kcal)); // Tageskalorien sollen hier bleiben
  const boden = tageStand.map((d) => d.nut.map((v) => Math.min(c.abdeckungZiel, v)));
  const strafeTag = (t, kcal, nut) => {
    let p = (Math.max(0, Math.abs(kcal - bezug[t]) - (kcalZiel > 0 ? KCAL_SPIELRAUM : 40)) / 100) * 1.5 + (Math.abs(kcal - bezug[t]) / 100) * 0.15; // außerhalb des Spielraums teuer, innerhalb leicht
    nut.forEach((v, i) => { p += Math.max(0, boden[t][i] - v) * 20; });
    return p;
  };
  const brotStart = zaehler.map((m) => [...m].reduce((a, [i2, n2]) => a + (c.brot.ids.includes(i2) ? n2 : 0), 0));
  const woche = new Map();
  for (const m of zaehler) for (const [id, n] of m) woche.set(id, (woche.get(id) || 0) + n);
  const r = mulberry32(seed ^ 0x9e3779b9);

  for (let runde = 0; runde < 300; runde++) {
    let beste = null;
    const ids = [...woche.keys()].filter((id) => woche.get(id) > 0 && rest(id, woche.get(id)) > 0.02); // nur Posten mit Rest anfassen
    for (const id of ids) {
      const f = nach.get(id), W = woche.get(id), k = kcalPro.get(id), np = naehrPro.get(id);
      for (const richtung of [1, -1]) {
        const dWaste = rest(id, W + richtung) - rest(id, W);
        for (let t = 0; t < zaehler.length; t++) {
          const n = zaehler[t].get(id) || 0;
          if (richtung === 1) {
            if (n >= af.maxPortionenProLebensmittelUndTag) continue;
            let kat = 0; for (const [i2, n2] of zaehler[t]) if (nach.get(i2).kategorie === f.kategorie) kat += n2;
            if (kat >= (af.maxProKategorieUndTag[f.kategorie] ?? 4)) continue;
            const grenze = c.seltene[id]; if (grenze !== undefined && W >= grenze) continue;
            if (tageStand[t].kcal + k > kcalMax) continue;
          } else {
            if (n <= 0) continue;
            if (c.brot.ids.includes(id) && [...zaehler[t]].reduce((a, [i2, n2]) => a + (c.brot.ids.includes(i2) ? n2 : 0), 0) <= Math.min(c.brot.mindestensProTag, brotStart[t])) continue; // Abendbrot bleibt
          }
          const kcal = tageStand[t].kcal + richtung * k, nut = tageStand[t].nut.map((v, i) => v + richtung * np[i]);
          const delta = dWaste + strafeTag(t, kcal, nut) - strafeTag(t, tageStand[t].kcal, tageStand[t].nut) + r() * 1e-6; // Zufall nur bei Gleichstand
          if (delta < -1e-4 && (!beste || delta < beste.delta)) beste = { delta, id, t, richtung, kcal, nut };
        }
      }
    }
    if (!beste) break;
    const { id, t, richtung } = beste;
    zaehler[t].set(id, (zaehler[t].get(id) || 0) + richtung);
    if (zaehler[t].get(id) === 0) zaehler[t].delete(id);
    woche.set(id, woche.get(id) + richtung);
    tageStand[t] = { kcal: beste.kcal, nut: beste.nut };
  }
  let reste = 0;
  for (const [id, n] of woche) reste += rest(id, n);
  const strafe = tageStand.reduce((s, d, t) => s + strafeTag(t, d.kcal, d.nut), 0);
  const schlecht = [...woche].filter(([id, n]) => n > 0 && gewicht.get(id) === 1 && rest(id, n) > 0.35 && !c.brot.ids.includes(id)).map(([id]) => id); // frische Ware mit viel Rest
  return { zaehler, reste, strafe, wert: reste + strafe, schlecht };
}

return { GEWICHT_HALTBAR, KCAL_SPIELRAUM, VERSUCHE, RUNDEN, packungsgerecht };
})();
// src/rules/planer.js
M["src/rules/planer.js"] = (() => {
// Wocheneinkauf-Planer: möglichst viele Nährstoffe mit möglichst wenig Kalorien (Wunsch der Nutzerin, 2026-12-06).
// Verfahren: pro Tag wird immer das Lebensmittel mit dem größten Nutzen pro Kalorie ergänzt (Greedy), bis die
// Nährstoffziele zu abdeckungZiel erreicht sind. Abwechslung über Abzüge für bereits genutzte Lebensmittel,
// Obergrenzen pro Kategorie und Tag. Ergebnis: Posten je Tag und eine Einkaufsliste in Gramm.
// Die Ziele sind Annahmen (config.js); das ist keine Ernährungsberatung.

const { CONFIG } = M["src/config.js"];
const { NAEHR_IDS, naehrMenge, nullen } = M["src/rules/naehrstoffe.js"];
const { mulberry32 } = M["src/rules/zufall.js"];
const { inSaison } = M["src/rules/saison.js"];
const { portion, kcalP } = M["src/rules/planer-masse.js"];
const { packungsgerecht, VERSUCHE, RUNDEN } = M["src/rules/planer-packungen.js"];

const FORMEN = ['vegan', 'vegetarisch', 'alles'];

const KATEGORIEN_NICHT_VEGETARISCH = ['fleisch', 'fisch'];

const KATEGORIEN_NICHT_VEGAN = ['fleisch', 'fisch', 'ei', 'milch'];

function zulaessig(f, { form = 'alles', ausgeschlossen = [], monat } = {}) {
  const c = CONFIG.planer;
  if (!f.naehrstoffe || f.art === 'getraenk') return false;
  if (c.ausgeschlosseneKategorien.includes(f.kategorie) || c.ausgeschlosseneIds.includes(f.id) || ausgeschlossen.includes(f.id)) return false;
  if ((f.naehrstoffe.natrium ?? 0) > c.maxNatriumPro100g) return false;
  if (!inSaison(f.id, monat)) return false; // frische Ware außerhalb der Saison in Deutschland (rules/saison.js)
  if (form === 'vegetarisch' && KATEGORIEN_NICHT_VEGETARISCH.includes(f.kategorie)) return false;
  if (form === 'vegan' && KATEGORIEN_NICHT_VEGAN.includes(f.kategorie)) return false;
  return true;
}

/**
 * @param {{lebensmittel: object[], form?: string, ausgeschlossen?: string[], tage?: number, seed?: number, kcalMax?: number, monat?: number}} opt
 * @returns {{tage: Array<{posten: Array<{id:string, portionen:number, gramm:number, kcal:number}>, kcal:number, abdeckung:Record<string,number>}>, einkauf: Array<{id:string, gramm:number, portionen:number}>, schnitt: {kcal:number, abdeckung:Record<string,number>}}}
 */
function planeRoh({ lebensmittel, form = 'alles', ausgeschlossen = [], tage = CONFIG.planer.tage, seed = 1, kcalMax = Infinity, kcalZiel = 0, monat }) {
  const c = CONFIG.planer, ziele = CONFIG.naehrstoffziele;
  const kandidaten = lebensmittel.filter((f) => zulaessig(f, { form, ausgeschlossen, monat }));
  const r = mulberry32(seed);
  const rauschen = new Map(kandidaten.map((f) => [f.id, 0.9 + r() * 0.2])); // kleine Streuung, damit Neu-Planen etwas anderes ergibt
  const woche = new Map(); // id -> Portionen in der Woche
  const rohTage = [];

  for (let t = 0; t < tage; t++) {
    const summe = nullen(), heute = new Map(), proKat = new Map();
    let kcal = 0;
    // Platz für das Abendbrot frei halten, sonst füllen die Hauptposten das Tagesziel allein
    const brotPlatz = c.brot.mindestensProTag * Math.max(0, ...c.brot.ids.map((id) => kandidaten.find((f) => f.id === id)).filter(Boolean).map(kcalP));
    const grenzeHaupt = Math.min(kcalMax, kcalZiel > 0 && brotPlatz > 0 ? kcalZiel + 60 - brotPlatz : Infinity);
    for (let schritt = 0; schritt < 60; schritt++) {
      const fehlt = NAEHR_IDS.map((n) => Math.max(0, c.abdeckungZiel - summe[n] / ziele[n].ziel));
      if (fehlt.every((x) => x <= 0.001)) break;
      let bester = null;
      for (const f of kandidaten) {
        const nHeute = heute.get(f.id) || 0;
        if (nHeute >= c.maxPortionenProLebensmittelUndTag) continue;
        if ((proKat.get(f.kategorie) || 0) >= (c.maxProKategorieUndTag[f.kategorie] ?? 3)) continue;
        const grenzeWoche = c.seltene[f.id];
        if (grenzeWoche !== undefined && (woche.get(f.id) || 0) >= grenzeWoche) continue;
        const p = portion(f);
        let nutzen = 0;
        NAEHR_IDS.forEach((n, i) => { nutzen += Math.min(fehlt[i], naehrMenge(f, n, p.menge) / ziele[n].ziel); });
        if (nutzen <= 0) continue;
        const abwechslung = 1 / (1 + 0.8 * (woche.get(f.id) || 0) / Math.max(1, t + 1) + 1.5 * nHeute);
        const score = (nutzen / Math.max(kcalP(f), 15)) * abwechslung * rauschen.get(f.id);
        if (!bester || score > bester.score) bester = { f, score };
      }
      if (!bester) break;
      const f = bester.f, p = portion(f);
      if (kcal + kcalP(f) > grenzeHaupt) break;
      kcal += kcalP(f);
      heute.set(f.id, (heute.get(f.id) || 0) + 1);
      proKat.set(f.kategorie, (proKat.get(f.kategorie) || 0) + 1);
      woche.set(f.id, (woche.get(f.id) || 0) + 1);
      for (const n of NAEHR_IDS) summe[n] += naehrMenge(f, n, p.menge);
    }
    const basisKcal = Math.round(kcal);
    // Auffüllen bis zum Tagesziel: sättigende, nährstoffreiche Lebensmittel (Eiweiß und Ballaststoffe pro Kalorie)
    if (kcalZiel > kcal) {
      const af = c.auffuellen;
      // Abendbrot: zuerst Brot (eine Sorte pro Tag, abwechselnd), dann der Rest. Die Nährstoffe zählen mit.
      const brote = c.brot.ids.map((id) => kandidaten.find((f) => f.id === id)).filter(Boolean);
      if (brote.length) {
        const b = brote[Math.floor(r() * brote.length)];
        for (let i = 0; i < c.brot.scheibenProTag && kcal + kcalP(b) <= Math.min(kcalZiel + 60, kcalMax); i++) {
          kcal += kcalP(b);
          heute.set(b.id, (heute.get(b.id) || 0) + 1);
          proKat.set(b.kategorie, (proKat.get(b.kategorie) || 0) + 1);
          woche.set(b.id, (woche.get(b.id) || 0) + 1);
          for (const n of NAEHR_IDS) summe[n] += naehrMenge(b, n, portion(b).menge);
        }
      }
      const satt = (f) => ((f.naehrstoffe.eiweiss ?? 0) + 2 * (f.naehrstoffe.ballaststoffe ?? 0)) / Math.max(f.kcal100, 5);
      for (let schritt = 0; schritt < 80 && kcal < kcalZiel - 40; schritt++) {
        let bester = null;
        for (const f of kandidaten) {
          if ((heute.get(f.id) || 0) >= af.maxPortionenProLebensmittelUndTag) continue;
          if ((proKat.get(f.kategorie) || 0) >= (af.maxProKategorieUndTag[f.kategorie] ?? 4)) continue;
          const grenzeWoche = c.seltene[f.id];
          if (grenzeWoche !== undefined && (woche.get(f.id) || 0) >= grenzeWoche) continue;
          const k = kcalP(f);
          if (k < 40 || kcal + k > kcalZiel + 60 || kcal + k > kcalMax) continue; // nicht über das Ziel hinaus, keine Mini-Posten
          const abwechslung = 1 / (1 + 0.5 * (woche.get(f.id) || 0) / Math.max(1, t + 1) + 0.45 * (heute.get(f.id) || 0));
          const score = satt(f) * abwechslung * rauschen.get(f.id);
          if (!bester || score > bester.score) bester = { f, score };
        }
        if (!bester) break;
        const f = bester.f, p = portion(f);
        kcal += kcalP(f);
        heute.set(f.id, (heute.get(f.id) || 0) + 1);
        proKat.set(f.kategorie, (proKat.get(f.kategorie) || 0) + 1);
        woche.set(f.id, (woche.get(f.id) || 0) + 1);
        for (const n of NAEHR_IDS) summe[n] += naehrMenge(f, n, p.menge);
      }
    }
    rohTage.push({ heute, basisKcal });
  }
  return { rohTage, kandidaten };
}

/**
 * @param {{lebensmittel: object[], form?: string, ausgeschlossen?: string[], tage?: number, seed?: number, kcalMax?: number, kcalZiel?: number, monat?: number, packungen?: boolean}} opt
 * @returns {{tage: Array<{posten: Array<{id:string, portionen:number, gramm:number, kcal:number}>, kcal:number, basisKcal:number, abdeckung:Record<string,number>}>, einkauf: Array<{id:string, gramm:number, portionen:number}>, schnitt: {kcal:number, basisKcal:number, abdeckung:Record<string,number>}, reste: number}}
 */
function plane(opt) {
  const { seed = 1, kcalMax = Infinity, kcalZiel = 0, packungen = true } = opt;
  const ziele = CONFIG.naehrstoffziele;
  let gewinner = null, gesperrt = [];
  // Mehrere Versuche mit anderem Zufallswert; bleibt frische Ware mit großem Rest übrig, wird sie in der nächsten Runde ersetzt
  for (let runde = 0; runde < (packungen ? RUNDEN : 1); runde++) {
    let besterDieserRunde = null;
    for (let v = 0; v < (packungen ? VERSUCHE : 1); v++) {
      const s = seed + v * 7919;
      const roh = planeRoh({ ...opt, seed: s, ausgeschlossen: [...(opt.ausgeschlossen || []), ...gesperrt] });
      const e = packungen ? packungsgerecht(roh, { kcalMax, kcalZiel, seed: s }) : { zaehler: roh.rohTage.map((d) => d.heute), reste: 0, wert: 0, schlecht: [] };
      if (!besterDieserRunde || e.wert < besterDieserRunde.e.wert - 1e-9) besterDieserRunde = { roh, e };
    }
    if (!gewinner || besterDieserRunde.e.wert < gewinner.e.wert - 1e-9) gewinner = besterDieserRunde;
    if (!besterDieserRunde.e.schlecht.length) break;
    gesperrt = [...gesperrt, ...besterDieserRunde.e.schlecht];
  }
  const { roh, e } = gewinner;
  const nach = new Map(roh.kandidaten.map((f) => [f.id, f]));
  const woche = new Map();
  const ergebnisTage = roh.rohTage.map((d, t) => {
    const summe = nullen(); let kcal = 0;
    const posten = [...e.zaehler[t]].map(([id, anzahl]) => {
      const f = nach.get(id);
      kcal += anzahl * kcalP(f);
      for (const n of NAEHR_IDS) summe[n] += anzahl * naehrMenge(f, n, portion(f).menge);
      woche.set(id, (woche.get(id) || 0) + anzahl);
      return { id, portionen: anzahl, gramm: anzahl * portion(f).menge, kcal: Math.round(anzahl * kcalP(f)) };
    });
    return { posten, kcal: Math.round(kcal), basisKcal: kcalZiel > 0 ? Math.min(d.basisKcal, Math.round(kcal)) : Math.round(kcal), abdeckung: Object.fromEntries(NAEHR_IDS.map((n) => [n, summe[n] / ziele[n].ziel])) };
  });
  const einkauf = [...woche].map(([id, portionen]) => {
    const f = nach.get(id), g = portionen * portion(f).menge;
    return { id, portionen, gramm: Math.round(g / 10) * 10 || g };
  });
  const mittel = (fn) => ergebnisTage.reduce((s, d) => s + fn(d), 0) / (ergebnisTage.length || 1);
  return {
    tage: ergebnisTage, einkauf, reste: e.reste,
    schnitt: { kcal: Math.round(mittel((d) => d.kcal)), basisKcal: Math.round(mittel((d) => d.basisKcal)), abdeckung: Object.fromEntries(NAEHR_IDS.map((n) => [n, mittel((d) => d.abdeckung[n])])) },
  };
}

return { FORMEN, KATEGORIEN_NICHT_VEGETARISCH, KATEGORIEN_NICHT_VEGAN, zulaessig, plane };
})();
// src/rules/wochenblick.js
M["src/rules/wochenblick.js"] = (() => {
// Wochenblick: wie viele verschiedene Pflanzen standen in den letzten 7 Tagen im Tagebuch, und war Fermentiertes
// oder Präbiotisches dabei? Reine Funktionen, nichts wird gespeichert; alles wird aus den Einträgen abgeleitet.
// Der Richtwert 30 stammt aus einer Beobachtungsstudie und ist kein Ziel. Zählregeln sind Annahmen des Teams.

const { FERMENTIERT, PRAEBIOTISCH } = M["src/rules/darm.js"];
const { inSaison } = M["src/rules/saison.js"];
const { KATEGORIEN_NICHT_VEGETARISCH, KATEGORIEN_NICHT_VEGAN } = M["src/rules/planer.js"];

const FENSTER_TAGE = 7;
const RICHTWERT = 30;
const PFLANZLICH = new Set(['gemuese', 'obst', 'getreide', 'huelsen', 'nuesse']); // Süßes, Fette, Getränke, Fertiges, Tierisches zählen nicht

const ms = (s) => new Date(s + 'T12:00:00').getTime();
// Dieselbe Pflanze unter mehreren Ids zählt einmal (Annahmen des Teams, nicht aus einer Quelle): rote und braune Linsen,
// Tomate frisch, aus der Dose und als Mark, Kartoffel gekocht und als Pommes, Sauerkraut ist Weißkohl, Tofu und Tempeh sind Soja.
const GLEICH = {
  rote_linsen: 'linsen', erbsen_getrocknet: 'erbsen', tomaten_dose: 'tomate', tomatenmark: 'tomate',
  paprika_gruen: 'paprika_rot', paprika_gelb: 'paprika_rot', paprikapulver: 'paprika_rot',
  pellkartoffel: 'kartoffel', kartoffel: 'kartoffel', pommes: 'kartoffel', ofenpommes: 'kartoffel', karotten: 'karotte',
  reis_vollkorn: 'reis_weiss', wildreis: 'reis_weiss', reiswaffel: 'reis_weiss', reisnudeln: 'reis_weiss', nudeln_vollkorn: 'nudeln',
  haferkleie: 'haferflocken', apfelmus: 'apfel', trockenaprikosen: 'aprikose', trockenpflaumen: 'pflaume', trockenfeigen: 'feige', rosinen: 'weintrauben',
  kokosraspel: 'kokosnuss', mandelmus: 'mandeln', erdnussbutter: 'erdnuesse', tahini: 'sesam', hummus: 'kichererbsen', falafel: 'kichererbsen',
  sojabohnen: 'tofu', tempeh: 'tofu', edamame: 'tofu', miso: 'tofu', natto: 'tofu', sauerkraut: 'weisskohl', gewuerzgurke: 'gurke', maiskolben: 'mais',
};
const MISCHUNGEN = new Set(['muesli', 'nuesse_gemischt']); // mehrere Pflanzen in einem Eintrag: zählen nicht als eine

/** Gekochte und rohe Fassung und andere Formen derselben Pflanze zählen einmal ("rote_linsen" und "linsen", "spinat" und "spinat_gekocht"). */
const pflanzenId = (id) => { const roh = id.replace(/_gekocht$/, ''); return GLEICH[id] ?? GLEICH[roh] ?? roh; };

// Einträge aus der Online-Suche (Open Food Facts) und eigene Einträge haben eigene Ids und kennen keine Pflanze.
// Sie werden über den Namen einem bekannten Lebensmittel zugeordnet, aber nur vorsichtig: das Wort muss als ganzes Wort
// vorkommen (Linsen, nicht Linsensuppe), der Name darf kein Gericht andeuten (mit, und, Suppe, Curry …) und es darf nur
// eine Pflanze gemeint sein. Was so nicht eindeutig ist, zählt nicht. Annahme des Teams, nicht aus einer Quelle.
const GERICHT = new Set(['mit', 'und', 'suppe', 'eintopf', 'curry', 'salat', 'bolognese', 'sosse', 'sauce', 'pfanne', 'burger', 'riegel', 'chips', 'mix', 'mischung', 'aufstrich', 'pizza', 'gericht', 'bowl', 'muesli', 'auflauf']);
const klein = (x) => String(x || '').toLowerCase().replace(/\([^)]*\)/g, ' ').replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').replace(/[^a-z0-9]+/g, ' ').trim();
const mehrzahl = (w, b) => w === b || w === b + 'n' || w === b + 'en' || w === b + 's' || w === b + 'e';

function nameZuLebensmittel(name, kandidaten) {
  const worte = klein(name).split(' ').filter(Boolean);
  if (!worte.length || worte.some((w) => GERICHT.has(w))) return null;
  const treffer = new Map(); // pflanzenId -> Lebensmittel mit dem längsten passenden Namen
  for (const f of kandidaten) {
    for (const roh of [f.name.split(',')[0], ...(f.synonyme || [])]) {
      const b = klein(roh).split(' ').filter(Boolean);
      if (!b.length || b.join('').length < 4) continue;
      for (let i = 0; i + b.length <= worte.length; i++) {
        if (b.every((bw, j) => mehrzahl(worte[i + j], bw))) {
          const k = pflanzenId(f.id), alt = treffer.get(k);
          if (!alt || b.length > alt.laenge) treffer.set(k, { f, laenge: b.length });
        }
      }
    }
  }
  return treffer.size === 1 ? [...treffer.values()][0].f : null;
}

/** Das Lebensmittel zu einem Eintrag: über die Id, sonst vorsichtig über den Namen (Online-Suche, eigene Einträge). */
function loeseAuf(e, nach, kandidaten) {
  if (!e) return null;
  const f = e.foodId ? nach.get(e.foodId) : null;
  return f || nameZuLebensmittel(e.name, kandidaten);
}
const kandidatenAus = (lebensmittel) => lebensmittel.filter((f) => (PFLANZLICH.has(f.kategorie) && !MISCHUNGEN.has(f.id)) || FERMENTIERT.has(f.id) || PRAEBIOTISCH.has(f.id));

/**
 * @param {Object<string, Array>} eintraege  { 'JJJJ-MM-TT': [ { foodId, name } ] }
 * @param {string} heute  'JJJJ-MM-TT'
 * @param {object[]} lebensmittel  Lebensmittel mit id, name, kategorie
 * @returns {{anzahl:number, fermentiert:string[], praebiotisch:string[]}} Namen in der Reihenfolge des ersten Auftretens
 */
function wochenblick(eintraege, heute, lebensmittel) {
  const nach = new Map(lebensmittel.map((f) => [f.id, f]));
  const kandidaten = kandidatenAus(lebensmittel);
  const pflanzen = new Set(), ferm = new Map(), praeb = new Map();
  const ende = ms(heute);
  for (const [tag, liste] of Object.entries(eintraege || {}).sort(([a], [b]) => (a < b ? -1 : 1))) {
    const alter = Math.round((ende - ms(tag)) / 864e5);
    if (!(alter >= 0 && alter < FENSTER_TAGE)) continue;
    for (const e of liste || []) {
      const f = loeseAuf(e, nach, kandidaten);
      if (!f) continue;
      if (PFLANZLICH.has(f.kategorie) && !MISCHUNGEN.has(f.id)) pflanzen.add(pflanzenId(f.id));
      if (FERMENTIERT.has(f.id) && !ferm.has(f.id)) ferm.set(f.id, f.name);
      if (PRAEBIOTISCH.has(f.id) && !praeb.has(f.id)) praeb.set(f.id, f.name);
    }
  }
  return { anzahl: pflanzen.size, fermentiert: [...ferm.values()], praebiotisch: [...praeb.values()] };
}

/** Stufe des Satzes (0 bis 4); nie eine Wertung, nur eine Beschreibung. */
const stufe = (n) => (n === 0 ? 0 : n < 10 ? 1 : n < 20 ? 2 : n < 30 ? 3 : 4);

/**
 * „Was ginge noch?“: bis zu drei Dinge, die diese Woche noch fehlen. Zuerst Zutaten des WG-Gasts, dann Fermentiertes
 * (nur wenn noch keins dabei war), dann Ballaststoff-Futter, dann Pflanzen aus Gruppen, die diese Woche noch leer sind.
 * Nur Saisonales, nur Bekanntes, und passend zur gewählten Form des Wocheneinkaufs (vegan, vegetarisch, alles); Getreide nur, wenn es häufig gegessen wird oder präbiotisch ist. Kein Zwang, nur Anregung.
 * @param {{eintraege:object, heute:string, lebensmittel:object[], gastIds?:string[], monat?:number, anzahl?:number, form?:'vegan'|'vegetarisch'|'alles'}} o
 * @returns {Array<{id:string, name:string, tags:string[]}>} tags: 'wg' | 'fermentiert' | 'praebiotisch'
 */
function vorschlaege({ eintraege, heute, lebensmittel, gastIds = [], monat, anzahl = 3, form = 'alles' }) {
  const nach = new Map(lebensmittel.map((f) => [f.id, f]));
  const kandidaten = kandidatenAus(lebensmittel);
  const gegessen = new Set(), gegesseneIds = new Set(), gruppen = new Set();
  const ende = ms(heute);
  for (const [tag, liste] of Object.entries(eintraege || {})) {
    const alter = Math.round((ende - ms(tag)) / 864e5);
    if (!(alter >= 0 && alter < FENSTER_TAGE)) continue;
    for (const e of liste || []) { const f = loeseAuf(e, nach, kandidaten); if (f) { gegessen.add(pflanzenId(f.id)); gegesseneIds.add(f.id); gruppen.add(f.kategorie); } }
  }
  const fermDabei = [...gegesseneIds].some((id) => FERMENTIERT.has(id)); // nach der Id, denn Sauerkraut zählt als Weißkohl
  const wg = new Set(gastIds.map(pflanzenId));
  const frei = lebensmittel.filter((f) => {
    if (MISCHUNGEN.has(f.id) || gegessen.has(pflanzenId(f.id)) || f.id.endsWith('_gekocht') || f.art === 'getraenk' || !inSaison(f.id, monat)) return false;
    if (form === 'vegan' && KATEGORIEN_NICHT_VEGAN.includes(f.kategorie)) return false; // wie beim Wocheneinkauf: bei vegan kein Joghurt, kein Ei
    if (form === 'vegetarisch' && KATEGORIEN_NICHT_VEGETARISCH.includes(f.kategorie)) return false;
    if (wg.has(pflanzenId(f.id)) || FERMENTIERT.has(f.id) || PRAEBIOTISCH.has(f.id)) return true;
    return PFLANZLICH.has(f.kategorie) && (f.kategorie !== 'getreide' || !!f.haeufig);
  });
  const rang = (f) => (wg.has(pflanzenId(f.id)) ? 0 : FERMENTIERT.has(f.id) && !fermDabei ? 1 : PRAEBIOTISCH.has(f.id) ? 2 : !gruppen.has(f.kategorie) ? 3 : 4);
  const sortiert = frei.map((f, i) => ({ f, i, r: rang(f) })).sort((a, b) => a.r - b.r || Number(!!b.f.haeufig) - Number(!!a.f.haeufig) || a.f.name.localeCompare(b.f.name, 'de'));
  const einmal = new Set(); // dieselbe Pflanze nur einmal vorschlagen (Linsen und Rote Linsen)
  const sortiert2 = sortiert.filter(({ f }) => { const k = pflanzenId(f.id); if (einmal.has(k)) return false; einmal.add(k); return true; });
  const gewaehlt = [], wgMax = Math.max(1, anzahl - 1); // mindestens ein Platz bleibt für etwas anderes als den Gast
  const wgZahl = () => gewaehlt.filter((g) => wg.has(pflanzenId(g.id))).length;
  for (const { f } of sortiert2) { // verschiedene Gruppen zuerst, damit nicht dreimal Gemüse kommt
    if (gewaehlt.length < anzahl && !gewaehlt.some((g) => g.kategorie === f.kategorie) && !(wg.has(pflanzenId(f.id)) && wgZahl() >= wgMax)) gewaehlt.push(f);
  }
  for (const { f } of sortiert2) if (gewaehlt.length < anzahl && !gewaehlt.includes(f) && !(wg.has(pflanzenId(f.id)) && wgZahl() >= wgMax)) gewaehlt.push(f);
  for (const { f } of sortiert2) if (gewaehlt.length < anzahl && !gewaehlt.includes(f)) gewaehlt.push(f);
  return gewaehlt.map((f) => ({ id: f.id, name: f.name.split(',')[0], tags: [wg.has(pflanzenId(f.id)) && 'wg', FERMENTIERT.has(f.id) && 'fermentiert', PRAEBIOTISCH.has(f.id) && 'praebiotisch'].filter(Boolean) }));
}

return { FENSTER_TAGE, RICHTWERT, pflanzenId, nameZuLebensmittel, kandidatenAus, wochenblick, stufe, vorschlaege };
})();
// src/teile/beet.js
M["src/teile/beet.js"] = (() => {
// Wochenblick im Beet.

const { t } = M["src/i18n/de.js"];
const { esc } = M["src/util/html.js"];
const { heute } = M["src/util/date.js"];
const { icon } = M["src/util/icons.js"];
const { rundeVon, gastDer, zutatenDer } = M["src/rules/wg.js"];
const { wochenblick, vorschlaege, stufe, RICHTWERT } = M["src/rules/wochenblick.js"];
const { monatVon } = M["src/rules/saison.js"];

// Zugeklappt steht nur die Zahl da, das Beet selbst erst auf Antippen
function beetFalte(state, inhalte) {
  const n = wochenblick(state.eintraege, heute(), inhalte.lebensmittel || []).anzahl;
  return `<details class="card falte"><summary>${icon('spross', { groesse: 20 })} <span class="kopf"><b>${t('woche.titel')}</b><span class="mute">${n} ${n === 1 ? t('woche.eins') : t('woche.viele')}</span></span></summary>${beetInhalt(state, inhalte)}</details>`;
}

/** „Was ginge noch?“: drei Anregungen, passend zur Form des Wocheneinkaufs (vegan: kein Joghurt). Nur Anzeige, kein Knopf. */
function mehrBlock(state, inhalte) {
  const lebensmittel = inhalte.lebensmittel || [];
  const gast = inhalte.wg ? gastDer(inhalte.wg, rundeVon(inhalte.wg, heute()), state.wg.einzug) : null;
  const gastIds = zutatenDer(gast, lebensmittel).map((p) => p.id).filter(Boolean);
  const v = vorschlaege({ eintraege: state.eintraege, heute: heute(), lebensmittel, gastIds, monat: monatVon(heute()), form: state.planer.form });
  if (!v.length) return '';
  return `<h3 class="mt14">${t('woche.mehr')}</h3><p class="mu4 mute">${t('woche.mehr_text')}</p>`
    + v.map((x) => `<div class="s-listenzeile"><b>${esc(x.name)}</b>${x.tags.map((g) => ` <span class="m0 tag">${t('woche.tag.' + g)}</span>`).join('')}</div>`).join('');
}

/** Wochenblick im Beet: ein Spross-Icon (aus dem Icon-Satz der App) je Pflanze, grün auf Weiß, ab dem 31. dunkelgrün; darunter Fermentiertes und Ballaststoff-Futter. */
function beetInhalt(state, inhalte) {
  const w = wochenblick(state.eintraege, heute(), inhalte.lebensmittel || []);
  const sprosse = Array.from({ length: Math.max(RICHTWERT, w.anzahl) }, (_, i) => icon('spross', { klasse: `nackt bp${i < w.anzahl ? (i >= RICHTWERT ? ' mehr' : ' da') : ''}` })).join('');
  return `<div class="zahl-gross" role="status">${w.anzahl}</div><div>${w.anzahl === 1 ? t('woche.eins') : t('woche.viele')}</div>
    <div class="beet" aria-hidden="true">${sprosse}</div>
    <p>${t('woche.satz.' + stufe(w.anzahl))}</p>
    ${mehrBlock(state, inhalte)}`;
}

return { beetFalte, mehrBlock, beetInhalt };
})();
// src/teile/tag.js
M["src/teile/tag.js"] = (() => {
// „Wie geht es dir heute?“ und „Heute war was los“: freiwillig, ohne Erinnerung, ohne Lücken anzumahnen.

const { t } = M["src/i18n/de.js"];
const { esc } = M["src/util/html.js"];
const { icon, PFADE } = M["src/util/icons.js"];
const { heute } = M["src/util/date.js"];
const { karte, knopf } = M["src/util/ui.js"];

// Befinden als Wetter: Stufe 1 (Gewitter) bis 5 (Sonne)
const WETTER = ['gewitter', 'regen', 'wolke', 'heiter', 'sonne'];
// Die Bewegung beginnt beim Wetter eine Stufe davor (D-232): Was davon verschwindet, liegt für sie mit im Bild
const teile = (name) => PFADE[name].match(/<[^>]+\/>/g);
const VORHER = { regen: () => teile('gewitter')[1], wolke: () => teile('regen')[1], // der Rand in Hintergrundfarbe hält die Sonne auf Abstand, wie im Symbol „eher gut“
  sonne: () => teile('heiter')[1].replace('class="f"', 'class="rand"') + teile('heiter')[1] };
// „gut“ pulsiert: jeder Strahl einzeln und bis zur größten Länge gezeichnet, sichtbar ist in Ruhe nur ein Teil davon
const PULS_STRAHLEN = Array.from({ length: 8 }, (_, i) => {
  const w = (i * Math.PI) / 4, bei = (r) => `${+(12 + r * Math.cos(w)).toFixed(2)} ${+(12 + r * Math.sin(w)).toFixed(2)}`;
  return `<path class="strahl${i < 4 ? ' neu' : ''}" pathLength="1" d="M${bei(7)}L${bei(11.2)}"/>`;
}).join('');
function himmelBild(name, lebt) {
  let bild = icon(name, { groesse: 60, klasse: 'nackt' });
  if (lebt && name === 'sonne') bild = bild.replace(teile('sonne')[1], PULS_STRAHLEN);
  return lebt && VORHER[name] ? bild.replace('</svg>', `<g class="vorher">${VORHER[name]()}</g></svg>`) : bild;
}
const uhrzeit = () => new Date().toTimeString().slice(0, 5);

function tagKarte(state, ui, tag = heute(), weih = null) {
  const wert = state.stimmung[tag]?.wert, text = state.ereignisse[tag];
  const stufeName = (n) => (weih ? esc(weih.namen[n - 1]) : t('tag.stufe.' + n)); // Weihnachtsfassung: andere Namen, dieselben fünf Stufen
  const knoepfe = WETTER.map((name, i) => `<button class="wetter w${i + 1}" data-act="home:stimmung" data-tag="${tag}" data-n="${i + 1}" aria-pressed="${wert === i + 1}">${icon(name, { groesse: 30 })}<span>${stufeName(i + 1)}</span></button>`).join('');
  // Bewegt sich nur kurz nach dem Antippen, nicht bei jedem Neuzeichnen
  const lebt = Date.now() - (ui.wetterNeu || 0) < 4200 ? ' lebt' : '';
  return karte({ art: 'befinden', inhalt: `
    <div class="row"><div class="himmel ${wert ? `w${wert} ${WETTER[wert - 1]}${lebt}` : 'leer'}">${wert ? himmelBild(WETTER[wert - 1], lebt) : icon(weih ? 'schneemann' : 'windsack', { groesse: 60, klasse: 'nackt' })}</div>
    <div class="grow"><h2>${t(tag === heute() ? 'tag.frage' : 'tag.frage_frueher')}</h2><div class="mute">${wert ? (weih ? esc(`${weih.namen[wert - 1]} · ${weih.saetze[wert - 1]}`) : t('tag.stufe.' + wert)) : t('tag.offen')}</div></div></div>
    <div class="wetterreihe">${knoepfe}</div>
    <div class="mt8">${tag === heute()
      ? `${text ? `<div class="mute">${esc(text)}</div>` : ''}${knopf('main:nav', t('tag.los'), { art: 'link', daten: { v: 'now' } })}`
      : losFeld(state, tag, 'home:los')}</div>` });
}

/** Freitext „Heute war was los“, steht bei „Gerade jetzt“: ein Ort für das, was passiert ist. */
const losFeld = (state, tag = heute(), act = 'now:los') => `<label for="los">${t(tag === heute() ? 'tag.los' : 'tag.los_frueher')}</label><textarea id="los" maxlength="200" data-tag="${tag}" data-input="${act}" placeholder="${t('tag.los_platzhalter')}">${esc(state.ereignisse[tag] || '')}</textarea>`;

const tagAktionen = {
  stimmung: ({ store, ui }, el) => {
    if (ui) ui.wetterNeu = Date.now();
    const tag = el.dataset.tag || heute(), wert = Number(el.dataset.n);
    // Nachgetragen ist Erinnerung: ohne Uhrzeit und als solche markiert
    store.update((s) => { s.stimmung[tag] = tag === heute() ? { wert, zeit: uhrzeit() } : { wert, nachgetragen: true }; });
  },
};

const tagEingaben = {
  los: ({ store }, el) => store.update((s) => {
    const tag = el.dataset?.tag || heute();
    if (el.value.trim()) s.ereignisse[tag] = el.value; else delete s.ereignisse[tag];
  }, { silent: true }),
};

return { WETTER, himmelBild, tagKarte, losFeld, tagAktionen, tagEingaben };
})();
// src/teile/weihnachten.js
M["src/teile/weihnachten.js"] = (() => {
// Weihnachtsfassung (24. bis 26. Dezember, D-237, D-239): Karten auf „Heute“ und „Jetzt“, Texte aus content/weihnachten.json.
// Nichts wird gespeichert: „Das probier ich“ und „Da war ich“ merken sich nur bis zum Neuladen, ohne Zähler.

const { esc } = M["src/util/html.js"];
const { icon } = M["src/util/icons.js"];
const { karte, knopf } = M["src/util/ui.js"];
const { gemacht } = M["src/teile/tagesaufgabe.js"];

/** Auszeit-Karte: eine kleine Aufgabe ohne Haken und Punkte. */
function weihnachtsAufgabe(inhalte, ui) {
  const a = inhalte.weihnachten?.aufgabe;
  if (!a) return '';
  return karte({ art: 'aufgabe', marke: esc(a.marke), titel: esc(a.titel), inhalt: `<p class="mv8">${esc(a.text)}</p>
    ${ui.weihAuszeit ? gemacht(esc(a.gemerkt)) : knopf('home:weihAuszeit', esc(a.knopf), { art: 'ghost' })}` });
}

/** Vier schöne Gelegenheiten; „Da war ich“ wird nicht gespeichert und nicht gezählt. */
function gelegenheiten(inhalte, ui) {
  const g = inhalte.weihnachten?.gelegenheiten;
  if (!g) return '';
  const da = ui.weihDa || {};
  return karte({ marke: esc(g.titel), inhalt: g.eintraege.map((e) => `<div class="entry"><div class="grow"><b>${esc(e.titel)}</b><div class="mute">${esc(e.text)}</div></div>
    ${da[e.id] ? gemacht(esc(g.gemerkt)) : knopf('home:weihDa', esc(g.knopf), { art: 'link', daten: { id: e.id } })}</div>`).join('') });
}

/** „Beides stimmt“ unter „Jetzt“: Spannungspaare, antippen zeigt, wie beides Platz hat. */
function beidesStimmt(inhalte, ui) {
  const b = inhalte.weihnachten?.beides;
  if (!b) return '';
  const offen = ui.weihBeides || {};
  return karte({ marke: icon('leute', { groesse: 18 }) + ' ' + esc(b.titel), inhalt: `<div class="mute">${esc(b.text)}</div>
    ${b.paare.map((p, i) => `<div class="paar"><div>${esc(p.a)}</div><b aria-hidden="true">↔</b><div>${esc(p.b)}</div></div>
      ${knopf('now:beides', esc(b.knopf), { art: 'link', daten: { i }, zusatz: `aria-expanded="${!!offen[i]}"` })}
      ${offen[i] ? `<div class="beides">${esc(p.text)}</div>` : ''}`).join('')}` });
}

const weihnachtsAktionen = {
  weihAuszeit: ({ ui, setUi }) => setUi({ weihAuszeit: true }),
  weihDa: ({ ui, setUi }, el) => setUi({ weihDa: { ...(ui.weihDa || {}), [el.dataset.id]: true } }),
};

const beidesAktionen = {
  beides: ({ ui, setUi }, el) => setUi({ weihBeides: { ...(ui.weihBeides || {}), [el.dataset.i]: !(ui.weihBeides || {})[el.dataset.i] } }),
};

return { weihnachtsAufgabe, gelegenheiten, beidesStimmt, weihnachtsAktionen, beidesAktionen };
})();
// src/rules/stattfinden.js
M["src/rules/stattfinden.js"] = (() => {
// „Wo möchte ich heute stattfinden?“: drei Vorschläge aus einer Rubrik oder bunt gemischt, dazu eine verdeckte Chaos-Karte.
// Reine Funktionen. Keine Zähler, keine Serien: Was unter „Hier warst du“ steht, wird nicht gezählt.

const { mische, hashText } = M["src/rules/zufall.js"];

const RUBRIKEN = ['alles', 'rueckzug', 'foto', 'ton', 'lachen', 'albern', 'wort', 'spur', 'chaos'];
const MAX_FUNDE = 200;
const MAX_TEXT = 500;

/** Drei Ideen; Reihenfolge je Tag und Gerät gemischt, „seite“ blättert weiter. Chaos-Karten nur über ihre Rubrik oder „alles“. */
function dreiVorschlaege(ideen, rubrik, { seed, tag, seite = 0 }) {
  const passend = ideen.filter((g) => rubrik === 'alles' || g.a === rubrik);
  const folge = mische(passend, seed + hashText(`statt-${rubrik}-${tag}`));
  return [0, 1, 2].filter((i) => i < folge.length).map((i) => folge[(seite * 3 + i) % folge.length]);
}

/** Eine Chaos-Karte, nicht dieselbe wie gerade eben. */
function zieheKarte(ideen, vorher = null, zufall = Math.random) {
  const karten = ideen.filter((g) => g.a === 'chaos' && g.t !== vorher);
  return karten[Math.floor(zufall() * karten.length)] ?? null;
}

/** Neuer Eintrag vorn; der Rest bleibt, höchstens MAX_FUNDE. */
function mitFund(funde, fund) {
  return [{ ...fund, text: String(fund.text || '').trim().slice(0, MAX_TEXT) }, ...funde].slice(0, MAX_FUNDE);
}

/** Einträge mit Foto oder Aufnahme, die es in `nachher` nicht mehr gibt. */
function verwaist(vorher, nachher) {
  const da = new Set(nachher.filter((f) => f.medium).map((f) => String(f.id)));
  return vorher.filter((f) => f.medium && !da.has(String(f.id))).map((f) => f.id);
}

// Mit der Zeit offener (D-148): Nichts baut aufeinander auf, die Vorschläge überlassen nur nach und nach mehr dir.
// Stufe 1: die konkreten Ideen. 2: Inhalt wählst du. 3: auch die Form. 4: du erfindest den Auftrag.
const STUFE_AB = [0, 5, 12, 24]; // Einträge unter „Hier warst du“; wird nirgends angezeigt

const stufeFuer = (anzahl) => STUFE_AB.filter((ab) => anzahl >= ab).length;

/** „Überrasch mich“: etwas zum Machen, etwas mit jemandem und eine dritte Idee, passend zur Stufe. */
function bunteSeite(ideen, offene, anzahl, { seed, tag, seite = 0 }) {
  const stufe = stufeFuer(anzahl);
  const passend = offene.filter((g) => g.s === stufe);
  const topf = (art) => (passend.length
    ? passend.filter((g) => g.art === art)
    : ideen.filter((g) => (art === 'machen' ? g.r === 0 && ['foto', 'ton', 'wort', 'spur'].includes(g.a) : g.r === 1 && g.a !== 'chaos')));
  const [machen, mensch] = ['machen', 'mensch'].map((art) => {
    const folge = mische(topf(art), seed + hashText(`statt-${art}-${tag}`));
    return folge[seite % folge.length];
  });
  const rest = mische(passend.length ? passend : ideen.filter((g) => g.a !== 'chaos'), seed + hashText(`statt-frei-${tag}`))
    .filter((g) => g !== machen && g !== mensch);
  return { machen, mensch, frei: rest[seite % rest.length] };
}

return { RUBRIKEN, MAX_FUNDE, MAX_TEXT, dreiVorschlaege, zieheKarte, mitFund, verwaist, STUFE_AB, stufeFuer, bunteSeite };
})();
// src/util/medien.js
M["src/util/medien.js"] = (() => {
// Fotos und Aufnahmen bleiben auf dem Gerät, in IndexedDB (der normale Speicher ist dafür zu klein).
// In die Sicherungsdatei kommen sie über store/medien-sicherung.js.

const { verwaist } = M["src/rules/stattfinden.js"];

const DB = 'fulfilled-medien', LAGER = 'medien';

function oeffne() {
  return new Promise((ok, fehler) => {
    const a = indexedDB.open(DB, 1);
    a.onupgradeneeded = () => a.result.createObjectStore(LAGER);
    a.onsuccess = () => ok(a.result);
    a.onerror = () => fehler(a.error);
  });
}

async function tue(art, fn) {
  const db = await oeffne();
  try {
    return await new Promise((ok, fehler) => {
      const t = db.transaction(LAGER, art);
      const a = fn(t.objectStore(LAGER));
      t.oncomplete = () => ok(a?.result);
      t.onerror = t.onabort = () => fehler(t.error);
    });
  } finally {
    db.close();
  }
}

const speichereMedium = (id, blob) => tue('readwrite', (l) => l.put(blob, id));
const ladeMedium = (id) => tue('readonly', (l) => l.get(id));
const loescheMedium = (id) => tue('readwrite', (l) => l.delete(id));
const loescheAlleMedien = () => tue('readwrite', (l) => l.clear());

/**
 * Löscht, was nur noch zu Einträgen aus `vorher` gehörte. Erst nach dem Ändern aufrufen: Ließ sich der neue Stand
 * nicht speichern, liegt der alte noch auf dem Gerät und braucht seine Fotos. Anderes im Lager bleibt unberührt.
 */
async function raeumeMedien(store, vorher) {
  if (store.speicherFehler) return;
  for (const id of verwaist(vorher, store.get().stattfinden.funde)) await loescheMedium(id).catch(() => {});
}

/** Fotos verkleinern (längste Seite höchstens 1280 Punkte), damit der Speicher nicht vollläuft. */
async function verkleinere(datei, max = 1280) {
  try {
    const bild = await createImageBitmap(datei, { imageOrientation: 'from-image' });
    const f = Math.min(1, max / Math.max(bild.width, bild.height));
    const c = document.createElement('canvas');
    c.width = Math.round(bild.width * f);
    c.height = Math.round(bild.height * f);
    c.getContext('2d').drawImage(bild, 0, 0, c.width, c.height);
    return await new Promise((ok) => c.toBlob((b) => ok(b || datei), 'image/jpeg', 0.82));
  } catch {
    return datei; // lieber groß speichern als gar nicht
  }
}

return { speichereMedium, ladeMedium, loescheMedium, loescheAlleMedien, raeumeMedien, verkleinere };
})();
// src/teile/nachtragen.js
M["src/teile/nachtragen.js"] = (() => {
// „Heute“ für einen früheren Tag: nur, was zu diesem Tag gehört und sich nachtragen lässt.

const { t } = M["src/i18n/de.js"];
const { esc } = M["src/util/html.js"];
const { icon } = M["src/util/icons.js"];
const { karte, knopf, wirkung } = M["src/util/ui.js"];
const { aufgabeAm } = M["src/rules/programm.js"];
const { folgeVon, aufgabeKarte } = M["src/teile/tagesaufgabe.js"];
const { tagKarte } = M["src/teile/tag.js"];
const { mitFund } = M["src/rules/stattfinden.js"];
const { raeumeMedien } = M["src/util/medien.js"];
const { gewaehlt } = M["src/util/tageswechsel.js"];

const MAX_TITEL = 80;

function frueherTag(state, inhalte, ui, tag) {
  const kcal = (state.eintraege[tag] || []).reduce((s, e) => s + e.kcal, 0);
  const a = aufgabeAm(state.fortschritt.programm, folgeVon(state, inhalte), tag);
  const funde = state.stattfinden.funde.filter((f) => f.datum === tag);
  return `<p class="mute">${t('nachtragen.hinweis')}</p>
  ${karte({ titel: t('nachtragen.essen', { n: kcal }), inhalt: knopf('home:eintragen', t('home.eintragen'), { art: 'ghost mt8' }) })}
  ${tagKarte(state, ui, tag)}
  ${a.aufgabe ? aufgabeKarte(state, inhalte, ui, a, tag, false) : ''}
  ${karte({ titel: t('statt.hier_warst_du'), inhalt: `${funde.map((f) => `<div class="s-block"><b>${icon('stern', { groesse: 18 })} ${esc(f.titel)}</b>${f.nachgetragen ? ` <span class="mute">${t('nachtragen.markiert')}</span>` : ''}<div>${wirkung(f.bewegt, 'home:fundBewegt', { daten: { id: f.id } })}</div></div>`).join('')}
    <label for="nf">${t('nachtragen.stattfinden')}</label><input id="nf" data-behalten="nf-${tag}" maxlength="${MAX_TITEL}">${knopf('home:fundNachtragen', t('nachtragen.stattfinden_knopf'), { art: 'ghost mt8' })}` })}`;
}

const nachtragenAktionen = {
  fundNachtragen: ({ store, ui, toast }) => {
    const feld = document.getElementById('nf'), titel = feld.value.trim().slice(0, MAX_TITEL);
    if (!titel) { toast(t('nachtragen.leer')); return; }
    const fund = { id: 's-' + Date.now().toString(36), datum: gewaehlt(ui), rubrik: 'alles', titel, text: '', medium: null, nachgetragen: true };
    feld.value = ''; // gespeichert, sonst stünde es nach dem Zeichnen wieder da
    const vorher = store.get().stattfinden.funde;
    store.update((s) => { s.stattfinden.funde = mitFund(s.stattfinden.funde, fund); });
    raeumeMedien(store, vorher);
  },
  fundBewegt: ({ store }, el) => store.update((s) => { const f = s.stattfinden.funde.find((x) => x.id === el.dataset.id); if (f) f.bewegt = true; }),
};

return { frueherTag, nachtragenAktionen };
})();
// src/views/home.js
M["src/views/home.js"] = (() => {
// Ansicht "Heute": Ring, Ampel, Tagesaufgabe, Lektion, Lernpfad (Bühne, Rückblick, Sätze),
// Muster-Hinweis (SI-5), Willkommenshinweis (SI-1).

const { neuerEintrag, mahlzeitZur } = M["src/teile/essen-eintragen.js"];
const { CONFIG } = M["src/config.js"];
const { t } = M["src/i18n/de.js"];
const { esc, ampelBalken, legende, ring } = M["src/util/html.js"];
const { verteilung } = M["src/rules/ampel.js"];
const { weihnachtsfassung, heute } = M["src/util/date.js"];
const { icon } = M["src/util/icons.js"];
const { aufgabeHeute } = M["src/rules/programm.js"];
const { lektionHeute: waehleLektion } = M["src/rules/lektion.js"];
const { programmtag, faellig, quizFaellig, rueckmeldungOffen, bereichName } = M["src/rules/lernpfad.js"];
const { oeffne } = M["src/teile/ritual.js"];
const { neuerStart } = M["src/rules/neuer-start.js"];
const { musterHinweis } = M["src/rules/hinweise.js"];
const { ohneUntergrenze } = M["src/rules/gewichtsindex.js"];
const { karte, satz, knopf } = M["src/util/ui.js"];
const { wahlHeute, wahlInhalt } = M["src/teile/kochwahl.js"];
const { entdeckenKarte } = M["src/teile/entdecken-karte.js"];
const { einschubVon, einschubKarte, einschubDialog, einschubAktionen } = M["src/teile/einschub.js"];
const { folgeVon, gemacht, aufgabeKarte, tagBeginnen, aufgabenAktionen, aufgabenEingaben } = M["src/teile/tagesaufgabe.js"];
const { beetFalte } = M["src/teile/beet.js"];
const { tagKarte, tagAktionen, tagEingaben } = M["src/teile/tag.js"];
const { weihnachtsAufgabe, gelegenheiten, weihnachtsAktionen } = M["src/teile/weihnachten.js"];
const { frueherTag, nachtragenAktionen } = M["src/teile/nachtragen.js"];
const { tageswechsel, blaettern, gewaehlt } = M["src/util/tageswechsel.js"];

function hinweisKarte(state) {
  const h = musterHinweis({
    eintraege: state.eintraege, gewichte: state.gewichte, heute: heute(),
    // ohne Warnschwelle (Index über der Grenze) gibt es keinen Energie-Hinweis; der Hinweis zum schnellen Gewichtsverlust bleibt
    warnschwelle: ohneUntergrenze(state) ? 0 : CONFIG.budget.warnschwelle, letzterHinweis: state.hinweise.letzterHinweis,
  });
  if (!h.zeigen) return '';
  const gruende = h.gruende.map((g) => (g === 'gewicht' ? t('hinweis.grund.gewicht', { kg: String(h.kgProWoche).replace('.', ',') }) : t('hinweis.grund.energie'))).join(' ' + t('hinweis.und') + ' ');
  const hi = CONFIG.hilfe;
  return `<div class="hinweis" role="note"><b>${t('hinweis.titel')}</b><p class="mv6">${gruende}. ${t('hinweis.text')}</p>
    <p class="mv6"><b>${esc(hi.name)}</b><br>${esc(hi.telefon)} · ${esc(hi.zeiten)}<br><span class="mute">${esc(hi.kosten)}</span></p>
    <div class="row wrap"><button class="ghost" data-act="home:hinweisOk">${t('hinweis.ok')}</button></div>
    <div class="mt6 mute">${t('hinweis.keine_diagnose')}</div></div>`;
}

function kochBlock(state) {
  const w = wahlHeute(state);
  return karte({ inhalt: `${w ? wahlInhalt(w) : ''}${knopf('main:nav', `${icon('kochmuetze', { groesse: 20 })} ${t('kochen.titel')}`, { art: 'block btn-icon mt0', daten: { v: 'kochen' } })}
    ${knopf('main:nav', `${icon('korb', { groesse: 18 })} ${t('home.plan')}`, { art: 'block ghost btn-icon mt10', daten: { v: 'plan' } })}` });
}

const abschnitt = (name) => `<h2 class="abschnitt">${t('home.abschnitt.' + name)}</h2>`;

const wegZeile = (titel, text, knoepfe) => `<div class="task"><div class="grow"><span class="tag">${titel}</span>
  <div class="mute">${text}</div><div class="mt8 row wrap">${knoepfe}</div></div></div>`;

// Quiz, Rückmeldung zur Woche, Sätze, Bühne und Rückblick: nur, was gerade offen ist
function wegKarten(state, inhalte, t0) {
  const tag = programmtag(state.fortschritt.programm, t0), L = state.lernpfad;
  const f = faellig(L, tag);
  const knopf = (act, text, extra = '') => `<button class="ghost" data-act="home:${act}" ${extra}>${text}</button>`;
  const teile = [];
  if (quizFaellig(L, tag) && L.spaeter !== t0) {
    const neu = !L.quiz.length;
    teile.push(wegZeile(t(neu ? 'karte.start_titel' : 'karte.quiz_titel'), t(neu ? 'karte.start_text' : 'karte.quiz_text'),
      knopf('quiz', t('home.start')) + `<button class="link" data-act="home:quizSpaeter">${t('standort.nicht_heute')}</button>`));
  }
  const block = rueckmeldungOffen(L, state.fortschritt.programm);
  if (block !== null) {
    const bereich = L.bloecke[block]?.bereich;
    teile.push(wegZeile(t('karte.woche_titel'), (bereich ? t('karte.woche_bereich', { name: esc(bereichName(inhalte, bereich)) }) + ' ' : '') + t('karte.woche_text'),
      ['leicht', 'passt', 'viel'].map((r) => knopf('rueckmeldung', t('karte.woche.' + r), `data-b="${block}" data-r="${r}"`)).join('')));
  }
  if (f.saetze) teile.push(wegZeile(t('saetze.titel'), t('karte.saetze_text'), knopf('ritual', t('home.start'), `data-typ="saetze" data-nr="${f.saetze}"`)));
  if (f.buehne) teile.push(wegZeile(t('buehne.titel'), t('karte.buehne_text'), knopf('ritual', t('karte.buehne_knopf'), `data-typ="buehne" data-nr="${f.buehne}"`)));
  if (f.rueckblick) teile.push(wegZeile(t('rueckblick.titel'), t('karte.rueckblick_text'), knopf('ritual', t('home.start'), `data-typ="rueckblick" data-nr="${f.rueckblick}"`)));
  return teile.join('');
}

const vorRender = ({ store, inhalte }) => tagBeginnen(store, inhalte);

function render({ state, inhalte, ui = {} }) {
  const t0 = heute(), tag = gewaehlt(ui);
  const wechsel = tageswechsel(tag, 'home:blaettern');
  if (tag < t0) return wechsel + frueherTag(state, inhalte, ui, tag);
  const liste = state.eintraege[t0] || [];
  const kcal = liste.reduce((s, e) => s + e.kcal, 0), rest = state.settings.budget - kcal;
  const folge = folgeVon(state, inhalte);
  const a = aufgabeHeute(state.fortschritt.programm, folge, t0);
  // Eine Lektion pro Tag, zufällig, passend zur Woche; heute gelesene bleibt als erledigt stehen
  const woche = a.aufgabe?.woche ?? 1;
  const { lektion: L, gelesenHeute: lektionHeute } = waehleLektion(inhalte.lektionen, state.fortschritt.lektionen, t0, { seed: state.settings.seed, woche, bereich: a.aufgabe?.baustein?.bereich });
  const weg = wegKarten(state, inhalte, t0);
  const stunde = new Date().getHours();
  const gruss = stunde < 11 ? t('home.morgen') : stunde < 18 ? t('home.tag') : t('home.abend');

  const angeheftet = einschubVon(inhalte, state.einschub?.id);
  const weih = weihnachtsfassung(ui);

  return `${wechsel}${hinweisKarte(state)}
  ${einschubKarte(state, inhalte)}
  ${karte({ inhalt: `<div class="row"><div class="ring">${ring(kcal, state.settings.budget)}<div class="mid"><b>${Math.abs(rest)}</b><span class="mute">${rest >= 0 ? t('home.uebrig') : t('home.drueber')}</span></div></div>
    <div class="grow"><h2>${gruss}</h2><div class="mute">${t('home.neuanfang')}${liste.length ? '' : ' ' + t('home.noch_nichts')}</div>
    <div class="mt10">${ampelBalken(verteilung(liste))}${legende()}</div></div></div>
    <button class="block btn-icon" data-act="home:eintragen">${icon('plus', { groesse: 18 })} ${t('home.eintragen')}</button>` })}
  ${tagKarte(state, ui, undefined, weih ? inhalte.weihnachten?.wetter : null)}

  ${abschnitt('tun')}
  ${aufgabeKarte(state, inhalte, ui, a, t0, !!angeheftet)}
  ${weih ? weihnachtsAufgabe(inhalte, ui) : ''}
  ${karte({ marke: t('home.statt_marke'), titel: t('statt.titel'), inhalt: `${satz(t('home.statt_text'))}
    ${knopf('main:nav', `${icon('stern', { groesse: 20 })} ${t('home.statt_knopf')}`, { art: 'block btn-icon mt4', daten: { v: 'stattfinden' } })}` })}
  ${weih ? gelegenheiten(inhalte, ui) : ''}

  ${abschnitt('essen')}
  ${kochBlock(state)}
  ${entdeckenKarte(state, inhalte)}
  ${beetFalte(state, inhalte)}

  ${abschnitt('lernen')}
  ${karte({ art: 'lektion', marke: t('home.lektion'), titel: `${icon(L.symbol, { groesse: 24 })} ${esc(L.titel)}`, inhalt: `
    <div class="mt8 row sp wrap">${lektionHeute ? gemacht(t('home.lektion_erledigt')) : ''}${knopf('home:lektion', state.fortschritt.lektionen[L.id] ? t('home.nochmal') : t('home.start'), { art: lektionHeute ? 'link' : 'ghost', daten: { id: L.id } })}</div>` })}
  ${weg ? karte({ inhalt: weg }) : ''}
  <button class="block ghost" data-act="main:nav" data-v="weg">${t('weg.titel')}</button>`;
}

function renderModal({ state, inhalte, ui }) {
  const m = ui.modal;
  if (m.typ === 'einschub') {
    const e = einschubVon(inhalte, m.id);
    return e ? einschubDialog(state, e) : '';
  }
  if (m.typ === 'willkommen') {
    return `<div class="sheet"><div class="box" role="dialog" aria-modal="true"><h2>${t('willkommen.titel')}</h2>
      <p>${t('willkommen.text1')}</p><p>${t('willkommen.text2')}</p><p class="mute">${t('willkommen.text3')}</p>
      <button class="block" data-act="home:willkommenOk">${t('willkommen.ok')}</button></div></div>`;
  }
  return '';
}

const actions = {
  ...einschubAktionen,
  ...weihnachtsAktionen,
  ...aufgabenAktionen,
  ...tagAktionen,
  ...nachtragenAktionen,
  blaettern,
  eintragen: ({ setUi, ui }) => {
    setUi({ ansicht: 'diary', tag: gewaehlt(ui), modal: neuerEintrag(mahlzeitZur()) });
  },
  hinweisOk: ({ store }) => store.update((s) => { s.hinweise.letzterHinweis = heute(); }),
  lektion: ({ setUi }, el) => setUi({ modal: { von: 'learn', typ: 'lektion', id: el.dataset.id, i: 0, antwort: null } }),
  willkommenOk: ({ store, setUi }) => {
    store.update((s) => { s.settings.hinweisGelesen = true; }, { silent: true });
    setUi({ modal: null });
  },
  quiz: ({ state, setUi }) => { setUi({ ansicht: 'start', start: neuerStart(state) }); window.scrollTo(0, 0); },
  quizSpaeter: ({ store }) => store.update((s) => { s.lernpfad.spaeter = heute(); }),
  rueckmeldung: ({ store, toast }, el) => {
    store.update((s) => { s.lernpfad.rueckmeldung[el.dataset.b] = el.dataset.r; });
    toast(t('me.gespeichert'));
  },
  ritual: ({ setUi }, el) => setUi({ modal: oeffne(el.dataset.typ, Number(el.dataset.nr)) }),
};

const inputs = {
  ...aufgabenEingaben,
  los: tagEingaben.los,
};

function nachRender({ state, ui, setUi }) {
  // SI-1: beim ersten Start den Hinweis zeigen
  if (!state.settings.hinweisGelesen) {
    if (!ui.modal) setUi({ modal: { von: 'home', typ: 'willkommen' } });
    return;
  }
  // danach einmal je Start die Einführung, solange sie nicht ausgefüllt oder verschoben wurde (sonst bleibt die Karte)
  if (!state.lernpfad.quiz.length && !state.lernpfad.spaeter && !ui.modal && !ui.startGezeigt) {
    setUi({ ansicht: 'start', start: neuerStart(state), startGezeigt: true });
  }
}

return { vorRender, render, renderModal, actions, inputs, nachRender };
})();
// src/rules/budget.js
M["src/rules/budget.js"] = (() => {
// Tagesbudget mit Warnschwelle (SI-2, AT-4). Die Schwelle ist eine Warnung, keine Sperre.
// Für Nutzerinnen, bei denen der Gewichtsindex über der Grenze liegt (rules/gewichtsindex.js), gibt es keine Warnschwelle.

const { CONFIG } = M["src/config.js"];

/**
 * @param {number} wert
 * @param {{ohneUntergrenze?: boolean}} opt  ohneUntergrenze: keine Warnschwelle, nur Tippfehler werden abgefangen
 * @returns {{gueltig: boolean, warnung: boolean, grund?: string}}
 * gueltig=false: Wert wird nicht angenommen. warnung=true: nur nach bewusster Bestätigung speichern.
 */
function pruefeBudget(wert, { ohneUntergrenze = false } = {}, cfg = CONFIG.budget) {
  if (!Number.isFinite(wert)) return { gueltig: false, warnung: false, grund: 'keine_zahl' };
  const min = ohneUntergrenze ? cfg.minOhneUntergrenze : cfg.min;
  if (wert < min || wert > cfg.max) return { gueltig: false, warnung: false, grund: 'ausserhalb' };
  if (!ohneUntergrenze && wert < cfg.warnschwelle) return { gueltig: true, warnung: true };
  return { gueltig: true, warnung: false };
}

/** Speichert das Budget mit Datum, damit frühere Tage ihren damaligen Wert behalten. Ändert den Stand selbst. */
function budgetSetzen(state, wert, heute) {
  const alt = state.settings.budget;
  state.settings.budget = wert;
  if (wert === alt) return;
  // Vor der ersten Änderung galt der bisherige Wert; seit wann, ist nicht mehr herstellbar
  const verlauf = state.budgetVerlauf?.length ? state.budgetVerlauf : [{ ab: '', wert: alt }];
  state.budgetVerlauf = [...verlauf.filter((x) => x.ab !== heute), { ab: heute, wert }];
}

/** Das Budget, das an diesem Tag galt. */
const budgetAm = (state, tag) => state.budgetVerlauf?.findLast((x) => x.ab <= tag)?.wert ?? state.settings.budget;


return { pruefeBudget, budgetSetzen, budgetAm };
})();
// src/views/diary.js
M["src/views/diary.js"] = (() => {
// Ansicht "Tagebuch": Mahlzeiten, Einträge, Hinzufügen (Suche, Portion, "Warum esse ich?"), eigene Lebensmittel.

const { tageswechsel, blaettern } = M["src/util/tageswechsel.js"];
const { t } = M["src/i18n/de.js"];
const { esc, ampelZeichen, ampelBalken, legende } = M["src/util/html.js"];
const { ampel, verteilung } = M["src/rules/ampel.js"];
const { heute } = M["src/util/date.js"];
const { budgetAm } = M["src/rules/budget.js"];
const { icon } = M["src/util/icons.js"];
const { MAHLZEITEN } = M["src/rules/eintrag.js"];
const { eintragenAktionen, eintragenEingaben } = M["src/teile/essen-eintragen.js"];
const { aendernAktionen, aendernEingaben } = M["src/teile/essen-aendern.js"];

function render({ state, ui }) {
  const liste = state.eintraege[ui.tag] || [];
  const kcal = liste.reduce((s, e) => s + e.kcal, 0);
  const istHeute = ui.tag === heute();
  const meals = MAHLZEITEN.map((m) => {
    const es = liste.filter((e) => e.mahlzeit === m);
    const summe = es.reduce((s, e) => s + e.kcal, 0);
    return `<div class="card"><div class="row sp"><h2 class="m0">${t('mahlzeit.' + m)}</h2><span class="mute">${summe} kcal</span></div>
      ${es.map((e) => `<div class="entry">${ampelZeichen(ampel(e.kcal100, e.art))}<button class="s-links s-tinte link grow" data-act="diary:bearbeiten" data-id="${esc(e.id)}" aria-label="${t('diary.bearbeiten')}: ${esc(e.name)}"><b>${esc(e.name)}</b><div class="s-normal mute">${esc(e.portion)}${e.warum ? ' · ' + esc(t('warum.' + e.warum)) : ''}</div></button><span>${e.kcal}</span><button class="link" data-act="diary:loeschen" data-id="${esc(e.id)}" aria-label="${t('diary.loeschen')}">${icon('kreuz', { groesse: 18 })}</button></div>`).join('')}
      <button class="mt8 ghost block" data-act="diary:neu" data-m="${m}">${t('diary.hinzufuegen')}</button></div>`;
  }).join('');
  return `${tageswechsel(ui.tag, 'diary:blaettern')}
  <div class="card"><div class="row sp"><b>${kcal} / ${budgetAm(state, ui.tag)} kcal</b><span class="mute">${Math.max(0, budgetAm(state, ui.tag) - kcal)} ${t('home.uebrig')}</span></div>
  <div class="mt8">${ampelBalken(verteilung(liste))}</div>${legende()}</div>${meals}`;
}

// Der Dialog (Eintragen oder Ändern) steht in teile/


const actions = {
  ...aendernAktionen,
  ...eintragenAktionen,
  blaettern,
  schliessen: ({ setUi }) => setUi({ modal: null }),
  loeschen: ({ store, ui }, el) => store.update((s) => { s.eintraege[ui.tag] = (s.eintraege[ui.tag] || []).filter((e) => e.id !== el.dataset.id); }),
};

const inputs = {
  ...aendernEingaben,
  ...eintragenEingaben,
};

return { render, actions, inputs, renderModal: M["src/teile/essen-eintragen.js"].eintragenDialog };
})();
// src/util/klang.js
M["src/util/klang.js"] = (() => {
// Klänge für Pause und geführte Momente: Herzschlag und Regen erzeugt das Gerät selbst (gehen immer), Windspiel und Amsel
// sind Aufnahmen (audio/HERKUNFT.md) und werden nur mit Netz angeboten (D-227).
// Ohne Web Audio (Tests, alte Browser) passiert nichts.

const KLAENGE = ['still', 'puls', 'regen', 'windspiel', 'amsel'];
const DATEI = { windspiel: 'audio/windspiel.mp3', amsel: 'audio/amsel.mp3' };
const RUHEPULS = 33, ABSTAND = 60 / RUHEPULS, GRUNDRAUSCHEN = 0.028;
const geladen = {};
// Aufnahmen: 0.2. Regen liegt hoch, wo das Ohr empfindlich ist, deshalb viel niedriger als der tiefe Puls (D-227)
const LAUT = { puls: 0.8, regen: 0.018 };

const waehlbar = (mitNetz = globalThis.navigator?.onLine !== false) => KLAENGE.filter((k) => mitNetz || !DATEI[k]);
/** Was wirklich klingt: ohne Netz statt einer Aufnahme der Regen. Die Wahl selbst bleibt gespeichert. */
const klingt = (wahl, mitNetz) => (!KLAENGE.includes(wahl) ? 'still' : waehlbar(mitNetz).includes(wahl) ? wahl : 'regen');
let ctx = null, laeuft = null;

// Am iPhone schweigt Web Audio bei „stumm“. Als „playback“ klingt es wie ein Video (ab iOS 17, D-217). Nur solange
// ein Klang läuft: sonst würde die App Musik aus anderen Apps unterbrechen, auch wenn sie selbst still ist.
const sitzung = (art) => { if (globalThis.navigator?.audioSession) navigator.audioSession.type = art; };

/** Muss aus einem Antippen heraus laufen, sonst bleibt das Gerät still. */
function wecken() {
  const A = globalThis.AudioContext || globalThis.webkitAudioContext;
  if (!A) return null;
  ctx = ctx || new A();
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

// Aufnahme in einem Stück laden und in Schleife spielen: so geht sie auch offline aus dem Zwischenspeicher
function aufnahme(art, ziel) {
  let quelle = null, ersatz = null, aus = false;
  (geladen[art] ||= fetch(DATEI[art]).then((r) => r.arrayBuffer()).then((b) => ctx.decodeAudioData(b))).then((puffer) => {
    if (aus) return;
    quelle = ctx.createBufferSource();
    quelle.buffer = puffer;
    quelle.loop = true;
    quelle.connect(ziel);
    quelle.start();
  }).catch(() => { // lässt sich nicht laden (kein Netz trotz Anzeige): Regen statt Stille
    delete geladen[art];
    if (aus) return;
    ziel.gain.value = LAUT.regen;
    ersatz = regen(ziel);
  });
  return () => { aus = true; quelle?.stop(); ersatz?.(); };
}

// Herzschlag wie im Mutterleib: zwei sehr tiefe, dumpfe Schläge in Ruhe, dazu fernes Rauschen. Ohne Kopfhörer kaum zu hören.
function puls(ziel) {
  const tief = ctx.createBiquadFilter();
  tief.type = 'lowpass';
  tief.frequency.value = 140;
  tief.connect(ziel);
  const puffer = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate), d = puffer.getChannelData(0);
  for (let i = 0, l = 0; i < d.length; i++) { l = (l + 0.02 * (Math.random() * 2 - 1)) / 1.02; d[i] = l * 3.5; }
  const quelle = ctx.createBufferSource(), fluss = ctx.createGain(), dumpf = ctx.createBiquadFilter();
  quelle.buffer = puffer;
  quelle.loop = true;
  dumpf.type = 'lowpass';
  dumpf.frequency.value = 170;
  fluss.gain.value = GRUNDRAUSCHEN;
  quelle.connect(dumpf).connect(fluss).connect(ziel);
  quelle.start();
  const schlag = (t, hz, stark) => {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.setValueAtTime(hz * 1.5, t);
    o.frequency.exponentialRampToValueAtTime(hz, t + 0.09);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(stark, t + 0.05);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.34);
    o.connect(g).connect(tief);
    o.start(t);
    o.stop(t + 0.36);
    fluss.gain.setValueAtTime(GRUNDRAUSCHEN, t);
    fluss.gain.linearRampToValueAtTime(GRUNDRAUSCHEN + 0.024 * stark, t + 0.18);
    fluss.gain.linearRampToValueAtTime(GRUNDRAUSCHEN, t + 0.6);
  };
  let naechster = ctx.currentTime + 0.1;
  const plane = () => {
    while (naechster < ctx.currentTime + 2.2) {
      schlag(naechster, 46, 0.9);
      schlag(naechster + 0.36, 38, 0.55);
      naechster += ABSTAND;
    }
  };
  plane();
  const takt = setInterval(plane, 250);
  return () => { clearInterval(takt); quelle.stop(); };
}

// Regen: gleichmäßiges Rauschen, darin viele einzelne Tropfen. Acht Sekunden in Schleife.
function regen(ziel) {
  const rate = ctx.sampleRate, puffer = ctx.createBuffer(1, rate * 8, rate), d = puffer.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * 0.22;
  for (let n = 0; n < 500; n++) {
    const ab = Math.floor(Math.random() * d.length), hz = 900 + Math.random() * 2600, stark = 0.1 + Math.random() ** 3 * 0.8;
    for (let i = 0; i < rate * 0.012; i++) d[(ab + i) % d.length] += Math.sin((2 * Math.PI * hz * i) / rate) * Math.exp(-i / (rate * 0.002)) * stark;
  }
  const quelle = ctx.createBufferSource(), hell = ctx.createBiquadFilter(), dumpf = ctx.createBiquadFilter();
  quelle.buffer = puffer;
  quelle.loop = true;
  hell.type = 'highpass';
  hell.frequency.value = 300;
  dumpf.type = 'lowpass';
  dumpf.frequency.value = 4500;
  quelle.connect(hell).connect(dumpf).connect(ziel);
  quelle.start();
  return () => quelle.stop();
}

/** Spielt den gewählten Klang; läuft er schon, bleibt er ungestört. */
function spiele(art) {
  if (laeuft?.art === art) return;
  stille();
  if (art === 'still' || !KLAENGE.includes(art)) return;
  sitzung('playback');
  if (!wecken()) return;
  const ziel = ctx.createGain();
  ziel.gain.value = LAUT[art] ?? 0.2;
  ziel.connect(ctx.destination);
  const aus = art === 'puls' ? puls(ziel) : art === 'regen' ? regen(ziel) : aufnahme(art, ziel);
  laeuft = { art, aus: () => { aus(); ziel.disconnect(); } };
}

function stille() {
  if (!laeuft) return;
  laeuft.aus();
  laeuft = null;
  sitzung('auto');
}

return { KLAENGE, waehlbar, klingt, wecken, spiele, stille };
})();
// src/util/atemkreis.js
M["src/util/atemkreis.js"] = (() => {
// Atemkreis „am Rand auflösen“: 4 Sekunden wachsen, der Rand wird dabei weich, 6 Sekunden zurück.

const EIN = 4, AUS = 6, GRUEN = '52,199,89';
const weich = (x) => x * x * (3 - 2 * x);
/** 0 = ausgeatmet, 1 = eingeatmet */
const fuelle = (sekunden) => {
  const p = sekunden % (EIN + AUS);
  return p < EIN ? weich(p / EIN) : 1 - weich((p - EIN) / AUS);
};
let bild = null;

function atemEnde() {
  if (bild !== null) globalThis.cancelAnimationFrame?.(bild);
  bild = null;
}

/** Zeichnet in die Leinwand, bis atemEnde(). `seit` = Sekunden seit Beginn, damit es nach einem Neuzeichnen weiterläuft. */
function atemStart(leinwand, seit) {
  atemEnde();
  const g = leinwand?.getContext?.('2d');
  if (!g) return;
  const M = leinwand.width / 2, R = M / 1.45, beginn = Date.now() - seit * 1000;
  const ruhig = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const male = () => {
    const f = ruhig ? 0.6 : fuelle((Date.now() - beginn) / 1000);
    const r = R * (0.55 + 0.45 * f), aus = 0.04 + f * 0.6, aussen = r * (1 + aus * 0.45);
    const v = g.createRadialGradient(M, M, r * (1 - aus), M, M, aussen);
    v.addColorStop(0, `rgba(${GRUEN},.38)`);
    v.addColorStop(1, `rgba(${GRUEN},0)`);
    g.clearRect(0, 0, leinwand.width, leinwand.height);
    g.fillStyle = v;
    g.beginPath();
    g.arc(M, M, aussen, 0, 2 * Math.PI);
    g.fill();
    if (!ruhig) bild = globalThis.requestAnimationFrame?.(male) ?? null;
  };
  male();
}

return { fuelle, atemEnde, atemStart };
})();
// src/teile/meditation.js
M["src/teile/meditation.js"] = (() => {
// Meditationsmomente unter „Jetzt“: die Pause mit Atemkreis und die geführten Momente unter „Ruhe“. Nichts wird gespeichert.
const { CONFIG } = M["src/config.js"];
const { t } = M["src/i18n/de.js"];
const { esc, pille } = M["src/util/html.js"];
const { waehlbar, klingt, wecken, spiele, stille } = M["src/util/klang.js"];
const { atemStart, atemEnde } = M["src/util/atemkreis.js"];

const SCHRITT_SEKUNDEN = 20;
const klang = (state) => klingt(state.settings.klang);
const uhr = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
const rest = (ende) => Math.max(0, Math.round((ende - Date.now()) / 1000));
const seit = (n) => Math.max(0, CONFIG.pauseSekunden - (n.timerEnde - Date.now()) / 1000);

// Der Kreis läuft ab Beginn durch; nach einem Neuzeichnen steigt er an derselben Stelle wieder ein
const kreis = (seitSekunden) => `<div class="atemfeld" aria-hidden="true"><canvas id="atem" width="360" height="360" data-seit="${seitSekunden.toFixed(1)}"></canvas></div>`;
const klangWahl = (state) => `<div class="s-mitte mt12"><div class="mute mb6">${t('klang.titel')}</div>${waehlbar().map((k) => pille('now:klang', { k }, t('klang.' + k), klang(state) === k)).join('')}${waehlbar().includes('amsel') ? '' : `<div class="mute">${t('klang.netz')}</div>`}</div>`;

function pause(state, n) {
  return `${kreis(seit(n))}<div class="s-mitte" id="timer" role="timer">${uhr(rest(n.timerEnde))}</div>
    <div class="s-mitte mute">${t('now.timer_text')}</div>
    <button class="mt12 block ghost" data-act="now:timerFertig">${t('now.timer_vorbei')}</button>
    ${klangWahl(state)}`;
}

/** Die angeleiteten Momente, die unter einem Angebot zur Wahl stehen. */
const angeleitet = (art) => (art.gefuehrt?.length
  ? `<div class="mt12 mute">${t('meditation.angeleitet')}</div><div class="row wrap">${art.gefuehrt.map((m) => `<button class="ghost" data-act="now:gefuehrt" data-id="${esc(m.id)}">${esc(m.t)}</button>`).join('')}</div>`
  : '');

const finde = (arten, id) => arten.flatMap((a) => a.gefuehrt || []).find((m) => m.id === id);

function gefuehrt(state, inhalte, n) {
  const m = finde(inhalte.einladung, n.meditation);
  if (!m || n.teil >= m.schritte.length) {
    return `<h2>${t('meditation.ende')}</h2><button class="mt12 block" data-act="now:fertig">${t('now.schliessen')}</button>`;
  }
  return `<span class="tag">${esc(m.t)}</span>${kreis(n.teil * SCHRITT_SEKUNDEN + SCHRITT_SEKUNDEN - rest(n.teilEnde))}
    <p class="s-mitte" aria-live="assertive"><b>${esc(m.schritte[n.teil])}</b></p>
    <div class="s-mitte mute">${t('now.schritt_von', { n: n.teil + 1, m: m.schritte.length })}</div>
    <button class="mt12 block ghost" data-act="now:teilWeiter">${t('meditation.weiter')}</button>
    ${klangWahl(state)}<div class="s-mitte"><button class="link" data-act="now:fertig">${t('meditation.genug')}</button></div>`;
}

const naechsterTeil = ({ ui, setUi }) => {
  setUi({ now: { ...ui.now, teil: ui.now.teil + 1, teilEnde: Date.now() + SCHRITT_SEKUNDEN * 1000 } });
};

const meditationAktionen = {
  gefuehrt: ({ ui, setUi }, el) => {
    wecken();
    setUi({ now: { ...ui.now, einladung: null, schritt: 'gefuehrt', meditation: el.dataset.id, teil: 0, teilEnde: Date.now() + SCHRITT_SEKUNDEN * 1000 } });
    globalThis.scrollTo?.(0, 0);
  },
  teilWeiter: (c) => naechsterTeil(c),
  klang: ({ store, zeichne }, el) => {
    wecken(); // aus dem Antippen heraus, sonst bleibt das Gerät still
    store.update((s) => { s.settings.klang = el.dataset.k; }, { silent: true });
    zeichne();
  },
  timerFertig: ({ ui, setUi }) => { beenden(); setUi({ now: { ...ui.now, schritt: 'danach' } }); },
};

let timerId = null;

/** Stoppt Uhr, Kreis und Klang. */
function beenden() {
  clearInterval(timerId);
  timerId = null;
  atemEnde();
  stille();
}

/** Nach jedem Zeichnen: Uhr und Klang passend zum Schritt laufen lassen. */
function takt(c) {
  const { ui, state, setUi, toast } = c, n = ui.now;
  clearInterval(timerId);
  timerId = null;
  const inPause = n?.schritt === 'timer', gefuehrtLaeuft = n?.schritt === 'gefuehrt';
  if (ui.ansicht !== 'now' || (!inPause && !gefuehrtLaeuft)) { atemEnde(); stille(); return; }
  spiele(klang(state));
  const leinwand = document.getElementById('atem');
  if (leinwand) atemStart(leinwand, Number(leinwand.dataset.seit));
  const tick = () => {
    // Die Ansicht wurde verlassen, ohne neu zu takten: Uhr, Kreis und Klang anhalten
    if (!ui.now || ui.ansicht !== 'now') { beenden(); return; }
    if (gefuehrtLaeuft) {
      const m = finde(c.inhalte.einladung, n.meditation);
      if (m && n.teil < m.schritte.length && rest(n.teilEnde) <= 0) naechsterTeil(c);
      return;
    }
    const r = rest(n.timerEnde), el = document.getElementById('timer');
    if (el) el.textContent = uhr(r);
    if (r <= 0) { beenden(); toast(t('now.timer_vorbei_toast')); setUi({ now: { ...n, schritt: 'danach' } }); }
  };
  tick();
  timerId = setInterval(tick, 1000);
}

return { SCHRITT_SEKUNDEN, pause, angeleitet, gefuehrt, meditationAktionen, beenden, takt };
})();
// src/teile/verantwortung.js
M["src/teile/verantwortung.js"] = (() => {
// Begleitung durch die Schritte zur Verantwortung („Es ist etwas passiert“). Nichts daraus landet im Speicher.
const { esc } = M["src/util/html.js"];

/** Die eigene Karte oben auf „Jetzt“. */
const karte = (V) => `<div class="card"><span class="tag">${esc(V.karte.marke)}</span><h2>${esc(V.karte.titel)}</h2>
  <p>${esc(V.karte.satz)}</p><button class="block" data-act="now:begleiten">${esc(V.karte.knopf)}</button></div>`;

function begleitung(V, n) {
  const genug = `<button class="link" data-act="now:fertig">${esc(V.genug)}</button>`;
  if (n.schritt === 'rp_vorstellung') {
    return `<h2>${esc(V.vorstellung.titel)}</h2>${V.vorstellung.text.map((x) => `<p>${esc(x)}</p>`).join('')}
      <button class="mt12 block" data-act="now:rpWahl">${esc(V.vorstellung.los)}</button>${genug}`;
  }
  const phase = V.phasen.find((x) => x.id === n.phase);
  const tun = V.phasen.flatMap((x) => x.optionen || []).find((o) => o.id === n.tun);
  if (n.schritt === 'rp_tun' && tun) {
    const zurueck = `<button class="link" data-act="now:rpPhase" data-id="verantwortung">${esc(V.andereHandlung)}</button>`;
    return tun.frage
      ? `<h2>${esc(tun.titel)}</h2><label for="at">${esc(tun.frage)}</label><textarea id="at" data-input="now:ausrutscherText">${esc(n.ausrutscherText)}</textarea>
        <button class="mt12 block" data-act="now:ende">${esc(V.fertig)}</button>${zurueck}`
      : `<h2>${esc(tun.titel)}</h2><p>${esc(tun.text)}</p><button class="mt12 block" data-act="now:fertig">${esc(V.fertig)}</button>${zurueck}`;
  }
  if (n.schritt === 'rp_wahl' || !phase) {
    return `<h2>${esc(V.frage)}</h2>${V.phasen.map((x) => `<button class="opt" data-act="now:rpPhase" data-id="${esc(x.id)}">${esc(x.satz)}</button>`).join('')}
      <div class="mute">${esc(V.still)}</div>${genug}`;
  }
  return `<span class="tag">${esc(phase.name)}</span><div class="quote">${esc(phase.satz)}</div>
    <p>${esc(phase.willkommen)}</p><p><b>${esc(phase.einladung)}</b></p>
    ${(phase.optionen || []).map((o) => `<button class="opt" data-act="${o.essen ? 'now:essenEintragen' : 'now:rpTun'}" data-id="${esc(o.id)}">${esc(o.titel)}</button>`).join('')}
    ${phase.naechste ? `<button class="mt12 block" data-act="now:rpPhase" data-id="${esc(phase.naechste)}">${esc(V.weiter)}</button>` : ''}
    <button class="mt8 block ghost" data-act="now:rpWahl">${esc(V.andere)}</button>${phase.genug ? genug.replace(esc(V.genug), esc(phase.genug)) : genug}`;
}

const zeige = ({ ui, setUi }, patch) => { setUi({ now: { ...ui.now, ...patch } }); globalThis.scrollTo?.(0, 0); };

const begleitAktionen = {
  begleiten: (c) => zeige(c, { situation: 'ausrutscher', schritt: 'rp_vorstellung', ausrutscherText: '' }),
  rpTun: (c, el) => zeige(c, { schritt: 'rp_tun', tun: el.dataset.id }),
  rpWahl: (c) => zeige(c, { schritt: 'rp_wahl', phase: null }),
  rpPhase: (c, el) => zeige(c, { schritt: 'rp_phase', phase: el.dataset.id }),
};

return { karte, begleitung, begleitAktionen };
})();
// src/rules/hunger.js
M["src/rules/hunger.js"] = (() => {
// Hunger in drei Stufen (Wunsch der Nutzerin, 2026-12-06). Alle Vorschläge nennen Portion und Kalorien.
//  Stufe 1: Was dein Körper braucht: Lebensmittel, die die heutigen Nährstoff-Lücken am besten pro Kalorie füllen.
//  Stufe 2: Wenn immer noch Hunger: möglichst sättigend bei wenig Kalorien (Eiweiß, Ballaststoffe, viel Volumen).
//  Stufe 3: Wenn dann immer noch Hunger: größtmöglicher Genuss bei wenig Kalorien.
// Die Sättigung ist ein einfacher Näherungswert aus den Daten (kein Messwert); der Genuss eine Einschätzung (docs/12).

const { CONFIG } = M["src/config.js"];
const { NAEHR_IDS, naehrMenge } = M["src/rules/naehrstoffe.js"];

const nutzbar = (f) =>
  f.naehrstoffe && f.art !== 'getraenk' && !CONFIG.planer.ausgeschlosseneKategorien.includes(f.kategorie) &&
  !CONFIG.planer.ausgeschlosseneIds.includes(f.id) && (f.naehrstoffe.natrium ?? 0) <= CONFIG.planer.maxNatriumPro100g;

const erstePortion = (f) => f.portionen[0];
const kcalPortion = (f, p = erstePortion(f)) => (f.kcal100 * p.menge) / 100;
const einBissen = (f) => f.portionen.reduce((a, b) => (kcalPortion(f, b) < kcalPortion(f, a) ? b : a));

function ergebnis(f, p, extra = {}) {
  return { id: f.id, name: f.name, portion: p.label, gramm: p.menge, kcal: Math.round(kcalPortion(f, p)), ...extra };
}

/** Prozentrang eines Werts in einer Liste (0 bis 1). */
const rang = (liste, wert) => liste.filter((x) => x <= wert).length / liste.length;

/**
 * Stufe 1: Lebensmittel, die heute noch fehlende Nährstoffe pro Kalorie am besten füllen.
 * @param {Array<object>} foods  @param {Record<string, number>} luecke  Anteile 0 bis 1 aus luecken()
 */
function stufe1(foods, luecke, n = 5) {
  const ziele = CONFIG.naehrstoffziele;
  const bewertet = foods.filter(nutzbar).map((f) => {
    const p = erstePortion(f);
    const beitrag = {};
    let summe = 0;
    for (const nid of NAEHR_IDS) {
      const anteil = Math.min(luecke[nid] ?? 0, naehrMenge(f, nid, p.menge) / ziele[nid].ziel);
      beitrag[nid] = anteil;
      summe += anteil;
    }
    const grund = Object.entries(beitrag).filter(([, a]) => a > 0.03).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([nid]) => ziele[nid].label);
    return { f, p, score: summe / Math.max(kcalPortion(f, p), 15), grund };
  }).filter((x) => x.score > 0 && x.grund.length);
  bewertet.sort((a, b) => b.score - a.score || a.f.id.localeCompare(b.f.id));
  return bewertet.slice(0, n).map((x) => ergebnis(x.f, x.p, { grund: x.grund }));
}

/** Sättigungs-Näherung: Eiweiß und Ballaststoffe pro Kalorie plus Volumen pro Kalorie (Prozentränge, gemittelt). */
function stufe2(foods, n = 5) {
  const kand = foods.filter(nutzbar).filter((f) => f.kcal100 >= 10);
  const satt = kand.map((f) => ((f.naehrstoffe.eiweiss ?? 0) + 2 * (f.naehrstoffe.ballaststoffe ?? 0)) / f.kcal100);
  const vol = kand.map((f) => 1 / f.kcal100);
  const bewertet = kand.map((f, i) => ({ f, score: (rang(satt, satt[i]) + rang(vol, vol[i])) / 2, p: erstePortion(f) }))
    .filter((x) => kcalPortion(x.f, x.p) >= 20);
  bewertet.sort((a, b) => b.score - a.score || a.f.id.localeCompare(b.f.id));
  return bewertet.slice(0, n).map((x) => ergebnis(x.f, x.p));
}

/** Genuss pro Kalorie: Einschätzung (1 bis 5) geteilt durch die Kalorien der kleinsten sinnvollen Portion. */
function stufe3(foods, n = 5, mindestGenuss = 4) {
  const bewertet = foods.filter((f) => f.genuss >= mindestGenuss && f.art !== 'getraenk').map((f) => {
    const p = einBissen(f);
    return { f, p, score: (f.genuss * 10) / Math.max(kcalPortion(f, p), 15) };
  });
  bewertet.sort((a, b) => b.score - a.score || a.f.id.localeCompare(b.f.id));
  return bewertet.slice(0, n).map((x) => ergebnis(x.f, x.p, { genuss: x.f.genuss }));
}

return { stufe1, stufe2, stufe3 };
})();
// src/teile/einladung.js
M["src/teile/einladung.js"] = (() => {
// „Du bist eingeladen“, Einschub-Angebot und die Vorschläge bei „Jetzt“.

const { CONFIG } = M["src/config.js"];
const { t } = M["src/i18n/de.js"];
const { esc } = M["src/util/html.js"];
const { heute, diffTage } = M["src/util/date.js"];
const { icon } = M["src/util/icons.js"];
const { stufe } = M["src/rules/wochenblick.js"];
const { hashText } = M["src/rules/zufall.js"];
const { angeleitet } = M["src/teile/meditation.js"];

/** Leere eigene Strategie, so wie sie gespeichert wird. */
const neueStrategie = () => ({ id: 's-' + Date.now().toString(36), titel: '', typ: 'glueck', situationen: [], dauer_min: null, notiz: '', herkunft: 'eigen', favorit: false, nutzungen: [] });

/** Strategie aus einer Startidee (content/ideen). */
const ausIdee = (i) => ({ ...neueStrategie(), titel: i.titel, typ: i.typ, situationen: i.situationen, dauer_min: i.dauer_min, herkunft: 'vorschlag' });

function passende(state, sit) {
  const alle = state.strategien;
  const trifft = (s) => !sit || s.situationen?.includes(sit) || ((sit === 'heisshunger' || sit === 'hunger') && s.situationen?.includes('stress'));
  const liste = alle.filter(trifft);
  return [...(liste.length ? liste : alle)].sort((a, b) => (b.favorit ? 1 : 0) - (a.favorit ? 1 : 0)).slice(0, 3);
}

function kommentarStufe(state) {
  const tage = state.settings.startdatum ? diffTage(state.settings.startdatum, heute()) : 0;
  let stufe = 0;
  CONFIG.kommentarStufen.forEach((ab, i) => { if (tage >= ab) stufe = i; });
  return stufe;
}

function hungerBand(h) {
  return h <= 3 ? 'niedrig' : h <= 6 ? 'mittel' : 'hoch';
}

// „Du bist eingeladen“: nur Angebote. Keine Frage nach dem Grund, keine Nachfrage hinterher, nichts wird gespeichert.
const ZEICHEN = { ruhe: 'sofa', trost: 'mond', gesellschaft: 'sprechblase', machen: 'stern', leckeres: 'teller' };

function einladung(arten) {
  return `<div class="card"><h2>${t('einladung.titel')}</h2><div class="mute">${t('einladung.text')}</div>
    ${arten.map((a) => `<button class="opt" data-act="now:einladen" data-id="${a.id}">${icon(ZEICHEN[a.id], { groesse: 24 })} <span><b>${esc(a.titel)}</b><br><span class="mute">${esc(a.kurz)}</span></span></button>`).join('')}</div>`;
}

// Einschübe (docs/13): Rückschlag, Reise, Feier. Der Dialog selbst gehört zu „Heute“ (home.js).
const EINSCHUB_ZEICHEN = { rueckschlag: 'regen', reise: 'landkarte', feier: 'konfetti', teller: 'sprechblase', dose: 'keks', viele: 'leute' };

function einschubAngebot(einschuebe, aktiv) {
  return `<div class="card"><h2>${t('einschub.wahl')}</h2><div class="mute">${t('einschub.wartet_wahl')}</div>
    ${einschuebe.map((e) => `<button class="opt" data-act="home:einschubOeffnen" data-id="${esc(e.id)}">${icon(EINSCHUB_ZEICHEN[e.id], { groesse: 24 })} <span><b>${esc(e.name)}</b><br><span class="mute">${esc(aktiv === e.id ? t('einschub.angeheftet') : e.unter)}</span></span></button>`).join('')}</div>`;
}

function angebot(art, nr, seed) {
  const start = ((hashText(`einladung-${art.id}-${heute()}`) + (seed || 0)) >>> 0) % art.ideen.length; // hashText kann negativ sein
  const idee = art.ideen[(start + nr) % art.ideen.length];
  return `<div class="card"><span class="tag">${esc(art.titel)}</span><h2 class="mt6">${esc(idee.t)}</h2><p>${esc(idee.x)}</p>
    <button class="block" data-act="now:annehmen">${t('einladung.mach_ich')}</button>
    <button class="mt8 block ghost" data-act="now:anderes_angebot">${t('einladung.anderes')}</button>
    <button class="link block" data-act="now:ablehnen">${t('einladung.zurueck')}</button>${angeleitet(art)}</div>`;
}

return { neueStrategie, ausIdee, passende, kommentarStufe, hungerBand, ZEICHEN, einladung, EINSCHUB_ZEICHEN, einschubAngebot, angebot };
})();
// src/views/now.js
M["src/views/now.js"] = (() => {
// Ansicht "Gerade jetzt": geführter Weg in schwierigen Momenten (docs/07-situative-begleitung.md).
// Dreischritt: Was erlebst du gerade? – Was ist dir jetzt wichtig? – Was wählst du?
// Immer ein Ausweg ohne Schuld; Essen ist eine gleichwertige Option (SB-11).

const { neuerEintrag, mahlzeitZur } = M["src/teile/essen-eintragen.js"];
const { losFeld, tagEingaben } = M["src/teile/tag.js"];
const { pause, gefuehrt, takt, beenden, meditationAktionen } = M["src/teile/meditation.js"];
const { karte, begleitung, begleitAktionen } = M["src/teile/verantwortung.js"];
const { CONFIG } = M["src/config.js"];
const { t } = M["src/i18n/de.js"];
const { esc, pille } = M["src/util/html.js"];
const { heute, weihnachtsfassung } = M["src/util/date.js"];
const { icon } = M["src/util/icons.js"];
const { wecken } = M["src/util/klang.js"];
const { stufe1, stufe2, stufe3 } = M["src/rules/hunger.js"];
const { tagesSumme, luecken, foodsNachId } = M["src/rules/naehrstoffe.js"];
const { beidesStimmt, beidesAktionen } = M["src/teile/weihnachten.js"];
const { ausIdee, einladung, einschubAngebot, angebot, passende, kommentarStufe, hungerBand } = M["src/teile/einladung.js"];

const neu = () => ({ schritt: 'start', situation: null, hunger: 5, gefuehl: null, energie: null, wichtig: null, wichtigText: '', wahl: null, strategieId: null, timerEnde: null, wirkung: null, ausrutscherText: '', phase: null });

function render({ state, inhalte, ui }) {
  const n = (ui.now = ui.now || neu());
  const S = inhalte.situationen;
  const sit = S.situationen.find((x) => x.id === n.situation);
  const kopf = (nr, titel) => `<div class="step">${nr ? t('now.schritt', { n: nr }) : ''}</div><h2>${titel}</h2>`;
  const arten = inhalte.einladung || [];
  const eingeladen = n.schritt === 'start' && arten.find((a) => a.id === n.einladung);
  if (eingeladen) return angebot(eingeladen, n.angebot || 0, state.settings.seed);
  let inhalt = '';

  if (n.schritt === 'start') {
    inhalt = `<h2>${t('now.titel')}</h2><div class="mute">${t('now.einleitung')}</div>` +
      S.situationen.filter((s) => s.id !== 'ausrutscher').map((s) => `<button class="opt" data-act="now:situation" data-id="${s.id}">${icon(s.symbol, { groesse: 24 })} <span>${esc(s.titel)}</span></button>`).join('') +
      `<button class="link" data-act="now:ohneSituation">${t('now.ohne_situation')}</button>${losFeld(state)}`;
  } else if (n.schritt === 'kommentar') {
    const K = S.kommentar, st = K.stufen[Math.min(kommentarStufe(state), K.stufen.length - 1)];
    const eigene = state.strategien.filter((s) => s.situationen?.includes('kommentar') || ['ventil', 'energie', 'beruhigen'].includes(s.typ)).slice(0, 3);
    const ideen = !eigene.length ? inhalte.ideen.filter((i) => i.situationen.includes('kommentar')).slice(0, 3) : [];
    inhalt = `${kopf(0, esc(sit?.titel || ''))}<div class="quote"><b>${esc(st.titel)}</b><br>${esc(st.text)}</div>
      <h3 class="mt14">${t('now.kommentar_danach')}</h3><div class="mute">${esc(K.auffangen)}</div>
      ${eigene.map((s) => `<div class="entry"><div class="grow"><b>${esc(s.titel)}</b><div class="mute">${esc(t('typ.s.' + s.typ))}${s.dauer_min ? ' · ' + s.dauer_min + ' min' : ''}</div></div></div>`).join('')}
      ${ideen.map((i) => `<div class="entry"><div class="grow"><b>${esc(i.titel)}</b><div class="mute">${t('now.idee')}</div></div></div>`).join('')}
      <button class="mt12 block" data-act="now:ende">${t('now.fertig')}</button>`;
  } else if (n.schritt.startsWith('rp_')) {
    inhalt = begleitung(inhalte.verantwortung, n);
  } else if (n.schritt === 'erleben') {
    inhalt = `${sit ? `<div class="mute">${esc(sit.einstieg)}</div>` : ''}${kopf(1, t('now.erleben'))}
      ${n.hunger === null
        ? `<label>${t('now.hunger')}</label><div class="quote" id="hh">${esc(S.hunger.nichtGespuert)}</div><button class="link" data-act="now:hungerWieder">${t('now.hunger_doch')}</button>`
        : `<label for="hunger">${t('now.hunger')}: <b id="hv">${n.hunger}</b> (${esc(S.hunger.skala[0])} … ${esc(S.hunger.skala[1])})</label>
      <input id="hunger" type="range" min="1" max="10" value="${n.hunger}" data-input="now:hunger">
      <div class="quote" id="hh">${esc(S.hunger.hinweise[hungerBand(n.hunger)])}</div>
      <button class="ghost" data-act="now:hungerNichts">${t('now.hunger_nichts')}</button>`}
      <label>${t('now.gefuehl')}</label><div>${S.gefuehle.map((g) => pille('now:gefuehl', { g }, esc(g), n.gefuehl === g)).join('')}</div>
      <label>${t('now.energie')}</label><div>${S.energie.map((g) => pille('now:energie', { g }, esc(g), n.energie === g)).join('')}</div>
      <button class="mt12 block" data-act="now:weiter" data-s="wichtig">${t('now.weiter')}</button>`;
  } else if (n.schritt === 'wichtig') {
    inhalt = `${kopf(2, t('now.wichtig'))}<div>${S.wichtig.map((g) => pille('now:wichtig', { g }, esc(g), n.wichtig === g)).join('')}</div>
      <label for="wt">${t('now.eigenes_wort')}</label><input id="wt" value="${esc(n.wichtigText)}" data-input="now:wichtigText">
      <button class="mt12 block" data-act="now:weiter" data-s="waehlen">${t('now.weiter')}</button>`;
  } else if (n.schritt === 'waehlen') {
    const eigene = passende(state, n.situation);
    const ideen = !state.strategien.length ? inhalte.ideen.filter((i) => !n.situation || i.situationen.includes(n.situation) || i.situationen.includes('stress')).slice(0, 3) : [];
    inhalt = `${kopf(3, t('now.waehlen'))}
      ${n.wichtig || n.wichtigText ? `<div class="mute">${t('now.dir_wichtig', { w: esc(n.wichtigText || n.wichtig) })}</div>` : ''}
      <button class="opt" data-act="now:wahl" data-w="essen"><b>${esc(S.optionen.essen.titel)}</b><div class="mute">${esc(S.optionen.essen.text)}</div></button>
      ${eigene.map((s) => `<button class="opt" data-act="now:wahl" data-w="strategie" data-id="${esc(s.id)}"><b>${esc(s.titel)}</b><div class="mute">${esc(t('typ.s.' + s.typ))}${s.dauer_min ? ' · ' + s.dauer_min + ' min' : ''}</div></button>`).join('')}
      ${ideen.map((i) => `<button class="opt" data-act="now:wahl" data-w="idee" data-id="${esc(i.id)}"><b>${esc(i.titel)}</b><div class="mute">${t('now.idee')}</div></button>`).join('')}
      <button class="opt" data-act="now:wahl" data-w="pause"><b>${esc(S.optionen.pause.titel)}</b><div class="mute">${esc(S.optionen.pause.text)}</div></button>
      <button class="opt" data-act="now:wahl" data-w="anderes"><b>${esc(S.optionen.anderes.titel)}</b><div class="mute">${esc(S.optionen.anderes.text)}</div></button>`;
  } else if (n.schritt === 'essen') {
    const foods = inhalte.lebensmittel, stufe = n.stufe || 1;
    const liste = stufe === 1 ? stufe1(foods, luecken(tagesSumme(state.eintraege[heute()] || [], foodsNachId([...foods, ...state.eigeneLebensmittel])))) : stufe === 2 ? stufe2(foods) : stufe3(foods);
    inhalt = `${kopf(0, t('hunger.stufe' + stufe))}<div class="mute">${t('hunger.stufe' + stufe + '_text')}</div>
      ${liste.map((x) => `<div class="entry"><div class="grow"><b>${esc(x.name)}</b><div class="mute">${esc(x.portion)} · ${x.kcal} kcal${x.grund ? ' · ' + t('hunger.grund', { n: x.grund.join(', ') }) : ''}</div></div><button class="ghost" data-act="now:essenWaehlen" data-id="${esc(x.id)}">${t('hunger.eintragen')}</button></div>`).join('')}
      <div class="mt8 mute">${t('hunger.hinweis')}</div>
      <div class="mt12 row wrap">${stufe < 3 ? `<button class="grow" data-act="now:stufeWeiter">${t('hunger.noch')}</button>` : `<div class="mute grow">${t('hunger.ende')}</div>`}<button class="ghost" data-act="now:essenFertig">${t('hunger.reicht')}</button></div>`;
  } else if (n.schritt === 'timer') {
    inhalt = `${kopf(0, t('now.timer_titel'))}${pause(state, n)}`;
  } else if (n.schritt === 'gefuehrt') {
    inhalt = gefuehrt(state, inhalte, n);
  } else if (n.schritt === 'danach') {
    const w = n.wahl === 'essen' ? `<button class="mb8 ghost block" data-act="now:essenEintragen">${t('now.essen_eintragen')}</button>` : '';
    inhalt = `${kopf(0, esc(S.danach.frage))}${w}${S.danach.antworten.map(([k, l]) => `<button class="opt" data-act="now:wirkung" data-k="${k}">${esc(l)}</button>`).join('')}`;
  } else if (n.schritt === 'ende') {
    const text = S.abschluss[(new Date().getDate()) % S.abschluss.length];
    inhalt = `<h2>${esc(text)}</h2>${n.wirkung === 'gleich' || n.wirkung === 'staerker' ? `<div class="quote">${t('now.nochmal_text')}</div><button class="ghost block" data-act="now:nochmal">${t('now.nochmal')}</button>` : ''}
      <div class="mt12 row wrap"><button class="grow" data-act="now:merken">${t('now.merken')}</button><button class="ghost grow" data-act="now:fertig">${t('now.schliessen')}</button></div>`;
  }
  const start = n.schritt === 'start', weih = weihnachtsfassung(ui);
  // „Gerade jetzt“ steht oben, die Einladung folgt darunter
  return (start ? karte(inhalte.verantwortung) : '') + `<div class="card">${inhalt}</div>` + (start && arten.length ? einladung(arten) : '')
    + (start && inhalte.einschuebe?.length ? einschubAngebot([...inhalte.einschuebe, ...(weih ? inhalte.weihnachten?.einschuebe || [] : [])], state.einschub?.id) : '')
    + (start && weih ? beidesStimmt(inhalte, ui) : '');
}

/** Über die Navigation geöffnet beginnt „Jetzt“ von vorn. */
const beimOeffnen = (ui) => { ui.now = null; };
const beimNavigieren = () => beenden();

const actions = {
  ...beidesAktionen,
  einladen: ({ ui, setUi }, el) => { setUi({ now: { ...(ui.now || neu()), einladung: el.dataset.id, angebot: 0 } }); window.scrollTo(0, 0); },
  anderes_angebot: ({ ui, setUi }) => setUi({ now: { ...ui.now, angebot: (ui.now.angebot || 0) + 1 } }),
  ablehnen: ({ ui, setUi }) => setUi({ now: { ...ui.now, einladung: null } }),
  annehmen: ({ setUi, toast }) => { toast(t('einladung.viel_freude')); setUi({ ansicht: 'home', now: null }); window.scrollTo(0, 0); },
  situation: ({ ui, setUi }, el) => {
    const id = el.dataset.id;
    setUi({ now: { ...(ui.now || neu()), situation: id, schritt: id === 'kommentar' ? 'kommentar' : 'erleben' } });
  },
  ...begleitAktionen,
  ohneSituation: ({ ui, setUi }) => setUi({ now: { ...(ui.now || neu()), schritt: 'erleben' } }),
  hungerNichts: ({ ui, setUi }) => setUi({ now: { ...ui.now, hunger: null } }),
  hungerWieder: ({ ui, setUi }) => setUi({ now: { ...ui.now, hunger: 5 } }),
  gefuehl: ({ ui, setUi }, el) => setUi({ now: { ...ui.now, gefuehl: ui.now.gefuehl === el.dataset.g ? null : el.dataset.g } }),
  energie: ({ ui, setUi }, el) => setUi({ now: { ...ui.now, energie: ui.now.energie === el.dataset.g ? null : el.dataset.g } }),
  wichtig: ({ ui, setUi }, el) => setUi({ now: { ...ui.now, wichtig: ui.now.wichtig === el.dataset.g ? null : el.dataset.g } }),
  weiter: ({ ui, setUi }, el) => setUi({ now: { ...ui.now, schritt: el.dataset.s } }),
  wahl: ({ ui, setUi, store, state, inhalte }, el) => {
    const w = el.dataset.w;
    const n = { ...ui.now, wahl: w, strategieId: el.dataset.id || null };
    if (w === 'idee') { // Startidee in die eigene Liste übernehmen
      const i = inhalte.ideen.find((x) => x.id === el.dataset.id);
      store.update((s) => { s.strategien.push(ausIdee(i)); }, { silent: true });
      n.strategieId = store.get().strategien.at(-1).id;
    }
    if (w === 'pause') { wecken(); n.timerEnde = Date.now() + CONFIG.pauseSekunden * 1000; n.schritt = 'timer'; }
    else if (w === 'essen') { n.schritt = 'essen'; n.stufe = 1; }
    else n.schritt = 'danach';
    setUi({ now: n });
  },
  stufeWeiter: ({ ui, setUi }) => setUi({ now: { ...ui.now, stufe: Math.min(3, (ui.now.stufe || 1) + 1) } }),
  essenFertig: ({ ui, setUi }) => setUi({ now: { ...ui.now, schritt: 'danach' } }),
  essenWaehlen: ({ state, inhalte, setUi, ui }, el) => {
    const f = [...state.eigeneLebensmittel, ...inhalte.lebensmittel].find((x) => x.id === el.dataset.id);
    if (!f) return;
    setUi({ ansicht: 'diary', now: null, tag: heute(), modal: neuerEintrag(mahlzeitZur(), { pick: f, portionIdx: 0, mul: 1, warum: 'hunger' }) });
  },
  ...meditationAktionen,
  essenEintragen: ({ setUi }) => { beenden(); setUi({ ansicht: 'diary', now: null, tag: heute(), modal: neuerEintrag('sn') }); },
  wirkung: ({ ui, setUi, store }, el) => {
    const k = el.dataset.k, n = { ...ui.now, wirkung: k, schritt: 'ende' };
    if (n.strategieId) {
      store.update((s) => {
        const st = s.strategien.find((x) => x.id === n.strategieId);
        if (st) (st.nutzungen = st.nutzungen || []).push({ datum: heute(), wirkung: k });
      }, { silent: true });
    }
    setUi({ now: n });
  },
  nochmal: ({ ui, setUi }) => setUi({ now: { ...ui.now, schritt: 'waehlen', wahl: null, wirkung: null, strategieId: null } }),
  merken: ({ ui, store, setUi, toast }) => {
    const n = ui.now;
    store.update((s) => { s.begleitung.push({ datum: heute(), situation: n.situation, hunger: n.hunger, gefuehl: n.gefuehl, energie: n.energie, wichtig: n.wichtigText || n.wichtig, wahl: n.wahl, strategieId: n.strategieId, wirkung: n.wirkung, text: n.ausrutscherText || null }); }, { silent: true });
    toast(t('now.gemerkt'));
    setUi({ ansicht: 'home', now: null });
  },
  ende: ({ ui, setUi }) => setUi({ now: { ...ui.now, schritt: 'ende' } }),
  fertig: ({ setUi }) => { beenden(); setUi({ ansicht: 'home', now: null }); },
};

const inputs = {
  ...tagEingaben,
  hunger: ({ ui, inhalte }, el) => { // ohne Neuzeichnen, damit der Regler nicht springt
    ui.now.hunger = +el.value;
    document.getElementById('hv').textContent = el.value;
    document.getElementById('hh').textContent = inhalte.situationen.hunger.hinweise[hungerBand(+el.value)];
  },
  wichtigText: ({ ui }, el) => { ui.now.wichtigText = el.value; },
  ausrutscherText: ({ ui }, el) => { ui.now.ausrutscherText = el.value; },
};

const nachRender = takt;

return { render, beimOeffnen, beimNavigieren, actions, inputs, nachRender };
})();
// src/views/learn.js
M["src/views/learn.js"] = (() => {
// Lektionsdialog: Mikro-Lektionen mit Kontrollfrage (LE-1, LE-3). Geöffnet von „Heute“; die Rubrik „Lernen“ gibt es seit D-236 nicht mehr.

const { t } = M["src/i18n/de.js"];
const { esc, sheet } = M["src/util/html.js"];
const { heute } = M["src/util/date.js"];
const { icon } = M["src/util/icons.js"];

function renderModal({ inhalte, ui }) {
  const m = ui.modal, l = inhalte.lektionen.find((x) => x.id === m.id), n = l.karten.length;
  let body;
  if (m.i < n) {
    body = `<div class="slide">${esc(l.karten[m.i])}</div><div class="mv12 prog"><i style="width:${((m.i + 1) / (n + 1)) * 100}%"></i></div>
      <div class="row">${m.i > 0 ? `<button class="ghost" data-act="learn:zurueck">${t('learn.zurueck')}</button>` : ''}<button class="grow" data-act="learn:weiter">${t('learn.weiter')}</button></div>`;
  } else {
    body = `<h3>${esc(l.frage)}</h3>` + l.optionen.map((o, i) =>
      `<button class="opt ${m.antwort == null ? '' : i === l.richtig ? 'ok' : i === m.antwort ? 'bad' : ''}" data-act="learn:antwort" data-i="${i}" ${m.antwort != null ? 'disabled' : ''}>${esc(o)}</button>`).join('') +
      (m.antwort != null ? `<div class="quote">${esc(l.erklaerung)}</div>${l.beleg ? `<p class="mute">${t('learn.beleg')} <a href="${esc(l.beleg_url)}" target="_blank" rel="noopener noreferrer">${esc(l.beleg)}</a></p>` : ''}<button class="block" data-act="learn:fertig">${t('learn.fertig')}</button>` : '');
  }
  return sheet(`${icon(l.symbol, { groesse: 22 })} ${esc(l.titel)}`, `<div class="mt12">${body}</div>`, 'learn:schliessen');
}

const actions = {
  weiter: ({ ui, setUi }) => setUi({ modal: { ...ui.modal, i: ui.modal.i + 1 } }),
  zurueck: ({ ui, setUi }) => setUi({ modal: { ...ui.modal, i: ui.modal.i - 1 } }),
  antwort: ({ ui, setUi }, el) => setUi({ modal: { ...ui.modal, antwort: +el.dataset.i } }),
  fertig: ({ store, ui, setUi, state }) => {
    const id = ui.modal.id;
    if (!state.fortschritt.lektionen[id]) store.update((s) => { s.fortschritt.lektionen[id] = heute(); }, { silent: true });
    setUi({ modal: null });
  },
  schliessen: ({ setUi }) => setUi({ modal: null }),
};

return { renderModal, actions };
})();
// src/rules/verlauf.js
M["src/rules/verlauf.js"] = (() => {
// Verlauf unter „Ich“: je Tag Stimmung, Kalorien, Wirkung, Gewicht, Taillenumfang und was los war. Reine Funktionen.
// Ein Tag ohne Angabe ist null, nie 0.

const { addTage, diffTage } = M["src/util/date.js"];

/** Wählbare Zeiträume in Tagen; „alles“ reicht bis zum ersten Eintrag. Schnitt: über wie viele Tage geglättet wird. */
const ZEITRAEUME = {
  woche: { tage: 7, schnitt: 1, punkte: true },
  monat: { tage: 30, schnitt: 1, punkte: true },
  quartal: { tage: 91, schnitt: 14, punkte: false },
  jahr: { tage: 365, schnitt: 28, punkte: false },
  alles: { tage: null, schnitt: 28, punkte: false },
};
const WENIGE = 10; // bis hierhin werden Datenpunkte immer gezeigt

/** Alle Tage, an denen etwas verändert wurde (mehrfach, wenn mehrfach). */
function wirkungsTage(state) {
  const a = state.fortschritt?.challenges?.aktiv;
  return [
    ...Object.values(state.aufgabenSpur?.bewegt || {}),
    ...(state.aufgabenSpur?.serien || []).filter((x) => x.bewegt).map((x) => x.datum),
    ...(a?.bewegt ? [Object.values(a.done || {}).sort().at(-1)] : []),
    ...(state.stattfinden?.funde || []).filter((f) => f.bewegt).map((f) => f.datum),
  ];
}

/** Der erste Tag, zu dem es etwas gibt. */
const ersterTag = (state, heute) =>
  [state.settings.startdatum, ...Object.keys(state.stimmung || {}), ...Object.keys(state.gewichte || {}), ...Object.keys(state.taille || {}), ...Object.keys(state.eintraege || {})]
    .filter(Boolean).sort()[0] || heute;

/** Die Tage bis zum Ende „bis“: feste Länge, bei „alles“ ab dem ersten Eintrag (mindestens eine Woche). */
function zeitraum(state, bis, art = 'woche') {
  const n = ZEITRAEUME[art].tage ?? Math.max(7, diffTage(ersterTag(state, bis), bis) + 1);
  return Array.from({ length: n }, (_, i) => addTage(bis, i - n + 1));
}

const mittel = (liste) => { const v = liste.filter((x) => x !== null); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null; };

/** werte: die Linie, geglättet über „schnitt“ Tage, soweit etwas da ist. roh: der Wert des Tages (die Datenpunkte).
 *  Wirkung ist immer die Summe aus sieben Tagen. */
function reihen(state, tage, { schnitt = 1 } = {}) {
  const kcal = (d) => (state.eintraege[d]?.length ? state.eintraege[d].reduce((s, e) => s + e.kcal, 0) : null);
  const wirkung = wirkungsTage(state);
  const reihe = (id, hole) => {
    const roh = tage.map(hole);
    const fenster = Array.from({ length: schnitt }, (_, n) => n);
    return { id, roh, werte: schnitt === 1 ? roh : tage.map((d) => mittel(fenster.map((n) => hole(addTage(d, -n))))) };
  };
  const summe = (d) => (wirkung.length ? wirkung.filter((w) => w <= d && w > addTage(d, -7)).length : null);
  return [
    reihe('kcal', kcal),
    ...(state.settings.zeigeGewicht ? [reihe('gewicht', (d) => state.gewichte[d] ?? null)] : []),
    // Die Taille erst, wenn es einen Wert gibt: sonst stünde für alle eine leere Kurve da
    ...(state.settings.zeigeTaille && Object.keys(state.taille || {}).length ? [reihe('taille', (d) => state.taille[d] ?? null)] : []),
    reihe('stimmung', (d) => state.stimmung[d]?.wert ?? null),
    reihe('wirkung', summe),
  ];
}

/** Was los war: aus der App (Serie geschafft, „Gerade jetzt“ gemerkt) und außer der Reihe (eigener Text). */
function ereignisse(state, tage) {
  const alle = [
    ...(state.aufgabenSpur?.serien || []).map((x) => ({ tag: x.datum, art: 'app', text: null, typ: 'serie' })),
    ...(state.begleitung || []).map((x) => ({ tag: x.datum, art: 'app', text: null, typ: 'jetzt' })),
    ...Object.entries(state.ereignisse || {}).map(([tag, text]) => ({ tag, art: 'extra', text })),
  ];
  return alle.filter((e) => tage.includes(e.tag)).sort((a, b) => a.tag.localeCompare(b.tag));
}

return { ZEITRAEUME, WENIGE, wirkungsTage, ersterTag, zeitraum, reihen, ereignisse };
})();
// src/teile/verlauf.js
M["src/teile/verlauf.js"] = (() => {
// Verlaufskarte unter „Ich“: Kurven übereinander oder einzeln, jede ein- und ausblendbar, darunter was los war.
// Jede Kurve ist auf ihre eigene Spanne gestreckt; die echten Werte stehen beim angetippten Tag.

const { t } = M["src/i18n/de.js"];
const { esc, pille } = M["src/util/html.js"];
const { heute, kurzesDatum, addTage } = M["src/util/date.js"];
const { karte } = M["src/util/ui.js"];
const { zeitraum, reihen, ereignisse, ersterTag, ZEITRAEUME, WENIGE } = M["src/rules/verlauf.js"];
const { blaetterleiste } = M["src/util/tageswechsel.js"];
const { budgetAm } = M["src/rules/budget.js"];

const STELLEN = { stimmung: 1, kcal: 0, wirkung: 0, gewicht: 1, taille: 1 };
const AUS_ANFANGS = []; // alle Kurven sind an; was ausgeblendet wird, steht in ui.vAus

const zeichen = (art, x, y) => (art === 'app' ? `<circle class="v-punkt" cx="${x}" cy="${y}" r="4"/>` : `<path class="v-punkt" d="M${x} ${y - 5}l5 5l-5 5l-5 -5Z"/>`);

// Stufenlinie: an dem Tag, an dem das Budget geändert wurde, springt sie
function budgetLinie(werte, x, y) {
  const d = werte.map((w, i) => (i === 0 ? `M8 ${y(w)}` : w === werte[i - 1] ? '' : `L${x(i).toFixed(1)} ${y(werte[i - 1])}L${x(i).toFixed(1)} ${y(w)}`)).join('');
  const schild = (w, ort, anker = '') => `<text x="${ort}" y="${Number(y(w)) + (y(w) < 16 ? 12 : -3)}"${anker}>${t('verlauf.budget', { n: w.toLocaleString('de-DE') })}</text>`;
  const erster = werte[0], letzter = werte.at(-1);
  return `<path class="v-budget v-kcal" d="${d}L332 ${y(letzter)}"/>${schild(erster, 10)}${erster === letzter ? '' : schild(letzter, 330, ' text-anchor="end"')}`;
}

function diagramm(liste, tage, wahl, was, { hoehe, titel, punkteImmer, feld, budget }) {
  const x = (i) => 8 + i * 324 / (tage.length - 1);
  const linien = liste.map((r) => {
    const zeigen = punkteImmer || r.roh.filter((w) => w !== null).length < WENIGE;
    const vorgaben = r.id === 'kcal' ? budget : []; // das Budget gehört mit auf die Skala
    const da = [...r.werte, ...(zeigen ? r.roh : []), ...vorgaben].filter((w) => w !== null);
    if (!da.length) return '';
    const min = Math.min(...da), spanne = Math.max(...da) - min;
    const y = (w) => (spanne ? hoehe - 8 - (w - min) / spanne * (hoehe - 16) : hoehe / 2).toFixed(1);
    let d = '', offen = false;
    r.werte.forEach((w, i) => {
      // Gewogen und gemessen wird nicht täglich: diese Linien überbrücken Lücken, die anderen zeigen sie
      if (w === null) { offen = offen && (r.id === 'gewicht' || r.id === 'taille'); return; }
      d += `${offen ? 'L' : 'M'}${x(i).toFixed(1)} ${y(w)}`; offen = true;
    });
    // Datenpunkte sind die echten Tageswerte: in Woche und Monat, und wenn es nur wenige sind
    const punkte = zeigen ? r.roh.map((w, i) => (w === null ? '' : `<circle class="v-${r.id} v-ende" cx="${x(i).toFixed(1)}" cy="${y(w)}" r="${tage.length > 14 ? 2 : 3.5}"/>`)).join('') : '';
    const gewaehlt = r.werte[wahl] === null ? '' : `<circle class="v-${r.id} v-ende" cx="${x(wahl)}" cy="${y(r.werte[wahl])}" r="4"/>`;
    const linie = vorgaben.length ? budgetLinie(vorgaben, x, y) : '';
    return `${linie}<path class="v-kurve v-${r.id}" d="${d}"/>${punkte}${gewaehlt}`;
  }).join('');
  const marken = punkteImmer || was.length < WENIGE ? was.map((e) => zeichen(e.art, x(tage.indexOf(e.tag)), hoehe + 9)).join('') : '';
  // Höchstens rund fünfzig Tippflächen, sonst trifft man bei langen Zeiträumen nichts
  const treffer = tage.filter((_, i) => i % feld === 0).map((d, k) => `<rect class="v-treffer" x="${x(k * feld) - 162 / (tage.length - 1)}" y="0" width="${324 * feld / (tage.length - 1)}" height="${hoehe + 18}" data-act="me:verlaufTag" data-tag="${tage[Math.min(tage.length - 1, k * feld + Math.floor(feld / 2))]}"/>`).join('');
  return `${titel ? `<p class="mute">${titel}</p>` : ''}<svg class="verlauf" viewBox="0 0 340 ${hoehe + 34}" role="img" aria-label="${t('verlauf.titel')}">
    <line class="v-gitter" x1="8" x2="332" y1="${hoehe}" y2="${hoehe}"/><line class="v-faden" x1="${x(wahl)}" x2="${x(wahl)}" y1="0" y2="${hoehe}"/>
    ${linien}${marken}<text x="8" y="${hoehe + 30}">${datum(tage[0], tage)}</text><text x="332" y="${hoehe + 30}" text-anchor="end">${datum(tage.at(-1), tage)}</text>${treffer}</svg>`;
}

// Über ein Jahr hinaus braucht das Datum die Jahreszahl
const datum = (d, tage) => (tage.length > 180 || d.slice(0, 4) !== heute().slice(0, 4) ? `${kurzesDatum(d)} ${d.slice(0, 4)}` : kurzesDatum(d));

function verlaufKarte(state, ui = {}) {
  const art = ui.vZeit || 'woche', Z = ZEITRAEUME[art];
  const seite = Z.tage ? ui.vSeite || 0 : 0; // 0 ist der Zeitraum bis heute
  const tage = zeitraum(state, addTage(heute(), -seite * (Z.tage || 0)), art), glatt = !ui.vTageswerte && Z.schnitt > 1, aus = ui.vAus || AUS_ANFANGS;
  const alle = reihen(state, tage, { schnitt: glatt ? Z.schnitt : 1 }), an = alle.filter((r) => !aus.includes(r.id));
  const was = ereignisse(state, tage);
  const wahl = tage.includes(ui.vTag) ? tage.indexOf(ui.vTag) : tage.length - 1, tag = tage[wahl];
  const feld = Math.ceil(tage.length / 50);
  const umschalter = Object.keys(ZEITRAEUME).map((z) => pille('me:verlaufZeit', { z }, t('verlauf.zeit.' + z), z === art)).join('');
  const schalter = alle.map((r) => pille('me:verlaufReihe', { id: r.id }, `<i class="v-strich v-${r.id}"></i>${t('verlauf.' + r.id)}`, !aus.includes(r.id))).join('')
    + (Z.schnitt > 1 ? pille('me:verlaufGlatt', {}, t('verlauf.glatt.' + Z.schnitt), glatt) : '') + pille('me:verlaufEinzeln', {}, t('verlauf.einzeln'), ui.vEinzeln);
  const mass = { punkteImmer: Z.punkte, feld, budget: tage.map((d) => budgetAm(state, d)) };
  const leiste = Z.tage ? blaetterleiste(`${datum(tage[0], tage)} bis ${datum(tage.at(-1), tage)}`, 'me:verlaufBlaettern',
    { zurueck: 'verlauf.zurueck', vor: 'verlauf.vor', amAnfang: tage[0] <= ersterTag(state, heute()), amEnde: seite === 0 }) : '';
  const grafik = ui.vEinzeln
    ? an.map((r) => diagramm([r], tage, wahl, was, { ...mass, hoehe: 60, titel: t('verlauf.' + r.id) })).join('')
    : diagramm(an, tage, wahl, was, { ...mass, hoehe: 160 });
  const zahl = (r) => (r.werte[wahl] === null ? t('verlauf.leer') : t('verlauf.einheit.' + r.id, { n: r.werte[wahl].toLocaleString('de-DE', { maximumFractionDigits: STELLEN[r.id] }) }));
  const text = (e) => (e.art === 'extra' ? esc(e.text) : t('verlauf.ereignis.' + e.typ));
  return karte({ art: 'verlaufkarte', inhalt: `<h2>${t('verlauf.titel')}</h2><div class="mute">${t('verlauf.hinweis')}</div>
    <div class="mt8 verlaufzeit">${umschalter}</div><div class="mt8">${schalter}</div>${leiste}${grafik}
    <p><b>${datum(tag, tage)}</b></p>${an.map((r) => `<div class="row sp"><span><i class="v-strich v-${r.id}"></i>${t('verlauf.' + r.id)}</span><b>${zahl(r)}</b></div>`).join('')}
    ${was.filter((e) => Math.floor(tage.indexOf(e.tag) / feld) === Math.floor(wahl / feld)).map((e) => `<p class="mute">${text(e)}</p>`).join('')}
    <div class="mt8 mute">${t('verlauf.legende')}</div>` });
}

const verlaufAktionen = {
  verlaufZeit: ({ setUi }, el) => setUi({ vZeit: el.dataset.z, vTag: null, vSeite: 0 }),
  verlaufBlaettern: ({ ui, setUi }, el) => setUi({ vSeite: Math.max(0, (ui.vSeite || 0) - Number(el.dataset.n)), vTag: null }),
  verlaufTag: ({ setUi }, el) => setUi({ vTag: el.dataset.tag }),
  verlaufReihe: ({ ui, setUi }, el) => {
    const id = el.dataset.id, aus = ui.vAus || AUS_ANFANGS;
    setUi({ vAus: aus.includes(id) ? aus.filter((x) => x !== id) : [...aus, id] });
  },
  verlaufGlatt: ({ ui, setUi }) => setUi({ vTageswerte: !ui.vTageswerte }),
  verlaufEinzeln: ({ ui, setUi }) => setUi({ vEinzeln: !ui.vEinzeln }),
};

return { verlaufKarte, verlaufAktionen };
})();
// src/teile/gewicht.js
M["src/teile/gewicht.js"] = (() => {
// Messwerte unter „Ich“ (Gewicht, Taillenumfang): Feld mit − und +, die vom letzten Wert ausgehen (D-265), darunter Start, Aktuell, Differenz, beim Gewicht auch Ziel.

const { t } = M["src/i18n/de.js"];
const { heute, kurzesDatum } = M["src/util/date.js"];
const { icon } = M["src/util/icons.js"];
const { knopf } = M["src/util/ui.js"];
const { gewaehlt } = M["src/util/tageswechsel.js"];

// Je Messwert: wo er liegt, womit man ihn ausblendet, Schrittweite und Eingabegrenzen (beide ausgeschlossen).
// Der Taillenumfang (Issue #41) hat bewusst kein Ziel.
const MASSE = {
  gewicht: { feld: 'gewichte', zeige: 'zeigeGewicht', eingabe: 'w', einheit: 'kg', schritt: 0.1, min: 20, max: 400, symbol: 'waage', ziel: 'zielgewicht' },
  taille: { feld: 'taille', zeige: 'zeigeTaille', eingabe: 'umfang', einheit: 'cm', schritt: 0.5, min: 40, max: 250, symbol: 'massband', ziel: null },
};
const HALTEN_AB = 400, HALTEN_TAKT = 90; // ms

const fmt = (x) => String(x).replace('.', ',');
const gueltig = (v, m) => v > m.min && v < m.max;

/** Letzter Wert vor dem Tag; beim Nachtragen also nicht der neueste. */
const letztesVor = (werte, tag) => Object.entries(werte).filter(([d]) => d < tag).sort().at(-1)?.[1] ?? null;

/** Ein Schritt vom getippten Wert aus, sonst vom letzten; ohne beides oder außerhalb der Grenzen null. */
function schritt(getippt, letztes, d, m = MASSE.gewicht) {
  const von = parseFloat(String(getippt).replace(',', '.')) || letztes;
  const neu = von ? Math.round((von + d) * 10) / 10 : null;
  return gueltig(neu, m) ? neu : null;
}

function massKarte(art, state, tag, ui = {}) {
  const m = MASSE[art], werte = state[m.feld];
  const titel = `${icon(m.symbol, { groesse: 22 })} ${t(`me.${art}`)}`;
  const ws = Object.entries(werte).sort();
  if (!state.settings[m.zeige]) {
    return `<div class="card"><h2>${titel}</h2><div class="mute">${t(`me.${art}_aus`)}</div>${knopf('me:massAn', t('me.einblenden'), { art: 'mt8 ghost', daten: { art } })}</div>`;
  }
  const letztes = ws.length ? ws.at(-1)[1] : null, start = ws.length ? ws[0][1] : null;
  const diff = letztes === null ? null : letztes - start;
  const eigenes = werte[tag], davor = letztesVor(werte, tag);
  const name = t(tag === heute() ? `me.${m.einheit}_heute` : `me.${m.einheit}_tag`);
  const mit = (x) => `${fmt(x)} ${m.einheit}`;
  const stufe = (d, zeichen, label) => (eigenes || davor
    ? knopf('me:massSchritt', icon(zeichen, { groesse: 20 }), { art: 'ghost schritt', daten: { art, d }, zusatz: `aria-label="${t(label)}"` }) : '');
  const zahl = (wert, label) => `<div><b>${wert}</b><div class="mute">${t(label)}</div></div>`;
  const ziel = m.ziel ? zahl(state.settings[m.ziel] ? mit(state.settings[m.ziel]) : '–', 'me.ziel') : '';
  const offen = art === 'gewicht' ? ui.gewichtListe : ui.tailleListe;
  return `<div class="card"><div class="row sp"><h2 class="m0">${titel}</h2>${knopf('me:massAus', t('me.ausblenden'), { art: 'link', daten: { art } })}</div>
    ${davor && !eigenes ? knopf('me:massLetztes', t('me.wert_letztes', { wert: mit(davor) }), { art: 'link', daten: { art } }) : ''}
    <div class="mt8 row">${stufe(-m.schritt, 'minus', `me.${art}_weniger`)}<input id="${m.eingabe}" class="grow" data-behalten="${m.eingabe}-${tag}" type="number" step="0.1" inputmode="decimal" value="${eigenes ?? ''}" placeholder="${name}" aria-label="${name}">${stufe(m.schritt, 'plus', `me.${art}_mehr`)}</div>
    ${knopf('me:massSpeichern', t('me.speichern'), { art: 'mt8 block', daten: { art } })}
    ${letztes !== null ? `<div class="mt12 s-mitte row sp">${zahl(mit(start), 'me.start')}${zahl(mit(letztes), 'me.aktuell')}${ziel}${zahl((diff > 0 ? '+' : '') + mit(Math.round(diff * 10) / 10), 'me.differenz')}</div>` : `<div class="mt8 mute">${t(`me.${art}_leer`)}</div>`}
    ${ws.length ? knopf('me:massListe', t(offen ? 'me.liste_zu' : 'me.liste_auf', { n: Math.min(5, ws.length) }), { art: 'link', daten: { art }, zusatz: `aria-expanded="${!!offen}"` }) : ''}
    ${offen ? ws.slice(-5).reverse().map(([d, v]) => `<div class="entry"><span class="grow mute">${kurzesDatum(d)}</span><b>${mit(v)}</b></div>`).join('') : ''}</div>`;
}

// Nur das Feld ändern, nicht neu zeichnen: gespeichert wird erst mit „Speichern“
function setze({ state, ui }, art, d) {
  const m = MASSE[art], feld = document.getElementById(m.eingabe);
  const neu = feld && schritt(d === 0 ? '' : feld.value, letztesVor(state[m.feld], gewaehlt(ui)), d, m);
  if (neu) feld.value = neu;
}

let gehalten = false; // nach dem Halten kommt noch ein Klick, der nicht mehr zählt

/** Gedrückt halten zählt weiter. Der einzelne Schritt läuft über den Klick, damit auch Tastatur und Vorlesen gehen. */
function haltenVerbinden(ctx) {
  document.querySelectorAll('[data-act="me:massSchritt"]').forEach((knopf) => {
    knopf.oncontextmenu = (e) => e.preventDefault();
    knopf.onpointerdown = () => {
      gehalten = false;
      let uhr = setTimeout(function weiter() {
        if (!knopf.isConnected) return;
        gehalten = true;
        setze(ctx, knopf.dataset.art, +knopf.dataset.d);
        uhr = setTimeout(weiter, HALTEN_TAKT);
      }, HALTEN_AB);
      const stopp = () => clearTimeout(uhr);
      for (const art of ['pointerup', 'pointercancel', 'pointerleave']) knopf.addEventListener(art, stopp, { once: true });
    };
  });
}

const listeSchluessel = { gewicht: 'gewichtListe', taille: 'tailleListe' };

const massAktionen = {
  massListe: ({ ui, setUi }, el) => { const k = listeSchluessel[el.dataset.art]; setUi({ [k]: !ui[k] }); },
  massSchritt: (ctx, el, ereignis) => {
    if (!gehalten || ereignis?.detail === 0) /* Tastatur */ setze(ctx, el.dataset.art, +el.dataset.d);
    gehalten = false;
  },
  massLetztes: (ctx, el) => setze(ctx, el.dataset.art, 0),
  massSpeichern: ({ store, toast, ui }, el) => {
    const art = el.dataset.art, m = MASSE[art];
    const v = parseFloat(document.getElementById(m.eingabe).value.replace(',', '.'));
    if (!gueltig(v, m)) { toast(t(`me.${art}_ungueltig`)); return; }
    store.update((s) => { s[m.feld][gewaehlt(ui)] = v; });
  },
  massAus: ({ store }, el) => store.update((s) => { s.settings[MASSE[el.dataset.art].zeige] = false; }),
  massAn: ({ store }, el) => store.update((s) => { s.settings[MASSE[el.dataset.art].zeige] = true; }),
};

return { MASSE, letztesVor, schritt, massKarte, haltenVerbinden, massAktionen };
})();
// src/util/protokoll.js
M["src/util/protokoll.js"] = (() => {
// Klickwege für das App-Feedback: wann welcher Knopf, nie ein Inhalt, nie eine Eingabe. Bleibt auf dem Gerät.
// Eigener Schlüssel, damit es weder den Datenstand noch die Sicherung vergrößert.

const { iso } = M["src/util/date.js"];

const SCHLUESSEL = 'fulfilled.protokoll.v1';
const MAX_SCHRITTE = 3000;

function liesProtokoll(speicher = globalThis.localStorage) {
  try {
    const liste = JSON.parse(speicher.getItem(SCHLUESSEL));
    return Array.isArray(liste) ? liste : [];
  } catch { return []; }
}

/** Hängt [Tag, Uhrzeit, was] an; die ältesten fallen weg. Darf nie die App stören. */
function notiere(was, speicher = globalThis.localStorage, jetzt = new Date()) {
  try {
    const liste = [...liesProtokoll(speicher), [iso(jetzt), jetzt.toTimeString().slice(0, 8), was]];
    speicher.setItem(SCHLUESSEL, JSON.stringify(liste.slice(-MAX_SCHRITTE)));
  } catch { /* voller oder gesperrter Speicher: dann ohne Protokoll */ }
}

function leereProtokoll(speicher = globalThis.localStorage) {
  try { speicher.removeItem(SCHLUESSEL); } catch { /* nichts zu tun */ }
}

return { MAX_SCHRITTE, liesProtokoll, notiere, leereProtokoll };
})();
// src/rules/app-feedback.js
M["src/rules/app-feedback.js"] = (() => {
// Export „App-Feedback“: je Tag, was genutzt wurde (Anzahlen, Aufgaben-Nummern), dazu die Klickwege.
// Nie enthalten: Lebensmittel, Gewicht, eigene Texte und Antworten.

function appFeedback(state, jetzt = new Date(), protokoll = []) {
  const tage = {};
  const tag = (d) => (tage[d] ??= { essen: 0, aufgaben: {}, buehne: 0, rueckblicke: 0, saetze: 0, funde: 0, fundeBewegt: 0, begleitung: 0, lektionen: 0, challengeSchritte: 0, serien: {} });
  const zaehle = (liste, feld) => { for (const x of liste || []) if (x?.datum) tag(x.datum)[feld]++; };

  for (const [d, liste] of Object.entries(state.eintraege || {})) if (liste.length) tag(d).essen = liste.length;
  const stufen = {
    vorgenommen: state.aufgabenSpur?.vorgenommen,
    getan: state.fortschritt?.programm?.erledigt,
    bewegt: state.aufgabenSpur?.bewegt,
  };
  for (const [stufe, spur] of Object.entries(stufen)) {
    for (const [id, d] of Object.entries(spur || {})) (tag(d).aufgaben[id] ??= []).push(stufe);
  }
  zaehle(state.lernpfad?.buehne, 'buehne');
  zaehle(state.lernpfad?.rueckblicke, 'rueckblicke');
  zaehle(state.lernpfad?.saetze, 'saetze');
  zaehle(state.stattfinden?.funde, 'funde');
  zaehle((state.stattfinden?.funde || []).filter((f) => f.bewegt), 'fundeBewegt');
  for (const d of Object.values(state.fortschritt?.lektionen || {})) tag(d).lektionen++;
  const aktiv = state.fortschritt?.challenges?.aktiv;
  const serien = state.aufgabenSpur?.serien || [];
  for (const d of [...serien.flatMap((x) => x.schritte || []), ...Object.values(aktiv?.done || {})]) tag(d).challengeSchritte++;
  // Die zuletzt geschaffte Serie liegt noch unter „aktiv“, bis die nächste gezogen wird
  const offen = aktiv?.fertigAm ? [{ id: aktiv.id, datum: aktiv.fertigAm, bewegt: !!aktiv.bewegt }] : [];
  for (const x of [...serien, ...offen]) tag(x.datum).serien[x.id] = x.bewegt ? ['fertig', 'bewegt'] : ['fertig'];
  zaehle(state.begleitung, 'begleitung');

  const klickwege = {};
  for (const [d, zeit, was] of protokoll) (klickwege[d] ??= []).push(`${zeit} ${was}`);

  return {
    app: 'fulfilled',
    art: 'app-feedback',
    exportiertAm: jetzt.toISOString(),
    tage: Object.fromEntries(Object.entries(tage).sort(([a], [b]) => a.localeCompare(b))),
    klickwege,
  };
}

return { appFeedback };
})();
// src/store/medien-sicherung.js
M["src/store/medien-sicherung.js"] = (() => {
// Fotos und Aufnahmen in der Sicherungsdatei: als Text (Base64) unter „medien“, je Fund aus „Hier warst du“.
// Die Datei ist nicht verschlüsselt.

const ERLAUBT = /^(image|audio|video)\//;

async function zuBase64(blob) {
  const b = new Uint8Array(await blob.arrayBuffer());
  let s = '';
  for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode(...b.subarray(i, i + 0x8000));
  return btoa(s);
}

const mitMedium = (state) => state.stattfinden.funde.filter((f) => f.medium);

/** Holt zu jedem Fund das Medium über `lade(id)`. Was sich nicht lesen lässt, wird gezählt statt den Export abzubrechen. */
async function packe(state, lade) {
  const medien = {};
  let fehlt = 0;
  for (const f of mitMedium(state)) {
    try {
      const blob = await lade(f.id);
      if (!blob) { fehlt++; continue; }
      medien[f.id] = { typ: blob.type, daten: await zuBase64(blob) };
    } catch {
      fehlt++;
    }
  }
  return { medien, fehlt };
}

/** Liest die Medien aus dem Text einer Sicherung: nur zu Funden des importierten Stands. Kaputtes wird gezählt. */
function entpacke(text, state) {
  const medien = JSON.parse(text).medien || {};
  const liste = [];
  let fehlt = 0;
  for (const f of mitMedium(state)) {
    const m = Object.hasOwn(medien, f.id) ? medien[f.id] : null;
    if (!m) continue; // ältere Sicherung ohne Medien: was auf dem Gerät liegt, bleibt
    try {
      const bytes = Uint8Array.from(atob(m.daten), (c) => c.charCodeAt(0));
      liste.push([f.id, new Blob([bytes], { type: ERLAUBT.test(m.typ) ? m.typ : '' })]);
    } catch {
      fehlt++;
    }
  }
  return { liste, fehlt };
}

return { packe, entpacke };
})();
// src/teile/sicherung.js
M["src/teile/sicherung.js"] = (() => {
// Sicherung unter „Ich → Daten“: Export und Import samt Fotos und Aufnahmen.

const { t } = M["src/i18n/de.js"];
const { heute } = M["src/util/date.js"];
const { frage } = M["src/util/frage.js"];
const { herunterladen } = M["src/util/ui.js"];
const { ladeMedium, speichereMedium, raeumeMedien } = M["src/util/medien.js"];
const { exportiere, importiere, ImportFehler, mitStartwerten } = M["src/store/store.js"];
const { appFeedback } = M["src/rules/app-feedback.js"];
const { liesProtokoll } = M["src/util/protokoll.js"];
const { packe, entpacke } = M["src/store/medien-sicherung.js"];
const { verwaist } = M["src/rules/stattfinden.js"];

const sicherungsAktionen = {
  // Vor jedem Export warnen: die Datei ist unverschlüsselt. Gibt es Fotos oder Aufnahmen, lassen sie sich weglassen.
  export: async ({ state, toast }) => {
    const hatMedien = state.stattfinden.funde.some((f) => f.medium);
    const wahl = await frage(t(hatMedien ? 'me.export_warnung_medien' : 'me.export_warnung'), hatMedien
      ? { ja: t('me.export_mit'), dritte: t('me.export_ohne') }
      : { ja: t('me.export') });
    if (!wahl) return;
    const ohne = wahl === 'dritte';
    const { medien, fehlt } = ohne ? { medien: {}, fehlt: 0 } : await packe(state, ladeMedium);
    const n = Object.keys(medien).length;
    herunterladen(exportiere(state, new Date(), medien), `fulfilled-${heute()}.json`);
    toast(ohne ? t('me.exportiert_ohne') : fehlt ? t('me.exportiert_luecke', { n: fehlt }) : n ? t('me.exportiert_medien', { n }) : t('me.exportiert'));
  },
  // Ohne Inhalte, deshalb ohne Warnung
  appFeedback: async ({ state, toast }) => {
    // Nur die Größe: was App, Daten, Fotos und Aufnahmen zusammen belegen (Issue #30); null, wenn das Gerät es nicht sagt
    const belegt = await navigator.storage?.estimate?.().then((e) => e.usage).catch(() => null);
    const daten = { ...appFeedback(state, new Date(), liesProtokoll()), speicherMB: belegt == null ? null : Math.round(belegt / 1e5) / 10 };
    herunterladen(JSON.stringify(daten, null, 2), `fulfilled-app-feedback-${heute()}.json`);
    toast(t('me.feedback_exportiert'));
  },
};

const sicherungsEingaben = {
  import: async ({ store, toast }, el) => {
    const datei = el.files?.[0];
    if (!datei) return;
    el.value = ''; // sonst meldet der Browser dieselbe Datei nach einem Abbruch kein zweites Mal
    try {
      const text = await datei.text();
      const neu = importiere(text);
      const { liste, fehlt } = entpacke(text, neu);
      const vorher = store.get().stattfinden.funde, weg = verwaist(vorher, neu.stattfinden.funde).length;
      const zusatz = weg ? ' ' + t(weg === 1 ? 'me.import_medium_weg' : 'me.import_medien_weg', { n: weg }) : '';
      if (!(await frage(t('me.import_frage') + zusatz, { ja: t('frage.ersetzen') }))) return;
      // Erst die Medien, dann der Stand: so sind sie da, wenn die Seite neu gezeichnet wird
      let ohne = fehlt;
      for (const [id, blob] of liste) await speichereMedium(id, blob).catch(() => { ohne++; });
      store.ersetze(mitStartwerten(neu, heute()));
      await raeumeMedien(store, vorher);
      toast(ohne ? t('me.importiert_luecke', { n: ohne }) : t('me.importiert'));
    } catch (e) {
      toast(e instanceof ImportFehler ? t('import.fehler.' + e.code) : t('import.fehler.unbekannt'));
    }
  },
};

return { sicherungsAktionen, sicherungsEingaben };
})();
// src/views/me.js
M["src/views/me.js"] = (() => {
// Ansicht "Ich": Gewicht (SI-7), Budget (SI-2), Strategien (ST-1), Hilfe (SI-6), Export/Import (QS-3), Darstellung.

const { verlaufKarte, verlaufAktionen } = M["src/teile/verlauf.js"];
const { tageswechsel, blaettern, gewaehlt } = M["src/util/tageswechsel.js"];
const { massKarte, massAktionen, haltenVerbinden } = M["src/teile/gewicht.js"];
const { t } = M["src/i18n/de.js"];
const { CONFIG } = M["src/config.js"];
const { esc, sheet, pille } = M["src/util/html.js"];
const { pruefeBudget, budgetSetzen } = M["src/rules/budget.js"];
const { ohneUntergrenze } = M["src/rules/gewichtsindex.js"];
const { mitStartwerten } = M["src/store/store.js"];
const { loescheAlleMedien } = M["src/util/medien.js"];
const { heute, addTage } = M["src/util/date.js"];
const { ausIdee, neueStrategie } = M["src/teile/einladung.js"];
const { icon } = M["src/util/icons.js"];
const { frage } = M["src/util/frage.js"];
const { leereProtokoll } = M["src/util/protokoll.js"];
const { sicherungsAktionen, sicherungsEingaben } = M["src/teile/sicherung.js"];

const TYPEN = ['glueck', 'fokus', 'beruhigen', 'energie', 'ersatzhandlung', 'ventil', 'wichtig', 'satz'];
const SITUATIONEN = ['abends', 'muede', 'stress', 'langeweile', 'heisshunger', 'unterwegs', 'kommentar'];

// Wie auf „Heute“: oben ohne Überschrift die eigenen Werte, dann die Hilfe, zuletzt die Verwaltung der App
const abschnitt = (name) => `<h2 class="abschnitt">${t('me.abschnitt.' + name)}</h2>`;

function strategieKarte(state, inhalte) {
  const eigeneTitel = new Set(state.strategien.map((s) => s.titel));
  const ideen = inhalte.ideen.filter((i) => !eigeneTitel.has(i.titel)).slice(0, 6);
  const gruppen = TYPEN.map((ty) => {
    const l = state.strategien.filter((s) => s.typ === ty);
    if (!l.length) return '';
    return `<h3 class="mt12">${t('typ.s.' + ty)}</h3>` + l.map((s) => `<div class="entry"><div class="grow"><b>${s.favorit ? icon('stern', { groesse: 14, klasse: 'nackt' }) + ' ' : ''}${esc(s.titel)}</b><div class="mute">${s.dauer_min ? s.dauer_min + ' min' : ''}${s.situationen?.length ? ' · ' + esc(s.situationen.map((x) => t('sit.' + x)).join(', ')) : ''}</div></div><button class="link" data-act="me:strategieBearbeiten" data-id="${esc(s.id)}">${t('me.bearbeiten')}</button></div>`).join('');
  }).join('');
  return `<div class="card"><h2>${icon('blatt', { groesse: 22 })} ${t('me.strategien')}</h2><div class="mute">${t('me.strategien_text')}</div>${gruppen || `<div class="mt8 mute">${t('me.strategien_leer')}</div>`}
    <button class="mt10 ghost block" data-act="me:strategieNeu">${t('me.strategie_neu')}</button>
    ${ideen.length ? `<h3 class="mt14">${t('me.ideen')}</h3><div>${ideen.map((i) => pille('me:ideeNehmen', { id: i.id }, '+ ' + esc(i.titel), false)).join('')}</div>` : ''}</div>`;
}

const schwelle = (state) => (ohneUntergrenze(state) ? `<div class="mt6 mute">${t('me.ohne_schwelle')}</div>` : '');

function render({ state, inhalte, ui }) {
  const tag = gewaehlt(ui);
  const hi = CONFIG.hilfe;
  return `${tageswechsel(tag, 'me:blaettern')}${massKarte('gewicht', state, tag, ui)}${massKarte('taille', state, tag, ui)}${verlaufKarte(state, ui)}
  <div class="card"><h2>${t('me.budget')}</h2>
    <label for="budget">${t('me.budget_label')}</label><div class="row"><input id="budget" data-behalten="budget" type="number" inputmode="numeric" value="${state.settings.budget}"><button data-act="me:budgetSpeichern">${t('me.speichern')}</button></div>
    <label for="groesse">${t('me.groesse')}</label><input id="groesse" type="number" inputmode="numeric" min="100" max="240" value="${state.settings.koerpergroesse ?? ''}" data-input="me:groesse" data-on="change">
    <div id="ohneSchwelle">${schwelle(state)}</div>
    <label for="ziel">${t('me.zielgewicht')}</label><input id="ziel" type="number" step="0.1" inputmode="decimal" value="${state.settings.zielgewicht ?? ''}" data-input="me:ziel" data-on="change"></div>
  ${strategieKarte(state, inhalte)}
  ${abschnitt('hilfe')}
  <div class="card"><h2>${t('me.hilfe')}</h2><p class="mv6">${t('me.hilfe_text')}</p><p class="mv6"><b>${esc(hi.name)}</b><br>${esc(hi.telefon)} · ${esc(hi.zeiten)}<br><span class="mute">${esc(hi.kosten)}</span></p>
    <div class="mute">${t('me.hilfe_quelle')} <a href="${esc(hi.quelle)}" target="_blank" rel="noopener">${t('me.hilfe_seite')}</a>, ${t('me.geprueft')} ${esc(hi.geprueft)}.</div></div>
  ${abschnitt('app')}
  <div class="card"><h2>${t('me.reihenfolge')}</h2><div class="mute">${t('me.reihenfolge_text')}</div>
    <div class="mt8">${['zufall', 'fest'].map((m) => pille('me:reihenfolge', { m }, t('me.reihenfolge.' + m), state.settings.reihenfolge === m)).join('')}</div>
    <div class="mt8 row wrap"><button class="ghost" data-act="me:neuMischen">${t('me.neu_mischen')}</button></div></div>
  <div class="card"><h2>${t('me.darstellung')}</h2><div>${['auto', 'hell', 'dunkel'].map((m) => pille('me:modus', { m }, t('modus.' + m), state.settings.modus === m)).join('')}</div></div>
  <div class="card"><h2>${t('me.daten')}</h2><div class="mute">${t('me.daten_text')}</div>
    <div class="mt10 row wrap"><button class="ghost" data-act="me:export">${t('me.export')}</button><label class="m0 pill">${t('me.import')}<input type="file" accept="application/json,.json" data-input="me:import" data-on="change" class="s-weg"></label></div>
    <div class="mt12 mute">${t('me.feedback_text')}</div>
    <div class="mt8"><button class="ghost" data-act="me:appFeedback">${t('me.feedback')}</button></div>
    <div class="mt12"><button class="danger" data-act="me:loeschen">${t('me.alles_loeschen')}</button></div></div>
  <div class="card"><h2>${t('me.test')}</h2><div class="mute">${t('me.test_text')}</div>
    <div class="mt8 row wrap"><button class="ghost" data-act="me:testNaechste">${t('me.test_naechste')}</button></div>
    <div class="mt12 mute">${t('me.test_weihnacht_text')}</div>
    <div class="mt8 row wrap"><button class="ghost" data-act="me:testWeihnacht" aria-pressed="${!!ui.weihnachtTest}">${t(ui.weihnachtTest ? 'me.test_weihnacht_aus' : 'me.test_weihnacht')}</button></div></div>
  <p class="s-innen mute">${t('me.kein_rat')}</p>`;
}

const nachRender = haltenVerbinden;

function renderModal({ state, ui }) {
  const m = ui.modal;
  const s = m.s;
  const body = `<label for="st">${t('me.s_titel')}</label><input id="st" value="${esc(s.titel)}">
    <label>${t('me.s_typ')}</label><div>${TYPEN.map((ty) => pille('me:sTyp', { t: ty }, t('typ.s.' + ty), s.typ === ty)).join('')}</div>
    <label for="sd">${t('me.s_dauer')}</label><input id="sd" type="number" inputmode="numeric" value="${s.dauer_min ?? ''}">
    <label>${t('me.s_situationen')}</label><div>${SITUATIONEN.map((x) => pille('me:sSit', { s: x }, t('sit.' + x), (s.situationen ?? []).includes(x))).join('')}</div>
    <label for="sn">${t('me.s_notiz')}</label><textarea id="sn">${esc(s.notiz || '')}</textarea>
    <label class="s-tinte row"><input type="checkbox" id="sf" class="s-auto" ${s.favorit ? 'checked' : ''}> ${t('me.s_favorit')}</label>
    <div class="mt12 row wrap"><button class="grow" data-act="me:sSpeichern">${t('me.speichern')}</button>${m.neu ? '' : `<button class="danger" data-act="me:sLoeschen">${t('me.loeschen')}</button>`}</div>`;
  return sheet(m.neu ? t('me.strategie_neu') : t('me.strategie_bearbeiten'), body, 'me:schliessen');
}

function lesen(ui) { // aktuelle Formularwerte in den Entwurf übernehmen
  const s = ui.modal.s;
  s.titel = document.getElementById('st').value;
  s.dauer_min = document.getElementById('sd').value === '' ? null : +document.getElementById('sd').value;
  s.notiz = document.getElementById('sn').value;
  s.favorit = document.getElementById('sf').checked;
}

const actions = {
  blaettern,
  ...massAktionen,
  ...verlaufAktionen,
  budgetSpeichern: async ({ store, state, toast }) => {
    const v = +document.getElementById('budget').value;
    const frei = ohneUntergrenze(state);
    const p = pruefeBudget(v, { ohneUntergrenze: frei });
    if (!p.gueltig) { toast(t('me.budget_ungueltig', { min: frei ? CONFIG.budget.minOhneUntergrenze : CONFIG.budget.min, max: CONFIG.budget.max })); return; }
    if (p.warnung && !(await frage(t('budget.warnung', { schwelle: CONFIG.budget.warnschwelle }), { ja: t('frage.speichern') }))) return;
    store.update((s) => { budgetSetzen(s, v, heute()); });
    toast(t('me.gespeichert'));
  },
  reihenfolge: ({ store }, el) => store.update((s) => { s.settings.reihenfolge = el.dataset.m; }),
  neuMischen: ({ store, toast }) => { store.update((s) => { s.settings.seed = Math.floor(Math.random() * 2 ** 31) + 1; }); toast(t('me.gemischt')); },
  // Zum Testen: den heutigen Stand auf gestern setzen, damit sofort die nächste Aufgabe und Lektion kommt
  testNaechste: ({ store, toast }) => {
    const t0 = heute(), gestern = addTage(t0, -1);
    store.update((s) => {
      for (const [k, d] of Object.entries(s.fortschritt.programm.erledigt)) if (d === t0) s.fortschritt.programm.erledigt[k] = gestern;
      if (s.fortschritt.programm.gezeigt) s.fortschritt.programm.gezeigt.datum = gestern;
      for (const [k, d] of Object.entries(s.fortschritt.lektionen)) if (d === t0) s.fortschritt.lektionen[k] = gestern;
      s.lernpfad.spaeter = null;
    });
    toast(t('me.test_weiter'));
  },
  // Zum Testen: Weihnachtsfassung (Baum im Kopf) bis zum Neuladen ein- oder ausschalten, ohne etwas zu speichern
  testWeihnacht: ({ ui, setUi }) => setUi({ weihnachtTest: !ui.weihnachtTest }),
  modus: ({ store }, el) => store.update((s) => { s.settings.modus = el.dataset.m; }),
  strategieNeu: ({ setUi }) => setUi({ modal: { von: 'me', neu: true, s: neueStrategie() } }),
  strategieBearbeiten: ({ state, setUi }, el) => setUi({ modal: { von: 'me', neu: false, s: structuredClone(state.strategien.find((x) => x.id === el.dataset.id)) } }),
  ideeNehmen: ({ store, inhalte, toast }, el) => {
    const i = inhalte.ideen.find((x) => x.id === el.dataset.id);
    store.update((s) => { s.strategien.push(ausIdee(i)); });
    toast(t('me.uebernommen'));
  },
  sTyp: ({ ui, setUi }, el) => { lesen(ui); ui.modal.s.typ = el.dataset.t; setUi({ modal: ui.modal }); },
  sSit: ({ ui, setUi }, el) => {
    lesen(ui);
    const l = ui.modal.s.situationen ?? [], x = el.dataset.s;
    ui.modal.s.situationen = l.includes(x) ? l.filter((y) => y !== x) : [...l, x];
    setUi({ modal: ui.modal });
  },
  sSpeichern: ({ store, ui, setUi, toast }) => {
    lesen(ui);
    const s = ui.modal.s;
    if (!s.titel.trim()) { toast(t('me.s_titel_fehlt')); return; }
    store.update((st) => {
      const i = st.strategien.findIndex((x) => x.id === s.id);
      if (i >= 0) st.strategien[i] = { ...s, titel: s.titel.trim() }; else st.strategien.push({ ...s, titel: s.titel.trim() });
    }, { silent: true });
    setUi({ modal: null });
  },
  sLoeschen: async ({ store, ui, setUi }) => {
    const id = ui.modal.s.id;
    if (!(await frage(t('me.s_loeschen_frage'), { ja: t('frage.loeschen'), gefahr: true }))) return;
    store.update((st) => { st.strategien = st.strategien.filter((x) => x.id !== id); }, { silent: true });
    setUi({ modal: null });
  },
  schliessen: ({ setUi }) => setUi({ modal: null }),
  ...sicherungsAktionen,
  loeschen: async ({ store, ui, toast }) => {
    if (!(await frage(t('me.loeschen_1'), { ja: t('frage.weiter') }))) return;
    if (!(await frage(t('me.loeschen_2'), { ja: t('frage.loeschen'), gefahr: true }))) return;
    ui.startGezeigt = false; // wie beim ersten Start: die Einführung kommt wieder von selbst
    store.zuruecksetzen();
    leereProtokoll();
    loescheAlleMedien().catch(() => {});
    store.ersetze(mitStartwerten(store.get(), heute()));
    toast(t('me.geloescht'));
  },
};

const inputs = {
  groesse: ({ store, toast }, el) => {
    const v = el.value === '' ? null : Math.round(Number(el.value.replace(',', '.')));
    if (v !== null && !(v >= 100 && v <= 240)) { toast(t('me.groesse_ungueltig')); return; }
    // Ohne Neuzeichnen: das Feld wird oft durch einen Klick auf „Speichern“ verlassen, der sonst samt getipptem Budget verloren ginge
    store.update((s) => { s.settings.koerpergroesse = v; }, { silent: true });
    document.getElementById('ohneSchwelle').innerHTML = schwelle(store.get());
  },
  ziel: ({ store }, el) => store.update((s) => { s.settings.zielgewicht = el.value ? +el.value.replace(',', '.') : null; }, { silent: true }),
  ...sicherungsEingaben,
};

return { render, nachRender, renderModal, actions, inputs };
})();
// src/rules/einkauf-rezepte.js
M["src/rules/einkauf-rezepte.js"] = (() => {
// Rezepte zur Einkaufsliste (Issue #38): zu einer Zutat der Liste alle Gerichte, die sie verwenden.
// Quellen: die eigenen Gerichte (zutaten) und die Rezepte zur Liste im Katalog (e…, Feld "fuer").
// Gekocht und roh gelten als dasselbe, sonst nur dasselbe Lebensmittel (Tofu steht nicht für Edamame).

/** Schlüssel einer Zutat: die Lebensmittel-Id, für WG-Zutaten ohne Id "name:…". */
const zutatSchluessel = (id, name = '') => (id ? id.replace(/_gekocht$/, '').replace(/^karotten$/, 'karotte') : `name:${name.toLowerCase()}`);

/**
 * @returns {(schluessel:string) => object[]} Rezepte zu einer Zutat; vorn die, die am meisten anderes von der Liste mitnehmen.
 */
function rezepteZurListe({ gerichte = [], zutatenIds = {}, rezepte = [], liste = [], ausgeschlossen = [] }) {
  const k = (id) => (id.startsWith('name:') ? id : zutatSchluessel(id));
  const alle = [
    ...gerichte.filter((g) => g.schritte).map((g) => ({ id: g.id, name: g.name, zutaten: (g.zutaten || []).map((z) => zutatenIds[z]).filter(Boolean).map(k) })),
    ...rezepte.filter((r) => r.fuer).map((r) => ({ id: r.id, name: r.name, zutaten: r.fuer.map(k) })),
  ];
  const gesperrt = new Set(ausgeschlossen.map(k)), auf = new Set(liste);
  const erlaubt = alle.filter((r) => !r.zutaten.some((z) => gesperrt.has(z)));
  const mit = (r) => r.zutaten.filter((z) => auf.has(z)).length;
  return (schluessel) => erlaubt.filter((r) => r.zutaten.includes(schluessel)).sort((a, b) => mit(b) - mit(a));
}

return { zutatSchluessel, rezepteZurListe };
})();
// src/views/plan.js
M["src/views/plan.js"] = (() => {
// Ansicht "Wocheneinkauf": plant eine Woche mit möglichst vielen Nährstoffen bei möglichst wenigen Kalorien,
// aufgefüllt bis zum Tagesbudget, und erzeugt eine abhakbare Einkaufsliste (rules/planer.js).
// Die Nährstoffziele sind Annahmen (config.js). Das ist eine Berechnung, keine Ernährungsberatung.

const { t } = M["src/i18n/de.js"];
const { esc, pille } = M["src/util/html.js"];
const { seitenkopf, knopf } = M["src/util/ui.js"];
const { icon } = M["src/util/icons.js"];
const { plane, FORMEN } = M["src/rules/planer.js"];
const { handelsmenge, grammText } = M["src/rules/einkauf.js"];
const { MONATE, hatSaisonJetzt, monatVon } = M["src/rules/saison.js"];
const { heute } = M["src/util/date.js"];
const { normal } = M["src/util/text.js"];
const { rundeVon, gastDer, zutatenDer } = M["src/rules/wg.js"];
const { pflanzenId } = M["src/rules/wochenblick.js"];
const { rezepteZurListe, zutatSchluessel } = M["src/rules/einkauf-rezepte.js"];

const REIHENFOLGE = ['gemuese', 'obst', 'getreide', 'huelsen', 'fleisch', 'fisch', 'ei', 'milch', 'nuesse', 'getraenke', 'fette', 'suesses', 'fertig'];

function suchTreffer(state, inhalte, q) {
  const n = normal(q.trim());
  if (!n) return [];
  return inhalte.lebensmittel.filter((f) => f.naehrstoffe && (normal(f.name).includes(n) || (f.synonyme || []).some((s) => normal(s).includes(n))) && !state.planer.ausgeschlossen.includes(f.id)).slice(0, 8);
}

/**
 * Vorschläge der WG: Zutaten des Gasts dieser Woche, ohne Ausgeschlossenes. Was schon im Wochenplan steht (auch in anderer Form,
 * z. B. roh oder gekocht), gehört nur hierher und fehlt in den Gruppen darunter; was nicht im Plan steht, hat keine Menge.
 * Gespeichert wird nichts (D-121), abgehakt wird nur, was im Plan steht.
 */
function wgVorschlag(state, inhalte, tag = heute()) {
  if (!inhalte.wg) return null;
  const wg = inhalte.wg, r = rundeVon(wg, tag), gast = gastDer(wg, r, state.wg.einzug);
  if (!gast) return null;
  const aus = new Set(state.planer.ausgeschlossen.map(pflanzenId));
  const nach = new Map(inhalte.lebensmittel.map((f) => [f.id, f]));
  const posten = zutatenDer(gast, inhalte.lebensmittel).filter((p) => !(p.id && aus.has(pflanzenId(p.id))));
  const plan = (state.planer.aktuell?.einkauf || []).filter((e) => nach.get(e.id));
  const ids = new Set(posten.filter((p) => p.id).map((p) => pflanzenId(p.id)));
  const imPlan = plan.filter((e) => ids.has(pflanzenId(e.id)));
  const gedeckt = new Set(imPlan.map((e) => pflanzenId(e.id)));
  const ohnePlan = posten.filter((p) => !(p.id && gedeckt.has(pflanzenId(p.id))));
  const haken = new Set(state.wg.haken?.[r] || []);
  return posten.length ? { gast: gast.gast, r, imPlan, ohnePlan: ohnePlan.map((p) => ({ ...(p.id ? { id: p.id } : {}), name: p.name.split(',')[0] })).map((x) => ({ ...x, erledigt: haken.has(x.name) })) } : null;
}

/** Die Einkaufsliste des Wochenplans, nach Gruppe geordnet; ohne das, was die WG-Rubrik oben schon zeigt. */
function liste(state, nach, wgv) {
  const doppelt = wgv ? new Set(wgv.imPlan.map((e) => e.id)) : new Set();
  const posten = (state.planer.aktuell?.einkauf || []).filter((e) => nach.get(e.id) && !doppelt.has(e.id)).map((e) => ({ kat: nach.get(e.id).kategorie, name: nach.get(e.id).name, e }));
  return REIHENFOLGE.map((kat) => ({ kat, posten: posten.filter((x) => x.kat === kat).sort((a, b) => a.name.localeCompare(b.name, 'de')) })).filter((g) => g.posten.length);
}

/** Der Link neben einer Zutat: öffnet das passendste Rezept, die übrigen stehen darunter zur Wahl. */
function rezeptZur(R, schluessel, name) {
  const [erstes, ...weitere] = R(schluessel);
  return erstes ? `<div>${knopf('kochen:rezept', t('rezepte.ansehen'), { art: 'link', daten: { id: erstes.id, zutat: name, auch: weitere.map((r) => r.id).join(' ') } })}</div>` : '';
}

function zeile(x, nach, A, R) {
  const f = nach.get(x.e.id), p = f.portionen[0], geplant = x.e.portionen * p.menge, h = handelsmenge(f, geplant);
  const saison = A.saison !== false && hatSaisonJetzt(x.e.id, A.monat);
  return `<div class="entry"><button class="tick ${x.e.erledigt ? 'on' : ''}" data-act="plan:haken" data-id="${esc(x.e.id)}" aria-pressed="${!!x.e.erledigt}" aria-label="${esc(f.name)}">${x.e.erledigt ? icon('haken', { groesse: 16 }) : ''}</button>
    <div class="grow"><b>${esc(f.name)}</b> <span class="mute">· ${esc(h.text)}</span>${saison ? ` <span class="m0 tag">${t('plan.saison.tag')}</span>` : ''}<div class="mute">${t('plan.geplant', { menge: grammText(geplant), n: x.e.portionen, portion: esc(p.label) })}</div>${rezeptZur(R, zutatSchluessel(x.e.id), f.name)}</div></div>`;
}

function wgRubrik(wgv, nach, A, zu, R) {
  if (!wgv) return '';
  const offen = !zu.has('wg'), posten = wgv.imPlan.map((e) => ({ e })), erledigt = posten.filter((x) => x.e.erledigt).length + wgv.ohnePlan.filter((x) => x.erledigt).length;
  const ohne = wgv.ohnePlan.map((x) => `<div class="entry"><button class="tick ${x.erledigt ? 'on' : ''}" data-act="plan:wghaken" data-r="${wgv.r}" data-n="${esc(x.name)}" aria-pressed="${x.erledigt}" aria-label="${esc(x.name)}">${x.erledigt ? icon('haken', { groesse: 16 }) : ''}</button>
    <div class="grow"><b>${esc(x.name)}</b>${rezeptZur(R, zutatSchluessel(x.id, x.name), x.name)}</div></div>`).join('');
  return `<button class="mt12 s-links ghost block row sp" data-act="plan:gruppe" data-k="wg" aria-expanded="${offen}"><b>${t('plan.wg', { gast: esc(wgv.gast) })}</b><span class="mute">${erledigt} / ${posten.length + wgv.ohnePlan.length} ${icon(offen ? 'pfeil_hoch' : 'pfeil_runter', { groesse: 16, klasse: 'nackt' })}</span></button>${offen ? posten.map((x) => zeile(x, nach, A, R)).join('') + ohne : ''}`;
}

function listeKarte(nach, A, ui, gruppen, wgv, R) {
  const zu = new Set(ui.planZu || []);
  const html = wgRubrik(wgv, nach, A, zu, R) + gruppen.map(({ kat, posten }) => {
    const offen = !zu.has(kat), erledigt = posten.filter((x) => x.e.erledigt).length;
    return `<button class="mt12 s-links ghost block row sp" data-act="plan:gruppe" data-k="${kat}" aria-expanded="${offen}"><b>${t('kat.' + kat)}</b><span class="mute">${erledigt} / ${posten.length} ${icon(offen ? 'pfeil_hoch' : 'pfeil_runter', { groesse: 16, klasse: 'nackt' })}</span></button>${offen ? posten.map((x) => zeile(x, nach, A, R)).join('') : ''}`;
  }).join('');
  return `<div class="card"><div class="row sp"><h2 class="m0">${t('plan.liste')}</h2><button class="ghost" data-act="plan:kopieren">${t('plan.kopieren')}</button></div>
    <div class="mt6 row wrap"><button class="link" data-act="plan:alle" data-v="auf">${t('plan.alle_auf')}</button><button class="link" data-act="plan:alle" data-v="zu">${t('plan.alle_zu')}</button></div>${html}</div>`;
}

function render({ state, inhalte, ui }) {
  const P = state.planer, A = P.aktuell, nach = new Map(inhalte.lebensmittel.map((f) => [f.id, f]));
  const q = ui.planSuche || '';
  const treffer = suchTreffer(state, inhalte, q);
  const kopf = seitenkopf(t('plan.titel'), { symbol: 'korb', inhalt: `
    <p class="mv8 mute">${t('plan.text', { kcal: state.settings.budget })}</p>
    <label>${t('plan.form')}</label><div>${FORMEN.map((f) => pille('plan:form', { f }, t('plan.form.' + f), P.form === f)).join('')}</div>
    <label>${t('plan.saison')}</label><div>${pille('plan:saison', {}, t('plan.saison.an', { monat: MONATE[monatVon(heute()) - 1] }), P.saison !== false)}</div>
    <div class="mt4 mute">${t('plan.saison.text')}</div>
    <label for="psuche">${t('plan.ausschliessen')}</label><input id="psuche" data-input="plan:suche" value="${esc(q)}" autocomplete="off" placeholder="${t('plan.suche_platzhalter')}">
    <div class="mt6">${treffer.map((f) => pille('plan:aus', { id: f.id }, '+ ' + esc(f.name), false)).join('')}</div>
    ${P.ausgeschlossen.length ? `<div class="mt6 mute">${t('plan.ausgeschlossen')}</div><div>${P.ausgeschlossen.map((id) => pille('plan:wieder', { id }, esc(nach.get(id)?.name ?? id) + ' ' + icon('kreuz', { groesse: 14, klasse: 'nackt' }), true)).join('')}</div>` : ''}
    <button class="mt12 block" data-act="plan:planen">${A ? t('plan.neu') : t('plan.planen')}</button>
    <div class="mt8 mute">${t('plan.hinweis')}</div>` });
  const wgv = wgVorschlag(state, inhalte, ui.wgTag || heute()), gruppenListe = liste(state, nach, wgv);
  const R = rezepteZurListe({ gerichte: inhalte.kochen?.gerichte, zutatenIds: inhalte.kochen?.zutaten_ids, rezepte: inhalte.rezepte, ausgeschlossen: P.ausgeschlossen,
    liste: [...(A?.einkauf || []).map((e) => zutatSchluessel(e.id)), ...(wgv?.ohnePlan || []).map((x) => zutatSchluessel(x.id, x.name))] });
  const listenKarte = gruppenListe.length || wgv ? listeKarte(nach, A, ui, gruppenListe, wgv, R) : '';
  return kopf + listenKarte; // Ergebnis (Nährstoffe) und Tagesansicht sind ausgeblendet (D-120); der Plan rechnet sie weiter mit
}

function renderModal() { return ''; }

// Nur das Angehakte, unter Überschriften, ohne Striche und Leerzeilen: in Google Keep wird jede Zeile ein Haken (Issue #40).
function listeAlsText(state, inhalte) {
  const nach = new Map(inhalte.lebensmittel.map((f) => [f.id, f]));
  const wgv = wgVorschlag(state, inhalte);
  const zeile = (x) => { const f = nach.get(x.e.id); return `${f.name}: ${handelsmenge(f, x.e.portionen * f.portionen[0].menge).text}`; };
  const wgZeilen = wgv ? [...wgv.imPlan.filter((e) => e.erledigt).map((e) => zeile({ e })), ...wgv.ohnePlan.filter((x) => x.erledigt).map((x) => x.name)] : [];
  const gruppen = liste(state, nach, wgv).map(({ kat, posten }) => ({ titel: t('kat.' + kat), zeilen: posten.filter((x) => x.e.erledigt).map(zeile) }));
  return [{ titel: wgv && t('plan.wg', { gast: wgv.gast }), zeilen: wgZeilen }, ...gruppen].filter((g) => g.zeilen.length).flatMap((g) => [g.titel, ...g.zeilen]).join('\n');
}

const actions = {
  saison: ({ store }) => store.update((s) => { s.planer.saison = s.planer.saison === false; }),
  gruppe: ({ ui, setUi }, el) => { const zu = new Set(ui.planZu || []); zu.has(el.dataset.k) ? zu.delete(el.dataset.k) : zu.add(el.dataset.k); setUi({ planZu: [...zu] }); },
  alle: ({ setUi }, el) => setUi({ planZu: el.dataset.v === 'zu' ? ['wg', ...REIHENFOLGE] : [] }),
  form: ({ store }, el) => store.update((s) => { s.planer.form = el.dataset.f; }),
  aus: ({ store, ui, setUi }, el) => { store.update((s) => { s.planer.ausgeschlossen.push(el.dataset.id); }); setUi({ planSuche: '' }); },
  wieder: ({ store }, el) => store.update((s) => { s.planer.ausgeschlossen = s.planer.ausgeschlossen.filter((x) => x !== el.dataset.id); }),
  planen: ({ store, state, inhalte, toast }) => {
    const seed = Math.floor(Math.random() * 2 ** 31) + 1;
    const saison = state.planer.saison !== false, monat = saison ? monatVon(heute()) : undefined;
    const r = plane({ lebensmittel: inhalte.lebensmittel, form: state.planer.form, ausgeschlossen: state.planer.ausgeschlossen, seed, kcalZiel: state.settings.budget, monat });
    store.update((s) => {
      s.planer.aktuell = { erstellt: heute(), form: s.planer.form, saison, monat, kcalZiel: s.settings.budget, schnitt: r.schnitt, tage: r.tage, einkauf: r.einkauf.map((e) => ({ ...e, erledigt: false })) };
    });
    toast(t('plan.fertig'));
  },
  wghaken: ({ store }, el) => store.update((s) => {
    const liste = s.wg.haken[el.dataset.r] || [], n = el.dataset.n;
    s.wg.haken[el.dataset.r] = liste.includes(n) ? liste.filter((x) => x !== n) : [...liste, n];
  }),
  haken: ({ store }, el) => store.update((s) => { const e = s.planer.aktuell.einkauf.find((x) => x.id === el.dataset.id); if (e) e.erledigt = !e.erledigt; }),
  kopieren: ({ state, inhalte, toast }) => {
    const text = listeAlsText(state, inhalte);
    if (!text) return toast(t('plan.nichts_angehakt'));
    (navigator.clipboard?.writeText(text) ?? Promise.reject()).then(() => toast(t('plan.kopiert')), () => toast(t('plan.kopieren_fehler')));
  },
};

const inputs = {
  suche: ({ setUi }, el) => {
    const pos = el.selectionStart;
    setUi({ planSuche: el.value });
    const neu = document.getElementById('psuche');
    if (neu) { neu.focus(); neu.setSelectionRange(pos, pos); }
  },
};

return { wgVorschlag, render, renderModal, actions, inputs };
})();
// src/rules/kochen.js
M["src/rules/kochen.js"] = (() => {
// "Was kochen wir?": Suche nach Vorrat, eigene Klassiker. Reine Funktionen.
// Jeder Vorschlag bekommt eine Frischebeilage, die gerade Saison hat.

const { inSaison } = M["src/rules/saison.js"];

const MAX_NAME = 60;
const MAX_KLASSIKER = 30;

const beilagenImMonat = (beilagen, monat) => beilagen.filter((b) => b.saison.every((id) => inSaison(id, monat)));

/** Beilage für Platz n; "dreh" blättert weiter. */
const beilageFuer = (liste, n, dreh = 0) => liste[(n + dreh) % liste.length].text;

/** Gerichte mit mindestens einer vorhandenen Zutat; wenig Fehlendes zuerst, dann kurze Zeit. */
function passend(gerichte, da, anzahl = 3) {
  return gerichte
    .map((g) => ({ g, fehlt: g.zutaten.filter((z) => !da.includes(z)) }))
    .filter((x) => x.fehlt.length < x.g.zutaten.length)
    .sort((a, b) => a.fehlt.length - b.fehlt.length || a.g.minuten - b.g.minuten)
    .slice(0, anzahl);
}

// Frisch gekauft außerhalb der Saison teuer und fad; Dose, TK und Lagerware bleiben, wo sie sind
const SOMMERGEMUESE = ['zucchini', 'paprika_rot', 'gurke'];

/** Gerichte mit Sommergemüse außerhalb der Saison nach hinten, sonst bleibt die Reihenfolge. Was schon da ist, zählt nicht. */
function sommerZuletzt(treffer, zutatenIds, monat, da = []) {
  const stoert = (x) => Number(x.g.zutaten.some((z) => !da.includes(z) && SOMMERGEMUESE.includes(zutatenIds[z]) && !inSaison(zutatenIds[z], monat)));
  return [...treffer].sort((a, b) => stoert(a) - stoert(b));
}

/** Neue Liste mit dem Gericht; leere, doppelte und überzählige Namen ändern nichts. */
function mitKlassiker(liste, name, id) {
  const n = String(name ?? '').trim().slice(0, MAX_NAME);
  if (!n || liste.length >= MAX_KLASSIKER || liste.some((k) => k.name.toLowerCase() === n.toLowerCase())) return liste;
  return [...liste, { id, name: n }];
}

return { MAX_NAME, MAX_KLASSIKER, beilagenImMonat, beilageFuer, passend, sommerZuletzt, mitKlassiker };
})();
// src/rules/schaetzung.js
M["src/rules/schaetzung.js"] = (() => {
// Gescannte Produkte (Open Food Facts) bringen oft keine Mineralstoffe und Vitamine mit. Fehlende Werte werden vom
// passenden Grundlebensmittel übernommen; was das Produkt selbst angibt, bleibt. Gerechnet beim Anzeigen, nichts gespeichert,
// deshalb gilt es auch für alte Einträge. Zuordnung über den Namen wie im Wochenblick (nur pflanzliche und fermentierte
// Lebensmittel, nie Gerichte), dazu eine Gegenprobe über die Kalorien. Annahmen des Teams, nicht aus einer Quelle.

const { NAEHR_IDS } = M["src/rules/naehrstoffe.js"];
const { nameZuLebensmittel, kandidatenAus } = M["src/rules/wochenblick.js"];

// Kalorien des Produkts im Verhältnis zum Grundlebensmittel. Außerhalb ist es vermutlich etwas anderes
// (trocken statt gekocht, Tee mit Orangengeschmack statt Orange).
const KCAL_VON = 0.65;
const KCAL_BIS = 1.5;

const istGescannt = (f) => String(f.id).startsWith('off-');

/** Dieselbe Liste; gescannte Produkte mit Lücken als ergänzte Kopie mit `geschaetztWie` (Name des Grundlebensmittels). */
function schaetzeFehlende(lebensmittel) {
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

return { KCAL_VON, KCAL_BIS, schaetzeFehlende };
})();
// src/rules/naehrbeet.js
M["src/rules/naehrbeet.js"] = (() => {
// Nährstoff-Beet auf „Was kochen wir?“: eine Pflanze je Nährstoff (drei Größen, keine Zahlen), über die letzten sieben Tage.
// Bewusst keine Tagesansicht (Nutzerin: „täglich finde ich triggernd“). Gleitendes Fenster, damit montags nichts auf null
// springt. Heute zählt erst ab morgen, sonst zieht ein halb eingetragener Tag den Schnitt nach unten. Gezählt wird der Schnitt über die Tage mit Einträgen; ein vergessener Tag gilt nicht als Mangel.
// Antippen einer Pflanze zeigt drei Gerichte, in denen viel vom Nährstoff steckt.

const { CONFIG } = M["src/config.js"];
const { NAEHR_IDS, naehrMenge, tagesSumme, abdeckung, foodsNachId } = M["src/rules/naehrstoffe.js"];
const { schaetzeFehlende } = M["src/rules/schaetzung.js"];
const { addTage } = M["src/util/date.js"];

const VOLL_AB = 0.9;
const MITTEL_AB = 0.4;
const FENSTER_TAGE = 7;
const AB_TAGEN = 3; // vorher haben alle Pflanzen dieselbe Größe, sonst wäre es doch wieder eine Tagesbilanz

const groesse = (anteil) => (anteil >= VOLL_AB ? 'voll' : anteil >= MITTEL_AB ? 'mittel' : 'klein');

/**
 * @param {Record<string, object[]>} eintraege  je Datum  @param {string} heute  zählt selbst nicht mit; das Fenster endet gestern
 * @returns {{tage: number, pflanzen: Array<{id: string, name: string, groesse: 'voll'|'mittel'|'klein'|null}>, geschaetzt: Array<{name: string, wie: string}>}}
 *   groesse ist null, solange weniger als AB_TAGEN Tage etwas Zählbares haben.
 *   geschaetzt: gescannte Produkte im Fenster, deren fehlende Werte vom Grundlebensmittel stammen.
 */
function naehrBeet(eintraege, heute, lebensmittel) {
  const nach = foodsNachId(schaetzeFehlende(lebensmittel));
  const fenster = Array.from({ length: FENSTER_TAGE }, (_, i) => eintraege[addTage(heute, -(i + 1))] || [])
    .filter((liste) => liste.some((e) => nach.get(e.foodId)?.naehrstoffe));
  const summen = fenster.map((liste) => tagesSumme(liste, nach));
  const geschaetzt = [...new Set(fenster.flat().map((e) => nach.get(e.foodId)).filter((f) => f?.geschaetztWie))]
    .map((f) => ({ name: f.name, wie: f.geschaetztWie }));
  const tage = summen.length;
  const a = tage < AB_TAGEN ? null : abdeckung(Object.fromEntries(NAEHR_IDS.map((n) => [n, summen.reduce((s, x) => s + x[n], 0) / tage])));
  return { tage, geschaetzt, pflanzen: NAEHR_IDS.map((id) => ({ id, name: CONFIG.naehrstoffziele[id].label, groesse: a ? groesse(a[id]) : null })) };
}

/**
 * Gerichte mit dem meisten vom Nährstoff, gerechnet mit einer Standardportion je Zutat (Annahme, keine Rezeptmengen).
 * @param {Record<string, string>} zutatenIds  Zutatenname → Lebensmittel-Id
 * @returns {Array<{g: object, aus: string}>}  aus = Zutat, die am meisten beiträgt
 */
function gerichteFuer(nid, gerichte, zutatenIds, lebensmittel, anzahl = 3) {
  const nach = foodsNachId(lebensmittel);
  return gerichte.map((g) => {
    const teile = g.zutaten.map((z) => {
      const f = nach.get(zutatenIds[z]);
      return { z, menge: f ? naehrMenge(f, nid, f.portionen[0].menge) : 0 };
    }).sort((a, b) => b.menge - a.menge);
    return { g, aus: teile[0].z, summe: teile.reduce((s, x) => s + x.menge, 0) };
  }).sort((a, b) => b.summe - a.summe || a.g.minuten - b.g.minuten).slice(0, anzahl).map(({ g, aus }) => ({ g, aus }));
}

return { VOLL_AB, MITTEL_AB, FENSTER_TAGE, AB_TAGEN, groesse, naehrBeet, gerichteFuer };
})();
// src/views/kochen.js
M["src/views/kochen.js"] = (() => {
// Seite "Was kochen wir?": Nährstoff-Beet mit Gerichten, "Was ist da?", eigene Klassiker. Aufgerufen von "Heute".

const { t } = M["src/i18n/de.js"];
const { esc, ampelZeichen, sheet, pille } = M["src/util/html.js"];
const { heute } = M["src/util/date.js"];
const { icon } = M["src/util/icons.js"];
const { seitenkopf, karte, knopf } = M["src/util/ui.js"];
const { mitKlassiker, beilagenImMonat, beilageFuer, passend, sommerZuletzt, MAX_NAME, MAX_KLASSIKER } = M["src/rules/kochen.js"];
const { wahlHeute, wahlInhalt, frisches, rezeptLink, quelleVon, allergenZeile } = M["src/teile/kochwahl.js"];
const { monatVon } = M["src/rules/saison.js"];
const { ampelPortion } = M["src/rules/ampel.js"];
const { rezeptVon } = M["src/rules/rezepte.js"];
const { naehrBeet, gerichteFuer, AB_TAGEN } = M["src/rules/naehrbeet.js"];

const REITER = ['ideen', 'vorrat', 'klassiker'];

// Saisonale Reiter: Name in gerichte.json und die Monate, in denen er erscheint
const SAISON = { weihnachten: [12], winter: [1, 2] };

const reiterFuer = (monat) => [...REITER, ...Object.keys(SAISON).filter((r) => SAISON[r].includes(monat))];

const AUSWAHL = 9; // so viele passende Gerichte lassen sich in Dreiergruppen durchblättern

/** Drei aus der Liste; „seite“ blättert weiter und fängt am Ende wieder vorn an. */
const drei = (liste, seite = 0) => {
  const seiten = Math.ceil(liste.length / 3) || 1;
  return liste.slice((seite % seiten) * 3, (seite % seiten) * 3 + 3);
};

const weitere = (liste) => (liste.length > 3 ? `<button class="block" data-act="kochen:weitere">${t('kochen.weitere')}</button>` : '');

// Farbe und kcal je Portion bei den eigenen Kurzrezepten
const energie = (kcal) => (kcal ? `<div class="energie">${ampelZeichen(ampelPortion(kcal))} <span class="mute">${t('rezepte.je_portion', { n: kcal })}</span></div>` : '');

const nehmen = (name, beilage, rezeptId = '', quelle = 'ideen') => knopf('kochen:nehmen', t('kochen.nehmen'), { art: 'ghost', daten: { name, beilage, quelle, ...(rezeptId ? { rezept: rezeptId } : {}) } });

const gericht = (g, beilage, zusatz = '') => karte({
  marke: t('kochen.marke', { n: g.minuten }),
  titel: esc(g.name),
  inhalt: `${zusatz ? `<div class="mute">${zusatz}</div>` : ''}${energie(g.kcal)}${frisches(beilage)}<div class="row wrap">${nehmen(g.name, beilage, g.schritte ? g.id : '', quelleVon(g.id))}${rezeptLink(g.id)}</div>`,
});

const angaben = (r) => [r.p && t('rezepte.portionen', { n: esc(r.p) }), r.d && esc(r.d)].filter(Boolean).join(' · ');

function rezeptDialog(r, zutat, auch = []) {
  return sheet(esc(r.t), `<p class="mute">${angaben(r)}</p>${energie(r.kcal)}
    <h3>${t('rezepte.zutaten')}</h3><ul>${r.z.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>${allergenZeile(r.z)}
    <h3>${t('rezepte.schritte')}</h3><ol>${r.s.map((x) => `<li>${esc(x)}</li>`).join('')}</ol>
    <button class="mt12 block" data-act="kochen:rezeptNehmen" data-id="${esc(r.id)}">${t('kochen.nehmen')}</button>
    ${auch.length ? `<h3>${t('rezepte.auch_mit', { zutat: esc(zutat) })}</h3>${auch.map((x) => `<div>${knopf('kochen:rezept', esc(x.t), { art: 'link', daten: { id: x.id, zutat, auch: [r.id, ...auch.map((a) => a.id).filter((id) => id !== x.id)].join(' ') } })}</div>`).join('')}` : ''}
    <p class="mute">${t('rezepte.eigen')}</p>`, 'kochen:schliessen');
}

/** Das Beet der letzten sieben Tage; angetippte Pflanze zeigt darunter drei Gerichte. */
function beetAnsicht(state, inhalte, ui, beilageZu) {
  const K = inhalte.kochen;
  const { tage, pflanzen, geschaetzt } = naehrBeet(state.eintraege, heute(), [...(inhalte.lebensmittel || []), ...(state.eigeneLebensmittel || [])]);
  const offen = pflanzen.find((x) => x.id === ui.naehrOffen);
  const knoepfe = pflanzen.map((x) => `<button class="pflanze ${x.groesse || 'mittel'}" data-act="kochen:pflanze" data-id="${x.id}" aria-expanded="${offen === x}" aria-label="${x.name}${x.groesse ? ': ' + t('naehrbeet.' + x.groesse) : ''}">${icon('spross', { klasse: 'nackt' })}<span>${x.name}</span></button>`).join('');
  const hinweis = tage < AB_TAGEN ? t('naehrbeet.waechst_noch', { n: AB_TAGEN, m: tage }) : t('naehrbeet.grob');
  const schaetzung = geschaetzt.length
    ? `<p class="mb0 mute">${t('naehrbeet.geschaetzt', { liste: geschaetzt.map((x) => t('naehrbeet.geschaetzt_wie', { name: esc(x.name), wie: esc(x.wie) })).join('; ') })}</p>` : '';
  const karte = `<div class="card naehrkarte"><h2>${t('naehrbeet.titel')}</h2><div class="naehrbeet">${knoepfe}</div>
    <p class="mb0 mute">${offen ? '' : t('naehrbeet.tipp') + ' '}${hinweis}</p>${schaetzung}</div>`;
  if (!offen) return karte;
  // Rückmeldung zu den letzten sieben Tagen, wie früher im Tagebuch
  const stand = offen.groesse
    ? `<b>${offen.name}: ${t('naehrbeet.' + offen.groesse)}.</b> ${t('naehrbeet.satz.' + offen.groesse)}`
    : `<b>${offen.name}:</b> ${t('naehrbeet.satz.offen')}`;
  const ueberschrift = `<div class="quote" role="status">${stand}</div><h2>${t('naehrbeet.gerichte', { name: offen.name })}</h2>`;
  const alle = sommerZuletzt(gerichteFuer(offen.id, K.gerichte, K.zutaten_ids, inhalte.lebensmittel, AUSWAHL), K.zutaten_ids, monatVon(heute()));
  return karte + ueberschrift + drei(alle, ui.kochSeite)
    .map((x) => gericht(x.g, beilageZu(x.g), t('naehrbeet.durch', { zutat: esc(x.aus) }))).join('') + weitere(alle);
}

function render({ state, inhalte, ui }) {
  const K = inhalte.kochen, reiter = reiterFuer(monatVon(heute())), tab = reiter.includes(ui.kochTab) ? ui.kochTab : 'ideen', t0 = heute();
  const beilagen = beilagenImMonat(K.beilagen, monatVon(t0));
  const versatz = state.settings.seed % beilagen.length;
  const kopf = seitenkopf(t('kochen.titel'), { symbol: 'kochmuetze', inhalt: `
    <div class="reiter">${reiter.map((r) => pille('kochen:reiter', { r }, t('kochen.reiter.' + r), tab === r)).join('')}</div>
    <div class="mute">${t('kochen.text.' + tab)}</div>` });

  const w = wahlHeute(state);
  // Das Beet bleibt auch mit gewähltem Gericht sichtbar; die Wahl steht dann darüber
  if (tab === 'ideen') {
    return kopf + (w ? karte({ inhalt: wahlInhalt(w) }) : '') + beetAnsicht(state, inhalte, ui, (g) => beilageFuer(beilagen, versatz + K.gerichte.indexOf(g)));
  }
  if (w && !ui.kochNeu) {
    return kopf + karte({ inhalt: wahlInhalt(w) + knopf('kochen:anders', t('kochen.anders'), { art: 'link' }) });
  }

  if (tab === 'vorrat') {
    const da = ui.kochDa || [];
    const treffer = sommerZuletzt(passend(K.gerichte, da, AUSWAHL), K.zutaten_ids, monatVon(heute()), da);
    return kopf + karte({ inhalt: K.vorrat.map((z) => pille('kochen:zutat', { z }, esc(z), da.includes(z))).join('') }) +
      (treffer.length
        ? drei(treffer, ui.kochSeite).map((x) => gericht(x.g, beilageFuer(beilagen, versatz + K.gerichte.indexOf(x.g)),
          x.fehlt.length ? t('kochen.fehlt', { liste: esc(x.fehlt.join(', ')) }) : t('kochen.alles_da'))).join('') + weitere(treffer)
        : `<p class="mute">${t('kochen.antippen')}</p>`);
  }

  if (SAISON[tab]) {
    return kopf + (K[tab] || []).map((g, i) => gericht(g, beilageFuer(beilagen, versatz + i))).join('');
  }

  const dreh = ui.kochDreh || {};
  const karten = state.kochen.klassiker.map((k, i) => {
    const beilage = beilageFuer(beilagen, versatz + i, dreh[k.id] || 0);
    const offen = ui.kochAnders === k.id;
    return karte({ inhalt: `<div class="row sp"><h3 class="grow">${esc(k.name)}</h3><button class="link" data-act="kochen:entfernen" data-id="${esc(k.id)}" aria-label="${t('kochen.entfernen', { name: esc(k.name) })}">${icon('kreuz', { groesse: 18 })}</button></div>
      ${frisches(beilage)}${offen ? `<p><b>${t('kochen.mal_anders')}</b> ${esc(K.abwandlungen[(i + (dreh[k.id] || 0)) % K.abwandlungen.length])}</p>` : ''}
      <div class="row wrap">${nehmen(k.name, beilage, '', 'klassiker')}<button class="link" data-act="kochen:beilage" data-id="${esc(k.id)}">${t('kochen.andere_beilage')}</button><button class="link" data-act="kochen:abwandeln" data-id="${esc(k.id)}" aria-expanded="${offen}">${offen ? t('kochen.wie_immer') : t('kochen.abwandeln')}</button></div>` });
  }).join('');
  return kopf + karten + karte({ inhalt: `<label for="klassikerNeu">${t(state.kochen.klassiker.length ? 'kochen.neu_weitere' : 'kochen.neu_erstes')}</label>
    <input id="klassikerNeu" maxlength="${MAX_NAME}" autocomplete="off" data-input="kochen:entwurf" value="${esc(ui.kochEntwurf || '')}">
    <button class="mt8 ghost" data-act="kochen:dazu">${t('kochen.dazu')}</button>` });
}

// Zu den eigenen Gerichten (content/gerichte.json) gehört ein Kurzrezept ohne fremde Quelle
const eigenesRezept = (g) => g && g.schritte && { id: g.id, t: g.name, p: String(g.portionen || 2), d: t('kochen.dauer', { n: g.minuten }), z: g.mengen, s: g.schritte, kcal: g.kcal };
const rezeptZu = (inhalte, id) => eigenesRezept(rezeptVon(inhalte.rezepte, id));

function renderModal({ inhalte, ui }) {
  if (ui.modal?.typ !== 'rezept') return '';
  const r = rezeptZu(inhalte, ui.modal.id);
  return r ? rezeptDialog(r, ui.modal.zutat, (ui.modal.auch || []).map((id) => rezeptZu(inhalte, id)).filter(Boolean)) : '';
}

/** Beim Öffnen zuerst die heutige Wahl zeigen. */
const beimOeffnen = (ui) => { ui.kochNeu = false; };

const actions = {
  reiter: ({ setUi }, el) => setUi({ kochTab: el.dataset.r, kochNeu: true, kochSeite: 0 }),
  weitere: ({ ui, setUi }) => setUi({ kochSeite: (ui.kochSeite || 0) + 1 }),
  rezept: ({ setUi }, el) => setUi({ modal: { von: 'kochen', typ: 'rezept', id: el.dataset.id, zutat: el.dataset.zutat, auch: (el.dataset.auch || '').split(' ').filter(Boolean) } }),
  schliessen: ({ setUi }) => setUi({ modal: null }),
  rezeptNehmen: ({ store, state, inhalte, ui, setUi }, el) => {
    const r = rezeptZu(inhalte, el.dataset.id);
    const beilagen = beilagenImMonat(inhalte.kochen.beilagen, monatVon(heute()));
    ui.kochNeu = false;
    store.update((s) => { s.kochen.heute = { datum: heute(), name: r.t, beilage: beilageFuer(beilagen, state.settings.seed % beilagen.length), rezeptId: r.id, quelle: quelleVon(r.id) }; }, { silent: true });
    setUi({ ansicht: 'kochen', modal: null });
    window.scrollTo(0, 0);
  },
  pflanze: ({ ui, setUi }, el) => setUi({ naehrOffen: ui.naehrOffen === el.dataset.id ? null : el.dataset.id, kochSeite: 0 }),
  zutat: ({ ui, setUi }, el) => {
    const da = ui.kochDa || [], z = el.dataset.z;
    setUi({ kochDa: da.includes(z) ? da.filter((x) => x !== z) : [...da, z], kochSeite: 0 });
  },
  nehmen: ({ store, ui, setUi }, el) => {
    ui.kochNeu = false;
    ui.naehrOffen = null;
    store.update((s) => { s.kochen.heute = { datum: heute(), name: el.dataset.name, beilage: el.dataset.beilage, quelle: el.dataset.quelle, ...(el.dataset.rezept ? { rezeptId: el.dataset.rezept } : {}) }; }, { silent: true });
    setUi({ ansicht: 'kochen' });
    window.scrollTo(0, 0);
  },
  anders: ({ setUi }) => setUi({ kochNeu: true }),
  beilage: ({ ui, setUi }, el) => setUi({ kochDreh: { ...ui.kochDreh, [el.dataset.id]: (ui.kochDreh?.[el.dataset.id] || 0) + 1 } }),
  abwandeln: ({ ui, setUi }, el) => setUi({ kochAnders: ui.kochAnders === el.dataset.id ? null : el.dataset.id }),
  dazu: ({ store, ui, zeichne, toast }) => {
    const name = ui.kochEntwurf;
    if (name?.trim() && store.get().kochen.klassiker.length >= MAX_KLASSIKER) { toast(t('wg.klassiker_voll')); return; }
    ui.kochEntwurf = '';
    store.update((s) => { s.kochen.klassiker = mitKlassiker(s.kochen.klassiker, name, 'k-' + Date.now().toString(36)); }, { silent: true });
    zeichne();
  },
  entfernen: ({ store }, el) => store.update((s) => { s.kochen.klassiker = s.kochen.klassiker.filter((k) => k.id !== el.dataset.id); }),
};

const inputs = {
  entwurf: ({ ui }, el) => { ui.kochEntwurf = el.value; },
};

return { reiterFuer, render, renderModal, beimOeffnen, actions, inputs };
})();
// src/views/start.js
M["src/views/start.js"] = (() => {
// Einführung und Quiz (docs/13): vier Karten, acht Szenen, Vorrang, Startpunkt.
// Der Zwischenstand wird gemerkt (lernpfad.entwurf), damit man weitermachen kann; gültig wird er erst am Ende.

const { t } = M["src/i18n/de.js"];
const { esc } = M["src/util/html.js"];
const { heute } = M["src/util/date.js"];
const { programmtag, bereichName, fertigeBausteine, bausteinBegonnen, simuliere, bereicheVon } = M["src/rules/lernpfad.js"];
const { neuerStart } = M["src/rules/neuer-start.js"];
const { mische } = M["src/rules/zufall.js"];

/** Ab welchem Baustein das Ergebnis gilt: dem ersten noch nicht begonnenen. */
function abBlock(programm) {
  const n = fertigeBausteine(programm);
  return bausteinBegonnen(programm, n) ? n + 1 : n;
}

const knoepfe = (zurueck, weiter) => `<div class="mt12 row">${zurueck ? `<button class="ghost" data-act="start:zurueck">${t('start.zurueck')}</button>` : ''}${weiter ? `<button class="grow" data-act="start:weiter">${weiter}</button>` : ''}</div>`;

function render({ state, inhalte, ui }) {
  const E = inhalte.einstieg, m = ui.start || neuerStart(state);
  const spaeter = `<button class="link" data-act="start:spaeter">${t('start.spaeter')}</button>`;
  if (m.teil === 'intro') {
    const k = E.einfuehrung[m.i];
    return `<div class="card"><div class="step">${t('start.intro_nr', { n: m.i + 1, m: E.einfuehrung.length })}</div><h2>${esc(k.titel)}</h2>${k.absaetze.map((p) => `<p>${esc(p)}</p>`).join('')}
      ${knoepfe(m.i > 0, m.i === E.einfuehrung.length - 1 ? t('start.zum_quiz') : t('start.weiter'))}</div>${spaeter}`;
  }
  if (m.teil === 'quiz') {
    const f = E.fragen[m.i];
    const wahl = mische([1, 2, 3, 4], 97 + m.i * 31);
    return `<div class="card"><div class="step">${t('start.quiz_nr', { n: m.i + 1, m: E.fragen.length })} · ${esc(f.name)}</div><h2>${esc(f.szene)}</h2>${m.i ? '' : `<p class="mute">${esc(E.quizEinleitung)}</p>`}
      ${wahl.map((w) => `<button class="opt ${m.stufen[f.bereich] === w ? 'ok' : ''}" data-act="start:antwort" data-w="${w}">${esc(f.antworten[w - 1])}</button>`).join('')}
      <button class="opt" data-act="start:antwort" data-w="0">${t('start.weiss_nicht')}</button>${knoepfe(true, '')}</div>${spaeter}`;
  }
  if (m.teil === 'fokus') {
    return `<div class="card"><h2>${t('start.fokus_titel')}</h2><p class="mute">${t('start.fokus_text')}</p>
      ${E.fragen.map((f) => `<button class="opt ${m.fokus.includes(f.bereich) ? 'ok' : ''}" data-act="start:fokus" data-b="${esc(f.bereich)}" aria-pressed="${m.fokus.includes(f.bereich)}">${esc(f.name)}</button>`).join('')}
      ${knoepfe(true, t('start.ergebnis'))}</div>`;
  }
  const ab = abBlock(state.fortschritt.programm);
  const entwurf = { ...state.lernpfad, quiz: [...state.lernpfad.quiz, { abBlock: ab, stufen: m.stufen, fokus: m.fokus }] };
  const { folge } = simuliere(entwurf, bereicheVon(inhalte), ab + 8);
  // Wo ein Bereich beim Start dieses Ergebnisses steht (gilt für „Weiß ich nicht“)
  const { stand } = simuliere(state.lernpfad, bereicheVon(inhalte), ab);
  return `<div class="card"><h2>${t('start.hier')}</h2><p class="mute">${t('start.hier_text')}</p>
    ${E.fragen.map((f) => { const s = E.stufen[(m.stufen[f.bereich] || stand[f.bereich].stufe) - 1]; return `<div class="entry"><div class="grow"><b>${esc(f.name)}</b><div class="mute">${esc(s.name)}: ${esc(s.bedeutet)}</div></div><button class="link" data-act="start:aendern" data-b="${esc(f.bereich)}" aria-label="${t('start.aendern_fuer', { name: esc(f.name) })}">${t('start.aendern')}</button></div>`; }).join('')}</div>
    <div class="card"><h2>${t('start.themen')}</h2><p class="mute">${t('start.themen_text')}</p>${folge.slice(ab).map((b) => `<div class="entry"><span class="mute">${t('start.woche', { n: b.i + 5 })}</span><span class="grow">${esc(bereichName(inhalte, b.bereich))}${b.vorne ? ' · ' + t('start.vorrang') : ''}</span></div>`).join('')}
    ${knoepfe(true, t('start.los'))}</div>`;
}

function renderModal() { return ''; }

const setze = (ctx, patch) => {
  const start = { ...(ctx.ui.start || neuerStart(ctx.state)), ...patch };
  ctx.store.update((s) => { s.lernpfad.entwurf = start; }, { silent: true });
  ctx.setUi({ start });
};

const aktuell = ({ ui, state }) => ui.start || neuerStart(state);

const nachOben = () => window.scrollTo(0, 0);

/** Ein angefangener Durchlauf verfällt, sobald man woanders hin navigiert. */
const beimNavigieren = (ui) => { ui.start = null; };

const actions = {
  weiter: (ctx) => {
    const m = aktuell(ctx), E = ctx.inhalte.einstieg;
    if (m.teil === 'intro') setze(ctx, m.i < E.einfuehrung.length - 1 ? { i: m.i + 1 } : { teil: 'quiz', i: 0 });
    else if (m.teil === 'fokus') setze(ctx, { teil: 'ergebnis' });
    else {
      const tag = programmtag(ctx.state.fortschritt.programm, heute());
      ctx.store.update((s) => {
        s.lernpfad.quiz.push({ datum: heute(), tag, abBlock: abBlock(s.fortschritt.programm), stufen: m.stufen, fokus: m.fokus });
        s.lernpfad.spaeter = null;
        s.lernpfad.entwurf = null;
      }, { silent: true });
      ctx.setUi({ ansicht: 'home', start: null });
    }
    nachOben();
  },
  zurueck: (ctx) => {
    const m = aktuell(ctx), E = ctx.inhalte.einstieg;
    if (m.teil === 'ergebnis') setze(ctx, { teil: 'fokus' });
    else if (m.teil === 'fokus') setze(ctx, { teil: 'quiz', i: E.fragen.length - 1 });
    else if (m.teil === 'quiz' && m.i === 0) setze(ctx, { teil: 'intro', i: E.einfuehrung.length - 1 });
    else setze(ctx, { i: m.i - 1 });
    nachOben();
  },
  antwort: (ctx, el) => {
    const m = aktuell(ctx), E = ctx.inhalte.einstieg, w = Number(el.dataset.w);
    const stufen = { ...m.stufen, [E.fragen[m.i].bereich]: w }; // 0 = „Weiß ich nicht“
    setze(ctx, m.i < E.fragen.length - 1 ? { stufen, i: m.i + 1 } : { stufen, teil: 'fokus' });
    nachOben();
  },
  fokus: (ctx, el) => {
    const m = aktuell(ctx), b = el.dataset.b;
    setze(ctx, { fokus: m.fokus.includes(b) ? m.fokus.filter((x) => x !== b) : [...m.fokus, b].slice(-2) });
  },
  aendern: (ctx, el) => {
    const m = aktuell(ctx), b = el.dataset.b;
    setze(ctx, { stufen: { ...m.stufen, [b]: ((m.stufen[b] || simuliere(ctx.state.lernpfad, bereicheVon(ctx.inhalte), abBlock(ctx.state.fortschritt.programm)).stand[b].stufe) % 4) + 1 } });
  },
  spaeter: ({ store, setUi }) => {
    store.update((s) => { s.lernpfad.spaeter = heute(); }, { silent: true });
    setUi({ ansicht: 'home', start: null });
    nachOben();
  },
};

return { render, renderModal, beimNavigieren, actions };
})();
// src/views/weg.js
M["src/views/weg.js"] = (() => {
// "Mein Weg": Karte der laufenden Woche (docs/13).

const { t } = M["src/i18n/de.js"];
const { seitenkopf } = M["src/util/ui.js"];
const { esc } = M["src/util/html.js"];
const { heute } = M["src/util/date.js"];
const { simuliere, programmtag, bereicheVon, bereichName, ANKOMMEN, BAUSTEIN_TAGE, bausteinVon } = M["src/rules/lernpfad.js"];
const { neuerStart } = M["src/rules/neuer-start.js"];

// Je Woche der ersten vier Wochen ein Motiv. Nur Schmuck, der Text trägt die Aussage.
const MOTIVE = [
  // Spüren: Ringe um einen Punkt
  '<circle class="voll" cx="180" cy="75" r="12"/><circle class="linie" cx="180" cy="75" r="28"/><circle class="linie" cx="180" cy="75" r="46" opacity=".6"/><circle class="linie" cx="180" cy="75" r="64" opacity=".3"/>',
  // Impulse: Wasser in Bewegung
  '<path class="linie" d="M56 48q31-22 62 0t62 0t62 0t62 0"/><path class="linie" d="M56 78q31-22 62 0t62 0t62 0t62 0" opacity=".65"/><path class="linie" d="M56 108q31-22 62 0t62 0t62 0t62 0" opacity=".35"/>',
  // Rückhalt: Bögen, die einen Punkt tragen
  '<circle class="voll" cx="180" cy="62" r="24"/><path class="linie" d="M110 70C116 112 148 126 180 126S244 112 250 70"/><path class="linie" d="M80 76C90 132 132 144 180 144S270 132 280 76" opacity=".35"/>',
  // Bilanz: ein Pfeil hoch, einer runter (bewusst keine Waage)
  '<path class="linie" d="M140 118V36M122 54l18-18 18 18"/><path class="linie" d="M220 32v82M202 96l18 18 18-18"/><circle class="voll" cx="180" cy="75" r="9"/>',
];

// Wochen mit beiden Bereichen (D-89): Motive für Selbstakzeptanz und Selbstwirksamkeit
// Woche 1, Selbstwirksamkeit: ein umgelegter Schalter
const SCHALTER = '<rect class="linie" x="116" y="47" width="128" height="56" rx="28"/><circle class="voll" cx="216" cy="75" r="20"/><path class="linie" d="M276 56l16-10M282 75h20M276 94l16 10" opacity=".6"/>';

// Woche 2, Selbstwirksamkeit: ein Pausenzeichen in einer Linie
const PAUSE = '<path class="linie" d="M48 75H138"/><rect class="voll" x="158" y="45" width="16" height="60" rx="6"/><rect class="voll" x="186" y="45" width="16" height="60" rx="6"/><path class="linie" d="M222 75H312M296 61l16 14-16 14"/>';
// Woche 3, Selbstwirksamkeit: eine offene Tür
const TUER = '<path class="linie" d="M112 132V28H198V132M80 132H280"/><path class="voll" d="M198 28L238 44V148L198 132Z"/><path class="linie" d="M128 80H172M158 66l14 14-14 14"/>';
// Woche 4, Selbstwirksamkeit: eine Fahne
const FAHNE = '<path class="linie" d="M140 134V24M96 134H264"/><path class="voll" d="M148 28H236L216 52L236 76H148Z"/>';
const ZWEI_BEREICHE = { 1: [MOTIVE[0], SCHALTER], 2: [MOTIVE[1], PAUSE], 3: [MOTIVE[2], TUER], 4: [MOTIVE[3], FAHNE] };

// Ab Woche 5 ein Motiv je Bereich
const BEREICH_MOTIVE = {
  spueren: MOTIVE[0],
  gefuehle: MOTIVE[1],
  team: '<ellipse class="linie" cx="180" cy="80" rx="62" ry="30" opacity=".35"/><circle class="voll" cx="180" cy="36" r="17"/><circle class="linie" cx="104" cy="70" r="14"/><circle class="linie" cx="256" cy="70" r="14"/><circle class="linie" cx="136" cy="118" r="11"/><circle class="linie" cx="224" cy="118" r="11"/>',
  alltag: '<path class="linie" d="M70 100H168C196 100 202 50 236 50H288M272 36l16 14-16 14"/><path class="linie" d="M168 100H288M272 86l16 14-16 14" opacity=".4"/>',
  kueche: '<path class="linie" d="M104 78H256C252 112 222 132 180 132S108 112 104 78Z"/><path class="voll" d="M180 74C152 74 140 56 142 38C168 36 182 52 180 74Z"/><circle class="voll" cx="212" cy="58" r="15"/>',
  bewegung: '<path class="linie" d="M60 118h34V96h34V74h34V52h34"/><path class="voll" d="M270 40a38 38 0 1 0 34 56a32 32 0 0 1-34-56z"/>',
  menschen: '<path class="linie" d="M80 34h112a10 10 0 0 1 10 10v36a10 10 0 0 1-10 10h-76l-24 20v-20H80a10 10 0 0 1-10-10V44a10 10 0 0 1 10-10z"/><path class="voll" d="M222 62h58a10 10 0 0 1 10 10v36a10 10 0 0 1-10 10h-6v18l-22-18h-30a10 10 0 0 1-10-10V72a10 10 0 0 1 10-10z"/>',
  wichtig: '<path class="voll" d="M180 28C186 62 194 70 228 76C194 82 186 90 180 124C174 90 166 82 132 76C166 70 174 62 180 28Z"/><path class="linie" d="M250 34v22M239 45h22M108 100v18M99 109h18"/>',
};

// Ab Woche 5, Selbstwirksamkeit: ein Motiv je Bereich (Selbstakzeptanz nutzt BEREICH_MOTIVE)
const WIRKUNG_MOTIVE = {
  spueren: SCHALTER,
  gefuehle: PAUSE,
  // Sprachrohr
  team: '<path class="voll" d="M130 62L214 34V116L130 88Z"/><path class="linie" d="M130 62H108V88H130M126 90l10 34h16l-8-30M236 52l24-12M240 75h30M236 98l24 12"/>',
  // Raster mit einer geänderten Stelle
  alltag: '<path class="linie" d="M104 42h36v28h-36zM162 42h36v28h-36zM220 42h36v28h-36zM104 86h36v28h-36zM220 86h36v28h-36z" opacity=".5"/><path class="voll" d="M162 86h36v28h-36z"/>',
  // Topf mit Deckel
  kueche: '<path class="linie" d="M122 68H238V116a14 14 0 0 1-14 14H136a14 14 0 0 1-14-14ZM104 82h18M238 82h18M114 56H246"/><path class="voll" d="M164 40h32v14h-32z"/>',
  // Schritte nach vorn
  bewegung: '<path class="linie" d="M112 45l30 30-30 30" opacity=".35"/><path class="linie" d="M164 45l30 30-30 30" opacity=".65"/><path class="linie" d="M216 45l30 30-30 30"/>',
  menschen: TUER,
  // Freigehaltener Platz
  wichtig: '<path class="linie" stroke-dasharray="10 10" d="M138 33h84v84h-84z"/><path class="linie" d="M180 55v40M160 75h40"/>',
};

function render({ state, inhalte }) {
  const L = state.lernpfad, programm = state.fortschritt.programm;
  const tag = programmtag(programm, heute());
  // Nur die laufende Woche, ohne Vorschau. Wochen mit zwei Bereichen erklären, wozu die Impulse auf „Heute“ einladen.
  const karte = (motiv, titel, frage, text, schild = '') => `<div class="card wochenkarte"><svg viewBox="0 0 360 150" aria-hidden="true">${motiv}</svg>
    <div class="innen">${schild ? `<span class="tag">${schild}</span>` : ''}<h2>${titel}</h2><div class="frage">${frage}</div><p>${text}</p></div></div>`;
  // Jede Woche gleich aufgebaut: Einleitung, Selbstakzeptanz, Selbstwirksamkeit.
  const woche = (() => {
    let nummer, titel, text, key, motive;
    if (tag <= ANKOMMEN) {
      nummer = Math.ceil(tag / BAUSTEIN_TAGE);
      key = `weg.w${nummer}`;
      [titel, text, motive] = [t(`${key}.titel`), t(`${key}.text`), ZWEI_BEREICHE[nummer]];
    } else {
      const i = bausteinVon(tag), { bereich } = simuliere(L, bereicheVon(inhalte), i + 1).folge[i];
      nummer = ANKOMMEN / BAUSTEIN_TAGE + i + 1;
      key = `weg.bereich.${bereich}`;
      [titel, text, motive] = [esc(bereichName(inhalte, bereich)), t(`${key}.text`), [BEREICH_MOTIVE[bereich], WIRKUNG_MOTIVE[bereich]]];
    }
    const bereichsKarte = (motiv, art, schild) => karte(motiv, t(`${key}.${art}.titel`), t(`${key}.${art}.frage`), t(`${key}.${art}.text`), t(schild));
    return `<div class="card"><span class="tag">${t('start.woche', { n: nummer })}</span><h2>${titel}</h2><div>${text}</div></div>
    ${bereichsKarte(motive[0], 'akzeptanz', 'weg.akzeptanz')}
    ${bereichsKarte(motive[1], 'wirkung', 'weg.wirksamkeit')}`;
  })();

  return `${seitenkopf(t('weg.titel'))}
    ${woche}
    <button class="block ghost" data-act="weg:quiz">${t('weg.quiz_nochmal')}</button>`;
}

function renderModal() { return ''; }

// Ohne vollständiges Quiz gibt es noch keinen Weg: dorthin weiterleiten, an die offene Stelle
function nachRender({ state, setUi }) {
  if (state.lernpfad.quiz.length) return;
  setUi({ ansicht: 'start', modal: null, start: neuerStart(state) });
  window.scrollTo(0, 0);
}

const actions = {
  quiz: ({ state, setUi }) => { setUi({ ansicht: 'start', modal: null, start: neuerStart(state) }); window.scrollTo(0, 0); },
};

return { render, renderModal, nachRender, actions };
})();
// src/views/rituale.js
M["src/views/rituale.js"] = (() => {
// Dialoge für Bühne (wöchentlich), Rückblick (alle 4 Wochen) und Sätze (alle 24 Wochen).
// Entwürfe liegen in ui.modal; ein Tippen neben den Dialog schließt ihn nicht, damit nichts verloren geht.
// Die Bühne ist Unterhaltung: Gespeichert wird nur, dass die Runde vorbei ist.

const { t } = M["src/i18n/de.js"];
const { esc, pille } = M["src/util/html.js"];
const { heute, kurzesDatum } = M["src/util/date.js"];
const { icon } = M["src/util/icons.js"];
const { satz } = M["src/util/ui.js"];
const { drehbuch, schritte, mikroAntwort, nachklangFuer } = M["src/rules/lernpfad.js"];

const dialog = (titel, inhalt, klasse = '') =>
  `<div class="sheet"><div class="box ${klasse}" role="dialog" aria-modal="true"><div class="row sp"><h2 class="m0">${titel}</h2><button class="link" data-act="rituale:schliessen" aria-label="${t('standort.schliessen')}">${icon('kreuz', { groesse: 20 })}</button></div>${inhalt}</div></div>`;

const feld = (id, label, wert) =>
  `<label for="r-${id}">${esc(label)}</label><input id="r-${id}" maxlength="160" autocomplete="off" data-input="rituale:feld" data-k="${id}" value="${esc(wert || '')}">`;

// Reine Zeichen-Beiträge (ohne Buchstaben) werden größer gesetzt
const zeile = ({ wer, satz, reaktionen = [] }, neu) =>
  `<div class="auftritt${neu ? ' neu' : ''}"><p class="${/\p{L}/u.test(satz) ? '' : 'nur-zeichen'}"><span class="tag">${esc(wer)}</span><br>${esc(satz)}</p>${reaktionen.map(([von, zeichen]) => `<span class="reaktion"><b>${esc(zeichen)}</b>${esc(von)}</span>`).join('')}</div>`;

// Ablauf: Streit (Weiter) → Mikro → Entscheidung → Nachklang (Weiter) → Fertig
function buehneDialog({ state, inhalte, ui }) {
  const B = inhalte.buehne, m = ui.modal;
  const streit = schritte(drehbuch(B, state.settings.seed, m.nr));
  const nachklang = m.ende ? schritte(nachklangFuer(B, m.ende, m.nr)) : [];
  const verlauf = streit.slice(0, m.schritt);
  if (m.mikro) verlauf.push({ wer: m.mikro, satz: mikroAntwort(B, m.mikro, m.nr) });
  if (m.ende) verlauf.push({ wer: 'Regie', satz: `${m.ende}.` }, ...nachklang.slice(0, m.nach));
  const weiter = `<button class="block" data-act="rituale:weiter">${t('buehne.weiter')}</button>`;
  const vorhang = `<button class="mt10 block ghost" data-act="rituale:vorhang">${t('buehne.vorhang')}</button>`;
  let unten;
  if (m.schritt < streit.length) unten = weiter + vorhang;
  else if (!m.mikro) unten = `<h3>${t('buehne.mikro')}</h3><div>${Object.keys(B.mikro).map((s) => pille('rituale:mikro', { s }, esc(s), false)).join('')}</div>${vorhang}`;
  else if (!m.ende) unten = `<h3>${t('buehne.was_wird')}</h3><div>${B.enden.map((e) => pille('rituale:ende', { e }, esc(e), false)).join('')}</div>${vorhang}`;
  else if (m.nach < nachklang.length) unten = weiter + vorhang;
  else unten = `<button class="block" data-act="rituale:vorhang">${t('buehne.fertig')}</button>`;
  return dialog(t('buehne.titel'), `<p class="mute">${t('buehne.regie')}</p>
    <div class="verlauf">${verlauf.map((z, i) => zeile(z, i === verlauf.length - 1)).join('')}</div>
    <div class="regiepult">${unten}<p class="mute">${t('buehne.keine_therapie')}</p></div>`, 'buehne');
}

function rueckblickDialog({ inhalte, ui }) {
  const R = inhalte.rueckblick, m = ui.modal, n = m.nr - 1;
  const haken = R.haken.find((h) => h.id === m.haken);
  return dialog(t('rueckblick.titel'), `<p class="mute">${t('rueckblick.text')}</p>
    ${R.felder.map((f) => feld(f.id, `${f.name}: ${f.fragen[n % f.fragen.length]}`, m.felder[f.id])).join('')}
    <h3 class="mt14">${t('rueckblick.haken')}</h3><div>${R.haken.map((h) => pille('rituale:haken', { h: h.id }, esc(h.wahl), m.haken === h.id)).join('')}</div>
    ${haken ? feld('folge', haken.folge[n % haken.folge.length], m.felder.folge) : ''}
    <button class="mt12 block" data-act="rituale:rueckblickMerken">${t('me.speichern')}</button>`);
}

function saetzeDialog({ state, inhalte, ui }) {
  const R = inhalte.rueckblick, m = ui.modal;
  const damals = state.lernpfad.saetze.filter((x) => x.nr < m.nr).at(-1);
  if (m.gespeichert) {
    const jetzt = state.lernpfad.saetze.find((x) => x.nr === m.nr);
    return dialog(t('saetze.titel'), (damals ? '' : `<p>${t('saetze.erste')}</p>`) + R.satzanfaenge.map((s, i) =>
      `<p class="mo12-4"><b>${esc(s)}</b></p>${damals ? `<div class="mute">${t('saetze.damals', { datum: kurzesDatum(damals.datum) })}</div><div>${esc(damals.antworten[i] || '–')}</div><div class="mute">${t('saetze.heute')}</div>` : ''}<div>${esc(jetzt?.antworten[i] || '–')}</div>`).join('') +
      `<button class="mt12 block" data-act="rituale:schliessen">${t('learn.fertig')}</button>`);
  }
  return dialog(t('saetze.titel'), `<p class="mute">${t('saetze.text')}</p>${R.satzanfaenge.map((s, i) => feld('s' + i, s, m.felder['s' + i])).join('')}
    <button class="mt12 block" data-act="rituale:saetzeMerken">${t('me.speichern')}</button>`);
}

function renderModal(ctx) {
  const typ = ctx.ui.modal.typ;
  if (typ === 'buehne') return buehneDialog(ctx);
  if (typ === 'rueckblick') return rueckblickDialog(ctx);
  return saetzeDialog(ctx);
}

const aendere = (ui, setUi, patch) => setUi({ modal: { ...ui.modal, ...patch } });

// Nach jedem Schritt das Neueste zeigen
const ansEnde = () => {
  const v = globalThis.document?.querySelector('.buehne .verlauf');
  if (!v) return;
  v.scrollTop = v.scrollHeight;
  globalThis.document.querySelector('[data-act="rituale:weiter"]')?.focus();
};

const buehne = (ui, setUi, patch) => { aendere(ui, setUi, patch); ansEnde(); };

const actions = {
  schliessen: ({ setUi }) => setUi({ modal: null }),
  weiter: ({ ui, setUi }) => {
    const m = ui.modal;
    buehne(ui, setUi, m.ende ? { nach: m.nach + 1 } : { schritt: m.schritt + 1 });
  },
  mikro: ({ ui, setUi }, el) => buehne(ui, setUi, { mikro: el.dataset.s }),
  ende: ({ ui, setUi }, el) => buehne(ui, setUi, { ende: el.dataset.e, nach: 1 }),
  haken: ({ ui, setUi }, el) => aendere(ui, setUi, { haken: el.dataset.h }),
  // „Vorhang zu“ und „Fertig“: nichts Inhaltliches speichern, die Karte dieser Woche verschwindet
  vorhang: ({ store, ui, setUi }) => {
    const nr = ui.modal.nr;
    store.update((s) => { s.lernpfad.buehne.push({ nr, datum: heute() }); }, { silent: true });
    setUi({ modal: null });
  },
  rueckblickMerken: ({ store, ui, setUi, toast }) => {
    const m = ui.modal;
    store.update((s) => { s.lernpfad.rueckblicke.push({ nr: m.nr, datum: heute(), haken: m.haken, antworten: { ...m.felder } }); }, { silent: true });
    setUi({ modal: null });
    toast(t('me.gespeichert'));
  },
  saetzeMerken: ({ store, inhalte, ui, setUi }) => {
    const m = ui.modal;
    const antworten = inhalte.rueckblick.satzanfaenge.map((_, i) => m.felder['s' + i] || '');
    store.update((s) => { s.lernpfad.saetze.push({ nr: m.nr, datum: heute(), antworten }); }, { silent: true });
    aendere(ui, setUi, { gespeichert: true });
  },
};

const inputs = {
  feld: ({ ui }, el) => { ui.modal.felder[el.dataset.k] = el.value; },
};

return { renderModal, actions, inputs };
})();
// src/views/entdecken.js
M["src/views/entdecken.js"] = (() => {
// Seite "Entdecken": die WG. Gast der Runde, zwei Gerichte, Mitbewohnerfrage, Hausversammlung.
// Aufgerufen von "Heute". ui.wgTag überschreibt das Datum nur für Tests; in der Oberfläche gibt es keine Zeitreise.

const { t } = M["src/i18n/de.js"];
const { esc, pille } = M["src/util/html.js"];
const { heute, kurzesDatum } = M["src/util/date.js"];
const { icon } = M["src/util/icons.js"];
const { seitenkopf } = M["src/util/ui.js"];
const { rundeVon, rundeBis, istOffen, bewerbungen, gastDer, zutatenDer, STIMMEN } = M["src/rules/wg.js"];
const { mitKlassiker } = M["src/rules/kochen.js"];
const { rezeptVon } = M["src/rules/rezepte.js"];
const { rezeptLink, wahlHeute, allergenZeile } = M["src/teile/kochwahl.js"];

const jetzt = (ui) => ui.wgTag || heute();

const stimmeVon = (state, name) => (STIMMEN.includes(state.wg.stimmen[name]) ? state.wg.stimmen[name] : null);

function bewerbungsKarte(wg, r, state, ui) {
  const zeilen = bewerbungen(wg, r, ui.wgSeite || 0).map((b) => {
    const stimme = stimmeVon(state, b.name);
    return `<div class="mb8 row sp"><div class="grow"><b>${esc(b.name)}</b><div class="mute">${esc(b.bereich)}${stimme ? ' · ' + t('wg.war_da', { stimme: t('wg.stimme.' + stimme) }) : ''}</div></div>
      ${pille('entdecken:einziehen', { r, name: b.name }, t('wg.einziehen'), state.wg.einzug[r] === b.name)}</div>`;
  }).join('');
  return `<div class="card"><h2>${t('wg.beworben')}</h2>${zeilen}<button class="link" data-act="entdecken:weitere">${t('wg.weitere')}</button></div>`;
}

// Vorschlag für den Zettel am Sonntag: nur Anzeige, nichts wird in den Wocheneinkauf geschrieben (D-121)
function zettelKarte(g, lebensmittel) {
  const posten = zutatenDer(g, lebensmittel);
  if (!posten.length) return '';
  return `<div class="card"><h2>${t('wg.zettel')}</h2><p class="mute">${t(g.zutaten ? 'wg.zettel_text' : 'wg.zettel_text_gast')}</p>
    ${posten.map((p) => `<div class="s-listenzeile">${esc(p.name.split(',')[0])}</div>`).join('')}</div>`;
}

function gastKarten(g, state, lebensmittel, rezepte) {
  const wahl = wahlHeute(state);
  const gerichte = g.gerichte.map((x) => {
    const gewaehlt = wahl?.name === x.name;
    const klassiker = state.kochen.klassiker.some((k) => k.name.toLowerCase() === x.name.toLowerCase());
    return `<div class="task"><div class="grow"><h3>${esc(x.name)}</h3><div class="frisch"><b>${t('kochen.frisch')}</b> ${esc(x.beilage)}</div>${allergenZeile([...(rezeptVon(rezepte, x.rezeptId)?.mengen || []), x.beilage])}
      <div class="row wrap">${gewaehlt ? `<span class="mute">${t('wg.steht_heute')}</span>` : `<button class="ghost" data-act="entdecken:nehmen" data-name="${esc(x.name)}" data-beilage="${esc(x.beilage)}"${x.rezeptId ? ` data-rezept="${x.rezeptId}"` : ''}>${t('kochen.nehmen')}</button>`}
      ${x.rezeptId ? rezeptLink(x.rezeptId) : ''}
      ${klassiker ? `<span class="mute">${icon('haken', { groesse: 14 })} ${t('wg.ist_klassiker')}</span>` : `<button class="link" data-act="entdecken:klassiker" data-name="${esc(x.name)}">${t('wg.dazu')}</button>`}</div></div></div>`;
  }).join('');
  const stimme = stimmeVon(state, g.gast);
  return `<div class="card"><h2>${t('wg.eingezogen', { gast: esc(g.gast) })}</h2>
      ${g.steckbrief ? `<p>${esc(g.steckbrief)}</p>` : ''}${g.bereich ? `<div class="mute">${esc(g.bereich)}</div>` : ''}
      ${g.hinweis ? `<p class="mute">${t('wg.achtung')} ${esc(g.hinweis)}</p>` : ''}<p class="mute">${t('wg.hinweise_luecken')}</p></div>
    <div class="card"><h2>${t('wg.was_kochen')}</h2>${gerichte}
      ${g.tausch ? `<p class="mute">${t('wg.tausch')} ${esc(g.tausch)}</p>` : ''}</div>
    ${zettelKarte(g, lebensmittel)}
    <div class="card"><h2>${t('wg.frage')}</h2><p>${esc(g.frage)}</p></div>
    <div class="card"><h2>${t('wg.versammlung')}</h2><div class="row wrap">${STIMMEN.map((s) => pille('entdecken:stimme', { name: g.gast, s }, t('wg.stimme.' + s), stimme === s)).join('')}</div>
      ${stimme ? `<p class="mute" role="status">${t('wg.echo.' + stimme)}</p>` : ''}</div>`;
}

function render({ state, inhalte, ui }) {
  const wg = inhalte.wg, r = rundeVon(wg, jetzt(ui)), offen = istOffen(wg, r);
  const g = gastDer(wg, r, state.wg.einzug);
  const bewohner = Object.entries(state.wg.stimmen).filter(([, s]) => STIMMEN.includes(s))
    .map(([name, s]) => `<div class="row sp"><span>${esc(name)}</span><b>${t('wg.stimme.' + s)}</b></div>`).join('');
  return `${seitenkopf(t(offen ? 'wg.titel_offen' : 'wg.titel'), { symbol: 'sofa', inhalt: `
      <p class="mute">${t(offen ? 'wg.text_offen' : 'wg.text')}</p><div class="mute">${t('wg.bis', { datum: kurzesDatum(rundeBis(wg, r)) })}</div>` })}
    ${offen ? bewerbungsKarte(wg, r, state, ui) : ''}
    ${g ? gastKarten(g, state, inhalte.lebensmittel || [], inhalte.rezepte) : ''}
    <div class="card"><h2>${t('wg.wer_wohnt')}</h2>${bewohner || `<div class="mute">${t('wg.noch_niemand')}</div>`}</div>
    <p class="mute">${t('wg.b12')}</p>`;
}

function renderModal() { return ''; }

const beimOeffnen = (ui) => { ui.wgSeite = 0; };

const actions = {
  einziehen: ({ store }, el) => store.update((s) => { s.wg.einzug[el.dataset.r] = el.dataset.name; }),
  weitere: ({ ui, setUi }) => setUi({ wgSeite: (ui.wgSeite || 0) + 1 }),
  // Eine gemeinsame Tageswahl mit „Was kochen wir?“ und „Heute“ (D-245)
  nehmen: ({ store }, el) => store.update((s) => { s.kochen.heute = { datum: heute(), name: el.dataset.name, beilage: el.dataset.beilage, quelle: 'wg', ...(el.dataset.rezept ? { rezeptId: el.dataset.rezept } : {}) }; }),
  klassiker: ({ store, toast }, el) => {
    let neu = false;
    store.update((s) => {
      const vorher = s.kochen.klassiker;
      s.kochen.klassiker = mitKlassiker(vorher, el.dataset.name, 'k-' + Date.now().toString(36));
      neu = s.kochen.klassiker !== vorher;
    });
    if (!neu) toast(t('wg.klassiker_voll'));
  },
  stimme: ({ store }, el) => store.update((s) => { s.wg.stimmen[el.dataset.name] = el.dataset.s; }),
};

return { render, renderModal, beimOeffnen, actions };
})();
// src/views/stattfinden.js
M["src/views/stattfinden.js"] = (() => {
// Seite „Wo möchte ich heute stattfinden?“, gebaut wie „Was kochen wir?“. Aufgerufen von „Heute“.
// Fotos und Aufnahmen liegen nur auf dem Gerät (util/medien.js).

const { t } = M["src/i18n/de.js"];
const { seitenkopf, wirkung } = M["src/util/ui.js"];
const { esc, pille } = M["src/util/html.js"];
const { icon } = M["src/util/icons.js"];
const { heute, kurzesDatum } = M["src/util/date.js"];
const { frage } = M["src/util/frage.js"];
const { RUBRIKEN, MAX_TEXT, dreiVorschlaege, zieheKarte, mitFund, bunteSeite } = M["src/rules/stattfinden.js"];
const { speichereMedium, ladeMedium, loescheMedium, raeumeMedien, verkleinere } = M["src/util/medien.js"];

const ZEICHEN = { alles: 'stern', rueckzug: 'sofa', foto: 'foto', ton: 'mikrofon', lachen: 'lachen', albern: 'albern', wort: 'sprechblase', spur: 'spur', chaos: 'karten' };
const mitAufnahme = (a) => a === 'ton' || a === 'lachen';
let aufnahme = null; // laufender MediaRecorder

const name = (r) => t('statt.rubrik.' + r);
const unterzeile = (g) => `<div class="mute">${icon(ZEICHEN[g.a], { groesse: 18 })} ${name(g.a)} · ${t('statt.weit.' + g.r)}</div>`;
const knopfDatei = (text, zeichen, accept, extra = '') =>
  `<label class="knopfdatei">${icon(zeichen, { groesse: 18 })} ${text}<input type="file" accept="${accept}" ${extra} class="nur-sr" data-input="stattfinden:datei" data-on="change"></label>`;
const vorschau = (m) => (!m ? '' : m.typ === 'bild' ? `<img class="fund" alt="${t('statt.dein_foto')}" decoding="async" src="${m.url}">` : `<audio controls preload="metadata" src="${m.url}"></audio>`);
const adressen = new Map(); // je gespeichertem Medium genau eine Adresse: jede weitere hielte es zusätzlich im Speicher

async function adresse(id) {
  if (!adressen.has(id)) {
    const blob = await ladeMedium(id);
    if (!blob) return null;
    if (!adressen.has(id)) adressen.set(id, URL.createObjectURL(blob));
  }
  return adressen.get(id);
}

function vergiss(id) {
  URL.revokeObjectURL(adressen.get(id));
  adressen.delete(id);
}

function fangen(g, ui) {
  if (g.a === 'foto') return knopfDatei(t('statt.foto_machen'), 'foto', 'image/*', 'capture="environment"');
  if (mitAufnahme(g.a)) {
    return `<button class="block ghost btn-icon" data-act="stattfinden:aufnehmen">${icon(ui.stattLaeuft ? 'stopp' : 'mikrofon', { groesse: 18 })} ${t(ui.stattLaeuft ? 'statt.stopp' : 'statt.aufnehmen')}</button>`
      + (ui.stattHinweis ? `<p class="mute" role="status">${t('statt.kein_mikro')}</p>${knopfDatei(t('statt.datei'), 'mikrofon', 'audio/*')}` : '');
  }
  if (g.a === 'wort') return `<label for="statttext">${t('statt.dein_wort')}</label><textarea id="statttext" maxlength="${MAX_TEXT}" data-input="stattfinden:text">${esc(ui.stattText || '')}</textarea>`;
  return '';
}

const karte = (g, marke = '') =>
  `<div class="card"><span class="tag">${marke || name(g.a)}</span><h3>${esc(g.t)}</h3><div class="mute">${t('statt.weit.' + g.r)}</div><p class="mv8">${esc(g.x)}</p><button class="ghost" data-act="stattfinden:probieren" data-t="${esc(g.t)}">${t('statt.probieren')}</button></div>`;
const findeIdee = (inhalte, titel) => [...inhalte.stattfinden, ...(inhalte.stattfindenOffen || [])].find((g) => g.t === titel);

function auswahl(state, inhalte, ui, rubrik) {
  if (rubrik === 'chaos') {
    const k = ui.stattKarte;
    return k
      ? `<div class="card geheim"><span class="tag">${t('statt.geheim')}</span><h2 class="mt6">${esc(k.t)}</h2><p>${esc(k.x)}</p><button class="block" data-act="stattfinden:erfuellt">${t('statt.erfuellt')}</button><button class="link block" data-act="stattfinden:ziehen">${t('statt.andere_karte')}</button></div>`
      : `<div class="card verdeckt">${icon('karten', { groesse: 56 })}<h3>${t('statt.auftrag')}</h3><p class="mute">${t('statt.auftrag_text')}</p><button class="block" data-act="stattfinden:ziehen">${t('statt.ziehen')}</button></div>`;
  }
  const wahl = { seed: state.settings.seed, tag: heute(), seite: ui.stattSeite || 0 };
  let karten;
  if (rubrik === 'alles') {
    const { machen, mensch, frei } = bunteSeite(inhalte.stattfinden, inhalte.stattfindenOffen || [], state.stattfinden.funde.length, wahl);
    karten = karte(machen, t('statt.machen')) + karte(mensch, t('statt.mensch')) + karte(frei, t('statt.frei'));
  } else {
    karten = dreiVorschlaege(inhalte.stattfinden, rubrik, wahl).map((g) => karte(g)).join('');
  }
  return `${karten}<button class="block" data-act="stattfinden:weitere">${t('statt.weitere')}</button>`;
}

function gesammelt(state) {
  const funde = state.stattfinden.funde;
  if (!funde.length) return '';
  return `<div class="card"><h2>${t('statt.hier_warst_du')}</h2>${[...funde].sort((a, b) => b.datum.localeCompare(a.datum)).slice(0, 20).map((f) => `<div class="s-block entry">
    <div class="row sp"><b class="grow">${icon(ZEICHEN[f.rubrik] || 'stern', { groesse: 18 })} ${esc(f.titel)}</b><button class="link" data-act="stattfinden:entfernen" data-id="${esc(f.id)}" aria-label="${t('statt.entfernen', { name: esc(f.titel) })}">${icon('kreuz', { groesse: 18 })}</button></div>
    <div class="mute">${esc(kurzesDatum(f.datum))}${f.nachgetragen ? ' · ' + t('nachtragen.markiert') : ''}</div>${f.text ? `<div>${esc(f.text)}</div>` : ''}
    ${f.bewegt || f.datum === heute() ? wirkung(f.bewegt, 'stattfinden:bewegt', { daten: { id: f.id } }) : ''}
    ${f.medium ? `<div data-medium="${esc(f.id)}" data-typ="${f.medium === 'bild' ? 'bild' : 'ton'}"></div>` : ''}</div>`).join('')}</div>`;
}

function render({ state, inhalte, ui }) {
  const rubrik = ui.stattRubrik || 'alles';
  const offen = findeIdee(inhalte, ui.stattOffen);
  const reiter = offen ? '' : `<div class="reiter">${RUBRIKEN.map((r) => pille('stattfinden:rubrik', { r }, `${icon(ZEICHEN[r], { groesse: 18 })} ${name(r)}`, rubrik === r)).join('')}</div>
    <div class="mute">${t(rubrik === 'chaos' ? 'statt.text_chaos' : rubrik === 'albern' ? 'statt.text_albern' : 'statt.text')}</div>`;
  const kopf = seitenkopf(t('statt.titel'), { symbol: 'stern', art: 'statt-kopf', inhalt: reiter });
  if (offen) {
    return `${kopf}<div class="card">${unterzeile(offen)}<h2 class="mt6">${esc(offen.t)}</h2><p>${esc(offen.x)}</p>${fangen(offen, ui)}${vorschau(ui.stattMedium)}
      <button class="mt12 block" data-act="stattfinden:dawar">${t('statt.da_war_ich')}</button><button class="link block" data-act="stattfinden:anders">${t('statt.anders')}</button></div>`;
  }
  return kopf + auswahl(state, inhalte, ui, rubrik) + gesammelt(state);
}

function renderModal() { return ''; }

/** Gespeicherte Fotos und Aufnahmen erst nach dem Zeichnen einsetzen. */
function nachRender() {
  for (const el of document.querySelectorAll('[data-medium]')) {
    adresse(el.dataset.medium).then((url) => {
      if (!url || !el.isConnected) return;
      el.innerHTML = vorschau({ typ: el.dataset.typ, url });
    }).catch(() => {});
  }
}

function leeren(ui) {
  aufnahme?.stop();
  if (ui.stattMedium) URL.revokeObjectURL(ui.stattMedium.url);
  Object.assign(ui, { stattOffen: null, stattMedium: null, stattText: '', stattHinweis: false, stattLaeuft: false });
}

async function merke({ store, toast }, idee, ui) {
  const id = 's-' + Date.now().toString(36);
  const m = ui.stattMedium, text = ui.stattText;
  let medium = null;
  // Vor dem Speichern leeren: ein zweites Tippen fände sonst dasselbe Foto noch einmal
  leeren(ui);
  ui.stattKarte = null;
  if (m) {
    try {
      await speichereMedium(id, m.blob);
      medium = m.typ;
    } catch { toast(t('statt.nicht_gespeichert')); }
  }
  const vorher = store.get().stattfinden.funde;
  store.update((s) => { s.stattfinden.funde = mitFund(s.stattfinden.funde, { id, datum: heute(), rubrik: idee.a, titel: idee.t, text, medium }); });
  raeumeMedien(store, vorher);
}

function setzeMedium(ui, blob, typ) {
  if (ui.stattMedium) URL.revokeObjectURL(ui.stattMedium.url);
  ui.stattMedium = { blob, typ, url: URL.createObjectURL(blob) };
}

const beimOeffnen = (ui) => { ui.stattKarte = null; };
/** Beim Verlassen: Aufnahme beenden, Foto und Text nicht zur nächsten Idee mitnehmen. */
const beimNavigieren = leeren;

const actions = {
  rubrik: ({ setUi }, el) => setUi({ stattRubrik: el.dataset.r, stattSeite: 0 }),
  weitere: ({ ui, setUi }) => { setUi({ stattSeite: (ui.stattSeite || 0) + 1 }); window.scrollTo(0, 0); },
  probieren: ({ ui, setUi }, el) => { leeren(ui); setUi({ stattOffen: el.dataset.t }); window.scrollTo(0, 0); },
  bewegt: ({ store }, el) => store.update((s) => { const f = s.stattfinden.funde.find((x) => x.id === el.dataset.id); if (f) f.bewegt = true; }),
  anders: ({ ui, zeichne }) => { leeren(ui); zeichne(); },
  ziehen: ({ ui, setUi, inhalte }) => setUi({ stattKarte: zieheKarte(inhalte.stattfinden, ui.stattKarte?.t) }),
  erfuellt: (ctx) => { if (ctx.ui.stattKarte) merke(ctx, ctx.ui.stattKarte, ctx.ui); },
  dawar: (ctx) => {
    const idee = findeIdee(ctx.inhalte, ctx.ui.stattOffen);
    if (!idee) return;
    if (aufnahme) { ctx.toast(t('statt.erst_stopp')); return; }
    merke(ctx, idee, ctx.ui);
  },
  aufnehmen: async ({ ui, setUi, zeichne }) => {
    if (aufnahme) { aufnahme.stop(); return; }
    const offen = ui.stattOffen;
    try {
      const strom = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (aufnahme || ui.stattOffen !== offen) { strom.getTracks().forEach((x) => x.stop()); return; } // inzwischen woanders
      const teile = [];
      const r = new MediaRecorder(strom);
      r.ondataavailable = (e) => teile.push(e.data);
      r.onstop = () => {
        strom.getTracks().forEach((x) => x.stop()); // Mikrofon nie weiterlaufen lassen
        aufnahme = null;
        if (ui.stattOffen !== offen) return; // inzwischen woanders
        setzeMedium(ui, new Blob(teile, { type: r.mimeType }), 'ton');
        ui.stattLaeuft = false;
        zeichne();
      };
      r.start();
      aufnahme = r;
      setUi({ stattLaeuft: true, stattHinweis: false });
    } catch { if (ui.stattOffen === offen) setUi({ stattHinweis: true }); }
  },
  entfernen: async ({ store }, el) => {
    if (!(await frage(t('statt.entfernen_frage'), { ja: t('frage.loeschen'), gefahr: true }))) return;
    const id = el.dataset.id;
    loescheMedium(id).catch(() => {});
    vergiss(id);
    store.update((s) => { s.stattfinden.funde = s.stattfinden.funde.filter((f) => f.id !== id); });
  },
};

const inputs = {
  text: ({ ui }, el) => { ui.stattText = el.value; },
  datei: async ({ ui, zeichne }, el) => {
    const f = el.files?.[0];
    if (!f) return;
    const bild = f.type.startsWith('image'), offen = ui.stattOffen;
    const blob = bild ? await verkleinere(f) : f;
    if (ui.stattOffen !== offen) return; // inzwischen woanders
    setzeMedium(ui, blob, bild ? 'bild' : 'ton');
    zeichne();
  },
};

return { render, renderModal, nachRender, beimOeffnen, beimNavigieren, actions, inputs };
})();
// src/util/logo.js
M["src/util/logo.js"] = (() => {
const { icon } = M["src/util/icons.js"];

// Kopfzeile: Spross aus dem App-Symbol und Schriftzug als Umriss.
// Kein Webfont: sieht überall gleich aus, geht offline, keine Lizenzfragen.

const spross = '<svg class="spross" viewBox="113 136 284 284" width="34" height="34" aria-hidden="true"><path d="M256 392V252" stroke="currentColor" stroke-width="30" stroke-linecap="round" fill="none"/><path fill="currentColor" d="M256 272C256 192 202 148 128 148C128 230 170 272 256 272Z"/><path fill="currentColor" d="M256 316C256 254 300 216 382 216C382 288 340 316 256 316Z"/></svg>';

// "Fulfilled" in Quicksand fett (SIL Open Font License, © The Quicksand Project Authors), als Umriss.
const UMRISS = 'M13.8 0Q11 0 9.3 -1.8Q7.5 -3.5 7.5 -6.1L7.5 -63.9Q7.5 -66.5 9.3 -68.3Q11 -70 13.6 -70L46.1 -70Q48.7 -70 50.5 -68.4Q52.2 -66.7 52.2 -64.1Q52.2 -61.9 50.5 -60.2Q48.7 -58.5 46.1 -58.5L19.1 -58.5L20 -59.7L20 -39.6L19.3 -40.9L41.6 -40.9Q44.2 -40.9 46 -39.3Q47.7 -37.6 47.7 -35Q47.7 -32.8 46 -31.1Q44.2 -29.4 41.6 -29.4L19.1 -29.4L20 -30.3L20 -6.1Q20 -3.5 18.2 -1.8Q16.3 0 13.8 0ZM100.9 -53.5Q103.5 -53.5 105.2 -51.8Q106.9 -50 106.9 -47.4L106.9 -22Q106.9 -11.4 101 -5.2Q95.1 1 84 1Q72.9 1 67.1 -5.2Q61.2 -11.4 61.2 -22L61.2 -47.4Q61.2 -50 62.9 -51.8Q64.6 -53.5 67.2 -53.5Q69.8 -53.5 71.5 -51.8Q73.2 -50 73.2 -47.4L73.2 -22Q73.2 -15.9 75.9 -13Q78.6 -10 84 -10Q89.5 -10 92.2 -13Q94.9 -15.9 94.9 -22L94.9 -47.4Q94.9 -50 96.6 -51.8Q98.3 -53.5 100.9 -53.5ZM132.9 -6.1Q132.9 -3.5 131.2 -1.8Q129.4 0 126.8 0Q124.3 0 122.6 -1.8Q120.9 -3.5 120.9 -6.1L120.9 -67.9Q120.9 -70.5 122.7 -72.3Q124.4 -74 127 -74Q129.6 -74 131.3 -72.3Q132.9 -70.5 132.9 -67.9ZM174.4 -74Q176.6 -74 178.7 -73.4Q180.8 -72.8 182.2 -71.5Q183.6 -70.1 183.6 -67.9Q183.6 -65.4 182.2 -64Q180.7 -62.5 178.8 -62.5Q177.9 -62.5 176.1 -63Q174.3 -63.4 172.6 -63.4Q170.1 -63.4 168.8 -62.3Q167.4 -61.2 166.9 -59.8Q166.4 -58.3 166.4 -57.2L166.4 -6.1Q166.4 -3.5 164.7 -1.8Q163 0 160.4 0Q157.8 0 156.1 -1.8Q154.4 -3.5 154.4 -6.1L154.4 -57.1Q154.4 -64.2 159.4 -69.1Q164.4 -74 174.4 -74ZM175.5 -52.5Q177.9 -52.5 179.5 -51Q181.1 -49.4 181.1 -47Q181.1 -44.6 179.5 -43.1Q177.9 -41.5 175.5 -41.5L149 -41.5Q146.6 -41.5 145 -43.1Q143.4 -44.6 143.4 -47Q143.4 -49.4 145 -51Q146.6 -52.5 149 -52.5ZM201.9 -6.1Q201.9 -3.5 200.2 -1.8Q198.5 0 195.9 0Q193.3 0 191.6 -1.8Q189.9 -3.5 189.9 -6.1L189.9 -47.4Q189.9 -50 191.6 -51.8Q193.3 -53.5 195.9 -53.5Q198.5 -53.5 200.2 -51.8Q201.9 -50 201.9 -47.4ZM195.8 -60Q192.4 -60 191 -61.1Q189.6 -62.2 189.6 -65L189.6 -66.9Q189.6 -69.8 191.2 -70.9Q192.7 -71.9 195.9 -71.9Q199.4 -71.9 200.8 -70.8Q202.2 -69.7 202.2 -66.9L202.2 -65Q202.2 -62.1 200.7 -61.1Q199.2 -60 195.8 -60ZM227.2 -6.1Q227.2 -3.5 225.5 -1.8Q223.7 0 221.1 0Q218.6 0 216.9 -1.8Q215.2 -3.5 215.2 -6.1L215.2 -67.9Q215.2 -70.5 217 -72.3Q218.7 -74 221.3 -74Q223.9 -74 225.6 -72.3Q227.2 -70.5 227.2 -67.9ZM254.2 -6.1Q254.2 -3.5 252.5 -1.8Q250.7 0 248.1 0Q245.6 0 243.9 -1.8Q242.2 -3.5 242.2 -6.1L242.2 -67.9Q242.2 -70.5 244 -72.3Q245.7 -74 248.3 -74Q250.9 -74 252.6 -72.3Q254.2 -70.5 254.2 -67.9ZM292.4 1Q283.9 1 277.7 -2.6Q271.4 -6.1 268.1 -12.2Q264.7 -18.3 264.7 -26Q264.7 -35 268.3 -41.4Q272 -47.7 277.9 -51.1Q283.8 -54.5 290.4 -54.5Q295.5 -54.5 300.1 -52.4Q304.6 -50.3 308.1 -46.7Q311.6 -43 313.7 -38.2Q315.7 -33.4 315.7 -28Q315.6 -25.6 313.8 -24.1Q312 -22.6 309.6 -22.6L271.4 -22.6L268.4 -32.6L305.1 -32.6L302.9 -30.6L302.9 -33.3Q302.7 -36.2 300.9 -38.5Q299 -40.8 296.3 -42.2Q293.5 -43.5 290.4 -43.5Q287.4 -43.5 284.8 -42.7Q282.2 -41.9 280.3 -40Q278.4 -38.1 277.3 -34.9Q276.2 -31.7 276.2 -26.8Q276.2 -21.4 278.5 -17.7Q280.7 -13.9 284.3 -12Q287.8 -10 291.8 -10Q295.5 -10 297.7 -10.6Q299.9 -11.2 301.3 -12.1Q302.6 -12.9 303.7 -13.5Q305.5 -14.4 307.1 -14.4Q309.3 -14.4 310.8 -12.9Q312.2 -11.4 312.2 -9.4Q312.2 -6.7 309.4 -4.5Q306.8 -2.3 302.1 -0.7Q297.4 1 292.4 1ZM370 -74Q372.6 -74 374.3 -72.3Q376 -70.6 376 -67.9L376 -6.1Q376 -3.5 374.3 -1.8Q372.6 0 370 0Q367.4 0 365.7 -1.8Q364 -3.5 364 -6.1L364 -11L366.2 -10.1Q366.2 -8.8 364.8 -7Q363.4 -5.1 361 -3.3Q358.6 -1.5 355.3 -0.3Q352.1 1 348.3 1Q341.4 1 335.8 -2.6Q330.2 -6.1 327 -12.4Q323.7 -18.6 323.7 -26.7Q323.7 -34.9 327 -41.2Q330.2 -47.4 335.7 -51Q341.2 -54.5 347.9 -54.5Q352.2 -54.5 355.8 -53.2Q359.4 -51.9 362.1 -49.9Q364.7 -47.9 366.2 -45.9Q367.6 -43.8 367.6 -42.4L364 -41.1L364 -67.9Q364 -70.5 365.7 -72.3Q367.4 -74 370 -74ZM349.8 -10Q354.2 -10 357.5 -12.2Q360.8 -14.4 362.7 -18.2Q364.5 -22 364.5 -26.7Q364.5 -31.5 362.7 -35.3Q360.8 -39.1 357.5 -41.3Q354.2 -43.5 349.8 -43.5Q345.5 -43.5 342.2 -41.3Q338.9 -39.1 337.1 -35.3Q335.2 -31.5 335.2 -26.7Q335.2 -22 337.1 -18.2Q338.9 -14.4 342.2 -12.2Q345.5 -10 349.8 -10Z';

const schriftzug = `<svg class="schriftzug" viewBox="7.5 -74 368.5 75" width="107" height="22" fill="currentColor" aria-hidden="true"><path d="${UMRISS}"/></svg>`;

// Progress-Pride-Flagge: immer da, nicht ausblendbar. Antippen zeigt, wofür sie steht.
const flagge = '<svg class="flagge" viewBox="0 0 30 18" width="30" height="18" aria-hidden="true">'
  + ['#e40303', '#ff8c00', '#ffed00', '#008026', '#004dff', '#750787'].map((f, i) => `<rect y="${i * 3}" width="30" height="3" fill="${f}"/>`).join('')
  + [['#000', 15], ['#784f17', 12.5], ['#5bcefa', 10], ['#f5a9b8', 7.5], ['#fff', 5]].map(([f, x]) => `<path fill="${f}" d="M0 0H${x - 5}L${x + 4} 9L${x - 5} 18H0Z"/>`).join('')
  + '</svg>';

// Weihnachtsfassung (24. bis 26. Dezember, D-237): statt des Sprosses ein weißer Baum mit drei Kugeln und leisem Funkeln.
const baum = '<svg class="spross logo-baum" viewBox="0 0 34 34" width="34" height="34" aria-hidden="true">'
  + '<path d="M15 28V32H19V28" fill="currentColor"/><path d="M17 15L7 28H27Z" fill="currentColor"/><path d="M17 8L9 20H25Z" fill="currentColor"/><path d="M17 3L11.5 12H22.5Z" fill="currentColor"/>'
  + '<circle cx="14" cy="22" r="1.6" fill="var(--y)"/><circle cx="20.5" cy="25" r="1.6" fill="var(--r)"/><circle cx="17" cy="15" r="1.4" fill="var(--y)"/>'
  + '<path class="funke-k" d="M28 5l.8 2.4 2.4.8-2.4.8L28 11.4l-.8-2.4-2.4-.8 2.4-.8z" fill="#fff"/><path class="funke-k z" d="M5 9l.6 1.8 1.8.6-1.8.6L5 13.8l-.6-1.8L2.6 11.4l1.8-.6z" fill="#fff"/></svg>';

// installName: Beschriftung des Installationsknopfs rechts (Issue #34); leer = kein Knopf (App schon installiert)
const kopfzeile = (name, flaggeName, weihnacht = false, installName = '') => `<header><h1><button type="button" class="logo-link" data-act="main:nav" data-v="home" aria-label="${name}">${weihnacht ? baum : spross}${schriftzug}</button><button type="button" class="flagge-knopf" data-act="main:vielfalt" aria-label="${flaggeName}">${flagge}</button></h1>${installName ? `<button type="button" class="install-knopf" data-act="main:installieren">${icon('herunter', { groesse: 18 })}<span>${installName}</span></button>` : ''}</header>`;

return { kopfzeile };
})();
// src/util/installieren.js
M["src/util/installieren.js"] = (() => {
// App auf den Home-Bildschirm legen (Issue #34). Ein Knopf unter „Ich → Die App“:
// Wo der Browser den Installationsdialog anbietet (Chrome, Android), öffnet der Knopf ihn.
// Sonst, vor allem auf dem iPhone, öffnet er eine Anleitung. Ist die App schon installiert, fehlt der Knopf.
// Vorbild: Pattern Projector (install-button.tsx), eigenständig gebaut.

const { t } = M["src/i18n/de.js"];
const { frage } = M["src/util/frage.js"];

let angebot = null; // das Ereignis `beforeinstallprompt`, solange der Browser den Dialog anbietet

/** Früh aufrufen (beim Start): das Ereignis kommt oft, bevor „Ich“ gezeichnet wird. */
function merkeAngebot(ziel = globalThis) {
  ziel.addEventListener?.('beforeinstallprompt', (e) => { e.preventDefault(); angebot = e; });
  ziel.addEventListener?.('appinstalled', () => { angebot = null; });
}

/** 'ios' | 'android' | 'desktop' */
function plattform(ua = globalThis.navigator?.userAgent || '', istTouchMac = false) {
  if (/Android/.test(ua)) return 'android';
  if (/iPad|iPhone|iPod/.test(ua) || istTouchMac) return 'ios'; // iPadOS meldet sich als Mac, hat aber Touch
  return 'desktop';
}

/** Läuft die App schon als installierte App? Nicht gemerkt, sondern abgefragt: wer sie löscht, sieht den Knopf wieder. */
function istInstalliert(win = globalThis) {
  return win.navigator?.standalone === true || !!win.matchMedia?.('(display-mode: standalone)').matches;
}

/** Gibt es schon Eintragungen, die beim Wechsel in die installierte App fehlen könnten? */
function hatEintraege(state) {
  const voll = (o) => Object.keys(o || {}).length > 0;
  return voll(state.eintraege) || voll(state.gewichte) || voll(state.taille) || voll(state.notizen) || voll(state.stimmung) || voll(state.ereignisse)
    || (state.stattfinden?.funde?.length ?? 0) > 0 || (state.strategien?.length ?? 0) > 0 || (state.begleitung?.length ?? 0) > 0;
}

const anleitungsschluessel = (p) => `install.anleitung_${p}`;

const installAktionen = {
  installieren: async ({ state, toast }) => {
    if (hatEintraege(state)) {
      const wahl = await frage(t('install.speicher'), { titel: t('install.titel'), ja: t('install.weiter'), dritte: t('install.erst_export') });
      if (wahl === 'dritte') return (await Promise.resolve(M["src/teile/sicherung.js"])).sicherungsAktionen.export({ state, toast });
      if (!wahl) return;
    }
    if (angebot) {
      const e = angebot;
      angebot = null; // der Browser erlaubt den Dialog nur einmal je Ereignis
      e.prompt();
      return;
    }
    const touchMac = /Macintosh/.test(globalThis.navigator?.userAgent || '') && (globalThis.navigator?.maxTouchPoints || 0) > 1;
    await frage(t(anleitungsschluessel(plattform(undefined, touchMac))), { titel: t('install.titel'), ja: t('frage.ok'), nein: null });
  },
};

return { merkeAngebot, plattform, istInstalliert, hatEintraege, anleitungsschluessel, installAktionen };
})();
// src/main.js
M["src/main.js"] = (() => {
// Einstieg: Speicher laden, Inhalte laden, Ansichten zeichnen, Ereignisse verteilen.
// Jede Ansicht (src/views/*.js) exportiert render(ctx), optional renderModal(ctx), actions, inputs.
// Elemente mit data-act="ansicht:aktion" lösen beim Klick actions[aktion] aus,
// data-input="ansicht:aktion" bei Eingabe oder Änderung inputs[aktion].
// Optional: beimOeffnen(ui) vor dem Öffnen über die Navigation, beimNavigieren(ui) bei jedem Wechsel.

const { createStore, localStorageAdapter, persistenzAnfragen, mitStartwerten, LadeFehler } = M["src/store/store.js"];
const { ladeInhalte, ladeNachschlag } = M["src/content.js"];
const sperre = M["src/views/sperre.js"];
const { t } = M["src/i18n/de.js"];
const { heute, weihnachtsfassung } = M["src/util/date.js"];
const { tagNachziehen, dialogVerfaellt } = M["src/util/tageswechsel.js"];
const { schneeSteuern } = M["src/util/schnee.js"];
const home = M["src/views/home.js"];
const diary = M["src/views/diary.js"];
const now = M["src/views/now.js"];
const learn = M["src/views/learn.js"];
const me = M["src/views/me.js"];
const plan = M["src/views/plan.js"];
const kochen = M["src/views/kochen.js"];
const start_ = M["src/views/start.js"];
const weg = M["src/views/weg.js"];
const rituale = M["src/views/rituale.js"];
const entdecken = M["src/views/entdecken.js"];
const stattfinden = M["src/views/stattfinden.js"];
const { icon } = M["src/util/icons.js"];
const { speicherHinweis, behalten } = M["src/util/ui.js"];
const { kopfzeile } = M["src/util/logo.js"];
const { notiere } = M["src/util/protokoll.js"];
const { frage } = M["src/util/frage.js"];
const { merkeAngebot, istInstalliert, installAktionen } = M["src/util/installieren.js"];

merkeAngebot(); // das Installationsangebot des Browsers kommt oft vor „Ich“

const ansichten = { home, diary, now, learn, me, plan, kochen, start: start_, weg, rituale, entdecken, stattfinden };
const NAV = [['home', 'haus', 'nav.heute'], ['diary', 'buch', 'nav.tagebuch'], ['now', 'moment', 'nav.jetzt'], ['me', 'person', 'nav.ich']];

const ui = { ansicht: 'home', tag: heute(), heute: heute(), modal: null, now: null };
let store, inhalte, toastTimer;

const ctx = () => ({ store, state: store.get(), inhalte, ui, zeichne, toast, setUi });

function setUi(patch) {
  Object.assign(ui, patch);
  zeichne();
}

function modus(state) {
  const m = state.settings.modus;
  if (m === 'hell') return 'light';
  if (m === 'dunkel') return 'dark';
  return matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function toast(text) {
  clearTimeout(toastTimer);
  document.querySelectorAll('.toast').forEach((x) => x.remove());
  const el = document.createElement('div');
  el.className = 'toast';
  el.setAttribute('role', 'status');
  el.textContent = text;
  document.body.appendChild(el);
  toastTimer = setTimeout(() => el.remove(), 2600);
}

function zeichne() {
  tagNachziehen(ui);
  if (!ui.modal) ansichten[ui.ansicht].vorRender?.(ctx());
  const c = ctx();
  const dialogOben = document.querySelector('.sheet .box')?.scrollTop ?? 0; // Position im Dialog behalten
  document.documentElement.dataset.mode = modus(c.state);
  const v = ansichten[ui.ansicht];
  const modal = ui.modal ? ansichten[ui.modal.von].renderModal(c) : '';
  const zurueck = behalten(document.getElementById('app'));
  document.getElementById('app').innerHTML =
    `${kopfzeile(t('app.name'), t('vielfalt.flagge'), weihnachtsfassung(ui), istInstalliert() ? '' : t('install.knopf'))}${speicherHinweis(store.speicherFehler)}${v.render(c)}${modal}`;
  zurueck();
  document.getElementById('nav').innerHTML = NAV.map(([k, ic, lb]) =>
    `<button data-act="main:nav" data-v="${k}" class="${ui.ansicht === k ? 'on' : ''}" aria-label="${t(lb)}">${icon(ic, { groesse: 24 })}<span>${t(lb)}</span></button>`).join('');
  const box = document.querySelector('.sheet .box');
  if (box && dialogOben) box.scrollTop = dialogOben;
  schneeSteuern(weihnachtsfassung(ui), ui.ansicht);
  v.nachRender?.(c);
}

function ausfuehren(attr, el, ereignis) {
  if (dialogVerfaellt(ui)) { zeichne(); return; } // sonst landet der Eintrag noch auf gestern
  const [ansicht, aktion] = el.dataset[attr].split(':');
  // Nur Klicks, nur der Name der Aktion: so zeigt das App-Feedback, wo ein Weg endet
  if (attr === 'act') notiere(aktion === 'nav' ? `nav:${el.dataset.v}` : `${ansicht}:${aktion}`);
  if (ansicht === 'main') {
    if (aktion === 'vielfalt') frage(t('vielfalt.text'), { titel: t('vielfalt.titel'), ja: t('vielfalt.knopf'), jaIcon: 'stern', nein: null });
    if (aktion === 'installieren') installAktionen.installieren(ctx());
    if (aktion === 'nav') {
      ui.modal = null;
      ui.ansicht = el.dataset.v;
      ui.tag = heute(); // jeder Wechsel beginnt bei heute, nachgetragen wird bewusst
      // Jede Ansicht räumt ihren Zustand selbst auf
      for (const a of Object.values(ansichten)) a.beimNavigieren?.(ui);
      ansichten[ui.ansicht].beimOeffnen?.(ui);
      zeichne();
      window.scrollTo(0, 0);
    }
    return;
  }
  const fn = ansichten[ansicht]?.[attr === 'act' ? 'actions' : 'inputs']?.[aktion];
  fn?.(ctx(), el, ereignis);
}

document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-act]');
  if (!el) return;
  // Klick auf den Hintergrund eines Dialogs schließt nur, wenn wirklich der Hintergrund getroffen wurde.
  if (el.classList.contains('sheet') && e.target !== el) return;
  ausfuehren('act', el, e);
});
for (const art of ['input', 'change']) {
  document.addEventListener(art, (e) => {
    const el = e.target.closest('[data-input]');
    if (el && (el.dataset.on || 'input') === art) ausfuehren('input', el, e);
  });
}

// Zurück in der App nach Mitternacht: neu zeichnen, sonst steht noch der Stand von gestern da (Issue #37)
const neuerTag = () => inhalte && !document.hidden && ui.heute !== heute() && (!ui.modal || dialogVerfaellt(ui));
document.addEventListener('visibilitychange', () => { if (neuerTag()) zeichne(); });
// Bleibt die App über Mitternacht sichtbar, wechselt sie von selbst. Wer außerhalb eines Dialogs gerade tippt, behält den Text.
setInterval(() => {
  if (!neuerTag()) return;
  const getippt = [...document.querySelectorAll('#app input, #app textarea')].some((x) => x.value !== x.defaultValue);
  if (ui.modal || (['home', 'diary', 'me'].includes(ui.ansicht) && !getippt)) zeichne();
}, 10000);

// Wo die App verlassen wird und wo etwas schiefgeht (nur Art und Stelle, keine Meldung)
document.addEventListener('visibilitychange', () => notiere(document.hidden ? 'app:verlassen' : 'app:zurueck'));
addEventListener('error', (e) => notiere(`fehler:${e.error?.name || 'Error'} ${String(e.filename).split('/').pop()}:${e.lineno}`));
addEventListener('unhandledrejection', (e) => notiere(`fehler:${e.reason?.name || 'Promise'}`));

async function start() {
  notiere('app:start');
  // Zuerst registrieren, damit auch von der Sperrseite aus eine neue Version ankommt.
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) haltAktuell();
  const adapter = localStorageAdapter();
  try {
    store = createStore(adapter);
  } catch (e) {
    if (!(e instanceof LadeFehler)) throw e;
    sperre.zeige(e, adapter);
    return;
  }
  try {
    inhalte = await ladeInhalte();
  } catch (e) {
    document.getElementById('app').innerHTML = `<div class="card"><h2>${t('fehler.inhalte')}</h2><p class="mute">${String(e.message)}</p></div>`;
    return;
  }
  // Startwert für die Zufallsreihenfolge und Startdatum einmalig setzen
  if (!store.get().settings.seed || !store.get().settings.startdatum) store.ersetze(mitStartwerten(store.get(), heute()));
  store.subscribe(zeichne);
  addEventListener('storage', (e) => {
    if (e.key !== adapter.key) return;
    try { if (store.nachladen() && !ui.modal) zeichne(); } catch { location.reload(); } // dort läuft eine neuere Version
  });
  zeichne();
  notiere(`app:bereit ${Math.round(performance.now())}ms`); // Ladezeit fürs App-Feedback (Issue #30)
  ladeNachschlag(inhalte);
  persistenzAnfragen();
}

// Die App startet aus dem Zwischenspeicher. Eine neue Version lädt im Hintergrund; neu geladen wird erst,
// wenn die App nicht zu sehen ist und auf „Heute“ nichts offen ist.
function haltAktuell() {
  const sw = navigator.serviceWorker;
  const hatteVersion = !!sw.controller;
  let neu = false;
  sw.addEventListener('controllerchange', () => { neu = hatteVersion; });
  sw.register('sw.js').then((r) => {
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) r.update().catch(() => {});
      else if (neu && !ui.modal && ui.ansicht === 'home') location.reload();
    });
  }).catch(() => {});
}

start();

return { zeichne };
})();
