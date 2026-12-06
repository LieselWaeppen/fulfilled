// Gewichtsindex (Gewicht geteilt durch Größe zum Quadrat), nur intern für die Regel zur Kalorien-Warnschwelle.
// Er wird in der App nie angezeigt und nicht beim Namen genannt (Sperrliste, Entscheidung D-53).
// Entscheidung der Nutzerin (2026-12-06): Keine Warnschwelle nach unten, solange der Index über 25 liegt.

import { CONFIG } from '../config.js';

/** @returns {number|null} null, wenn Größe oder Gewicht fehlen oder unplausibel sind */
export function gewichtsindex(kg, cm) {
  if (!(kg > 20 && kg < 400 && cm >= 100 && cm <= 240)) return null;
  const m = cm / 100;
  return kg / (m * m);
}

export function neuestesGewicht(gewichte) {
  const tage = Object.keys(gewichte || {}).sort();
  return tage.length ? gewichte[tage.at(-1)] : null;
}

/**
 * Gilt für die Nutzerin gerade keine Warnschwelle beim Tagesbudget?
 * Nur wenn Größe und Gewicht bekannt sind und der Index über der Grenze liegt; sonst bleibt die Warnschwelle.
 */
export function ohneUntergrenze(state, grenze = CONFIG.gewichtsindexGrenze) {
  const i = gewichtsindex(neuestesGewicht(state.gewichte), state.settings.koerpergroesse);
  return i !== null && i > grenze;
}
