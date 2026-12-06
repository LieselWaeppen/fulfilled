// Tagesbudget mit Warnschwelle (SI-2, AT-4). Die Schwelle ist eine Warnung, keine Sperre.
// Für Nutzerinnen, bei denen der Gewichtsindex über der Grenze liegt (rules/gewichtsindex.js), gibt es keine Warnschwelle.

import { CONFIG } from '../config.js';

/**
 * @param {number} wert
 * @param {{ohneUntergrenze?: boolean}} opt  ohneUntergrenze: keine Warnschwelle, nur Tippfehler werden abgefangen
 * @returns {{gueltig: boolean, warnung: boolean, grund?: string}}
 * gueltig=false: Wert wird nicht angenommen. warnung=true: nur nach bewusster Bestätigung speichern.
 */
export function pruefeBudget(wert, { ohneUntergrenze = false } = {}, cfg = CONFIG.budget) {
  if (!Number.isFinite(wert)) return { gueltig: false, warnung: false, grund: 'keine_zahl' };
  const min = ohneUntergrenze ? cfg.minOhneUntergrenze : cfg.min;
  if (wert < min || wert > cfg.max) return { gueltig: false, warnung: false, grund: 'ausserhalb' };
  if (!ohneUntergrenze && wert < cfg.warnschwelle) return { gueltig: true, warnung: true };
  return { gueltig: true, warnung: false };
}
