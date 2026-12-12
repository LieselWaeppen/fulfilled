// Ampel-Regel (docs/04-ampel-regel.md). Reine Funktionen, keine Seiteneffekte.
// Die Farbe sagt Energiedichte aus, nicht "gesund" oder "ungesund".

import { CONFIG } from '../config.js';

/** Form und Wort ergänzen die Farbe, damit die Ampel nie nur über Farbe wirkt (QS-5). */
export const AMPEL = {
  g: { form: 'kreis', wort: 'leicht' },
  y: { form: 'raute', wort: 'solide' },
  r: { form: 'dreieck', wort: 'dicht' },
};

// Rundung vermeidet Gleitkomma-Überraschungen an den Grenzen (z. B. 2,4 × 100).
const grenze = (v) => Math.round(v * 100 * 1000) / 1000;

/**
 * @param {number} kcalPro100 Energie pro 100 g (Lebensmittel) bzw. pro 100 ml (Getränk), wie verzehrt
 * @param {'lebensmittel'|'getraenk'|'milch'} art Milch und Pflanzendrinks folgen der Hauptregel
 * @returns {'g'|'y'|'r'}
 */
export function ampel(kcalPro100, art = 'lebensmittel', cfg = CONFIG.ampel) {
  if (!Number.isFinite(kcalPro100) || kcalPro100 < 0) {
    throw new RangeError('kcalPro100 muss eine Zahl ≥ 0 sein');
  }
  if (art === 'getraenk') {
    if (kcalPro100 <= cfg.getraenkGruenBis) return 'g';
    if (kcalPro100 <= cfg.getraenkGelbBis) return 'y';
    return 'r';
  }
  if (kcalPro100 <= grenze(cfg.gruenBis)) return 'g';
  if (kcalPro100 <= grenze(cfg.gelbBis)) return 'y';
  return 'r';
}

/** Verteilung der Tageskalorien auf die Ampelfarben (nach Kalorienanteil). */
export function verteilung(eintraege) {
  const r = { g: 0, y: 0, r: 0, summe: 0 };
  for (const e of eintraege) {
    const f = ampel(e.kcal100, e.art);
    r[f] += e.kcal;
    r.summe += e.kcal;
  }
  return r;
}

/** Ampel für ein Rezept nach kcal je Portion (D-166); dieselben Formen und Wörter wie beim Lebensmittel. */
export function ampelPortion(kcal, cfg = CONFIG.rezeptAmpel) {
  if (!Number.isFinite(kcal) || kcal < 0) throw new RangeError('kcal muss eine Zahl ≥ 0 sein');
  return kcal < cfg.leichtUnter ? 'g' : kcal <= cfg.solideBis ? 'y' : 'r';
}
