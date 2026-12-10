// Ansicht "Lernen": Mikro-Lektionen mit Kontrollfrage (LE-1, LE-3).

import { t } from '../i18n/de.js';
import { esc, sheet } from '../util/html.js';
import { heute } from '../util/date.js';
import { icon } from '../util/icons.js';

export function render({ state, inhalte }) {
  const fertig = inhalte.lektionen.filter((l) => state.fortschritt.lektionen[l.id]).length;
  return `<div class="card"><h2>${icon('gluehbirne', { groesse: 22 })} ${t('learn.titel')}</h2><div class="mute">${t('learn.einleitung')} ${t('learn.stand', { n: fertig, m: inhalte.lektionen.length })}</div>
    <div class="prog" style="margin-top:10px"><i style="width:${(fertig / inhalte.lektionen.length) * 100}%"></i></div>
    <button class="ghost" style="margin-top:10px" data-act="main:nav" data-v="weg">${t('weg.titel')}</button></div>` +
    inhalte.lektionen.map((l) => `<div class="card"><div class="row">${icon(l.symbol, { groesse: 30 })}
      <div class="grow"><h3>${esc(l.titel)}</h3><div class="mute">${state.fortschritt.lektionen[l.id] ? icon('haken', { groesse: 14, klasse: 'nackt' }) + ' ' + t('learn.gelesen') : t('learn.dauer')}</div></div>
      <button class="ghost" data-act="learn:oeffne" data-id="${esc(l.id)}">${state.fortschritt.lektionen[l.id] ? t('learn.wiederholen') : t('learn.start')}</button></div></div>`).join('');
}

export function renderModal({ inhalte, ui }) {
  const m = ui.modal, l = inhalte.lektionen.find((x) => x.id === m.id), n = l.karten.length;
  let body;
  if (m.i < n) {
    body = `<div class="slide">${esc(l.karten[m.i])}</div><div class="prog" style="margin:12px 0"><i style="width:${((m.i + 1) / (n + 1)) * 100}%"></i></div>
      <div class="row">${m.i > 0 ? `<button class="ghost" data-act="learn:zurueck">${t('learn.zurueck')}</button>` : ''}<button class="grow" data-act="learn:weiter">${t('learn.weiter')}</button></div>`;
  } else {
    body = `<h3>${esc(l.frage)}</h3>` + l.optionen.map((o, i) =>
      `<button class="opt ${m.antwort == null ? '' : i === l.richtig ? 'ok' : i === m.antwort ? 'bad' : ''}" data-act="learn:antwort" data-i="${i}" ${m.antwort != null ? 'disabled' : ''}>${esc(o)}</button>`).join('') +
      (m.antwort != null ? `<div class="quote">${esc(l.erklaerung)}</div>${l.beleg ? `<p class="mute">${t('learn.beleg')} <a href="${esc(l.beleg_url)}" target="_blank" rel="noopener noreferrer">${esc(l.beleg)}</a></p>` : ''}<button class="block" data-act="learn:fertig">${t('learn.fertig')}</button>` : '');
  }
  return sheet(`${icon(l.symbol, { groesse: 22 })} ${esc(l.titel)}`, `<div style="margin-top:12px">${body}</div>`, 'learn:schliessen');
}

export const actions = {
  oeffne: ({ setUi }, el) => setUi({ modal: { von: 'learn', typ: 'lektion', id: el.dataset.id, i: 0, antwort: null } }),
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
