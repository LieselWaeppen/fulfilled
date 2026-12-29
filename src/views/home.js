// Ansicht "Heute": Ring, Ampel, Tagesaufgabe, Lektion, Lernpfad (Bühne, Rückblick, Sätze),
// Muster-Hinweis (SI-5), Willkommenshinweis (SI-1).

import { neuerEintrag, mahlzeitZur } from '../teile/essen-eintragen.js';
import { CONFIG } from '../config.js';
import { t } from '../i18n/de.js';
import { esc, ampelBalken, legende, ring } from '../util/html.js';
import { verteilung } from '../rules/ampel.js';
import { heute } from '../util/date.js';
import { icon } from '../util/icons.js';
import { aufgabeHeute } from '../rules/programm.js';
import { lektionHeute as waehleLektion } from '../rules/lektion.js';
import { programmtag, faellig, quizFaellig, rueckmeldungOffen, bereichName } from '../rules/lernpfad.js';
import { oeffne } from '../teile/ritual.js';
import { neuerStart } from '../rules/neuer-start.js';
import { musterHinweis } from '../rules/hinweise.js';
import { ohneUntergrenze } from '../rules/gewichtsindex.js';
import { karte, satz, knopf } from '../util/ui.js';
import { wahlHeute, wahlInhalt } from '../teile/kochwahl.js';
import { entdeckenKarte } from '../teile/entdecken-karte.js';
import { einschubVon, einschubKarte, einschubDialog, einschubAktionen } from '../teile/einschub.js';
import { folgeVon, gemacht, aufgabeKarte, tagBeginnen, aufgabenAktionen, aufgabenEingaben } from '../teile/tagesaufgabe.js';
import { beetFalte } from '../teile/beet.js';
import { meilensteinKarte, meilensteinDialog } from '../teile/meilenstein.js';
import { tagKarte, tagAktionen, tagEingaben } from '../teile/tag.js';
import { frueherTag, nachtragenAktionen } from '../teile/nachtragen.js';
import { tageswechsel, blaettern, gewaehlt } from '../util/tageswechsel.js';

function hinweisKarte(state) {
  const h = musterHinweis({
    eintraege: state.eintraege, gewichte: state.gewichte, heute: heute(),
    // ohne Warnschwelle (Index über der Grenze) gibt es keinen Energie-Hinweis; der Hinweis zum schnellen Gewichtsverlust bleibt
    warnschwelle: ohneUntergrenze(state) ? 0 : CONFIG.budget.warnschwelle, letzterHinweis: state.hinweise.letzterHinweis,
  });
  if (!h.zeigen) return '';
  const gruende = h.gruende.map((g) => (g === 'gewicht' ? t('hinweis.grund.gewicht', { kg: String(h.kgProWoche).replace('.', ',') }) : t('hinweis.grund.energie'))).join(' ' + t('hinweis.und') + ' ');
  const hi = CONFIG.hilfe;
  return `<div class="hinweis" role="note"><b>${t('hinweis.titel')}</b><p class="mv6">${gruende}. ${t('hinweis.text')}</p>
    <p class="mv6"><b>${esc(hi.name)}</b><br>${esc(hi.telefon)} · ${esc(hi.zeiten)}<br><span class="mute">${esc(hi.kosten)}</span></p>
    <div class="row wrap"><button class="ghost" data-act="home:hinweisOk">${t('hinweis.ok')}</button></div>
    <div class="mt6 mute">${t('hinweis.keine_diagnose')}</div></div>`;
}

function kochBlock(state) {
  const w = wahlHeute(state);
  return karte({ inhalt: `${w ? wahlInhalt(w) : ''}${knopf('main:nav', `${icon('kochmuetze', { groesse: 20 })} ${t('kochen.titel')}`, { art: 'block btn-icon mt0', daten: { v: 'kochen' } })}
    ${knopf('main:nav', `${icon('korb', { groesse: 18 })} ${t('home.plan')}`, { art: 'block ghost btn-icon mt10', daten: { v: 'plan' } })}` });
}

const abschnitt = (name) => `<h2 class="abschnitt">${t('home.abschnitt.' + name)}</h2>`;

const wegZeile = (titel, text, knoepfe) => `<div class="task"><div class="grow"><span class="tag">${titel}</span>
  <div class="mute">${text}</div><div class="mt8 row wrap">${knoepfe}</div></div></div>`;

// Quiz, Rückmeldung zur Woche, Sätze, Bühne und Rückblick: nur, was gerade offen ist
function wegKarten(state, inhalte, t0) {
  const tag = programmtag(state.fortschritt.programm, t0), L = state.lernpfad;
  const f = faellig(L, tag);
  const knopf = (act, text, extra = '') => `<button class="ghost" data-act="home:${act}" ${extra}>${text}</button>`;
  const teile = [];
  if (quizFaellig(L, tag) && L.spaeter !== t0) {
    const neu = !L.quiz.length;
    teile.push(wegZeile(t(neu ? 'karte.start_titel' : 'karte.quiz_titel'), t(neu ? 'karte.start_text' : 'karte.quiz_text'),
      knopf('quiz', t('home.start')) + `<button class="link" data-act="home:quizSpaeter">${t('standort.nicht_heute')}</button>`));
  }
  const block = rueckmeldungOffen(L, state.fortschritt.programm);
  if (block !== null) {
    const bereich = L.bloecke[block]?.bereich;
    teile.push(wegZeile(t('karte.woche_titel'), (bereich ? t('karte.woche_bereich', { name: esc(bereichName(inhalte, bereich)) }) + ' ' : '') + t('karte.woche_text'),
      ['leicht', 'passt', 'viel'].map((r) => knopf('rueckmeldung', t('karte.woche.' + r), `data-b="${block}" data-r="${r}"`)).join('')));
  }
  if (f.saetze) teile.push(wegZeile(t('saetze.titel'), t('karte.saetze_text'), knopf('ritual', t('home.start'), `data-typ="saetze" data-nr="${f.saetze}"`)));
  if (f.buehne) teile.push(wegZeile(t('buehne.titel'), t('karte.buehne_text'), knopf('ritual', t('karte.buehne_knopf'), `data-typ="buehne" data-nr="${f.buehne}"`)));
  if (f.rueckblick) teile.push(wegZeile(t('rueckblick.titel'), t('karte.rueckblick_text'), knopf('ritual', t('home.start'), `data-typ="rueckblick" data-nr="${f.rueckblick}"`)));
  return teile.join('');
}

export const vorRender = ({ store, inhalte }) => tagBeginnen(store, inhalte);

export function render({ state, inhalte, ui = {} }) {
  const t0 = heute(), tag = gewaehlt(ui);
  const wechsel = tageswechsel(tag, 'home:blaettern');
  if (tag < t0) return wechsel + frueherTag(state, inhalte, ui, tag);
  const liste = state.eintraege[t0] || [];
  const kcal = liste.reduce((s, e) => s + e.kcal, 0), rest = state.settings.budget - kcal;
  const folge = folgeVon(state, inhalte);
  const a = aufgabeHeute(state.fortschritt.programm, folge, t0);
  // Eine Lektion pro Tag, zufällig, passend zur Woche; heute gelesene bleibt als erledigt stehen
  const woche = a.aufgabe?.woche ?? 1;
  const { lektion: L, gelesenHeute: lektionHeute } = waehleLektion(inhalte.lektionen, state.fortschritt.lektionen, t0, { seed: state.settings.seed, woche, bereich: a.aufgabe?.baustein?.bereich });
  const weg = wegKarten(state, inhalte, t0);
  const stunde = new Date().getHours();
  const gruss = stunde < 11 ? t('home.morgen') : stunde < 18 ? t('home.tag') : t('home.abend');

  const angeheftet = einschubVon(inhalte, state.einschub?.id);

  return `${wechsel}${hinweisKarte(state)}
  ${einschubKarte(state, inhalte)}
  ${karte({ inhalt: `<div class="row"><div class="ring">${ring(kcal, state.settings.budget)}<div class="mid"><b>${Math.abs(rest)}</b><span class="mute">${rest >= 0 ? t('home.uebrig') : t('home.drueber')}</span></div></div>
    <div class="grow"><h2>${gruss}</h2><div class="mute">${t('home.neuanfang')}${liste.length ? '' : ' ' + t('home.noch_nichts')}</div>
    <div class="mt10">${ampelBalken(verteilung(liste))}${legende()}</div></div></div>
    <button class="block btn-icon" data-act="home:eintragen">${icon('plus', { groesse: 18 })} ${t('home.eintragen')}</button>` })}
  ${tagKarte(state, ui)}

  ${abschnitt('tun')}
  ${aufgabeKarte(state, inhalte, ui, a, t0, !!angeheftet)}
  ${karte({ marke: t('home.statt_marke'), titel: t('statt.titel'), inhalt: `${satz(t('home.statt_text'))}
    ${knopf('main:nav', `${icon('stern', { groesse: 20 })} ${t('home.statt_knopf')}`, { art: 'block btn-icon mt4', daten: { v: 'stattfinden' } })}` })}

  ${abschnitt('essen')}
  ${kochBlock(state)}
  ${entdeckenKarte(state, inhalte)}
  ${beetFalte(state, inhalte)}

  ${abschnitt('lernen')}
  ${meilensteinKarte(state, t0)}
  ${karte({ art: 'lektion', marke: t('home.lektion'), titel: `${icon(L.symbol, { groesse: 24 })} ${esc(L.titel)}`, inhalt: `
    <div class="mt8 row sp wrap">${lektionHeute ? gemacht(t('home.lektion_erledigt')) : ''}${knopf('home:lektion', state.fortschritt.lektionen[L.id] ? t('home.nochmal') : t('home.start'), { art: lektionHeute ? 'link' : 'ghost', daten: { id: L.id } })}</div>` })}
  ${weg ? karte({ inhalt: weg }) : ''}
  <button class="block ghost" data-act="main:nav" data-v="weg">${t('weg.titel')}</button>`;
}

export function renderModal({ state, inhalte, ui }) {
  const m = ui.modal;
  if (m.typ === 'einschub') {
    const e = einschubVon(inhalte, m.id);
    return e ? einschubDialog(state, e) : '';
  }
  if (m.typ === 'meilenstein') return meilensteinDialog(m.stufe);
  if (m.typ === 'willkommen') {
    return `<div class="sheet"><div class="box" role="dialog" aria-modal="true"><h2>${t('willkommen.titel')}</h2>
      <p>${t('willkommen.text1')}</p><p>${t('willkommen.text2')}</p><p class="mute">${t('willkommen.text3')}</p>
      <button class="block" data-act="home:willkommenOk">${t('willkommen.ok')}</button></div></div>`;
  }
  return '';
}

export const actions = {
  ...einschubAktionen,
  ...aufgabenAktionen,
  ...tagAktionen,
  ...nachtragenAktionen,
  blaettern,
  eintragen: ({ setUi, ui }) => {
    setUi({ ansicht: 'diary', tag: gewaehlt(ui), modal: neuerEintrag(mahlzeitZur()) });
  },
  hinweisOk: ({ store }) => store.update((s) => { s.hinweise.letzterHinweis = heute(); }),
  lektion: ({ setUi }, el) => setUi({ modal: { von: 'learn', typ: 'lektion', id: el.dataset.id, i: 0, antwort: null } }),
  meilenstein: ({ setUi }, el) => setUi({ modal: { von: 'home', typ: 'meilenstein', stufe: el.dataset.stufe } }),
  meilensteinZu: ({ setUi }) => setUi({ modal: null }),
  willkommenOk: ({ store, setUi }) => {
    store.update((s) => { s.settings.hinweisGelesen = true; }, { silent: true });
    setUi({ modal: null });
  },
  quiz: ({ state, setUi }) => { setUi({ ansicht: 'start', start: neuerStart(state) }); window.scrollTo(0, 0); },
  quizSpaeter: ({ store }) => store.update((s) => { s.lernpfad.spaeter = heute(); }),
  rueckmeldung: ({ store, toast }, el) => {
    store.update((s) => { s.lernpfad.rueckmeldung[el.dataset.b] = el.dataset.r; });
    toast(t('me.gespeichert'));
  },
  ritual: ({ setUi }, el) => setUi({ modal: oeffne(el.dataset.typ, Number(el.dataset.nr)) }),
};

export const inputs = {
  ...aufgabenEingaben,
  los: tagEingaben.los,
};

export function nachRender({ state, ui, setUi }) {
  // SI-1: beim ersten Start den Hinweis zeigen
  if (!state.settings.hinweisGelesen) {
    if (!ui.modal) setUi({ modal: { von: 'home', typ: 'willkommen' } });
    return;
  }
  // danach einmal je Start die Einführung, solange sie nicht ausgefüllt oder verschoben wurde (sonst bleibt die Karte)
  if (!state.lernpfad.quiz.length && !state.lernpfad.spaeter && !ui.modal && !ui.startGezeigt) {
    setUi({ ansicht: 'start', start: neuerStart(state), startGezeigt: true });
  }
}
