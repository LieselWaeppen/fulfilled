// Dialoge für Bühne (wöchentlich), Rückblick (alle 4 Wochen) und Sätze (alle 24 Wochen).
// Entwürfe liegen in ui.modal; ein Tippen neben den Dialog schließt ihn nicht, damit nichts verloren geht.
// Die Bühne ist Unterhaltung: Gespeichert wird nur, dass die Runde vorbei ist.

import { t } from '../i18n/de.js';
import { esc, pille } from '../util/html.js';
import { icon } from '../util/icons.js';
import { heute, kurzesDatum } from '../util/date.js';
import { drehbuch, schritte, mikroAntwort, nachklangFuer } from '../rules/lernpfad.js';

const dialog = (titel, inhalt, klasse = '') =>
  `<div class="sheet"><div class="box ${klasse}" role="dialog" aria-modal="true"><div class="row sp"><h2 style="margin:0">${titel}</h2><button class="link" data-act="rituale:schliessen" aria-label="${t('standort.schliessen')}">${icon('kreuz', { groesse: 20 })}</button></div>${inhalt}</div></div>`;

const feld = (id, label, wert) =>
  `<label for="r-${id}">${esc(label)}</label><input id="r-${id}" maxlength="160" autocomplete="off" data-input="rituale:feld" data-k="${id}" value="${esc(wert || '')}">`;

// Reine Zeichen-Beiträge (ohne Buchstaben) werden größer gesetzt
const zeile = ({ wer, satz, reaktionen = [] }, neu) =>
  `<div class="auftritt${neu ? ' neu' : ''}"><p class="${/\p{L}/u.test(satz) ? '' : 'nur-zeichen'}"><span class="tag">${esc(wer)}</span><br>${esc(satz)}</p>${reaktionen.map(([von, zeichen]) => `<span class="reaktion"><b>${esc(zeichen)}</b>${esc(von)}</span>`).join('')}</div>`;

// Ablauf: Streit (Weiter) → Mikro → Entscheidung → Nachklang (Weiter) → Fertig
function buehneDialog({ state, inhalte, ui }) {
  const B = inhalte.buehne, m = ui.modal;
  const streit = schritte(drehbuch(B, state.settings.seed, m.nr));
  const nachklang = m.ende ? schritte(nachklangFuer(B, m.ende, m.nr)) : [];
  const verlauf = streit.slice(0, m.schritt);
  if (m.mikro) verlauf.push({ wer: m.mikro, satz: mikroAntwort(B, m.mikro, m.nr) });
  if (m.ende) verlauf.push({ wer: 'Regie', satz: `${m.ende}.` }, ...nachklang.slice(0, m.nach));
  const weiter = `<button class="block" data-act="rituale:weiter">${t('buehne.weiter')}</button>`;
  const vorhang = `<button class="block ghost" style="margin-top:10px" data-act="rituale:vorhang">${t('buehne.vorhang')}</button>`;
  let unten;
  if (m.schritt < streit.length) unten = weiter + vorhang;
  else if (!m.mikro) unten = `<h3>${t('buehne.mikro')}</h3><div>${Object.keys(B.mikro).map((s) => pille('rituale:mikro', { s }, esc(s), false)).join('')}</div>${vorhang}`;
  else if (!m.ende) unten = `<h3>${t('buehne.was_wird')}</h3><div>${B.enden.map((e) => pille('rituale:ende', { e }, esc(e), false)).join('')}</div>${vorhang}`;
  else if (m.nach < nachklang.length) unten = weiter + vorhang;
  else unten = `<button class="block" data-act="rituale:vorhang">${t('buehne.fertig')}</button>`;
  return dialog(t('buehne.titel'), `<p class="mute">${t('buehne.regie')}</p>
    <div class="verlauf">${verlauf.map((z, i) => zeile(z, i === verlauf.length - 1)).join('')}</div>
    <div class="regiepult">${unten}<p class="mute">${t('buehne.keine_therapie')}</p></div>`, 'buehne');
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

export const oeffne = (typ, nr) => ({ von: 'rituale', typ, nr, felder: {}, schritt: 1, nach: 0, mikro: null, ende: null, haken: null, gespeichert: false });

const aendere = (ui, setUi, patch) => setUi({ modal: { ...ui.modal, ...patch } });

// Nach jedem Schritt das Neueste zeigen
const ansEnde = () => {
  const v = globalThis.document?.querySelector('.buehne .verlauf');
  if (!v) return;
  v.scrollTop = v.scrollHeight;
  globalThis.document.querySelector('[data-act="rituale:weiter"]')?.focus();
};
const buehne = (ui, setUi, patch) => { aendere(ui, setUi, patch); ansEnde(); };

export const actions = {
  schliessen: ({ setUi }) => setUi({ modal: null }),
  weiter: ({ ui, setUi }) => {
    const m = ui.modal;
    buehne(ui, setUi, m.ende ? { nach: m.nach + 1 } : { schritt: m.schritt + 1 });
  },
  mikro: ({ ui, setUi }, el) => buehne(ui, setUi, { mikro: el.dataset.s }),
  ende: ({ ui, setUi }, el) => buehne(ui, setUi, { ende: el.dataset.e, nach: 1 }),
  haken: ({ ui, setUi }, el) => aendere(ui, setUi, { haken: el.dataset.h }),
  // „Vorhang zu“ und „Fertig“: nichts Inhaltliches speichern, die Karte dieser Woche verschwindet
  vorhang: ({ store, ui, setUi }) => {
    const nr = ui.modal.nr;
    store.update((s) => { s.lernpfad.buehne.push({ nr, datum: heute() }); }, { silent: true });
    setUi({ modal: null });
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
