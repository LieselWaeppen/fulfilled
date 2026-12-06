// Mini-Challenges: kurze Serien, du bestimmst das Tempo. Nach dem Abhaken kommt sofort der nächste Schritt;
// wer will, macht einen pro Tag. Auswahl der Challenge zufällig.
// Zustand: fortschritt.challenges = { aktiv: { id, start, done: { "<index>": Datum } } | null, abgeschlossen: [id] }

import { waehle } from './zufall.js';

export function ziehe(challenges, abgeschlossen, heute, seed = 1) {
  const offen = challenges.filter((c) => !abgeschlossen.includes(c.id));
  return waehle(offen.length ? offen : challenges, seed, 'challenge-' + heute + '-' + abgeschlossen.length);
}

export function starte(id, heute) {
  return { id, start: heute, done: {} };
}

/** Nächster offener Schritt. */
export function naechsterSchritt(aktiv, challenge) {
  const done = aktiv?.done || {};
  const index = challenge.schritte.findIndex((_, i) => !(String(i) in done));
  return { index, text: index >= 0 ? challenge.schritte[index] : null, fertig: index < 0, anzahl: challenge.schritte.length, geschafft: Object.keys(done).length };
}

export function istFertig(aktiv, challenge) {
  return Object.keys(aktiv?.done || {}).length >= challenge.schritte.length;
}

/** Nimmt den zuletzt erledigten Schritt zurück. Liefert den Zustand ohne Mutation. */
export function schrittZurueck(aktiv) {
  const indizes = Object.keys(aktiv?.done || {}).map(Number);
  if (!indizes.length) return aktiv;
  const done = { ...aktiv.done };
  delete done[Math.max(...indizes)];
  return { ...aktiv, done };
}
