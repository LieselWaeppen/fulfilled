// Wocheneinkauf-Planer: möglichst viele Nährstoffe mit möglichst wenig Kalorien (Wunsch der Nutzerin, 2026-12-06).
// Verfahren: pro Tag wird immer das Lebensmittel mit dem größten Nutzen pro Kalorie ergänzt (Greedy), bis die
// Nährstoffziele zu abdeckungZiel erreicht sind. Abwechslung über Abzüge für bereits genutzte Lebensmittel,
// Obergrenzen pro Kategorie und Tag. Ergebnis: Posten je Tag und eine Einkaufsliste in Gramm.
// Die Ziele sind Annahmen (config.js); das ist keine Ernährungsberatung.

import { CONFIG } from '../config.js';
import { NAEHR_IDS, naehrMenge, nullen } from './naehrstoffe.js';
import { mulberry32 } from './zufall.js';
import { inSaison } from './saison.js';

export const FORMEN = ['alles', 'vegetarisch', 'vegan'];
const KATEGORIEN_NICHT_VEGETARISCH = ['fleisch', 'fisch'];
const KATEGORIEN_NICHT_VEGAN = ['fleisch', 'fisch', 'ei', 'milch'];

export function zulaessig(f, { form = 'alles', ausgeschlossen = [], monat } = {}) {
  const c = CONFIG.planer;
  if (!f.naehrstoffe || f.art === 'getraenk') return false;
  if (c.ausgeschlosseneKategorien.includes(f.kategorie) || c.ausgeschlosseneIds.includes(f.id) || ausgeschlossen.includes(f.id)) return false;
  if ((f.naehrstoffe.natrium ?? 0) > c.maxNatriumPro100g) return false;
  if (!inSaison(f.id, monat)) return false; // frische Ware außerhalb der Saison in Deutschland (rules/saison.js)
  if (form === 'vegetarisch' && KATEGORIEN_NICHT_VEGETARISCH.includes(f.kategorie)) return false;
  if (form === 'vegan' && KATEGORIEN_NICHT_VEGAN.includes(f.kategorie)) return false;
  return true;
}

const portion = (f) => f.portionen[0];
const kcalP = (f) => (f.kcal100 * portion(f).menge) / 100;

/**
 * @param {{lebensmittel: object[], form?: string, ausgeschlossen?: string[], tage?: number, seed?: number, kcalMax?: number, monat?: number}} opt
 * @returns {{tage: Array<{posten: Array<{id:string, portionen:number, gramm:number, kcal:number}>, kcal:number, abdeckung:Record<string,number>}>, einkauf: Array<{id:string, gramm:number, portionen:number}>, schnitt: {kcal:number, abdeckung:Record<string,number>}}}
 */
export function plane({ lebensmittel, form = 'alles', ausgeschlossen = [], tage = CONFIG.planer.tage, seed = 1, kcalMax = Infinity, kcalZiel = 0, monat }) {
  const c = CONFIG.planer, ziele = CONFIG.naehrstoffziele;
  const kandidaten = lebensmittel.filter((f) => zulaessig(f, { form, ausgeschlossen, monat }));
  const r = mulberry32(seed);
  const rauschen = new Map(kandidaten.map((f) => [f.id, 0.9 + r() * 0.2])); // kleine Streuung, damit Neu-Planen etwas anderes ergibt
  const woche = new Map(); // id -> Portionen in der Woche
  const ergebnisTage = [];

  for (let t = 0; t < tage; t++) {
    const summe = nullen(), heute = new Map(), proKat = new Map();
    let kcal = 0;
    for (let schritt = 0; schritt < 60; schritt++) {
      const fehlt = NAEHR_IDS.map((n) => Math.max(0, c.abdeckungZiel - summe[n] / ziele[n].ziel));
      if (fehlt.every((x) => x <= 0.001)) break;
      let bester = null;
      for (const f of kandidaten) {
        const nHeute = heute.get(f.id) || 0;
        if (nHeute >= c.maxPortionenProLebensmittelUndTag) continue;
        if ((proKat.get(f.kategorie) || 0) >= (c.maxProKategorieUndTag[f.kategorie] ?? 3)) continue;
        const grenzeWoche = c.seltene[f.id];
        if (grenzeWoche !== undefined && (woche.get(f.id) || 0) >= grenzeWoche) continue;
        const p = portion(f);
        let nutzen = 0;
        NAEHR_IDS.forEach((n, i) => { nutzen += Math.min(fehlt[i], naehrMenge(f, n, p.menge) / ziele[n].ziel); });
        if (nutzen <= 0) continue;
        const abwechslung = 1 / (1 + 0.8 * (woche.get(f.id) || 0) / Math.max(1, t + 1) + 1.5 * nHeute);
        const score = (nutzen / Math.max(kcalP(f), 15)) * abwechslung * rauschen.get(f.id);
        if (!bester || score > bester.score) bester = { f, score };
      }
      if (!bester) break;
      const f = bester.f, p = portion(f);
      if (kcal + kcalP(f) > kcalMax) break;
      kcal += kcalP(f);
      heute.set(f.id, (heute.get(f.id) || 0) + 1);
      proKat.set(f.kategorie, (proKat.get(f.kategorie) || 0) + 1);
      woche.set(f.id, (woche.get(f.id) || 0) + 1);
      for (const n of NAEHR_IDS) summe[n] += naehrMenge(f, n, p.menge);
    }
    const basisKcal = Math.round(kcal);
    // Auffüllen bis zum Tagesziel: sättigende, nährstoffreiche Lebensmittel (Eiweiß und Ballaststoffe pro Kalorie)
    if (kcalZiel > kcal) {
      const af = c.auffuellen;
      const satt = (f) => ((f.naehrstoffe.eiweiss ?? 0) + 2 * (f.naehrstoffe.ballaststoffe ?? 0)) / Math.max(f.kcal100, 5);
      for (let schritt = 0; schritt < 80 && kcal < kcalZiel - 40; schritt++) {
        let bester = null;
        for (const f of kandidaten) {
          if ((heute.get(f.id) || 0) >= af.maxPortionenProLebensmittelUndTag) continue;
          if ((proKat.get(f.kategorie) || 0) >= (af.maxProKategorieUndTag[f.kategorie] ?? 4)) continue;
          const grenzeWoche = c.seltene[f.id];
          if (grenzeWoche !== undefined && (woche.get(f.id) || 0) >= grenzeWoche) continue;
          const k = kcalP(f);
          if (k < 40 || kcal + k > kcalZiel + 60 || kcal + k > kcalMax) continue; // nicht über das Ziel hinaus, keine Mini-Posten
          const abwechslung = 1 / (1 + 0.5 * (woche.get(f.id) || 0) / Math.max(1, t + 1) + 0.45 * (heute.get(f.id) || 0));
          const score = satt(f) * abwechslung * rauschen.get(f.id);
          if (!bester || score > bester.score) bester = { f, score };
        }
        if (!bester) break;
        const f = bester.f, p = portion(f);
        kcal += kcalP(f);
        heute.set(f.id, (heute.get(f.id) || 0) + 1);
        proKat.set(f.kategorie, (proKat.get(f.kategorie) || 0) + 1);
        woche.set(f.id, (woche.get(f.id) || 0) + 1);
        for (const n of NAEHR_IDS) summe[n] += naehrMenge(f, n, p.menge);
      }
    }
    const posten = [...heute].map(([id, anzahl]) => {
      const f = kandidaten.find((x) => x.id === id);
      return { id, portionen: anzahl, gramm: anzahl * portion(f).menge, kcal: Math.round(anzahl * kcalP(f)) };
    });
    ergebnisTage.push({ posten, kcal: Math.round(kcal), basisKcal, abdeckung: Object.fromEntries(NAEHR_IDS.map((n) => [n, summe[n] / ziele[n].ziel])) });
  }

  const einkauf = [...woche].map(([id, portionen]) => {
    const f = kandidaten.find((x) => x.id === id);
    return { id, portionen, gramm: Math.round((portionen * portion(f).menge) / 10) * 10 || portionen * portion(f).menge };
  });
  const mittel = (fn) => ergebnisTage.reduce((s, d) => s + fn(d), 0) / (ergebnisTage.length || 1);
  return {
    tage: ergebnisTage, einkauf,
    schnitt: { kcal: Math.round(mittel((d) => d.kcal)), basisKcal: Math.round(mittel((d) => d.basisKcal)), abdeckung: Object.fromEntries(NAEHR_IDS.map((n) => [n, mittel((d) => d.abdeckung[n])])) },
  };
}
