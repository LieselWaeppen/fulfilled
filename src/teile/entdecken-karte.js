// Karte zur Hülsen-WG auf „Heute“.

import { t } from '../i18n/de.js';
import { esc } from '../util/html.js';
import { heute } from '../util/date.js';
import { icon } from '../util/icons.js';
import { rundeVon, gastDer } from '../rules/wg.js';

/** Karte auf "Heute": nur wer eingezogen ist, kein Gericht. Die zwei Möglichkeiten stehen auf der Seite. */
export function entdeckenKarte(state, inhalte) {
  const wg = inhalte.wg, r = rundeVon(wg, heute());
  const g = gastDer(wg, r, state.wg.einzug);
  return `<div class="card"><span class="tag">${t('wg.entdecken')}</span><h3>${g ? t('wg.eingezogen', { gast: esc(g.gast) }) : t('wg.zimmer_frei')}</h3>
    <button class="block ghost btn-icon" data-act="main:nav" data-v="entdecken">${icon('sofa', { groesse: 18 })} ${t('wg.zur_wg')}</button></div>`;
}
