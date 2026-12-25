// "Was kochen wir?": Suche nach Vorrat, eigene Klassiker. Reine Funktionen.
// Jeder Vorschlag bekommt eine Frischebeilage, die gerade Saison hat.

import { inSaison } from './saison.js';

export const MAX_NAME = 60;
export const MAX_KLASSIKER = 30;

export const beilagenImMonat = (beilagen, monat) => beilagen.filter((b) => b.saison.every((id) => inSaison(id, monat)));

/** Beilage für Platz n; "dreh" blättert weiter. */
export const beilageFuer = (liste, n, dreh = 0) => liste[(n + dreh) % liste.length].text;

/** Gerichte mit mindestens einer vorhandenen Zutat; wenig Fehlendes zuerst, dann kurze Zeit. */
export function passend(gerichte, da, anzahl = 3) {
  return gerichte
    .map((g) => ({ g, fehlt: g.zutaten.filter((z) => !da.includes(z)) }))
    .filter((x) => x.fehlt.length < x.g.zutaten.length)
    .sort((a, b) => a.fehlt.length - b.fehlt.length || a.g.minuten - b.g.minuten)
    .slice(0, anzahl);
}

// Frisch gekauft außerhalb der Saison teuer und fad; Dose, TK und Lagerware bleiben, wo sie sind
const SOMMERGEMUESE = ['zucchini', 'paprika_rot', 'gurke'];

/** Gerichte mit Sommergemüse außerhalb der Saison nach hinten, sonst bleibt die Reihenfolge. Was schon da ist, zählt nicht. */
export function sommerZuletzt(treffer, zutatenIds, monat, da = []) {
  const stoert = (x) => Number(x.g.zutaten.some((z) => !da.includes(z) && SOMMERGEMUESE.includes(zutatenIds[z]) && !inSaison(zutatenIds[z], monat)));
  return [...treffer].sort((a, b) => stoert(a) - stoert(b));
}

/** Neue Liste mit dem Gericht; leere, doppelte und überzählige Namen ändern nichts. */
export function mitKlassiker(liste, name, id) {
  const n = String(name ?? '').trim().slice(0, MAX_NAME);
  if (!n || liste.length >= MAX_KLASSIKER || liste.some((k) => k.name.toLowerCase() === n.toLowerCase())) return liste;
  return [...liste, { id, name: n }];
}
