// Die heutige Kochwahl, auf „Heute“ und bei „Was kochen wir?“.

import { t } from '../i18n/de.js';
import { esc } from '../util/html.js';
import { heute } from '../util/date.js';
import { knopf } from '../util/ui.js';

export const frisches = (text) => `<div class="frisch"><b>${t('kochen.frisch')}</b> ${esc(text)}</div>`;

export const rezeptLink = (id) => knopf('kochen:rezept', t('rezepte.ansehen'), { art: 'link', daten: { id } });

/** Heutige Wahl, sonst null (gestern Gewähltes verfällt). */
export const wahlHeute = (state) => (state.kochen.heute?.datum === heute() ? state.kochen.heute : null);

/** Woher ein Gericht kommt: Klassiker und WG werden mitgespeichert, sonst zeigt die Rezept-Kennung den Weg (w Weihnachten, h WG). */
export const quelleVon = (id = '') => (id[0] === 'w' ? 'weihnachten' : id[0] === 'h' || id[0] === 'k' ? 'wg' : 'ideen');
const QUELLEN = ['wg', 'weihnachten', 'klassiker', 'ideen'];
const marke = (w) => t(QUELLEN.includes(w.quelle) ? 'kochen.quelle.' + w.quelle : 'kochen.heute');

export const wahlInhalt = (w) => `<span class="tag">${marke(w)}</span><h3>${esc(w.name)}</h3>${frisches(w.beilage)}${/^[eghkw]\d+$/.test(w.rezeptId || '')
  ? `<div>${rezeptLink(w.rezeptId)}</div>` : ''}`;
