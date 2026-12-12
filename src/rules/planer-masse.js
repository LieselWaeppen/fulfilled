// Portion und Kalorien eines Lebensmittels im Planer.

export const portion = (f) => f.portionen[0];

export const kcalP = (f) => (f.kcal100 * portion(f).menge) / 100;
