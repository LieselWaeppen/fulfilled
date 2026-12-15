// Karte zur Hülsen-WG auf „Heute“.

import { t } from '../i18n/de.js';
import { esc } from '../util/html.js';
import { heute } from '../util/date.js';
import { icon } from '../util/icons.js';
import { rundeVon, gastDer, neuerGast, zutatenDer } from '../rules/wg.js';

/**
 * Karte auf "Heute": nur wer eingezogen ist, kein Gericht. Die zwei Möglichkeiten stehen auf der Seite.
 * Freitag und Samstag nach dem Wechsel steht dabei die Meldung „Neuer Gast“ und, was auf den Zettel für den Samstagseinkauf darf.
 */
export function entdeckenKarte(state, inhalte, tag = heute()) {
  const wg = inhalte.wg, r = rundeVon(wg, tag);
  const g = gastDer(wg, r, state.wg.einzug);
  const neu = g && neuerGast(wg, tag);
  const zettel = neu ? zutatenDer(g, inhalte.lebensmittel || []).map((p) => p.name.split(',')[0]).slice(0, 5) : [];
  const meldung = neu ? `<p role="status"><b>${t('wg.meldung')}</b>${zettel.length ? ' ' + t('wg.meldung_zettel', { posten: esc(zettel.join(', ')) }) : ''}</p>` : '';
  return `<div class="card"><span class="tag">${t('wg.entdecken')}</span><h3>${g ? t('wg.eingezogen', { gast: esc(g.gast) }) : t('wg.zimmer_frei')}</h3>${meldung}
    <button class="block ghost btn-icon" data-act="main:nav" data-v="entdecken">${icon('sofa', { groesse: 18 })} ${t('wg.zur_wg')}</button></div>`;
}
