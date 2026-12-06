// Programmtag (IN-3): Die Aufgabe folgt der Reihenfolge, nicht dem Kalender.
// Wer Tage auslässt, bekommt trotzdem die nächste Aufgabe in Reihenfolge.
// Pro Kalendertag wird höchstens eine Aufgabe als erledigt gezählt.

/**
 * @param {{erledigt: Record<string,string>}} programm  erledigt: { "<tag>": "<Datum>" }
 * @param {Array<{tag:number}>} aufgaben  nach tag sortiert
 * @param {string} heute  JJJJ-MM-TT
 * @returns {{aufgabe: object|null, erledigt: boolean, fertig: boolean}}
 */
export function aufgabeHeute(programm, aufgaben, heute) {
  const erledigt = programm?.erledigt || {};
  const heuteErledigt = Object.entries(erledigt).find(([, d]) => d === heute);
  if (heuteErledigt) {
    const a = aufgaben.find((x) => String(x.tag) === heuteErledigt[0]) || null;
    return { aufgabe: a, erledigt: true, fertig: false };
  }
  const offen = aufgaben.find((x) => !(String(x.tag) in erledigt));
  return { aufgabe: offen || null, erledigt: false, fertig: !offen };
}

export function erledige(programm, tag, heute) {
  return { ...programm, erledigt: { ...(programm?.erledigt || {}), [String(tag)]: heute } };
}

export function macheRueckgaengig(programm, tag) {
  const erledigt = { ...(programm?.erledigt || {}) };
  delete erledigt[String(tag)];
  return { ...programm, erledigt };
}
