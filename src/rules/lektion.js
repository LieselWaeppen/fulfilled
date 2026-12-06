// Lektion des Tages: eine pro Tag, zufällig aus den ungelesenen, bevorzugt passend zur aktuellen Woche.
// Wurde heute schon eine gelesen, bleibt sie als erledigt stehen.

import { waehle } from './zufall.js';

/**
 * @param {Array<{id:string, wochen?:number[]}>} lektionen
 * @param {Record<string,string>} gelesen  { lektionId: Datum }
 * @returns {{lektion: object, gelesenHeute: boolean}}
 */
export function lektionHeute(lektionen, gelesen, heute, { seed = 1, woche = 1 } = {}) {
  const heuteGelesen = lektionen.find((l) => gelesen[l.id] === heute);
  if (heuteGelesen) return { lektion: heuteGelesen, gelesenHeute: true };
  const ungelesen = lektionen.filter((l) => !gelesen[l.id]);
  const passend = ungelesen.filter((l) => l.wochen?.includes(woche));
  const kandidaten = passend.length ? passend : ungelesen.length ? ungelesen : lektionen;
  return { lektion: waehle(kandidaten, seed, heute), gelesenHeute: false };
}
