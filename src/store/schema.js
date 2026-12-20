// Datenformat: Ausgangsstand, Hochziehen alter Stände, Importfehler.

import { CONFIG } from '../config.js';

export const SCHEMA_VERSION = 3;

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
    budgetVerlauf: [],           // [ { ab: 'JJJJ-MM-TT' oder '', wert } ]: seit wann welches Tagesbudget galt
    eintraege: {},               // { 'JJJJ-MM-TT': [ { id, mahlzeit, name, portion, kcal, gramm, kcal100, art, warum } ] }
    gewichte: {},                // { 'JJJJ-MM-TT': kg }
    notizen: {},                 // { 'JJJJ-MM-TT': text }
    fortschritt: {
      lektionen: {},             // { lektionId: Datum }
      programm: { erledigt: {} }, // { erledigt: { '<aufgabeId>': Datum } }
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
    naehen: { situationen: [], wetter: [], koennen: [], weg: [], eigeneStuecke: [] }, // Nähen: Ids aus content/naehen.json; eigene Stücke als { id, name }
    wg: { einzug: {}, stimmen: {}, heute: null, haken: {} }, // „Entdecken“: { '<runde>': gast }, { gast: 'bleibt' | 'besuch' | 'aus' }, { datum, name, beilage }, { '<runde>': [abgehakter Posten der WG-Rubrik im Wocheneinkauf, der nicht im Plan steht] }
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
    aufgabenSpur: { vorgenommen: { ...(daten.aufgabenSpur?.vorgenommen || {}) }, bewegt: { ...(daten.aufgabenSpur?.bewegt || {}) }, serien: [...(daten.aufgabenSpur?.serien || [])] },
    stimmung: { ...(daten.stimmung || {}) },
    ereignisse: { ...(daten.ereignisse || {}) },
    standort: Array.isArray(daten.standort) ? daten.standort : [],
    // v2 -> v3: Lernpfad ergänzt
    lernpfad: { ...leererLernpfad(), ...(daten.lernpfad || {}) },
    kochen: {
      klassiker: Array.isArray(daten.kochen?.klassiker) ? daten.kochen.klassiker : [],
      heute: daten.kochen?.heute ?? null,
    },
    wg: { einzug: { ...(daten.wg?.einzug || {}) }, stimmen: { ...(daten.wg?.stimmen || {}) }, heute: daten.wg?.heute ?? null,
      haken: Object.fromEntries(Object.entries(daten.wg?.haken || {}).filter(([, v]) => Array.isArray(v)).map(([k, v]) => [k, v.filter((x) => typeof x === 'string')])) },
    naehen: Object.fromEntries(Object.keys(basis.naehen).map((k) => [k, Array.isArray(daten.naehen?.[k])
      ? daten.naehen[k].filter((x) => (k.startsWith('eigene') ? typeof x?.id === 'string' && typeof x.name === 'string' : typeof x === 'string')) : []])),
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
