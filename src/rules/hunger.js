// Hunger in drei Stufen (Wunsch der Nutzerin, 2026-12-06). Alle Vorschläge nennen Portion und Kalorien.
//  Stufe 1: Was dein Körper braucht: Lebensmittel, die die heutigen Nährstoff-Lücken am besten pro Kalorie füllen.
//  Stufe 2: Wenn immer noch Hunger: möglichst sättigend bei wenig Kalorien (Eiweiß, Ballaststoffe, viel Volumen).
//  Stufe 3: Wenn dann immer noch Hunger: größtmöglicher Genuss bei wenig Kalorien.
// Die Sättigung ist ein einfacher Näherungswert aus den Daten (kein Messwert); der Genuss eine Einschätzung (docs/12).

import { CONFIG } from '../config.js';
import { NAEHR_IDS, naehrMenge } from './naehrstoffe.js';

const nutzbar = (f) =>
  f.naehrstoffe && f.art !== 'getraenk' && !CONFIG.planer.ausgeschlosseneKategorien.includes(f.kategorie) &&
  !CONFIG.planer.ausgeschlosseneIds.includes(f.id) && (f.naehrstoffe.natrium ?? 0) <= CONFIG.planer.maxNatriumPro100g;

const erstePortion = (f) => f.portionen[0];
const kcalPortion = (f, p = erstePortion(f)) => (f.kcal100 * p.menge) / 100;
const einBissen = (f) => f.portionen.reduce((a, b) => (kcalPortion(f, b) < kcalPortion(f, a) ? b : a));

function ergebnis(f, p, extra = {}) {
  return { id: f.id, name: f.name, portion: p.label, gramm: p.menge, kcal: Math.round(kcalPortion(f, p)), ...extra };
}

/** Prozentrang eines Werts in einer Liste (0 bis 1). */
const rang = (liste, wert) => liste.filter((x) => x <= wert).length / liste.length;

/**
 * Stufe 1: Lebensmittel, die heute noch fehlende Nährstoffe pro Kalorie am besten füllen.
 * @param {Array<object>} foods  @param {Record<string, number>} luecke  Anteile 0 bis 1 aus luecken()
 */
export function stufe1(foods, luecke, n = 5) {
  const ziele = CONFIG.naehrstoffziele;
  const bewertet = foods.filter(nutzbar).map((f) => {
    const p = erstePortion(f);
    const beitrag = {};
    let summe = 0;
    for (const nid of NAEHR_IDS) {
      const anteil = Math.min(luecke[nid] ?? 0, naehrMenge(f, nid, p.menge) / ziele[nid].ziel);
      beitrag[nid] = anteil;
      summe += anteil;
    }
    const grund = Object.entries(beitrag).filter(([, a]) => a > 0.03).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([nid]) => ziele[nid].label);
    return { f, p, score: summe / Math.max(kcalPortion(f, p), 15), grund };
  }).filter((x) => x.score > 0 && x.grund.length);
  bewertet.sort((a, b) => b.score - a.score || a.f.id.localeCompare(b.f.id));
  return bewertet.slice(0, n).map((x) => ergebnis(x.f, x.p, { grund: x.grund }));
}

/** Sättigungs-Näherung: Eiweiß und Ballaststoffe pro Kalorie plus Volumen pro Kalorie (Prozentränge, gemittelt). */
export function stufe2(foods, n = 5) {
  const kand = foods.filter(nutzbar).filter((f) => f.kcal100 >= 10);
  const satt = kand.map((f) => ((f.naehrstoffe.eiweiss ?? 0) + 2 * (f.naehrstoffe.ballaststoffe ?? 0)) / f.kcal100);
  const vol = kand.map((f) => 1 / f.kcal100);
  const bewertet = kand.map((f, i) => ({ f, score: (rang(satt, satt[i]) + rang(vol, vol[i])) / 2, p: erstePortion(f) }))
    .filter((x) => kcalPortion(x.f, x.p) >= 20);
  bewertet.sort((a, b) => b.score - a.score || a.f.id.localeCompare(b.f.id));
  return bewertet.slice(0, n).map((x) => ergebnis(x.f, x.p));
}

/** Genuss pro Kalorie: Einschätzung (1 bis 5) geteilt durch die Kalorien der kleinsten sinnvollen Portion. */
export function stufe3(foods, n = 5, mindestGenuss = 4) {
  const bewertet = foods.filter((f) => f.genuss >= mindestGenuss && f.art !== 'getraenk').map((f) => {
    const p = einBissen(f);
    return { f, p, score: (f.genuss * 10) / Math.max(kcalPortion(f, p), 15) };
  });
  bewertet.sort((a, b) => b.score - a.score || a.f.id.localeCompare(b.f.id));
  return bewertet.slice(0, n).map((x) => ergebnis(x.f, x.p, { genuss: x.f.genuss }));
}
