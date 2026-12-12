// Wocheneinkauf-Planer: möglichst viele Nährstoffe mit möglichst wenig Kalorien (Wunsch der Nutzerin, 2026-12-06).
// Verfahren: pro Tag wird immer das Lebensmittel mit dem größten Nutzen pro Kalorie ergänzt (Greedy), bis die
// Nährstoffziele zu abdeckungZiel erreicht sind. Abwechslung über Abzüge für bereits genutzte Lebensmittel,
// Obergrenzen pro Kategorie und Tag. Ergebnis: Posten je Tag und eine Einkaufsliste in Gramm.
// Die Ziele sind Annahmen (config.js); das ist keine Ernährungsberatung.

import { CONFIG } from '../config.js';
import { NAEHR_IDS, naehrMenge, nullen } from './naehrstoffe.js';
import { mulberry32 } from './zufall.js';
import { inSaison } from './saison.js';
import { haltbar, restAnteil } from './einkauf.js';

export const FORMEN = ['vegan', 'vegetarisch', 'alles'];
export const KATEGORIEN_NICHT_VEGETARISCH = ['fleisch', 'fisch'];
export const KATEGORIEN_NICHT_VEGAN = ['fleisch', 'fisch', 'ei', 'milch'];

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
function planeRoh({ lebensmittel, form = 'alles', ausgeschlossen = [], tage = CONFIG.planer.tage, seed = 1, kcalMax = Infinity, kcalZiel = 0, monat }) {
  const c = CONFIG.planer, ziele = CONFIG.naehrstoffziele;
  const kandidaten = lebensmittel.filter((f) => zulaessig(f, { form, ausgeschlossen, monat }));
  const r = mulberry32(seed);
  const rauschen = new Map(kandidaten.map((f) => [f.id, 0.9 + r() * 0.2])); // kleine Streuung, damit Neu-Planen etwas anderes ergibt
  const woche = new Map(); // id -> Portionen in der Woche
  const rohTage = [];

  for (let t = 0; t < tage; t++) {
    const summe = nullen(), heute = new Map(), proKat = new Map();
    let kcal = 0;
    // Platz für das Abendbrot frei halten, sonst füllen die Hauptposten das Tagesziel allein
    const brotPlatz = c.brot.mindestensProTag * Math.max(0, ...c.brot.ids.map((id) => kandidaten.find((f) => f.id === id)).filter(Boolean).map(kcalP));
    const grenzeHaupt = Math.min(kcalMax, kcalZiel > 0 && brotPlatz > 0 ? kcalZiel + 60 - brotPlatz : Infinity);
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
      if (kcal + kcalP(f) > grenzeHaupt) break;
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
      // Abendbrot: zuerst Brot (eine Sorte pro Tag, abwechselnd), dann der Rest. Die Nährstoffe zählen mit.
      const brote = c.brot.ids.map((id) => kandidaten.find((f) => f.id === id)).filter(Boolean);
      if (brote.length) {
        const b = brote[Math.floor(r() * brote.length)];
        for (let i = 0; i < c.brot.scheibenProTag && kcal + kcalP(b) <= Math.min(kcalZiel + 60, kcalMax); i++) {
          kcal += kcalP(b);
          heute.set(b.id, (heute.get(b.id) || 0) + 1);
          proKat.set(b.kategorie, (proKat.get(b.kategorie) || 0) + 1);
          woche.set(b.id, (woche.get(b.id) || 0) + 1);
          for (const n of NAEHR_IDS) summe[n] += naehrMenge(b, n, portion(b).menge);
        }
      }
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
    rohTage.push({ heute, basisKcal });
  }
  return { rohTage, kandidaten };
}

// ---------------------------------------------------------------------------------------------------------
// Packungsgerecht planen (Wunsch der Nutzerin, 2026-12-06): Von einer handelsüblichen Packung soll nichts
// weggeworfen werden müssen. Nach dem Greedy verschiebt eine lokale Suche einzelne Portionen (eine mehr oder weniger
// an einem Tag), bis die Wochenmengen möglichst genau zu ganzen Packungen, Stücken oder Schritten passen (rules/einkauf.js).
// Frische Ware zählt voll, Haltbares (Reis, Nüsse, Trockenware) nur zu einem Fünftel, weil man den Rest aufheben kann.
// Nebenbedingungen: Tageskalorien bleiben nahe am Ziel, Nährstoffabdeckung sinkt nicht unter den Stand vor der Suche,
// Obergrenzen je Lebensmittel und Kategorie gelten weiter. Mehrere Versuche mit anderem Zufallswert, der beste gewinnt.
// ---------------------------------------------------------------------------------------------------------

const GEWICHT_HALTBAR = 0.2, KCAL_SPIELRAUM = 100, VERSUCHE = 4, RUNDEN = 3;

function packungsgerecht({ rohTage, kandidaten }, { kcalMax, kcalZiel, seed }) {
  const c = CONFIG.planer, af = c.auffuellen, ziele = CONFIG.naehrstoffziele;
  const nach = new Map(kandidaten.map((f) => [f.id, f]));
  const zaehler = rohTage.map((d) => new Map(d.heute)); // Tag -> id -> Portionen
  const kcalPro = new Map(), naehrPro = new Map(), gewicht = new Map(), restCache = new Map();
  for (const f of kandidaten) {
    kcalPro.set(f.id, kcalP(f));
    naehrPro.set(f.id, NAEHR_IDS.map((n) => naehrMenge(f, n, portion(f).menge) / ziele[n].ziel));
    gewicht.set(f.id, haltbar(f) ? GEWICHT_HALTBAR : 1);
  }
  const rest = (id, portionen) => {
    if (portionen <= 0) return 0;
    const k = id + '|' + portionen;
    if (!restCache.has(k)) restCache.set(k, gewicht.get(id) * restAnteil(nach.get(id), portionen * portion(nach.get(id)).menge));
    return restCache.get(k);
  };
  const tageStand = zaehler.map((m) => {
    let kcal = 0; const nut = NAEHR_IDS.map(() => 0);
    for (const [id, n] of m) { kcal += n * kcalPro.get(id); naehrPro.get(id).forEach((v, i) => { nut[i] += n * v; }); }
    return { kcal, nut };
  });
  const bezug = tageStand.map((d) => (kcalZiel > 0 ? kcalZiel : d.kcal)); // Tageskalorien sollen hier bleiben
  const boden = tageStand.map((d) => d.nut.map((v) => Math.min(c.abdeckungZiel, v)));
  const strafeTag = (t, kcal, nut) => {
    let p = (Math.max(0, Math.abs(kcal - bezug[t]) - (kcalZiel > 0 ? KCAL_SPIELRAUM : 40)) / 100) * 1.5 + (Math.abs(kcal - bezug[t]) / 100) * 0.15; // außerhalb des Spielraums teuer, innerhalb leicht
    nut.forEach((v, i) => { p += Math.max(0, boden[t][i] - v) * 20; });
    return p;
  };
  const brotStart = zaehler.map((m) => [...m].reduce((a, [i2, n2]) => a + (c.brot.ids.includes(i2) ? n2 : 0), 0));
  const woche = new Map();
  for (const m of zaehler) for (const [id, n] of m) woche.set(id, (woche.get(id) || 0) + n);
  const r = mulberry32(seed ^ 0x9e3779b9);

  for (let runde = 0; runde < 300; runde++) {
    let beste = null;
    const ids = [...woche.keys()].filter((id) => woche.get(id) > 0 && rest(id, woche.get(id)) > 0.02); // nur Posten mit Rest anfassen
    for (const id of ids) {
      const f = nach.get(id), W = woche.get(id), k = kcalPro.get(id), np = naehrPro.get(id);
      for (const richtung of [1, -1]) {
        const dWaste = rest(id, W + richtung) - rest(id, W);
        for (let t = 0; t < zaehler.length; t++) {
          const n = zaehler[t].get(id) || 0;
          if (richtung === 1) {
            if (n >= af.maxPortionenProLebensmittelUndTag) continue;
            let kat = 0; for (const [i2, n2] of zaehler[t]) if (nach.get(i2).kategorie === f.kategorie) kat += n2;
            if (kat >= (af.maxProKategorieUndTag[f.kategorie] ?? 4)) continue;
            const grenze = c.seltene[id]; if (grenze !== undefined && W >= grenze) continue;
            if (tageStand[t].kcal + k > kcalMax) continue;
          } else {
            if (n <= 0) continue;
            if (c.brot.ids.includes(id) && [...zaehler[t]].reduce((a, [i2, n2]) => a + (c.brot.ids.includes(i2) ? n2 : 0), 0) <= Math.min(c.brot.mindestensProTag, brotStart[t])) continue; // Abendbrot bleibt
          }
          const kcal = tageStand[t].kcal + richtung * k, nut = tageStand[t].nut.map((v, i) => v + richtung * np[i]);
          const delta = dWaste + strafeTag(t, kcal, nut) - strafeTag(t, tageStand[t].kcal, tageStand[t].nut) + r() * 1e-6; // Zufall nur bei Gleichstand
          if (delta < -1e-4 && (!beste || delta < beste.delta)) beste = { delta, id, t, richtung, kcal, nut };
        }
      }
    }
    if (!beste) break;
    const { id, t, richtung } = beste;
    zaehler[t].set(id, (zaehler[t].get(id) || 0) + richtung);
    if (zaehler[t].get(id) === 0) zaehler[t].delete(id);
    woche.set(id, woche.get(id) + richtung);
    tageStand[t] = { kcal: beste.kcal, nut: beste.nut };
  }
  let reste = 0;
  for (const [id, n] of woche) reste += rest(id, n);
  const strafe = tageStand.reduce((s, d, t) => s + strafeTag(t, d.kcal, d.nut), 0);
  const schlecht = [...woche].filter(([id, n]) => n > 0 && gewicht.get(id) === 1 && rest(id, n) > 0.35 && !c.brot.ids.includes(id)).map(([id]) => id); // frische Ware mit viel Rest
  return { zaehler, reste, strafe, wert: reste + strafe, schlecht };
}

/**
 * @param {{lebensmittel: object[], form?: string, ausgeschlossen?: string[], tage?: number, seed?: number, kcalMax?: number, kcalZiel?: number, monat?: number, packungen?: boolean}} opt
 * @returns {{tage: Array<{posten: Array<{id:string, portionen:number, gramm:number, kcal:number}>, kcal:number, basisKcal:number, abdeckung:Record<string,number>}>, einkauf: Array<{id:string, gramm:number, portionen:number}>, schnitt: {kcal:number, basisKcal:number, abdeckung:Record<string,number>}, reste: number}}
 */
export function plane(opt) {
  const { seed = 1, kcalMax = Infinity, kcalZiel = 0, packungen = true } = opt;
  const ziele = CONFIG.naehrstoffziele;
  let gewinner = null, gesperrt = [];
  // Mehrere Versuche mit anderem Zufallswert; bleibt frische Ware mit großem Rest übrig, wird sie in der nächsten Runde ersetzt
  for (let runde = 0; runde < (packungen ? RUNDEN : 1); runde++) {
    let besterDieserRunde = null;
    for (let v = 0; v < (packungen ? VERSUCHE : 1); v++) {
      const s = seed + v * 7919;
      const roh = planeRoh({ ...opt, seed: s, ausgeschlossen: [...(opt.ausgeschlossen || []), ...gesperrt] });
      const e = packungen ? packungsgerecht(roh, { kcalMax, kcalZiel, seed: s }) : { zaehler: roh.rohTage.map((d) => d.heute), reste: 0, wert: 0, schlecht: [] };
      if (!besterDieserRunde || e.wert < besterDieserRunde.e.wert - 1e-9) besterDieserRunde = { roh, e };
    }
    if (!gewinner || besterDieserRunde.e.wert < gewinner.e.wert - 1e-9) gewinner = besterDieserRunde;
    if (!besterDieserRunde.e.schlecht.length) break;
    gesperrt = [...gesperrt, ...besterDieserRunde.e.schlecht];
  }
  const { roh, e } = gewinner;
  const nach = new Map(roh.kandidaten.map((f) => [f.id, f]));
  const woche = new Map();
  const ergebnisTage = roh.rohTage.map((d, t) => {
    const summe = nullen(); let kcal = 0;
    const posten = [...e.zaehler[t]].map(([id, anzahl]) => {
      const f = nach.get(id);
      kcal += anzahl * kcalP(f);
      for (const n of NAEHR_IDS) summe[n] += anzahl * naehrMenge(f, n, portion(f).menge);
      woche.set(id, (woche.get(id) || 0) + anzahl);
      return { id, portionen: anzahl, gramm: anzahl * portion(f).menge, kcal: Math.round(anzahl * kcalP(f)) };
    });
    return { posten, kcal: Math.round(kcal), basisKcal: kcalZiel > 0 ? Math.min(d.basisKcal, Math.round(kcal)) : Math.round(kcal), abdeckung: Object.fromEntries(NAEHR_IDS.map((n) => [n, summe[n] / ziele[n].ziel])) };
  });
  const einkauf = [...woche].map(([id, portionen]) => {
    const f = nach.get(id), g = portionen * portion(f).menge;
    return { id, portionen, gramm: Math.round(g / 10) * 10 || g };
  });
  const mittel = (fn) => ergebnisTage.reduce((s, d) => s + fn(d), 0) / (ergebnisTage.length || 1);
  return {
    tage: ergebnisTage, einkauf, reste: e.reste,
    schnitt: { kcal: Math.round(mittel((d) => d.kcal)), basisKcal: Math.round(mittel((d) => d.basisKcal)), abdeckung: Object.fromEntries(NAEHR_IDS.map((n) => [n, mittel((d) => d.abdeckung[n])])) },
  };
}
