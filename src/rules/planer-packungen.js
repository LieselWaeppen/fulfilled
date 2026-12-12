// Packungsgerecht planen: Von einer handelsüblichen Packung soll nichts weggeworfen werden müssen. Eine lokale Suche
// verschiebt nach dem Greedy einzelne Portionen, bis die Wochenmengen möglichst gut zu ganzen Packungen passen
// (rules/einkauf.js). Tageskalorien und Nährstoffabdeckung bleiben dabei nahe am Stand davor.

import { CONFIG } from '../config.js';
import { NAEHR_IDS, naehrMenge } from './naehrstoffe.js';
import { mulberry32 } from './zufall.js';
import { haltbar, restAnteil } from './einkauf.js';
import { t } from '../i18n/de.js';
import { portion, kcalP } from './planer-masse.js';

// ---------------------------------------------------------------------------------------------------------
// Packungsgerecht planen (Wunsch der Nutzerin, 2026-12-06): Von einer handelsüblichen Packung soll nichts
// weggeworfen werden müssen. Nach dem Greedy verschiebt eine lokale Suche einzelne Portionen (eine mehr oder weniger
// an einem Tag), bis die Wochenmengen möglichst genau zu ganzen Packungen, Stücken oder Schritten passen (rules/einkauf.js).
// Frische Ware zählt voll, Haltbares (Reis, Nüsse, Trockenware) nur zu einem Fünftel, weil man den Rest aufheben kann.
// Nebenbedingungen: Tageskalorien bleiben nahe am Ziel, Nährstoffabdeckung sinkt nicht unter den Stand vor der Suche,
// Obergrenzen je Lebensmittel und Kategorie gelten weiter. Mehrere Versuche mit anderem Zufallswert, der beste gewinnt.
// ---------------------------------------------------------------------------------------------------------

export const GEWICHT_HALTBAR = 0.2, KCAL_SPIELRAUM = 100, VERSUCHE = 4, RUNDEN = 3;

export function packungsgerecht({ rohTage, kandidaten }, { kcalMax, kcalZiel, seed }) {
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
