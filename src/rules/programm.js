// Programmtag (IN-3): Die Aufgabe folgt der Reihenfolge, nicht dem Kalender.
// Wer Tage auslässt, bekommt trotzdem die nächste Aufgabe in Reihenfolge.
// Was an einem Tag dastand und nicht gemacht wurde, verfällt still mit dem Tag; Tage ohne die App verbrauchen nichts (D-260).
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
 * @param {{erledigt: Record<string,string>, verfallen?: Record<string,string>, gezeigt?: {id:string, datum:string}|null}} programm
 *   erledigt und verfallen: { "<id>": "<Datum>" }, gezeigt: was zuletzt auf „Heute“ stand
 * @param {Array<{id:string}>} folge  Ergebnis von reihenfolge()
 * @param {string} heute  JJJJ-MM-TT
 */
export function aufgabeHeute(programm, folge, heute) {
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
export function aufgabeAm(programm, folge, tag) {
  const an = (spur) => Object.entries(spur || {}).find(([, d]) => d === tag)?.[0];
  const getan = an(programm?.erledigt), g = programm?.gezeigt;
  const id = getan ?? an(programm?.verfallen) ?? (g?.datum === tag ? g.id : undefined);
  return { aufgabe: folge.find((x) => x.id === id) || null, erledigt: !!getan, fertig: false };
}

/** Beginnt den Tag auf „Heute“: Nicht Gemachtes von früher verfällt. Mit einem Einschub wartet die Aufgabe. */
export function beginneTag(programm, folge, heute, wartet = false) {
  const g = programm.gezeigt;
  if (g?.datum >= heute) return programm;
  const offen = g && !(g.id in programm.erledigt);
  if (offen && wartet) return { ...programm, gezeigt: { id: g.id, datum: heute } };
  const neu = { ...programm, gezeigt: null, verfallen: { ...programm.verfallen, ...(offen ? { [g.id]: g.datum } : {}) } };
  const { aufgabe } = aufgabeHeute(neu, folge, heute);
  return { ...neu, gezeigt: aufgabe && { id: aufgabe.id, datum: heute } };
}

export function erledige(programm, id, heute) {
  const verfallen = { ...(programm?.verfallen || {}) };
  delete verfallen[id];
  return { ...programm, verfallen, erledigt: { ...(programm?.erledigt || {}), [id]: heute } };
}

export function macheRueckgaengig(programm, id) {
  const erledigt = { ...(programm?.erledigt || {}) };
  delete erledigt[id];
  return { ...programm, erledigt };
}
