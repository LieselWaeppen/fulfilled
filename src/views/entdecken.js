// Seite "Entdecken": die WG. Gast der Runde, zwei Gerichte, Mitbewohnerfrage, Hausversammlung.
// Aufgerufen von "Heute". ui.wgTag überschreibt das Datum nur für Tests; in der Oberfläche gibt es keine Zeitreise.

import { t } from '../i18n/de.js';
import { esc, pille } from '../util/html.js';
import { heute, kurzesDatum } from '../util/date.js';
import { icon } from '../util/icons.js';
import { seitenkopf } from '../util/ui.js';
import { rundeVon, rundeBis, istOffen, bewerbungen, gastDer, zutatenDer, STIMMEN } from '../rules/wg.js';
import { mitKlassiker } from '../rules/kochen.js';
import { rezeptVon } from '../rules/rezepte.js';
import { rezeptLink, wahlHeute, allergenZeile } from '../teile/kochwahl.js';

const jetzt = (ui) => ui.wgTag || heute();

const stimmeVon = (state, name) => (STIMMEN.includes(state.wg.stimmen[name]) ? state.wg.stimmen[name] : null);

function bewerbungsKarte(wg, r, state, ui) {
  const zeilen = bewerbungen(wg, r, ui.wgSeite || 0).map((b) => {
    const stimme = stimmeVon(state, b.name);
    return `<div class="mb8 row sp"><div class="grow"><b>${esc(b.name)}</b><div class="mute">${esc(b.bereich)}${stimme ? ' · ' + t('wg.war_da', { stimme: t('wg.stimme.' + stimme) }) : ''}</div></div>
      ${pille('entdecken:einziehen', { r, name: b.name }, t('wg.einziehen'), state.wg.einzug[r] === b.name)}</div>`;
  }).join('');
  return `<div class="card"><h2>${t('wg.beworben')}</h2>${zeilen}<button class="link" data-act="entdecken:weitere">${t('wg.weitere')}</button></div>`;
}

// Vorschlag für den Zettel am Sonntag: nur Anzeige, nichts wird in den Wocheneinkauf geschrieben (D-121)
function zettelKarte(g, lebensmittel) {
  const posten = zutatenDer(g, lebensmittel);
  if (!posten.length) return '';
  return `<div class="card"><h2>${t('wg.zettel')}</h2><p class="mute">${t(g.zutaten ? 'wg.zettel_text' : 'wg.zettel_text_gast')}</p>
    ${posten.map((p) => `<div class="s-listenzeile">${esc(p.name.split(',')[0])}</div>`).join('')}</div>`;
}

function gastKarten(g, state, lebensmittel, rezepte) {
  const wahl = wahlHeute(state);
  const gerichte = g.gerichte.map((x) => {
    const gewaehlt = wahl?.name === x.name;
    const klassiker = state.kochen.klassiker.some((k) => k.name.toLowerCase() === x.name.toLowerCase());
    return `<div class="task"><div class="grow"><h3>${esc(x.name)}</h3><div class="frisch"><b>${t('kochen.frisch')}</b> ${esc(x.beilage)}</div>${allergenZeile([...(rezeptVon(rezepte, x.rezeptId)?.mengen || []), x.beilage])}
      <div class="row wrap">${gewaehlt ? `<span class="mute">${t('wg.steht_heute')}</span>` : `<button class="ghost" data-act="entdecken:nehmen" data-name="${esc(x.name)}" data-beilage="${esc(x.beilage)}"${x.rezeptId ? ` data-rezept="${x.rezeptId}"` : ''}>${t('kochen.nehmen')}</button>`}
      ${x.rezeptId ? rezeptLink(x.rezeptId) : ''}
      ${klassiker ? `<span class="mute">${icon('haken', { groesse: 14 })} ${t('wg.ist_klassiker')}</span>` : `<button class="link" data-act="entdecken:klassiker" data-name="${esc(x.name)}">${t('wg.dazu')}</button>`}</div></div></div>`;
  }).join('');
  const stimme = stimmeVon(state, g.gast);
  return `<div class="card"><h2>${t('wg.eingezogen', { gast: esc(g.gast) })}</h2>
      ${g.steckbrief ? `<p>${esc(g.steckbrief)}</p>` : ''}${g.bereich ? `<div class="mute">${esc(g.bereich)}</div>` : ''}
      ${g.hinweis ? `<p class="mute">${t('wg.achtung')} ${esc(g.hinweis)}</p>` : ''}<p class="mute">${t('wg.hinweise_luecken')}</p></div>
    <div class="card"><h2>${t('wg.was_kochen')}</h2>${gerichte}
      ${g.tausch ? `<p class="mute">${t('wg.tausch')} ${esc(g.tausch)}</p>` : ''}</div>
    ${zettelKarte(g, lebensmittel)}
    <div class="card"><h2>${t('wg.frage')}</h2><p>${esc(g.frage)}</p></div>
    <div class="card"><h2>${t('wg.versammlung')}</h2><div class="row wrap">${STIMMEN.map((s) => pille('entdecken:stimme', { name: g.gast, s }, t('wg.stimme.' + s), stimme === s)).join('')}</div>
      ${stimme ? `<p class="mute" role="status">${t('wg.echo.' + stimme)}</p>` : ''}</div>`;
}

export function render({ state, inhalte, ui }) {
  const wg = inhalte.wg, r = rundeVon(wg, jetzt(ui)), offen = istOffen(wg, r);
  const g = gastDer(wg, r, state.wg.einzug);
  const bewohner = Object.entries(state.wg.stimmen).filter(([, s]) => STIMMEN.includes(s))
    .map(([name, s]) => `<div class="row sp"><span>${esc(name)}</span><b>${t('wg.stimme.' + s)}</b></div>`).join('');
  return `${seitenkopf(t(offen ? 'wg.titel_offen' : 'wg.titel'), { symbol: 'sofa', inhalt: `
      <p class="mute">${t(offen ? 'wg.text_offen' : 'wg.text')}</p><div class="mute">${t('wg.bis', { datum: kurzesDatum(rundeBis(wg, r)) })}</div>` })}
    ${offen ? bewerbungsKarte(wg, r, state, ui) : ''}
    ${g ? gastKarten(g, state, inhalte.lebensmittel || [], inhalte.rezepte) : ''}
    <div class="card"><h2>${t('wg.wer_wohnt')}</h2>${bewohner || `<div class="mute">${t('wg.noch_niemand')}</div>`}</div>
    <p class="mute">${t('wg.b12')}</p>`;
}

export function renderModal() { return ''; }

export const beimOeffnen = (ui) => { ui.wgSeite = 0; };

export const actions = {
  einziehen: ({ store }, el) => store.update((s) => { s.wg.einzug[el.dataset.r] = el.dataset.name; }),
  weitere: ({ ui, setUi }) => setUi({ wgSeite: (ui.wgSeite || 0) + 1 }),
  // Eine gemeinsame Tageswahl mit „Was kochen wir?“ und „Heute“ (D-245)
  nehmen: ({ store }, el) => store.update((s) => { s.kochen.heute = { datum: heute(), name: el.dataset.name, beilage: el.dataset.beilage, quelle: 'wg', ...(el.dataset.rezept ? { rezeptId: el.dataset.rezept } : {}) }; }),
  klassiker: ({ store, toast }, el) => {
    let neu = false;
    store.update((s) => {
      const vorher = s.kochen.klassiker;
      s.kochen.klassiker = mitKlassiker(vorher, el.dataset.name, 'k-' + Date.now().toString(36));
      neu = s.kochen.klassiker !== vorher;
    });
    if (!neu) toast(t('wg.klassiker_voll'));
  },
  stimme: ({ store }, el) => store.update((s) => { s.wg.stimmen[el.dataset.name] = el.dataset.s; }),
};
