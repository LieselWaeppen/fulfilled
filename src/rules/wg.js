// Die WG („Entdecken“): fünf Runden Hülsen-WG, danach alle 14 Tage vier Bewerbungen. Reine Funktionen.
// Die Runden hängen am Kalender, damit Saisonales zur Jahreszeit passt. Es gibt kein Ende.

import { addTage, diffTage } from '../util/date.js';

export const RUNDENLAENGE = 14;
export const BEWERBUNGEN = 4;
export const STIMMEN = ['bleibt', 'besuch', 'aus'];

/** Nummer der Runde am Datum; vor dem ersten Termin gilt die erste Runde. */
export function rundeVon(wg, datum) {
  if (datum >= wg.weiterAb) return wg.huelsen.length + Math.floor(diffTage(wg.weiterAb, datum) / RUNDENLAENGE);
  let r = 0;
  while (r + 1 < wg.huelsen.length && wg.huelsen[r + 1].ab <= datum) r++;
  return r;
}

export const istOffen = (wg, r) => r >= wg.huelsen.length;

const beginn = (wg, r) => (istOffen(wg, r) ? addTage(wg.weiterAb, (r - wg.huelsen.length) * RUNDENLAENGE) : wg.huelsen[r].ab);

/** Letzter Tag der Runde. */
export const rundeBis = (wg, r) => addTage(r + 1 < wg.huelsen.length ? wg.huelsen[r + 1].ab : istOffen(wg, r) ? beginn(wg, r + 1) : wg.weiterAb, -1);

const monatDer = (wg, r) => Number(addTage(beginn(wg, r), 6).slice(5, 7));
const da = (monate, monat) => !monate.length || monate.includes(monat);

/**
 * Bewerbungen einer offenen Runde, "seite" blättert weiter. Wer selten dran war und kurz Saison hat, kommt zuerst;
 * auf der ersten Seite stehen vier verschiedene Bereiche.
 */
export function bewerbungen(wg, r, seite = 0) {
  const gezeigt = new Map(wg.bewerber.map((b) => [b.name, 0]));
  let erste = [], rest = [];
  for (let i = wg.huelsen.length; i <= r; i++) {
    const monat = monatDer(wg, i);
    const frei = wg.bewerber.map((b, n) => ({ b, n })).filter((x) => da(x.b.monate, monat))
      .sort((a, c) => gezeigt.get(a.b.name) - gezeigt.get(c.b.name) || (a.b.monate.length || 13) - (c.b.monate.length || 13)
        || ((a.n * 37 + i * 11) % 101) - ((c.n * 37 + i * 11) % 101))
      .map((x) => x.b);
    erste = [];
    for (const b of frei) if (erste.length < BEWERBUNGEN && !erste.some((x) => x.bereich === b.bereich)) erste.push(b);
    erste.forEach((b) => gezeigt.set(b.name, gezeigt.get(b.name) + 1));
    rest = frei.filter((b) => !erste.includes(b));
  }
  if (!seite || !rest.length) return erste;
  return Array.from({ length: BEWERBUNGEN }, (_, i) => rest[((seite - 1) * BEWERBUNGEN + i) % rest.length]);
}

/** Zwei verschiedene Frischebeilagen: zu Süßem Obst, sonst Salat oder Rohkost, passend zum Monat. */
function beilage(wg, r, gast, suess, n) {
  const frei = wg.beilagen[suess ? 'suess' : 'herzhaft'].filter((b) => da(b.monate, monatDer(wg, r)) && !b.text.includes(gast.slice(0, 5)));
  return frei[(r + n * Math.floor(frei.length / 2)) % frei.length].text;
}

/** Wer in der Runde wohnt; in offenen Runden null, solange niemand eingezogen ist. */
export function gastDer(wg, r, einzug = {}) {
  if (!istOffen(wg, r)) return wg.huelsen[r];
  const b = wg.bewerber.find((x) => x.name === einzug[r]);
  if (!b) return null;
  return {
    gast: b.name,
    steckbrief: '',
    bereich: b.bereich,
    hinweis: b.hinweis,
    gerichte: b.gerichte.map((g, n) => ({ name: g.name, beilage: beilage(wg, r, b.name, g.suess, n) })),
    tausch: '',
    frage: wg.fragen[r % wg.fragen.length],
  };
}
