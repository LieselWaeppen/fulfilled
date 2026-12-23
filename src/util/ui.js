// Bausteine der Oberfläche, nach docs/design-guide.html. Titel und Inhalt sind fertiges HTML:
// Nutzereingaben vorher mit esc() behandeln.

import { t } from '../i18n/de.js';
import { icon } from './icons.js';
import { esc } from './html.js';

/** Karte nach Kapitel 3: Marke, Überschrift, dann Inhalt. `art` ergänzt eine Variante (z. B. „einschub“). */
export const karte = ({ art = '', marke = '', titel = '', inhalt = '' }) =>
  `<div class="card${art ? ' ' + art : ''}">${marke ? `<span class="tag">${marke}</span>` : ''}${titel ? `<h3>${titel}</h3>` : ''}${inhalt}</div>`;

/** Oben auf jeder Seite, solange das Gerät nichts speichert (Speicher voll oder gesperrt). */
export const speicherHinweis = (fehler) => (fehler ? `<div class="hinweis" role="alert"><b>${t('speicher.titel')}</b><p class="mv6">${t('speicher.text')}</p></div>` : '');

/** Der eine erklärende Satz einer Karte. */
export const satz = (text) => `<p class="mv8">${text}</p>`;

/** Knopf nach Kapitel 4: art '' = dunkelgrün, 'ghost' = hellgrün, 'link' = Textlink; mehrere durch Leerzeichen,
 *  auch Abstandsklassen aus app.css (mt8 …). */
export const knopf = (act, text, { art = '', daten = {}, zusatz = '' } = {}) =>
  `<button${art ? ` class="${art}"` : ''} data-act="${act}"${Object.entries(daten).map(([k, v]) => ` data-${k}="${esc(v)}"`).join('')}${zusatz ? ' ' + zusatz : ''}>${text}</button>`;

/** Kopf einer Unterseite: Überschrift links, „Zurück“ zu „Heute“ rechts. */
export const seitenkopf = (titel, { symbol = '', art = '', inhalt = '' } = {}) =>
  karte({ art, inhalt: `<div class="row sp"><h2 class="m0">${symbol ? icon(symbol, { groesse: 22 }) + ' ' : ''}${titel}</h2>${knopf('main:nav', t('plan.zurueck'), { art: 'link', daten: { v: 'home' } })}</div>${inhalt}` });

/** Wirkung (D-184): leiser Knopf, nach dem Tippen ein Hinweis, kein Rückweg. `hinweis: false`, wenn die Ansicht es selbst sagt. */
export const wirkung = (bewegt, act, { daten = {}, hinweis = true } = {}) => (bewegt
  ? (hinweis ? `<div class="mute">${t('wirkung.stand')}</div>` : '')
  : knopf(act, t('wirkung.knopf'), { art: 'link', daten }));

/** Text als JSON-Datei auf dem Gerät speichern. */
export function herunterladen(text, name) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  a.download = name;
  a.click();
  URL.revokeObjectURL(a.href);
}

/** Vor dem Neuzeichnen aufrufen, danach das Ergebnis: Felder mit data-behalten="<Schlüssel>" behalten, was getippt und
 *  noch nicht gespeichert ist. Hat sich der gespeicherte Wert inzwischen geändert, gilt der (D-264). */
export function behalten(wurzel) {
  const felder = () => [...wurzel.querySelectorAll('[data-behalten]')];
  const getippt = felder().filter((x) => x.value !== x.defaultValue).map((x) => [x.dataset.behalten, x.defaultValue, x.value]);
  return () => {
    for (const x of felder()) {
      const alt = getippt.find(([k, gespeichert]) => k === x.dataset.behalten && gespeichert === x.defaultValue);
      if (alt) x.value = alt[2];
    }
  };
}
