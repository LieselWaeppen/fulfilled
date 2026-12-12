// Vorhandenen Eintrag ändern.

import { t } from '../i18n/de.js';
import { esc, ampelZeichen, sheet, pille } from '../util/html.js';
import { ampel } from '../rules/ampel.js';
import { icon } from '../util/icons.js';
import { frage } from '../util/frage.js';
import { aendere, EintragFehler, MAX_MENGE } from '../rules/eintrag.js';
import { findeLebensmittel, WARUM, FAKTOREN, MAHLZEITEN } from './essen-suche.js';

export function editModal({ state, inhalte, ui }) {
  const m = ui.modal;
  const e = (state.eintraege[m.tag] || []).find((x) => x.id === m.id);
  if (!e) return '';
  const f = m.food, einheit = e.art === 'getraenk' ? 'ml' : 'g';
  const kcal = Number.isFinite(m.gramm) ? Math.round((e.kcal100 * m.gramm) / 100) : 0;
  const portionen = f ? `<label>${t('diary.portion')}</label><div>${f.portionen.map((p, i) => pille('diary:editPortion', { i }, `${esc(p.label)} (${p.menge} ${einheit})`, m.portionIdx === i)).join('')}</div>
      <label>${t('diary.anzahl')}</label><div>${FAKTOREN.map((x) => pille('diary:editMul', { m: x }, String(x).replace('.', ',') + '×', m.mul === x)).join('')}</div>` : '';
  const body = `<div class="s-flach card"><div class="row">${ampelZeichen(ampel(e.kcal100, e.art))}<div class="grow"><b>${esc(e.name)}</b></div></div></div>
    ${portionen}
    <label for="eg">${t('diary.menge', { einheit })}</label><input id="eg" type="number" inputmode="decimal" min="1" max="${MAX_MENGE}" value="${Number.isFinite(m.gramm) ? m.gramm : ''}" data-input="diary:editGramm">
    <label>${t('diary.mahlzeit')}</label><div>${MAHLZEITEN.map((x) => pille('diary:editMahlzeit', { m: x }, t('mahlzeit.' + x), m.mahlzeit === x)).join('')}</div>
    <label>${t('diary.warum')}</label><div>${WARUM.map((w) => pille('diary:editWarum', { w }, t('warum.' + w), m.warum === w)).join('')}</div>
    <button class="mt14 block" id="editSpeichern" data-act="diary:editSpeichern">${t('diary.aendern')} · <span id="editKcal">${kcal}</span> kcal</button>
    <div class="row sp"><button class="link" data-act="diary:editLoeschen">${t('diary.loeschen')}</button><button class="link" data-act="diary:schliessen">${t('diary.abbrechen')}</button></div>`;
  return sheet(`${icon('stift', { groesse: 22 })} ${t('diary.bearbeiten')}`, body, 'diary:schliessen');
}

export const aendernAktionen = {
  bearbeiten: ({ state, inhalte, ui, setUi }, el) => {
    const e = (state.eintraege[ui.tag] || []).find((x) => x.id === el.dataset.id);
    if (!e) return;
    const f = e.foodId ? findeLebensmittel(state, inhalte, e.foodId) : null;
    // passende Portion und Vielfaches vorauswählen, falls die Menge einer Portion entspricht
    let portionIdx = null, mul = null;
    (f?.portionen || []).forEach((p, i) => [0.5, 1, 1.5, 2, 3].forEach((x) => { if (Math.abs(p.menge * x - e.gramm) < 0.01 && portionIdx === null) { portionIdx = i; mul = x; } }));
    setUi({ modal: { von: 'diary', typ: 'edit', id: e.id, tag: ui.tag, food: f, kcal100: e.kcal100, gramm: e.gramm, portionIdx, mul, mahlzeit: e.mahlzeit, warum: e.warum || null } });
  },
  editPortion: ({ ui, setUi }, el) => {
    const m = ui.modal, i = +el.dataset.i, mul = m.mul || 1;
    setUi({ modal: { ...m, portionIdx: i, mul, gramm: m.food.portionen[i].menge * mul } });
  },
  editMul: ({ ui, setUi }, el) => {
    const m = ui.modal, mul = +el.dataset.m, i = m.portionIdx ?? 0;
    setUi({ modal: { ...m, portionIdx: i, mul, gramm: m.food.portionen[i].menge * mul } });
  },
  editMahlzeit: ({ ui, setUi }, el) => setUi({ modal: { ...ui.modal, mahlzeit: el.dataset.m } }),
  editWarum: ({ ui, setUi }, el) => setUi({ modal: { ...ui.modal, warum: ui.modal.warum === el.dataset.w ? null : el.dataset.w } }),
  editSpeichern: ({ store, state, ui, setUi, toast }) => {
    const m = ui.modal;
    const alt = (state.eintraege[m.tag] || []).find((x) => x.id === m.id);
    try {
      const neu = aendere(alt, { gramm: m.gramm, mahlzeit: m.mahlzeit, warum: m.warum, food: m.food });
      store.update((s) => { s.eintraege[m.tag] = s.eintraege[m.tag].map((x) => (x.id === m.id ? neu : x)); }, { silent: true });
      setUi({ modal: null });
      toast(t('diary.geaendert'));
    } catch (e) {
      if (e instanceof EintragFehler) toast(t('diary.menge_ungueltig', { max: MAX_MENGE }));
      else throw e;
    }
  },
  editLoeschen: async ({ store, ui, setUi }) => {
    const m = ui.modal;
    if (!(await frage(t('diary.loeschen_frage'), { ja: t('frage.loeschen'), gefahr: true }))) return;
    store.update((s) => { s.eintraege[m.tag] = (s.eintraege[m.tag] || []).filter((x) => x.id !== m.id); }, { silent: true });
    setUi({ modal: null });
  },
};

export const aendernEingaben = {
  editGramm: ({ ui }, el) => { // ohne Neuzeichnen, damit die Eingabe nicht springt
    const m = ui.modal;
    m.gramm = el.value === '' ? NaN : Number(el.value.replace(',', '.'));
    const k = document.getElementById('editKcal');
    if (k) k.textContent = Number.isFinite(m.gramm) ? Math.round((m.kcal100 * m.gramm) / 100) : 0;
  },
};
