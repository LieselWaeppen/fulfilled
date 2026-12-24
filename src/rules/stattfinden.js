// „Wo möchte ich heute stattfinden?“: drei Vorschläge aus einer Rubrik oder bunt gemischt, dazu eine verdeckte Chaos-Karte.
// Reine Funktionen. Keine Zähler, keine Serien: Was unter „Hier warst du“ steht, wird nicht gezählt.

import { mische, hashText } from './zufall.js';

export const RUBRIKEN = ['alles', 'rueckzug', 'foto', 'ton', 'lachen', 'albern', 'wort', 'spur', 'chaos'];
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

/** Einträge mit Foto oder Aufnahme, die es in `nachher` nicht mehr gibt. */
export function verwaist(vorher, nachher) {
  const da = new Set(nachher.filter((f) => f.medium).map((f) => String(f.id)));
  return vorher.filter((f) => f.medium && !da.has(String(f.id))).map((f) => f.id);
}

// Mit der Zeit offener (D-148): Nichts baut aufeinander auf, die Vorschläge überlassen nur nach und nach mehr dir.
// Stufe 1: die konkreten Ideen. 2: Inhalt wählst du. 3: auch die Form. 4: du erfindest den Auftrag.
export const STUFE_AB = [0, 5, 12, 24]; // Einträge unter „Hier warst du“; wird nirgends angezeigt

export const stufeFuer = (anzahl) => STUFE_AB.filter((ab) => anzahl >= ab).length;

/** „Überrasch mich“: etwas zum Machen, etwas mit jemandem und eine dritte Idee, passend zur Stufe. */
export function bunteSeite(ideen, offene, anzahl, { seed, tag, seite = 0 }) {
  const stufe = stufeFuer(anzahl);
  const passend = offene.filter((g) => g.s === stufe);
  const topf = (art) => (passend.length
    ? passend.filter((g) => g.art === art)
    : ideen.filter((g) => (art === 'machen' ? g.r === 0 && ['foto', 'ton', 'wort', 'spur'].includes(g.a) : g.r === 1 && g.a !== 'chaos')));
  const [machen, mensch] = ['machen', 'mensch'].map((art) => {
    const folge = mische(topf(art), seed + hashText(`statt-${art}-${tag}`));
    return folge[seite % folge.length];
  });
  const rest = mische(passend.length ? passend : ideen.filter((g) => g.a !== 'chaos'), seed + hashText(`statt-frei-${tag}`))
    .filter((g) => g !== machen && g !== mensch);
  return { machen, mensch, frei: rest[seite % rest.length] };
}
