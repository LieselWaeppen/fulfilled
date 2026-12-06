// Programmtag (IN-3): Die Aufgabe folgt der Reihenfolge, nicht dem Kalender.
// Wer Tage auslässt, bekommt trotzdem die nächste Aufgabe in Reihenfolge.
// Pro Kalendertag wird höchstens eine Aufgabe als erledigt gezählt.
// Zufall: Innerhalb jeder Woche werden die Aufgaben gemischt; Rückblicke (fest) bleiben am Ende der Woche.
// Fortschritt wird nach Aufgaben-Id gespeichert (nicht nach Position), damit Mischen ihn nicht verschiebt.

import { mische } from './zufall.js';

/**
 * @param {Array<{id:string, tag:number, woche?:number, fest?:boolean}>} aufgaben
 * @param {{seed?: number, modus?: 'zufall'|'fest'}} opt
 * @returns Aufgaben in der Reihenfolge, in der sie ausgespielt werden, mit position (1-basiert)
 */
export function reihenfolge(aufgaben, { seed = 1, modus = 'zufall' } = {}) {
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
 * @param {{erledigt: Record<string,string>}} programm  erledigt: { "<id>": "<Datum>" }
 * @param {Array<{id:string}>} folge  Ergebnis von reihenfolge()
 * @param {string} heute  JJJJ-MM-TT
 */
export function aufgabeHeute(programm, folge, heute) {
  const erledigt = programm?.erledigt || {};
  const heuteId = Object.entries(erledigt).find(([, d]) => d === heute)?.[0];
  if (heuteId) return { aufgabe: folge.find((x) => x.id === heuteId) || null, erledigt: true, fertig: false };
  const offen = folge.find((x) => !(x.id in erledigt));
  return { aufgabe: offen || null, erledigt: false, fertig: !offen };
}

export const erledigteAnzahl = (programm) => Object.keys(programm?.erledigt || {}).length;

export function erledige(programm, id, heute) {
  return { ...programm, erledigt: { ...(programm?.erledigt || {}), [id]: heute } };
}

export function macheRueckgaengig(programm, id) {
  const erledigt = { ...(programm?.erledigt || {}) };
  delete erledigt[id];
  return { ...programm, erledigt };
}
