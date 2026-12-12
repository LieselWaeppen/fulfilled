// Bausteine der Oberfläche, nach docs/design-guide.html. Titel und Inhalt sind fertiges HTML:
// Nutzereingaben vorher mit esc() behandeln.

import { t } from '../i18n/de.js';
import { icon } from './icons.js';
import { esc } from './html.js';

/** Karte nach Kapitel 3: Marke, Überschrift, dann Inhalt. `art` ergänzt eine Variante (z. B. „einschub“). */
export const karte = ({ art = '', marke = '', titel = '', inhalt = '' }) =>
  `<div class="card${art ? ' ' + art : ''}">${marke ? `<span class="tag">${marke}</span>` : ''}${titel ? `<h3>${titel}</h3>` : ''}${inhalt}</div>`;

/** Der eine erklärende Satz einer Karte. */
export const satz = (text) => `<p style="margin:8px 0">${text}</p>`;

/** Knopf nach Kapitel 4: art '' = dunkelgrün, 'ghost' = hellgrün, 'link' = Textlink; mehrere durch Leerzeichen. */
export const knopf = (act, text, { art = '', daten = {}, stil = '', zusatz = '' } = {}) =>
  `<button${art ? ` class="${art}"` : ''} data-act="${act}"${Object.entries(daten).map(([k, v]) => ` data-${k}="${esc(v)}"`).join('')}${stil ? ` style="${stil}"` : ''}${zusatz ? ' ' + zusatz : ''}>${text}</button>`;

/** Kopf einer Unterseite: Überschrift links, „Zurück“ zu „Heute“ rechts. */
export const seitenkopf = (titel, { symbol = '', art = '', inhalt = '' } = {}) =>
  karte({ art, inhalt: `<div class="row sp"><h2 style="margin:0">${symbol ? icon(symbol, { groesse: 22 }) + ' ' : ''}${titel}</h2>${knopf('main:nav', t('plan.zurueck'), { art: 'link', daten: { v: 'home' } })}</div>${inhalt}` });
