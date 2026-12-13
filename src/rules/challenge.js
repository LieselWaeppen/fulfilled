// Mini-Challenges: kurze Serien, du bestimmst das Tempo. Nach dem Abhaken kommt sofort der nächste Schritt;
// wer will, macht einen pro Tag. Auswahl der Challenge zufällig.
// Zustand: fortschritt.challenges = { aktiv: { id, start, done: { "<index>": Datum } } | null, abgeschlossen: [id] }

import { waehle } from './zufall.js';

/** Challenge, die zur Woche eines Programmtags gehört (D-90, D-92 bis D-94); sonst null. */
export const challengeDerWoche = (tag) => (tag <= 7 ? 'c2' : tag <= 14 ? 'c1' : tag <= 21 ? 'c4' : tag <= 28 ? 'c6' : null);

export function ziehe(challenges, abgeschlossen, heute, seed = 1, bevorzugt = null) {
  const offen = challenges.filter((c) => !abgeschlossen.includes(c.id));
  const passend = offen.find((c) => c.id === bevorzugt);
  if (passend) return passend;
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

/** Tag, an dem der letzte Schritt gemacht wurde; null, solange die Serie nicht durch ist. */
export const fertigAm = (aktiv, challenge) => (istFertig(aktiv, challenge) ? Object.values(aktiv.done).sort().at(-1) : null);

/** Nimmt den zuletzt erledigten Schritt zurück. Liefert den Zustand ohne Mutation. */
export function schrittZurueck(aktiv) {
  const indizes = Object.keys(aktiv?.done || {}).map(Number);
  if (!indizes.length) return aktiv;
  const done = { ...aktiv.done };
  delete done[Math.max(...indizes)];
  return { ...aktiv, done };
}
