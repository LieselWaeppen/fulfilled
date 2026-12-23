// Die WG („Entdecken“): fünf Runden Hülsen-WG (je eine Woche), danach alle 14 Tage vier Bewerbungen. Reine Funktionen.
// Die Runden hängen am Kalender, damit Saisonales zur Jahreszeit passt, und wechseln freitags. Es gibt kein Ende.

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

export const beginn = (wg, r) => (istOffen(wg, r) ? addTage(wg.weiterAb, (r - wg.huelsen.length) * RUNDENLAENGE) : wg.huelsen[r].ab);

/** Letzter Tag der Runde. */
export const rundeBis = (wg, r) => addTage(r + 1 < wg.huelsen.length ? wg.huelsen[r + 1].ab : istOffen(wg, r) ? beginn(wg, r + 1) : wg.weiterAb, -1);

/** Tage seit dem Einzug der Runde am Datum (0 = Wechseltag); die erste Runde zählt erst ab ihrem Beginn. */
export function tageSeitWechsel(wg, datum) {
  const r = rundeVon(wg, datum);
  return datum < beginn(wg, r) ? null : diffTage(beginn(wg, r), datum);
}

/** Meldung „Neuer Gast“: am Wechseltag und bis zum Samstag, an dem eingekauft wird (Freitag und Samstag). */
export const NEU_BIS_TAG = 1;
export function neuerGast(wg, datum) {
  const r = rundeVon(wg, datum), n = tageSeitWechsel(wg, datum);
  return r > 0 && n !== null && n <= NEU_BIS_TAG;
}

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
    gerichte: b.gerichte.map((g, n) => ({ name: g.name, rezeptId: g.rezeptId, beilage: beilage(wg, r, b.name, g.suess, n) })),
    tausch: '',
    frage: wg.fragen[r % wg.fragen.length],
  };
}

const klein = (s) => String(s).toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').replace(/[^a-z0-9 ,]/g, '').trim();

/** Passendes Lebensmittel zu einem Namen (Id, Name, Name vor dem Komma oder Synonym), sonst undefined. */
export function lebensmittelZu(name, lebensmittel = []) {
  const n = klein(name);
  if (!n) return undefined;
  return lebensmittel.find((f) => f.id === n.replace(/ /g, '_') || klein(f.name) === n || klein(f.name).split(',')[0] === n || (f.synonyme || []).some((s) => klein(s) === n));
}

/**
 * Zutaten eines Gasts (für die Anregungen im Beet, "Was ginge noch?"). Hülsen-Runden tragen eine eigene Zutatenliste (Annahme, nicht
 * nachgekocht); bei Bewerbern nur der Gast selbst, die Zutaten der Gerichte sind nicht erfasst.
 * @returns {Array<{id?: string, name: string}>} mit Id, wenn es das Lebensmittel in den Daten gibt, sonst nur mit Namen
 */
export function zutatenDer(gast, lebensmittel = []) {
  if (!gast) return [];
  const nach = new Map(lebensmittel.map((f) => [f.id, f]));
  const posten = Array.isArray(gast.zutaten) ? gast.zutaten.map((z) => (z.id ? (nach.has(z.id) ? { id: z.id, name: nach.get(z.id).name } : null) : z.name ? { name: z.name } : null)).filter(Boolean)
    : [(() => { const f = lebensmittelZu(gast.gast, lebensmittel); return f ? { id: f.id, name: f.name } : { name: gast.gast }; })()];
  const gesehen = new Set();
  return posten.filter((p) => { const k = p.id || klein(p.name); if (gesehen.has(k)) return false; gesehen.add(k); return true; });
}
