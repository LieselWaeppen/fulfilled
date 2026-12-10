// „Wo möchte ich heute stattfinden?“: drei Vorschläge aus einer Rubrik oder bunt gemischt, dazu eine verdeckte Chaos-Karte.
// Reine Funktionen. Keine Zähler, keine Serien: Was unter „Hier warst du“ steht, wird nicht gezählt.

import { mische, hashText } from './zufall.js';

export const RUBRIKEN = ['alles', 'rueckzug', 'foto', 'ton', 'lachen', 'wort', 'spur', 'chaos'];
export const MAX_FUNDE = 200;
export const MAX_TEXT = 500;

/** Drei Ideen; Reihenfolge je Tag und Gerät gemischt, „seite“ blättert weiter. Chaos-Karten nur über ihre Rubrik oder „alles“. */
export function dreiVorschlaege(ideen, rubrik, { seed, tag, seite = 0 }) {
  const passend = ideen.filter((g) => rubrik === 'alles' || g.a === rubrik);
  const folge = mische(passend, seed + hashText(`statt-${rubrik}-${tag}`));
  return [0, 1, 2].filter((i) => i < folge.length).map((i) => folge[(seite * 3 + i) % folge.length]);
}

/** Eine Chaos-Karte, nicht dieselbe wie gerade eben. */
export function zieheKarte(ideen, vorher = null, zufall = Math.random) {
  const karten = ideen.filter((g) => g.a === 'chaos' && g.t !== vorher);
  return karten[Math.floor(zufall() * karten.length)] ?? null;
}

/** Neuer Eintrag vorn; der Rest bleibt, höchstens MAX_FUNDE. */
export function mitFund(funde, fund) {
  return [{ ...fund, text: String(fund.text || '').trim().slice(0, MAX_TEXT) }, ...funde].slice(0, MAX_FUNDE);
}
