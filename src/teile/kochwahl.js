// Die heutige Kochwahl, auf „Heute“ und bei „Was kochen wir?“.

import { t } from '../i18n/de.js';
import { esc } from '../util/html.js';
import { heute } from '../util/date.js';
import { knopf } from '../util/ui.js';

export const frisches = (text) => `<div class="frisch"><b>${t('kochen.frisch')}</b> ${esc(text)}</div>`;

export const rezeptLink = (id) => knopf('kochen:rezept', t('rezepte.ansehen'), { art: 'link', daten: { id } });

/** Heutige Wahl, sonst null (gestern Gewähltes verfällt). */
export const wahlHeute = (state) => (state.kochen.heute?.datum === heute() ? state.kochen.heute : null);

export const wahlInhalt = (w) => `<span class="tag">${t('kochen.heute')}</span><h3>${esc(w.name)}</h3>${frisches(w.beilage)}${/^[gw]\d+$/.test(w.rezeptId || '')
  ? `<div>${rezeptLink(w.rezeptId)}</div>` : ''}`;
