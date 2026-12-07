// Dialoge für Bühne (wöchentlich), Rückblick (alle 4 Wochen) und Sätze (alle 24 Wochen).
// Entwürfe liegen in ui.modal; ein Tippen neben den Dialog schließt ihn nicht, damit nichts verloren geht.

import { t } from '../i18n/de.js';
import { esc, pille } from '../util/html.js';
import { icon } from '../util/icons.js';
import { heute, kurzesDatum } from '../util/date.js';
import { drehbuch, mikroAntwort } from '../rules/lernpfad.js';

const dialog = (titel, inhalt) =>
  `<div class="sheet"><div class="box" role="dialog" aria-modal="true"><div class="row sp"><h2 style="margin:0">${titel}</h2><button class="link" data-act="rituale:schliessen" aria-label="${t('standort.schliessen')}">${icon('kreuz', { groesse: 20 })}</button></div>${inhalt}</div></div>`;

const feld = (id, label, wert) =>
  `<label for="r-${id}">${esc(label)}</label><input id="r-${id}" maxlength="160" autocomplete="off" data-input="rituale:feld" data-k="${id}" value="${esc(wert || '')}">`;

const zeile = ([wer, satz]) => `<p style="margin:10px 0"><span class="tag">${esc(wer)}</span><br>${esc(satz)}</p>`;

function buehneDialog({ state, inhalte, ui }) {
  const B = inhalte.buehne, m = ui.modal;
  const { fest, zeilen } = drehbuch(B, state.settings.seed, m.nr);
  const damals = fest ? state.lernpfad.buehne.filter((x) => x.nr < m.nr && x.fest && !x.zu).at(-1) : null;
  const alt = damals ? `<div class="quote"><b>${t('buehne.damals', { datum: kurzesDatum(damals.datum) })}</b><br>${t('buehne.mikro_an')} ${esc(damals.mikro)}<br>${t('buehne.entschieden')} ${esc(damals.ende)}<br>${t('buehne.fehlte')} ${esc(damals.fehlte || '–')}</div>` : '';
  const mikro = m.mikro
    ? zeile([m.mikro, mikroAntwort(B, m.mikro, m.nr)]) + `<h3>${t('buehne.was_wird')}</h3><div>${B.enden.map((e) => pille('rituale:ende', { e }, esc(e), m.ende === e)).join('')}</div>`
    : `<h3>${t('buehne.mikro')}</h3><div>${Object.keys(B.mikro).map((s) => pille('rituale:mikro', { s }, esc(s), false)).join('')}</div>`;
  const ende = m.ende ? `${fest ? alt : ''}${feld('fehlte', t('buehne.wer_fehlte'), m.felder.fehlte)}<button class="block" style="margin-top:10px" data-act="rituale:buehneMerken">${t('buehne.merken')}</button>` : '';
  return dialog(t('buehne.titel'), `<p class="mute">${t('buehne.regie')}</p>${zeilen.map(zeile).join('')}${mikro}${ende}
    <button class="block ghost" style="margin-top:12px" data-act="rituale:vorhang">${t('buehne.vorhang')}</button><p class="mute">${t('buehne.keine_therapie')}</p>`);
}

function rueckblickDialog({ inhalte, ui }) {
  const R = inhalte.rueckblick, m = ui.modal, n = m.nr - 1;
  const haken = R.haken.find((h) => h.id === m.haken);
  return dialog(t('rueckblick.titel'), `<p class="mute">${t('rueckblick.text')}</p>
    ${R.felder.map((f) => feld(f.id, `${f.name}: ${f.fragen[n % f.fragen.length]}`, m.felder[f.id])).join('')}
    <h3 style="margin-top:14px">${t('rueckblick.haken')}</h3><div>${R.haken.map((h) => pille('rituale:haken', { h: h.id }, esc(h.wahl), m.haken === h.id)).join('')}</div>
    ${haken ? feld('folge', haken.folge[n % haken.folge.length], m.felder.folge) : ''}
    <button class="block" style="margin-top:12px" data-act="rituale:rueckblickMerken">${t('me.speichern')}</button>`);
}

function saetzeDialog({ state, inhalte, ui }) {
  const R = inhalte.rueckblick, m = ui.modal;
  const damals = state.lernpfad.saetze.filter((x) => x.nr < m.nr).at(-1);
  if (m.gespeichert) {
    const jetzt = state.lernpfad.saetze.find((x) => x.nr === m.nr);
    return dialog(t('saetze.titel'), (damals ? '' : `<p>${t('saetze.erste')}</p>`) + R.satzanfaenge.map((s, i) =>
      `<p style="margin:12px 0 4px"><b>${esc(s)}</b></p>${damals ? `<div class="mute">${t('saetze.damals', { datum: kurzesDatum(damals.datum) })}</div><div>${esc(damals.antworten[i] || '–')}</div><div class="mute">${t('saetze.heute')}</div>` : ''}<div>${esc(jetzt?.antworten[i] || '–')}</div>`).join('') +
      `<button class="block" style="margin-top:12px" data-act="rituale:schliessen">${t('learn.fertig')}</button>`);
  }
  return dialog(t('saetze.titel'), `<p class="mute">${t('saetze.text')}</p>${R.satzanfaenge.map((s, i) => feld('s' + i, s, m.felder['s' + i])).join('')}
    <button class="block" style="margin-top:12px" data-act="rituale:saetzeMerken">${t('me.speichern')}</button>`);
}

export function renderModal(ctx) {
  const typ = ctx.ui.modal.typ;
  if (typ === 'buehne') return buehneDialog(ctx);
  if (typ === 'rueckblick') return rueckblickDialog(ctx);
  return saetzeDialog(ctx);
}

export const oeffne = (typ, nr) => ({ von: 'rituale', typ, nr, felder: {}, mikro: null, ende: null, haken: null, gespeichert: false });

const aendere = (ui, setUi, patch) => setUi({ modal: { ...ui.modal, ...patch } });

export const actions = {
  schliessen: ({ setUi }) => setUi({ modal: null }),
  mikro: ({ ui, setUi }, el) => aendere(ui, setUi, { mikro: el.dataset.s }),
  ende: ({ ui, setUi }, el) => aendere(ui, setUi, { ende: el.dataset.e }),
  haken: ({ ui, setUi }, el) => aendere(ui, setUi, { haken: el.dataset.h }),
  // Vorhang zu: nichts Inhaltliches speichern, die Karte dieser Woche verschwindet
  vorhang: ({ store, ui, setUi }) => {
    const nr = ui.modal.nr;
    store.update((s) => { s.lernpfad.buehne.push({ nr, datum: heute(), zu: true }); }, { silent: true });
    setUi({ modal: null });
  },
  buehneMerken: ({ store, state, inhalte, ui, setUi, toast }) => {
    const m = ui.modal;
    const { fest } = drehbuch(inhalte.buehne, state.settings.seed, m.nr);
    store.update((s) => { s.lernpfad.buehne.push({ nr: m.nr, datum: heute(), fest, mikro: m.mikro, ende: m.ende, fehlte: m.felder.fehlte || '' }); }, { silent: true });
    setUi({ modal: null });
    toast(t('me.gespeichert'));
  },
  rueckblickMerken: ({ store, ui, setUi, toast }) => {
    const m = ui.modal;
    store.update((s) => { s.lernpfad.rueckblicke.push({ nr: m.nr, datum: heute(), haken: m.haken, antworten: { ...m.felder } }); }, { silent: true });
    setUi({ modal: null });
    toast(t('me.gespeichert'));
  },
  saetzeMerken: ({ store, inhalte, ui, setUi }) => {
    const m = ui.modal;
    const antworten = inhalte.rueckblick.satzanfaenge.map((_, i) => m.felder['s' + i] || '');
    store.update((s) => { s.lernpfad.saetze.push({ nr: m.nr, datum: heute(), antworten }); }, { silent: true });
    aendere(ui, setUi, { gespeichert: true });
  },
};

export const inputs = {
  feld: ({ ui }, el) => { ui.modal.felder[el.dataset.k] = el.value; },
};
