// Seite "Was kochen wir?": drei Ideen, "Was ist da?", eigene Klassiker. Aufgerufen von "Heute".

import { t } from '../i18n/de.js';
import { esc, pille } from '../util/html.js';
import { icon } from '../util/icons.js';
import { heute } from '../util/date.js';
import { monatVon } from '../rules/saison.js';
import { beilagenImMonat, beilageFuer, dreiIdeen, passend, mitKlassiker, MAX_NAME } from '../rules/kochen.js';

const REITER = ['ideen', 'vorrat', 'klassiker'];

const frisches = (text) => `<div class="frisch"><b>${t('kochen.frisch')}</b> ${esc(text)}</div>`;
const nehmen = (name, beilage) => `<button class="ghost" data-act="kochen:nehmen" data-name="${esc(name)}" data-beilage="${esc(beilage)}">${t('kochen.nehmen')}</button>`;
const gericht = (g, beilage, zusatz = '') =>
  `<div class="card"><h3>${esc(g.name)}</h3><div class="mute">${t('kochen.dauer', { n: g.minuten })}${zusatz}</div>${frisches(beilage)}${nehmen(g.name, beilage)}</div>`;

/** Heutige Wahl, sonst null (gestern Gewähltes verfällt). */
export const wahlHeute = (state) => (state.kochen.heute?.datum === heute() ? state.kochen.heute : null);

export const wahlInhalt = (w) => `<span class="tag">${t('kochen.heute')}</span><h3>${esc(w.name)}</h3>${frisches(w.beilage)}`;

export function render({ state, inhalte, ui }) {
  const K = inhalte.kochen, tab = ui.kochTab || 'ideen', t0 = heute();
  const beilagen = beilagenImMonat(K.beilagen, monatVon(t0));
  const versatz = state.settings.seed % beilagen.length;
  const kopf = `<div class="card"><div class="row sp"><h2 style="margin:0">${icon('kochmuetze', { groesse: 22 })} ${t('kochen.titel')}</h2><button class="link" data-act="main:nav" data-v="home">${t('plan.zurueck')}</button></div>
    <div class="reiter">${REITER.map((r) => pille('kochen:reiter', { r }, t('kochen.reiter.' + r), tab === r)).join('')}</div>
    <div class="mute">${t('kochen.text.' + tab)}</div></div>`;

  const w = wahlHeute(state);
  if (w && !ui.kochNeu) {
    return `${kopf}<div class="card">${wahlInhalt(w)}<button class="link" data-act="kochen:anders">${t('kochen.anders')}</button></div>`;
  }

  if (tab === 'ideen') {
    const seite = ui.kochSeite || 0;
    const karten = dreiIdeen(K.gerichte, { seed: state.settings.seed, tag: t0, seite })
      .map((g, i) => gericht(g, beilageFuer(beilagen, versatz + seite * 3 + i))).join('');
    return `${kopf}${karten}<button class="block" data-act="kochen:weitere">${t('kochen.weitere')}</button>`;
  }

  if (tab === 'vorrat') {
    const da = ui.kochDa || [];
    const treffer = passend(K.gerichte, da);
    return `${kopf}<div class="card">${K.vorrat.map((z) => pille('kochen:zutat', { z }, esc(z), da.includes(z))).join('')}</div>` +
      (treffer.length
        ? treffer.map((x) => gericht(x.g, beilageFuer(beilagen, versatz + K.gerichte.indexOf(x.g)),
          ' · ' + (x.fehlt.length ? t('kochen.fehlt', { liste: esc(x.fehlt.join(', ')) }) : t('kochen.alles_da')))).join('')
        : `<p class="mute">${t('kochen.antippen')}</p>`);
  }

  const dreh = ui.kochDreh || {};
  const karten = state.kochen.klassiker.map((k, i) => {
    const beilage = beilageFuer(beilagen, versatz + i, dreh[k.id] || 0);
    const offen = ui.kochAnders === k.id;
    return `<div class="card"><div class="row sp"><h3 class="grow">${esc(k.name)}</h3><button class="link" data-act="kochen:entfernen" data-id="${esc(k.id)}" aria-label="${t('kochen.entfernen', { name: esc(k.name) })}">${icon('kreuz', { groesse: 18 })}</button></div>
      ${frisches(beilage)}${offen ? `<p><b>${t('kochen.mal_anders')}</b> ${esc(K.abwandlungen[(i + (dreh[k.id] || 0)) % K.abwandlungen.length])}</p>` : ''}
      <div class="row wrap">${nehmen(k.name, beilage)}<button class="link" data-act="kochen:beilage" data-id="${esc(k.id)}">${t('kochen.andere_beilage')}</button><button class="link" data-act="kochen:abwandeln" data-id="${esc(k.id)}" aria-expanded="${offen}">${offen ? t('kochen.wie_immer') : t('kochen.abwandeln')}</button></div></div>`;
  }).join('');
  return `${kopf}${karten}<div class="card"><label for="klassikerNeu">${t(state.kochen.klassiker.length ? 'kochen.neu_weitere' : 'kochen.neu_erstes')}</label>
    <input id="klassikerNeu" maxlength="${MAX_NAME}" autocomplete="off" data-input="kochen:entwurf" value="${esc(ui.kochEntwurf || '')}">
    <button class="ghost" style="margin-top:8px" data-act="kochen:dazu">${t('kochen.dazu')}</button></div>`;
}

export function renderModal() { return ''; }

export const actions = {
  reiter: ({ setUi }, el) => setUi({ kochTab: el.dataset.r, kochNeu: true }),
  weitere: ({ ui, setUi }) => { setUi({ kochSeite: (ui.kochSeite || 0) + 1 }); window.scrollTo(0, 0); },
  zutat: ({ ui, setUi }, el) => {
    const da = ui.kochDa || [], z = el.dataset.z;
    setUi({ kochDa: da.includes(z) ? da.filter((x) => x !== z) : [...da, z] });
  },
  nehmen: ({ store, ui, setUi }, el) => {
    ui.kochNeu = false;
    store.update((s) => { s.kochen.heute = { datum: heute(), name: el.dataset.name, beilage: el.dataset.beilage }; }, { silent: true });
    setUi({ ansicht: 'kochen' });
    window.scrollTo(0, 0);
  },
  anders: ({ setUi }) => setUi({ kochNeu: true }),
  beilage: ({ ui, setUi }, el) => setUi({ kochDreh: { ...ui.kochDreh, [el.dataset.id]: (ui.kochDreh?.[el.dataset.id] || 0) + 1 } }),
  abwandeln: ({ ui, setUi }, el) => setUi({ kochAnders: ui.kochAnders === el.dataset.id ? null : el.dataset.id }),
  dazu: ({ store, ui, zeichne }) => {
    const name = ui.kochEntwurf;
    ui.kochEntwurf = '';
    store.update((s) => { s.kochen.klassiker = mitKlassiker(s.kochen.klassiker, name, 'k-' + Date.now().toString(36)); }, { silent: true });
    zeichne();
  },
  entfernen: ({ store }, el) => store.update((s) => { s.kochen.klassiker = s.kochen.klassiker.filter((k) => k.id !== el.dataset.id); }),
};

export const inputs = {
  entwurf: ({ ui }, el) => { ui.kochEntwurf = el.value; },
};
