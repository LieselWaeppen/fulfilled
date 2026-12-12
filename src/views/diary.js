// Ansicht "Tagebuch": Mahlzeiten, Einträge, Hinzufügen (Suche, Portion, "Warum esse ich?"), eigene Lebensmittel.

import { t } from '../i18n/de.js';
import { esc, ampelZeichen, ampelBalken, legende } from '../util/html.js';
import { ampel, verteilung } from '../rules/ampel.js';
import { addTage, heute, langesDatum } from '../util/date.js';
import { icon } from '../util/icons.js';
import { MAHLZEITEN } from '../teile/essen-suche.js';
import { eintragenAktionen, eintragenEingaben } from '../teile/essen-eintragen.js';
import { aendernAktionen, aendernEingaben } from '../teile/essen-aendern.js';

export function render({ state, ui }) {
  const liste = state.eintraege[ui.tag] || [];
  const kcal = liste.reduce((s, e) => s + e.kcal, 0);
  const istHeute = ui.tag === heute();
  const meals = MAHLZEITEN.map((m) => {
    const es = liste.filter((e) => e.mahlzeit === m);
    const summe = es.reduce((s, e) => s + e.kcal, 0);
    return `<div class="card"><div class="row sp"><h2 class="m0">${t('mahlzeit.' + m)}</h2><span class="mute">${summe} kcal</span></div>
      ${es.map((e) => `<div class="entry">${ampelZeichen(ampel(e.kcal100, e.art))}<button class="s-links s-tinte link grow" data-act="diary:bearbeiten" data-id="${esc(e.id)}" aria-label="${t('diary.bearbeiten')}: ${esc(e.name)}"><b>${esc(e.name)}</b><div class="s-normal mute">${esc(e.portion)}${e.warum ? ' · ' + t('warum.' + e.warum) : ''}</div></button><span>${e.kcal}</span><button class="link" data-act="diary:loeschen" data-id="${esc(e.id)}" aria-label="${t('diary.loeschen')}">${icon('kreuz', { groesse: 18 })}</button></div>`).join('')}
      <button class="mt8 ghost block" data-act="diary:neu" data-m="${m}">${t('diary.hinzufuegen')}</button></div>`;
  }).join('');
  return `<div class="mv6 row sp"><button class="ghost" data-act="diary:tag" data-n="-1" aria-label="${t('diary.zurueck')}">${icon('links', { groesse: 20 })}</button><b>${istHeute ? t('diary.heute') : esc(langesDatum(ui.tag))}</b><button class="ghost" data-act="diary:tag" data-n="1" ${istHeute ? 'disabled' : ''} aria-label="${t('diary.vor')}">${icon('rechts', { groesse: 20 })}</button></div>
  <div class="card"><div class="row sp"><b>${kcal} / ${state.settings.budget} kcal</b><span class="mute">${Math.max(0, state.settings.budget - kcal)} ${t('home.uebrig')}</span></div>
  <div class="mt8">${ampelBalken(verteilung(liste))}</div>${legende()}</div>${meals}`;
}

// Der Dialog (Eintragen oder Ändern) steht in teile/
export { eintragenDialog as renderModal } from '../teile/essen-eintragen.js';

export const actions = {
  ...aendernAktionen,
  ...eintragenAktionen,
  tag: ({ ui, setUi }, el) => {
    const neu = addTage(ui.tag, +el.dataset.n);
    setUi({ tag: neu > heute() ? heute() : neu });
  },
  schliessen: ({ setUi }) => setUi({ modal: null }),
  loeschen: ({ store, ui }, el) => store.update((s) => { s.eintraege[ui.tag] = (s.eintraege[ui.tag] || []).filter((e) => e.id !== el.dataset.id); }),
};

export const inputs = {
  ...aendernEingaben,
  ...eintragenEingaben,
};
