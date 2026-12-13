// Klickwege für das App-Feedback: wann welcher Knopf, nie ein Inhalt, nie eine Eingabe. Bleibt auf dem Gerät.
// Eigener Schlüssel, damit es weder den Datenstand noch die Sicherung vergrößert.

import { iso } from './date.js';

const SCHLUESSEL = 'fulfilled.protokoll.v1';
export const MAX_SCHRITTE = 3000;

export function liesProtokoll(speicher = globalThis.localStorage) {
  try {
    const liste = JSON.parse(speicher.getItem(SCHLUESSEL));
    return Array.isArray(liste) ? liste : [];
  } catch { return []; }
}

/** Hängt [Tag, Uhrzeit, was] an; die ältesten fallen weg. Darf nie die App stören. */
export function notiere(was, speicher = globalThis.localStorage, jetzt = new Date()) {
  try {
    const liste = [...liesProtokoll(speicher), [iso(jetzt), jetzt.toTimeString().slice(0, 8), was]];
    speicher.setItem(SCHLUESSEL, JSON.stringify(liste.slice(-MAX_SCHRITTE)));
  } catch { /* voller oder gesperrter Speicher: dann ohne Protokoll */ }
}

export function leereProtokoll(speicher = globalThis.localStorage) {
  try { speicher.removeItem(SCHLUESSEL); } catch { /* nichts zu tun */ }
}
