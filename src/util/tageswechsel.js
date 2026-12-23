// Blättern durch die Tage, gleich in Tagebuch, „Heute“ und „Ich“. Der gewählte Tag steht in ui.tag.

import { t } from '../i18n/de.js';
import { esc } from './html.js';
import { icon } from './icons.js';
import { addTage, heute, langesDatum } from './date.js';

export const gewaehlt = (ui) => ui?.tag || heute();

/** Der Essens-Dialog (Eintragen, Ändern) gehört zum Tag: ist er um Mitternacht noch offen, verfällt er mit ihm (D-263). */
export const dialogVerfaellt = (ui, jetzt = heute()) => ui.modal?.von === 'diary' && ui.heute !== jetzt;

/**
 * Die App bleibt oft über Nacht offen: Wer bei „heute“ stand, steht danach beim neuen Tag;
 * ein bewusst gewählter früherer Tag bleibt. ui.heute merkt, welcher Tag zuletzt als heute galt.
 */
export function tagNachziehen(ui, jetzt = heute()) {
  if (ui.heute === jetzt) return false;
  if (dialogVerfaellt(ui, jetzt)) ui.modal = null;
  if (!ui.tag || ui.tag === ui.heute) ui.tag = jetzt;
  ui.heute = jetzt;
  return true;
}

/** Zwei Pfeile mit dem, was gerade zu sehen ist, dazwischen. */
export function blaetterleiste(mitte, act, { zurueck = 'diary.zurueck', vor = 'diary.vor', amAnfang = false, amEnde = false } = {}) {
  const pfeil = (n, zeichen, name, aus) => `<button class="ghost" data-act="${act}" data-n="${n}" ${aus ? 'disabled' : ''} aria-label="${t(name)}">${icon(zeichen, { groesse: 20 })}</button>`;
  return `<div class="mv6 row sp">${pfeil(-1, 'links', zurueck, amAnfang)}<b>${mitte}</b>${pfeil(1, 'rechts', vor, amEnde)}</div>`;
}

export function tageswechsel(tag, act) {
  const istHeute = tag === heute();
  return blaetterleiste(istHeute ? t('diary.heute') : esc(langesDatum(tag)), act, { amEnde: istHeute });
}

/** Nie in die Zukunft. */
export const blaettern = ({ ui, setUi }, el) => {
  const neu = addTage(gewaehlt(ui), +el.dataset.n);
  setUi({ tag: neu > heute() ? heute() : neu });
};
