// Die heutige Kochwahl, auf „Heute“ und bei „Was kochen wir?“.

import { t } from '../i18n/de.js';
import { esc } from '../util/html.js';
import { heute } from '../util/date.js';
import { knopf } from '../util/ui.js';
import { allergene } from '../rules/allergene.js';

export const frisches = (text) => `<div class="frisch"><b>${t('kochen.frisch')}</b> ${esc(text)}</div>`;

export const rezeptLink = (id) => knopf('kochen:rezept', t('rezepte.ansehen'), { art: 'link', daten: { id } });

/** Allergene aus der Zutatenliste, leer ohne Treffer. */
export function allergenZeile(mengen) {
  const { sicher, oft } = allergene(mengen);
  const teile = [sicher.length && t('rezepte.allergene', { liste: sicher.join(', ') }), oft.length && t('rezepte.allergene_oft', { liste: oft.join(', ') })].filter(Boolean);
  return teile.length ? `<p class="mute">${teile.join(' ')}</p>` : '';
}

/** Heutige Wahl, sonst null (gestern Gewähltes verfällt). */
export const wahlHeute = (state) => (state.kochen.heute?.datum === heute() ? state.kochen.heute : null);

/** Woher ein Gericht kommt: Klassiker und WG werden mitgespeichert, sonst zeigt die Rezept-Kennung den Weg (w Weihnachten, n Winter, h WG). */
export const quelleVon = (id = '') => (id[0] === 'w' ? 'weihnachten' : id[0] === 'n' ? 'winter' : id[0] === 'h' || id[0] === 'k' ? 'wg' : 'ideen');
const QUELLEN = ['wg', 'weihnachten', 'winter', 'klassiker', 'ideen'];
const marke = (w) => t(QUELLEN.includes(w.quelle) ? 'kochen.quelle.' + w.quelle : 'kochen.heute');

export const wahlInhalt = (w) => `<span class="tag">${marke(w)}</span><h3>${esc(w.name)}</h3>${frisches(w.beilage)}${/^[eghknw]\d+$/.test(w.rezeptId || '')
  ? `<div>${rezeptLink(w.rezeptId)}</div>` : ''}`;
