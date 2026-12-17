// Einschübe (Rückschlag, Reise, Feier): angeheftete Karte, Dialog und Klicks.

import { t } from '../i18n/de.js';
import { esc, sheet } from '../util/html.js';
import { heute } from '../util/date.js';
import { karte, knopf } from '../util/ui.js';

// Einschübe (docs/13): Einstieg unter „Jetzt“ (now.js); angeheftet stehen sie oben auf „Heute“.
export const einschubVon = (inhalte, id) => inhalte.einschuebe?.find((e) => e.id === id) ?? inhalte.weihnachten?.einschuebe?.find((e) => e.id === id);

export function einschubKarte(state, inhalte) {
  const e = einschubVon(inhalte, state.einschub?.id);
  if (!e) return '';
  return karte({ art: 'einschub', marke: t('einschub.titel', { name: esc(e.name) }), inhalt: `<p class="mv6">${t('einschub.wartet')}</p>
    <div class="row wrap">${knopf('home:einschubOeffnen', t('einschub.oeffnen'), { art: 'ghost', daten: { id: e.id } })}${knopf('home:einschubBeenden', t('einschub.beenden'), { art: 'link' })}</div>` });
}

export function einschubDialog(state, e) {
  const teile = e.teile.map((x) => `<div class="einschub-teil"><span class="tag">${esc(x.wann)}</span><div>${esc(x.text)}</div></div>`).join('');
  const knopf = state.einschub?.id === e.id
    ? `<button class="block ghost" data-act="home:einschubBeenden">${t('einschub.beenden')}</button>`
    : `<button class="block" data-act="home:einschubAnheften" data-id="${esc(e.id)}">${t('einschub.anheften')}</button>`;
  return sheet(esc(e.name), `<p class="mute">${esc(e.unter)} ${t('einschub.nimm')}</p>${teile}${knopf}`, 'home:einschubSchliessen');
}

export const einschubAktionen = {
  einschubOeffnen: ({ setUi }, el) => setUi({ modal: { von: 'home', typ: 'einschub', id: el.dataset.id } }),
  einschubSchliessen: ({ setUi }) => setUi({ modal: null }),
  einschubAnheften: ({ store, setUi }, el) => {
    setUi({ modal: null });
    store.update((s) => { s.einschub = { id: el.dataset.id, seit: heute() }; });
    window.scrollTo(0, 0);
  },
  einschubBeenden: ({ store, setUi }) => {
    setUi({ modal: null });
    store.update((s) => { s.einschub = null; });
  },
};
