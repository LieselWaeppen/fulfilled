// Tagebucheinträge ändern: Menge, Mahlzeit, Warum. Die Kalorien werden aus kcal100 und Menge neu berechnet.
// Der Eintrag behält Namen, Ampel-Grundlage (kcal100, art) und Id.

export const MAHLZEITEN = ['fr', 'mi', 'ab', 'sn'];
// Vielfache einer Portion, die sich antippen lassen
export const FAKTOREN = [0.5, 1, 1.5, 2, 3];
export const MIN_MENGE = 1;
export const MAX_MENGE = 5000;

export class EintragFehler extends Error {
  constructor(code) {
    super(code);
    this.code = code;
  }
}

/** Beschriftung der Menge: "1,5× 1 Scheibe", wenn sie einer Portion entspricht, sonst "120 g". */
export function mengenText(food, gramm, art = 'lebensmittel') {
  const einheit = art === 'getraenk' ? 'ml' : 'g';
  const zahl = String(Math.round(gramm * 10) / 10).replace('.', ',');
  for (const p of food?.portionen || []) {
    for (const mul of FAKTOREN) {
      if (Math.abs(p.menge * mul - gramm) < 0.01) return (mul !== 1 ? String(mul).replace('.', ',') + '× ' : '') + p.label;
    }
  }
  return `${zahl} ${einheit}`;
}

/**
 * @param {object} eintrag  bestehender Eintrag
 * @param {{gramm: number, mahlzeit: string, warum?: string|null, food?: object|null}} neu
 * @returns neue Kopie
 */
export function aendere(eintrag, { gramm, mahlzeit, warum = null, food = null }) {
  if (!Number.isFinite(gramm) || gramm < MIN_MENGE || gramm > MAX_MENGE) throw new EintragFehler('menge');
  if (!MAHLZEITEN.includes(mahlzeit)) throw new EintragFehler('mahlzeit');
  return {
    ...eintrag,
    mahlzeit,
    gramm,
    kcal: Math.round((eintrag.kcal100 * gramm) / 100),
    portion: mengenText(food, gramm, eintrag.art),
    warum: warum || null,
  };
}
