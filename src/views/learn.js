// Lektionsdialog: Mikro-Lektionen mit Kontrollfrage (LE-1, LE-3). Geöffnet von „Heute“; die Rubrik „Lernen“ gibt es seit D-236 nicht mehr.

import { t } from '../i18n/de.js';
import { esc, sheet } from '../util/html.js';
import { heute } from '../util/date.js';
import { icon } from '../util/icons.js';

export function renderModal({ inhalte, ui }) {
  const m = ui.modal, l = inhalte.lektionen.find((x) => x.id === m.id), n = l.karten.length;
  let body;
  if (m.i < n) {
    body = `<div class="slide">${esc(l.karten[m.i])}</div><div class="mv12 prog"><i style="width:${((m.i + 1) / (n + 1)) * 100}%"></i></div>
      <div class="row">${m.i > 0 ? `<button class="ghost" data-act="learn:zurueck">${t('learn.zurueck')}</button>` : ''}<button class="grow" data-act="learn:weiter">${t('learn.weiter')}</button></div>`;
  } else {
    body = `<h3>${esc(l.frage)}</h3>` + l.optionen.map((o, i) =>
      `<button class="opt ${m.antwort == null ? '' : i === l.richtig ? 'ok' : i === m.antwort ? 'bad' : ''}" data-act="learn:antwort" data-i="${i}" ${m.antwort != null ? 'disabled' : ''}>${esc(o)}</button>`).join('') +
      (m.antwort != null ? `<div class="quote">${esc(l.erklaerung)}</div>${l.beleg ? `<p class="mute">${t('learn.beleg')} <a href="${esc(l.beleg_url)}" target="_blank" rel="noopener noreferrer">${esc(l.beleg)}</a></p>` : ''}<button class="block" data-act="learn:fertig">${t('learn.fertig')}</button>` : '');
  }
  return sheet(`${icon(l.symbol, { groesse: 22 })} ${esc(l.titel)}`, `<div class="mt12">${body}</div>`, 'learn:schliessen');
}

export const actions = {
  weiter: ({ ui, setUi }) => setUi({ modal: { ...ui.modal, i: ui.modal.i + 1 } }),
  zurueck: ({ ui, setUi }) => setUi({ modal: { ...ui.modal, i: ui.modal.i - 1 } }),
  antwort: ({ ui, setUi }, el) => setUi({ modal: { ...ui.modal, antwort: +el.dataset.i } }),
  fertig: ({ store, ui, setUi, state }) => {
    const id = ui.modal.id;
    if (!state.fortschritt.lektionen[id]) store.update((s) => { s.fortschritt.lektionen[id] = heute(); }, { silent: true });
    setUi({ modal: null });
  },
  schliessen: ({ setUi }) => setUi({ modal: null }),
};
