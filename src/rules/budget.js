// Tagesbudget mit Warnschwelle (SI-2, AT-4). Die Schwelle ist eine Warnung, keine Sperre.

import { CONFIG } from '../config.js';

/**
 * @returns {{gueltig: boolean, warnung: boolean, grund?: string}}
 * gueltig=false: Wert wird nicht angenommen. warnung=true: nur nach bewusster Bestätigung speichern.
 */
export function pruefeBudget(wert, cfg = CONFIG.budget) {
  if (!Number.isFinite(wert)) return { gueltig: false, warnung: false, grund: 'keine_zahl' };
  if (wert < cfg.min || wert > cfg.max) return { gueltig: false, warnung: false, grund: 'ausserhalb' };
  if (wert < cfg.warnschwelle) return { gueltig: true, warnung: true };
  return { gueltig: true, warnung: false };
}
