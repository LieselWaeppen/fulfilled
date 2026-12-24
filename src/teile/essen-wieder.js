// Frühere Mahlzeiten in der Suche: eine ansehen, Zutaten abwählen, auf einmal eintragen (D-269).

import { t } from '../i18n/de.js';
import { esc } from '../util/html.js';
import { icon } from '../util/icons.js';
import { heute, kurzesDatum } from '../util/date.js';
import { normal } from '../util/text.js';
import { fruehereMahlzeiten, vorauswahl } from '../rules/wieder.js';

const summe = (liste) => liste.reduce((s, e) => s + e.kcal, 0);
const namen = (liste) => liste.map((e) => e.name).join(', ');
// In der Übersicht reicht „Linsen“ statt „Linsen, gekocht“
const kurz = (liste) => [...new Set(liste.map((e) => String(e.name).split(',')[0]))].join(', ');
const vonTag = (state, m) => (state.eintraege[m.wieder.tag] || []).filter((e) => e.mahlzeit === m.wieder.mahlzeit);

/** Kennung und Uhrzeit eines neuen Eintrags. Uhrzeit nur beim Eintragen für heute; nachgetragen wäre sie falsch. */
export const neueKennung = (tag) => ({
  id: Date.now().toString(36) + Math.random().toString(36).slice(2, 5),
  ...(tag === heute() ? { zeit: new Date().toTimeString().slice(0, 5) } : {}),
});

/** Bei der Suche über den Treffern: frühere Mahlzeiten mit diesem Lebensmittel. `q` normalisiert, `ids` die Treffer der Suche. */
export function wiederListe(state, m, tag, q, ids) {
  if (q.length < 2) return '';
  const alle = fruehereMahlzeiten(state.eintraege, m.mahlzeit, tag, (e) => ids.has(e.foodId) || normal(e.name).includes(q));
  if (!alle.length) return '';
  return `<h3 class="mt12">${t('wieder.titel')}</h3>${alle.map((x) => `<button class="food" data-act="diary:wieder" data-tag="${esc(x.tag)}" data-m="${x.mahlzeit}"><span class="grow"><b>${esc(kurz(x.liste))}</b><div class="mute">${t('mahlzeit.' + x.mahlzeit)} · ${esc(kurzesDatum(x.tag))}</div></span><span>${esc(summe(x.liste))} kcal</span></button>`).join('')}<h3 class="mt12">${t('wieder.einzeln')}</h3>`;
}

/** Was in dieser Runde schon eingetragen wurde, mit „Fertig“. */
export function schonEingetragen(state, m, tag) {
  const liste = (state.eintraege[tag] || []).filter((e) => m.runde?.includes(e.id));
  return liste.length ? `<div class="row sp mb10" role="status"><span class="mute grow">${t('wieder.schon', { namen: esc(namen(liste)) })}</span><button class="link" data-act="diary:schliessen">${t('wieder.fertig')}</button></div>` : '';
}

export function wiederAnsicht(state, m) {
  const liste = vonTag(state, m), an = liste.filter((e) => m.wieder.an.includes(e.id));
  return `<p class="mute">${t('wieder.text', { mahlzeit: t('mahlzeit.' + m.wieder.mahlzeit), datum: esc(kurzesDatum(m.wieder.tag)) })}</p>
    ${liste.map((e) => { const drin = an.includes(e); return `<button class="opt ${drin ? 'ok' : ''}" data-act="diary:wiederWahl" data-id="${esc(e.id)}" aria-pressed="${drin}">${icon(drin ? 'haken' : 'plus', { groesse: 18 })}<span class="grow"><b>${esc(e.name)}</b><span class="s-block mute">${esc(e.portion)}</span></span><span>${esc(e.kcal)} kcal</span></button>`; }).join('')}
    <button class="mt14 block" data-act="diary:wiederEintragen" ${an.length ? '' : 'disabled'}>${t('diary.eintragen')} · ${esc(summe(an))} kcal</button>
    <button class="link block" data-act="diary:zurueckZurListe">${t('diary.zurueck')}</button>`;
}

export const wiederAktionen = {
  wieder: ({ state, ui, setUi }, el) => {
    const m = ui.modal, wieder = { tag: el.dataset.tag, mahlzeit: el.dataset.m };
    wieder.an = vorauswahl(state.eintraege, m.mahlzeit, ui.tag, vonTag(state, { wieder }));
    setUi({ modal: { ...m, wieder } });
  },
  wiederWahl: ({ ui, setUi }, el) => {
    const m = ui.modal, id = el.dataset.id, an = m.wieder.an;
    setUi({ modal: { ...m, wieder: { ...m.wieder, an: an.includes(id) ? an.filter((x) => x !== id) : [...an, id] } } });
  },
  wiederEintragen: ({ store, ui, setUi, toast }) => {
    const m = ui.modal;
    const neu = vonTag(store.get(), m).filter((e) => m.wieder.an.includes(e.id))
      .map(({ zeit, ...e }) => ({ ...e, ...neueKennung(ui.tag), mahlzeit: m.mahlzeit, warum: null }));
    if (!neu.length) return;
    store.update((s) => { (s.eintraege[ui.tag] = s.eintraege[ui.tag] || []).push(...neu); }, { silent: true });
    setUi({ modal: null });
    toast(t('diary.eingetragen'));
  },
};
