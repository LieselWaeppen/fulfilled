// Ansicht "Heute": Ring, Ampel, Tagesaufgabe, Lektion, Muster-Hinweis (SI-5), Willkommenshinweis (SI-1).

import { t } from '../i18n/de.js';
import { CONFIG } from '../config.js';
import { esc, ring, ampelBalken, legende, sheet } from '../util/html.js';
import { verteilung } from '../rules/ampel.js';
import { aufgabeHeute, erledige, macheRueckgaengig } from '../rules/programm.js';
import { musterHinweis } from '../rules/hinweise.js';
import { heute } from '../util/date.js';
import { icon } from '../util/icons.js';

function hinweisKarte(state) {
  const h = musterHinweis({
    eintraege: state.eintraege, gewichte: state.gewichte, heute: heute(),
    warnschwelle: CONFIG.budget.warnschwelle, letzterHinweis: state.hinweise.letzterHinweis,
  });
  if (!h.zeigen) return '';
  const gruende = h.gruende.map((g) => (g === 'gewicht' ? t('hinweis.grund.gewicht', { kg: String(h.kgProWoche).replace('.', ',') }) : t('hinweis.grund.energie'))).join(' ' + t('hinweis.und') + ' ');
  const hi = CONFIG.hilfe;
  return `<div class="hinweis" role="note"><b>${t('hinweis.titel')}</b><p style="margin:6px 0">${gruende}. ${t('hinweis.text')}</p>
    <p style="margin:6px 0"><b>${esc(hi.name)}</b><br>${esc(hi.telefon)} · ${esc(hi.zeiten)}<br><span class="mute">${esc(hi.kosten)}</span></p>
    <div class="row wrap"><button class="ghost" data-act="home:hinweisOk">${t('hinweis.ok')}</button></div>
    <div class="mute" style="margin-top:6px">${t('hinweis.keine_diagnose')}</div></div>`;
}

export function render({ state, inhalte }) {
  const t0 = heute();
  const liste = state.eintraege[t0] || [];
  const kcal = liste.reduce((s, e) => s + e.kcal, 0), rest = state.settings.budget - kcal;
  const a = aufgabeHeute(state.fortschritt.programm, inhalte.aufgaben, t0);
  // Eine Lektion pro Tag: Wurde heute schon eine gelesen, bleibt sie als erledigt stehen; die nächste kommt morgen.
  const heuteGelesen = inhalte.lektionen.find((l) => state.fortschritt.lektionen[l.id] === t0);
  const L = heuteGelesen || inhalte.lektionen.find((l) => !state.fortschritt.lektionen[l.id]) || inhalte.lektionen[0];
  const lektionHeute = !!heuteGelesen;
  const stunde = new Date().getHours();
  const gruss = stunde < 11 ? t('home.morgen') : stunde < 18 ? t('home.tag') : t('home.abend');

  const aufgabe = a.aufgabe
    ? `<div class="task"><button class="tick ${a.erledigt ? 'on' : ''}" data-act="home:aufgabe" aria-label="${t('home.erledigt_markieren')}" aria-pressed="${a.erledigt}">${a.erledigt ? icon('haken', { groesse: 16 }) : ''}</button>
        <div class="grow"><span class="tag">${t('typ.' + a.aufgabe.typ)} · ${t('home.tag_nr', { n: a.aufgabe.tag })}</span>
        <h3>${esc(a.aufgabe.text)}</h3>
        ${a.aufgabe.frage ? `<label for="notiz">${esc(a.aufgabe.frage)}</label><textarea id="notiz" data-input="home:notiz" placeholder="${t('home.notiz_platzhalter')}">${esc(state.notizen[t0] || '')}</textarea>` : ''}
        </div></div>`
    : `<div class="mute">${t('home.programm_ende')}</div>`;

  return `${hinweisKarte(state)}
  <div class="card"><div class="row"><div class="ring">${ring(kcal, state.settings.budget)}<div class="mid"><b>${Math.abs(rest)}</b><span class="mute">${rest >= 0 ? t('home.uebrig') : t('home.drueber')}</span></div></div>
    <div class="grow"><h2>${gruss}</h2><div class="mute">${liste.length ? t('home.neuanfang') : t('home.noch_nichts')}</div>
    <div style="margin-top:10px">${ampelBalken(verteilung(liste))}${legende()}</div></div></div>
    <button class="block btn-icon" data-act="home:eintragen">${icon('plus', { groesse: 18 })} ${t('home.eintragen')}</button></div>

  <div class="card"><h2>${t('home.tageskarten')}</h2>
    ${aufgabe}
    <div class="task"><span class="tick ${lektionHeute ? 'on' : ''}" role="img" aria-label="${lektionHeute ? t('home.lektion_erledigt') : t('home.lektion_offen')}">${lektionHeute ? icon('haken', { groesse: 16 }) : ''}</span>
      <div class="grow"><span class="tag">${t('home.lektion')}</span><h3>${icon(L.symbol, { groesse: 20 })} ${esc(L.titel)}</h3>
      <button class="ghost" data-act="home:lektion" data-id="${esc(L.id)}">${state.fortschritt.lektionen[L.id] ? t('home.nochmal') : t('home.start')}</button></div></div>
  </div>
  <button class="block ghost" data-act="main:nav" data-v="now">${t('home.gerade_jetzt')}</button>`;
}

export function renderModal({ state, ui }) {
  if (ui.modal.typ === 'willkommen') {
    return `<div class="sheet"><div class="box" role="dialog" aria-modal="true"><h2>${t('willkommen.titel')}</h2>
      <p>${t('willkommen.text1')}</p><p>${t('willkommen.text2')}</p><p class="mute">${t('willkommen.text3')}</p>
      <button class="block" data-act="home:willkommenOk">${t('willkommen.ok')}</button></div></div>`;
  }
  return '';
}

export const actions = {
  eintragen: ({ setUi }) => {
    const h = new Date().getHours();
    setUi({ ansicht: 'diary', tag: heute(), modal: { von: 'diary', typ: 'add', mahlzeit: h < 10 ? 'fr' : h < 15 ? 'mi' : h < 20 ? 'ab' : 'sn', q: '', pick: null } });
  },
  aufgabe: ({ store, state, inhalte }) => {
    const t0 = heute();
    const a = aufgabeHeute(state.fortschritt.programm, inhalte.aufgaben, t0);
    if (!a.aufgabe) return;
    store.update((s) => {
      s.fortschritt.programm = a.erledigt ? macheRueckgaengig(s.fortschritt.programm, a.aufgabe.tag) : erledige(s.fortschritt.programm, a.aufgabe.tag, t0);
    });
  },
  hinweisOk: ({ store }) => store.update((s) => { s.hinweise.letzterHinweis = heute(); }),
  lektion: ({ setUi }, el) => setUi({ modal: { von: 'learn', typ: 'lektion', id: el.dataset.id, i: 0, antwort: null } }),
  willkommenOk: ({ store, setUi }) => {
    store.update((s) => { s.settings.hinweisGelesen = true; }, { silent: true });
    setUi({ modal: null });
  },
};

export const inputs = {
  notiz: ({ store }, el) => store.update((s) => { s.notizen[heute()] = el.value; }, { silent: true }),
};

export function nachRender({ state, ui, setUi }) {
  // SI-1: beim ersten Start den Hinweis zeigen
  if (!state.settings.hinweisGelesen && !ui.modal) setUi({ modal: { von: 'home', typ: 'willkommen' } });
}
