// Seite "Was kochen wir?": Nährstoff-Beet mit Gerichten, "Was ist da?", eigene Klassiker. Aufgerufen von "Heute".

import { t } from '../i18n/de.js';
import { esc, pille } from '../util/html.js';
import { icon } from '../util/icons.js';
import { heute } from '../util/date.js';
import { monatVon } from '../rules/saison.js';
import { beilagenImMonat, beilageFuer, passend, mitKlassiker, MAX_NAME } from '../rules/kochen.js';
import { naehrBeet, gerichteFuer, AB_TAGEN } from '../rules/naehrbeet.js';

const REITER = ['ideen', 'vorrat', 'klassiker'];
const AUSWAHL = 9; // so viele passende Gerichte lassen sich in Dreiergruppen durchblättern

/** Drei aus der Liste; „seite“ blättert weiter und fängt am Ende wieder vorn an. */
const drei = (liste, seite = 0) => {
  const seiten = Math.ceil(liste.length / 3) || 1;
  return liste.slice((seite % seiten) * 3, (seite % seiten) * 3 + 3);
};
const weitere = (liste) => (liste.length > 3 ? `<button class="block" data-act="kochen:weitere">${t('kochen.weitere')}</button>` : '');

const frisches = (text) => `<div class="frisch"><b>${t('kochen.frisch')}</b> ${esc(text)}</div>`;
// Nur der Gerichtname geht an die Suchmaschine, und erst beim Antippen
export const rezeptAdresse = (name, zusatz = '') => 'https://duckduckgo.com/?q=' + encodeURIComponent(['Rezept', name, zusatz].filter(Boolean).join(' '));
const rezept = (name, zusatz) =>
  `<a class="rezept" href="${esc(rezeptAdresse(name, zusatz))}" target="_blank" rel="noopener noreferrer">${t('kochen.rezept')}</a>`;
const nehmen = (name, beilage) => `<button class="ghost" data-act="kochen:nehmen" data-name="${esc(name)}" data-beilage="${esc(beilage)}">${t('kochen.nehmen')}</button>`;
const gericht = (g, beilage, zusatz = '') =>
  `<div class="card"><h3>${esc(g.name)}</h3><div class="mute">${t('kochen.dauer', { n: g.minuten })}${zusatz}</div>${frisches(beilage)}<div class="row wrap">${nehmen(g.name, beilage)}${rezept(g.name, 'vegan')}</div></div>`;

/** Heutige Wahl, sonst null (gestern Gewähltes verfällt). */
export const wahlHeute = (state) => (state.kochen.heute?.datum === heute() ? state.kochen.heute : null);

export const wahlInhalt = (w) => `<span class="tag">${t('kochen.heute')}</span><h3>${esc(w.name)}</h3>${frisches(w.beilage)}<div>${rezept(w.name)}</div>`;

/** Das Beet der letzten sieben Tage; angetippte Pflanze zeigt darunter drei Gerichte. */
function beetAnsicht(state, inhalte, ui, beilageZu) {
  const K = inhalte.kochen;
  const { tage, pflanzen, geschaetzt } = naehrBeet(state.eintraege, heute(), [...(inhalte.lebensmittel || []), ...(state.eigeneLebensmittel || [])]);
  const offen = pflanzen.find((x) => x.id === ui.naehrOffen);
  const knoepfe = pflanzen.map((x) => `<button class="pflanze ${x.groesse || 'mittel'}" data-act="kochen:pflanze" data-id="${x.id}" aria-expanded="${offen === x}" aria-label="${x.name}${x.groesse ? ': ' + t('naehrbeet.' + x.groesse) : ''}">${icon('spross', { klasse: 'nackt' })}<span>${x.name}</span></button>`).join('');
  const hinweis = tage < AB_TAGEN ? t('naehrbeet.waechst_noch', { n: AB_TAGEN, m: tage }) : t('naehrbeet.grob');
  const schaetzung = geschaetzt.length
    ? `<p class="mute" style="margin-bottom:0">${t('naehrbeet.geschaetzt', { liste: geschaetzt.map((x) => t('naehrbeet.geschaetzt_wie', { name: esc(x.name), wie: esc(x.wie) })).join('; ') })}</p>` : '';
  const karte = `<div class="card naehrkarte"><h2>${t('naehrbeet.titel')}</h2><div class="naehrbeet">${knoepfe}</div>
    <p class="mute" style="margin-bottom:0">${offen ? '' : t('naehrbeet.tipp') + ' '}${hinweis}</p>${schaetzung}</div>`;
  if (!offen) return karte;
  // Rückmeldung zu den letzten sieben Tagen, wie früher im Tagebuch
  const stand = offen.groesse
    ? `<b>${offen.name}: ${t('naehrbeet.' + offen.groesse)}.</b> ${t('naehrbeet.satz.' + offen.groesse)}`
    : `<b>${offen.name}:</b> ${t('naehrbeet.satz.offen')}`;
  const ueberschrift = `<div class="quote" role="status">${stand}</div><h2>${t('naehrbeet.gerichte', { name: offen.name })}</h2>`;
  const alle = gerichteFuer(offen.id, K.gerichte, K.zutaten_ids, inhalte.lebensmittel, AUSWAHL);
  return karte + ueberschrift + drei(alle, ui.kochSeite)
    .map((x) => gericht(x.g, beilageZu(x.g), ' · ' + t('naehrbeet.durch', { zutat: esc(x.aus) }))).join('') + weitere(alle);
}

export function render({ state, inhalte, ui }) {
  const K = inhalte.kochen, tab = ui.kochTab || 'ideen', t0 = heute();
  const beilagen = beilagenImMonat(K.beilagen, monatVon(t0));
  const versatz = state.settings.seed % beilagen.length;
  const kopf = `<div class="card"><div class="row sp"><h2 style="margin:0">${icon('kochmuetze', { groesse: 22 })} ${t('kochen.titel')}</h2><button class="link" data-act="main:nav" data-v="home">${t('plan.zurueck')}</button></div>
    <div class="reiter">${REITER.map((r) => pille('kochen:reiter', { r }, t('kochen.reiter.' + r), tab === r)).join('')}</div>
    <div class="mute">${t('kochen.text.' + tab)}</div></div>`;

  const w = wahlHeute(state);
  // Das Beet bleibt auch mit gewähltem Gericht sichtbar; die Wahl steht dann darüber
  if (tab === 'ideen') {
    return kopf + (w ? `<div class="card">${wahlInhalt(w)}</div>` : '') + beetAnsicht(state, inhalte, ui, (g) => beilageFuer(beilagen, versatz + K.gerichte.indexOf(g)));
  }
  if (w && !ui.kochNeu) {
    return `${kopf}<div class="card">${wahlInhalt(w)}<button class="link" data-act="kochen:anders">${t('kochen.anders')}</button></div>`;
  }

  if (tab === 'vorrat') {
    const da = ui.kochDa || [];
    const treffer = passend(K.gerichte, da, AUSWAHL);
    return `${kopf}<div class="card">${K.vorrat.map((z) => pille('kochen:zutat', { z }, esc(z), da.includes(z))).join('')}</div>` +
      (treffer.length
        ? drei(treffer, ui.kochSeite).map((x) => gericht(x.g, beilageFuer(beilagen, versatz + K.gerichte.indexOf(x.g)),
          ' · ' + (x.fehlt.length ? t('kochen.fehlt', { liste: esc(x.fehlt.join(', ')) }) : t('kochen.alles_da')))).join('') + weitere(treffer)
        : `<p class="mute">${t('kochen.antippen')}</p>`);
  }

  const dreh = ui.kochDreh || {};
  const karten = state.kochen.klassiker.map((k, i) => {
    const beilage = beilageFuer(beilagen, versatz + i, dreh[k.id] || 0);
    const offen = ui.kochAnders === k.id;
    return `<div class="card"><div class="row sp"><h3 class="grow">${esc(k.name)}</h3><button class="link" data-act="kochen:entfernen" data-id="${esc(k.id)}" aria-label="${t('kochen.entfernen', { name: esc(k.name) })}">${icon('kreuz', { groesse: 18 })}</button></div>
      ${frisches(beilage)}${offen ? `<p><b>${t('kochen.mal_anders')}</b> ${esc(K.abwandlungen[(i + (dreh[k.id] || 0)) % K.abwandlungen.length])}</p>` : ''}
      <div class="row wrap">${nehmen(k.name, beilage)}${rezept(k.name)}<button class="link" data-act="kochen:beilage" data-id="${esc(k.id)}">${t('kochen.andere_beilage')}</button><button class="link" data-act="kochen:abwandeln" data-id="${esc(k.id)}" aria-expanded="${offen}">${offen ? t('kochen.wie_immer') : t('kochen.abwandeln')}</button></div></div>`;
  }).join('');
  return `${kopf}${karten}<div class="card"><label for="klassikerNeu">${t(state.kochen.klassiker.length ? 'kochen.neu_weitere' : 'kochen.neu_erstes')}</label>
    <input id="klassikerNeu" maxlength="${MAX_NAME}" autocomplete="off" data-input="kochen:entwurf" value="${esc(ui.kochEntwurf || '')}">
    <button class="ghost" style="margin-top:8px" data-act="kochen:dazu">${t('kochen.dazu')}</button></div>`;
}

export function renderModal() { return ''; }

export const actions = {
  reiter: ({ setUi }, el) => setUi({ kochTab: el.dataset.r, kochNeu: true, kochSeite: 0 }),
  weitere: ({ ui, setUi }) => setUi({ kochSeite: (ui.kochSeite || 0) + 1 }),
  pflanze: ({ ui, setUi }, el) => setUi({ naehrOffen: ui.naehrOffen === el.dataset.id ? null : el.dataset.id, kochSeite: 0 }),
  zutat: ({ ui, setUi }, el) => {
    const da = ui.kochDa || [], z = el.dataset.z;
    setUi({ kochDa: da.includes(z) ? da.filter((x) => x !== z) : [...da, z], kochSeite: 0 });
  },
  nehmen: ({ store, ui, setUi }, el) => {
    ui.kochNeu = false;
    ui.naehrOffen = null;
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
