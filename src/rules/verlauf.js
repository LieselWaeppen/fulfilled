// Verlauf unter „Ich“: je Tag Stimmung, Kalorien, Wirkung, Gewicht, Taillenumfang und was los war. Reine Funktionen.
// Ein Tag ohne Angabe ist null, nie 0.

import { addTage, diffTage } from '../util/date.js';

/** Wählbare Zeiträume in Tagen; „alles“ reicht bis zum ersten Eintrag. Schnitt: über wie viele Tage geglättet wird. */
export const ZEITRAEUME = {
  woche: { tage: 7, schnitt: 1, punkte: true },
  monat: { tage: 30, schnitt: 1, punkte: true },
  quartal: { tage: 91, schnitt: 14, punkte: false },
  jahr: { tage: 365, schnitt: 28, punkte: false },
  alles: { tage: null, schnitt: 28, punkte: false },
};
export const WENIGE = 10; // bis hierhin werden Datenpunkte immer gezeigt

/** Alle Tage, an denen etwas verändert wurde (mehrfach, wenn mehrfach). */
export function wirkungsTage(state) {
  const a = state.fortschritt?.challenges?.aktiv;
  return [
    ...Object.values(state.aufgabenSpur?.bewegt || {}),
    ...(state.aufgabenSpur?.serien || []).filter((x) => x.bewegt).map((x) => x.datum),
    ...(a?.bewegt ? [Object.values(a.done || {}).sort().at(-1)] : []),
    ...(state.stattfinden?.funde || []).filter((f) => f.bewegt).map((f) => f.datum),
  ];
}

/** Der erste Tag, zu dem es etwas gibt. */
export const ersterTag = (state, heute) =>
  [state.settings.startdatum, ...Object.keys(state.stimmung || {}), ...Object.keys(state.gewichte || {}), ...Object.keys(state.taille || {}), ...Object.keys(state.eintraege || {})]
    .filter(Boolean).sort()[0] || heute;

/** Die Tage bis zum Ende „bis“: feste Länge, bei „alles“ ab dem ersten Eintrag (mindestens eine Woche). */
export function zeitraum(state, bis, art = 'woche') {
  const n = ZEITRAEUME[art].tage ?? Math.max(7, diffTage(ersterTag(state, bis), bis) + 1);
  return Array.from({ length: n }, (_, i) => addTage(bis, i - n + 1));
}

const mittel = (liste) => { const v = liste.filter((x) => x !== null); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null; };

/** werte: die Linie, geglättet über „schnitt“ Tage, soweit etwas da ist. roh: der Wert des Tages (die Datenpunkte).
 *  Wirkung ist immer die Summe aus sieben Tagen. */
export function reihen(state, tage, { schnitt = 1 } = {}) {
  const kcal = (d) => (state.eintraege[d]?.length ? state.eintraege[d].reduce((s, e) => s + e.kcal, 0) : null);
  const wirkung = wirkungsTage(state);
  const reihe = (id, hole) => {
    const roh = tage.map(hole);
    const fenster = Array.from({ length: schnitt }, (_, n) => n);
    return { id, roh, werte: schnitt === 1 ? roh : tage.map((d) => mittel(fenster.map((n) => hole(addTage(d, -n))))) };
  };
  const summe = (d) => (wirkung.length ? wirkung.filter((w) => w <= d && w > addTage(d, -7)).length : null);
  return [
    reihe('kcal', kcal),
    ...(state.settings.zeigeGewicht ? [reihe('gewicht', (d) => state.gewichte[d] ?? null)] : []),
    // Die Taille erst, wenn es einen Wert gibt: sonst stünde für alle eine leere Kurve da
    ...(state.settings.zeigeTaille && Object.keys(state.taille || {}).length ? [reihe('taille', (d) => state.taille[d] ?? null)] : []),
    reihe('stimmung', (d) => state.stimmung[d]?.wert ?? null),
    reihe('wirkung', summe),
  ];
}

/** Was los war: aus der App (Serie geschafft, „Gerade jetzt“ gemerkt) und außer der Reihe (eigener Text). */
export function ereignisse(state, tage) {
  const alle = [
    ...(state.aufgabenSpur?.serien || []).map((x) => ({ tag: x.datum, art: 'app', text: null, typ: 'serie' })),
    ...(state.begleitung || []).map((x) => ({ tag: x.datum, art: 'app', text: null, typ: 'jetzt' })),
    ...Object.entries(state.ereignisse || {}).map(([tag, text]) => ({ tag, art: 'extra', text })),
  ];
  return alle.filter((e) => tage.includes(e.tag)).sort((a, b) => a.tag.localeCompare(b.tag));
}
