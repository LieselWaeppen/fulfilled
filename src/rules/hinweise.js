// Muster-Hinweis (SI-5, docs/05-sicherheitsregeln.md). Freundlicher Hinweis, kein Alarm.
// Er erscheint nur, wenn
//  (a) die letzten N abgeschlossenen Tage hintereinander mindestens M erfasste Mahlzeiten
//      UND weniger Energie als die Warnschwelle hatten, oder
//  (b) das Gewicht über etwa zwei Wochen mehr als kgProWoche pro Woche gesunken ist.
// Höchstens einmal pro Woche. Keine Diagnose.

import { CONFIG } from '../config.js';
import { addTage, diffTage } from '../util/date.js';

function tagesWerte(eintraege, tag) {
  const liste = eintraege[tag] || [];
  const slots = new Set(liste.map((e) => e.mahlzeit));
  return { kcal: liste.reduce((s, e) => s + e.kcal, 0), mahlzeiten: slots.size };
}

function energieMuster(eintraege, heute, warnschwelle, cfg) {
  for (let i = 1; i <= cfg.tageInFolge; i++) {
    const w = tagesWerte(eintraege, addTage(heute, -i)); // heute zählt nicht: der Tag ist noch offen
    if (w.mahlzeiten < cfg.minMahlzeiten || w.kcal >= warnschwelle) return false;
  }
  return true;
}

function gewichtMuster(gewichte, heute, cfg) {
  const tage = Object.keys(gewichte).sort();
  const neu = [...tage].reverse().find((d) => diffTage(d, heute) >= 0 && diffTage(d, heute) <= 7);
  if (!neu) return null;
  const sollAlt = addTage(neu, -7 * cfg.wochenFuerGewicht);
  // ein Wert nahe zwei Wochen früher (± 3 Tage)
  const kandidaten = tage.filter((d) => Math.abs(diffTage(d, sollAlt)) <= 3);
  if (!kandidaten.length) return null;
  const alt = kandidaten.sort((a, b) => Math.abs(diffTage(a, sollAlt)) - Math.abs(diffTage(b, sollAlt)))[0];
  const wochen = diffTage(alt, neu) / 7;
  if (wochen <= 0) return null;
  const proWoche = (gewichte[alt] - gewichte[neu]) / wochen;
  return proWoche > cfg.kgProWoche ? proWoche : null;
}

/**
 * @param {{eintraege: object, gewichte: object, heute: string, warnschwelle?: number, letzterHinweis?: string|null}} p
 * @returns {{zeigen: boolean, gruende: string[], kgProWoche?: number, gedrosselt?: boolean}}
 */
export function musterHinweis({ eintraege, gewichte, heute, warnschwelle = CONFIG.budget.warnschwelle, letzterHinweis = null }, cfg = CONFIG.hinweis) {
  const gruende = [];
  if (energieMuster(eintraege, heute, warnschwelle, cfg)) gruende.push('energie');
  const proWoche = gewichtMuster(gewichte, heute, cfg);
  if (proWoche !== null) gruende.push('gewicht');
  if (!gruende.length) return { zeigen: false, gruende };
  if (letzterHinweis && diffTage(letzterHinweis, heute) < cfg.tageZwischenHinweisen) {
    return { zeigen: false, gruende, gedrosselt: true };
  }
  return { zeigen: true, gruende, kgProWoche: proWoche === null ? undefined : Math.round(proWoche * 10) / 10 };
}
