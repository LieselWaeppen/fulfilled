// Mini-Challenges: kurze Serien, ein Schritt pro Kalendertag, Auswahl zufällig.
// Zustand: fortschritt.challenges = { aktiv: { id, start, done: { "<index>": Datum } } | null, abgeschlossen: [id] }

import { waehle } from './zufall.js';

export function ziehe(challenges, abgeschlossen, heute, seed = 1) {
  const offen = challenges.filter((c) => !abgeschlossen.includes(c.id));
  return waehle(offen.length ? offen : challenges, seed, 'challenge-' + heute + '-' + abgeschlossen.length);
}

export function starte(id, heute) {
  return { id, start: heute, done: {} };
}

/** Schritt für heute: bereits erledigter heutiger Schritt, sonst der nächste offene. */
export function schrittHeute(aktiv, challenge, heute) {
  const done = aktiv?.done || {};
  const heuteIndex = Object.entries(done).find(([, d]) => d === heute)?.[0];
  if (heuteIndex !== undefined) {
    const index = Number(heuteIndex);
    return { index, text: challenge.schritte[index], erledigt: true, fertig: false, anzahl: challenge.schritte.length, geschafft: Object.keys(done).length };
  }
  const index = challenge.schritte.findIndex((_, i) => !(String(i) in done));
  return { index, text: index >= 0 ? challenge.schritte[index] : null, erledigt: false, fertig: index < 0, anzahl: challenge.schritte.length, geschafft: Object.keys(done).length };
}

export function istFertig(aktiv, challenge) {
  return Object.keys(aktiv?.done || {}).length >= challenge.schritte.length;
}
