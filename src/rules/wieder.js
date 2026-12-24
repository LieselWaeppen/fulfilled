// Schneller eintragen (D-269): frühere Mahlzeiten und die letzte Menge aus dem Tagebuch ableiten. Nichts wird zusätzlich gespeichert.

import { FAKTOREN, MAHLZEITEN } from './eintrag.js';
import { FENSTER_TAGE } from './haeufig.js';
import { addTage } from '../util/date.js';

export const MAX_FRUEHERE = 3;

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
export function fruehereMahlzeiten(eintraege, ziel, tag, trifft, max = MAX_FRUEHERE) {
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
export function vorauswahl(eintraege, mahlzeit, tag, liste) {
  const da = schonDa(eintraege, mahlzeit, tag);
  return liste.filter((e) => !da.has(wer(e))).map((e) => e.id);
}

/** Portion und Vielfaches, die genau diese Menge ergeben; sonst die Menge selbst. */
export function portionZu(food, gramm) {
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
export function letzteMenge(eintraege, foodId, tag) {
  for (const d of [tag, ...tageVor(eintraege, tag)]) {
    const e = eintraege?.[d]?.findLast((x) => x.foodId === foodId);
    if (e) return e.gramm;
  }
  return undefined;
}
