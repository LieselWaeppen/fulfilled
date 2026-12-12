// Ansicht "Heute": Ring, Ampel, Tagesaufgabe, Lektion, Mini-Challenge, Lernpfad (Bühne, Rückblick, Sätze),
// Muster-Hinweis (SI-5), Willkommenshinweis (SI-1).

import { t } from '../i18n/de.js';
import { CONFIG } from '../config.js';
import { esc, ring, ampelBalken, legende, sheet } from '../util/html.js';
import { verteilung } from '../rules/ampel.js';
import { reihenfolge, aufgabeHeute, erledige, macheRueckgaengig } from '../rules/programm.js';
import { lektionHeute as waehleLektion } from '../rules/lektion.js';
import { ziehe, challengeDerWoche, starte, naechsterSchritt, istFertig, schrittZurueck } from '../rules/challenge.js';
import { programmtag, lernAufgaben, bausteinVon, bereichName, faellig, quizFaellig, rueckmeldungOffen } from '../rules/lernpfad.js';
import { oeffne } from './rituale.js';
import { neuerStart } from './start.js';
import { musterHinweis } from '../rules/hinweise.js';
import { heute } from '../util/date.js';
import { ohneUntergrenze } from '../rules/gewichtsindex.js';
import { icon } from '../util/icons.js';
import { wahlHeute, wahlInhalt } from './kochen.js';
import { entdeckenKarte } from './entdecken.js';
import { wochenblick, vorschlaege, stufe, RICHTWERT } from '../rules/wochenblick.js';
import { rundeVon, gastDer, zutatenDer } from '../rules/wg.js';
import { monatVon } from '../rules/saison.js';

// Ankommen (Tage 1 bis 28), danach die Bausteine des Lernpfads
const folgeVon = (state, inhalte) => [
  ...reihenfolge(inhalte.aufgaben, { seed: state.settings.seed, modus: state.settings.reihenfolge }),
  ...lernAufgaben(state.lernpfad, inhalte),
];

function hinweisKarte(state) {
  const h = musterHinweis({
    eintraege: state.eintraege, gewichte: state.gewichte, heute: heute(),
    // ohne Warnschwelle (Index über der Grenze) gibt es keinen Energie-Hinweis; der Hinweis zum schnellen Gewichtsverlust bleibt
    warnschwelle: ohneUntergrenze(state) ? 0 : CONFIG.budget.warnschwelle, letzterHinweis: state.hinweise.letzterHinweis,
  });
  if (!h.zeigen) return '';
  const gruende = h.gruende.map((g) => (g === 'gewicht' ? t('hinweis.grund.gewicht', { kg: String(h.kgProWoche).replace('.', ',') }) : t('hinweis.grund.energie'))).join(' ' + t('hinweis.und') + ' ');
  const hi = CONFIG.hilfe;
  return `<div class="hinweis" role="note"><b>${t('hinweis.titel')}</b><p style="margin:6px 0">${gruende}. ${t('hinweis.text')}</p>
    <p style="margin:6px 0"><b>${esc(hi.name)}</b><br>${esc(hi.telefon)} · ${esc(hi.zeiten)}<br><span class="mute">${esc(hi.kosten)}</span></p>
    <div class="row wrap"><button class="ghost" data-act="home:hinweisOk">${t('hinweis.ok')}</button></div>
    <div class="mute" style="margin-top:6px">${t('hinweis.keine_diagnose')}</div></div>`;
}

const aktiveChallenge = (state, inhalte) => {
  const aktiv = state.fortschritt.challenges.aktiv;
  const c = aktiv && inhalte.challenges.find((x) => x.id === aktiv.id);
  return c ? { aktiv, c, s: naechsterSchritt(aktiv, c) } : null;
};

const punkte = (s) => `<div class="punkte" role="img" aria-label="${t('home.challenge_stand', { n: s.geschafft, m: s.anzahl })}">${Array.from({ length: s.anzahl }, (_, i) => `<i class="${i < s.geschafft ? 'f' : ''}"></i>`).join('')}</div>`;

// Auf "Heute" eingeklappt: nur Titel, Fortschritt und ein Knopf. Die Schritte stehen im Dialog.
function challengeKarte(state, inhalte) {
  const x = aktiveChallenge(state, inhalte);
  if (!x) {
    return `<div class="card challenge"><span class="tag">${t('home.challenge_titel')}</span><h3>${t('home.challenge_kurz')}</h3><p style="margin:8px 0">${t('home.challenge_text')}</p>
      <button class="ghost" data-act="home:challengeZiehen">${t('home.challenge_ziehen')}</button></div>`;
  }
  const { c, s } = x;
  const knopf = s.fertig ? t('home.challenge_ansehen') : s.geschafft ? t('home.challenge_weiter') : t('home.challenge_anfangen');
  return `<div class="card challenge"><span class="tag">${t('home.challenge_titel')}</span><h3>${esc(c.titel)}</h3>
    ${punkte(s)}<div class="mute">${t('home.challenge_stand', { n: s.geschafft, m: s.anzahl })}</div>
    <button class="ghost" style="margin-top:8px" data-act="home:challengeOeffnen">${knopf}</button></div>`;
}

// Alle Schritte untereinander: Erledigtes bleibt mit Haken stehen, nur der aktuelle Schritt hat den Knopf.
function challengeDialog({ c, s }) {
  const zeilen = c.schritte.map((text, i) => {
    const erledigt = s.fertig || i < s.index;
    const art = erledigt ? 'fertig' : i === s.index ? 'jetzt' : 'spaeter';
    return `<li class="${art}"><span class="num">${erledigt ? icon('haken', { groesse: 14 }) : i + 1}</span><div class="grow">
      ${erledigt ? `<span class="nur-sr">${t('home.challenge_erledigt')}: </span>` : ''}${esc(text)}
      ${art === 'jetzt' ? `<div style="margin-top:8px"><button data-act="home:challengeSchritt">${t('home.challenge_gemacht')}</button></div>` : ''}
      ${i === s.geschafft - 1 ? `<div><button class="link" data-act="home:challengeZurueck">${t('home.challenge_zurueck')}</button></div>` : ''}</div></li>`;
  }).join('');
  const ende = s.fertig
    ? `<p><b>${t('home.challenge_fertig')}.</b></p><button class="block" data-act="home:challengeAbschliessen">${t('home.challenge_abschliessen')}</button>`
    : `<button class="link" data-act="home:challengeAbbrechen">${t('home.challenge_abbrechen')}</button>`;
  return sheet(esc(c.titel), `${punkte(s)}<div class="mute">${t('home.challenge_stand', { n: s.geschafft, m: s.anzahl })}</div><ol class="schritte">${zeilen}</ol>${ende}`, 'home:challengeSchliessen');
}

// Einschübe (docs/13): der Einstieg unter der Tagesaufgabe ist seit 2026-12-12 entfernt; angeheftet stehen sie oben auf „Heute“.
const einschubVon = (inhalte, id) => inhalte.einschuebe?.find((e) => e.id === id);

function einschubKarte(state, inhalte) {
  const e = einschubVon(inhalte, state.einschub?.id);
  if (!e) return '';
  return `<div class="card einschub"><span class="tag">${t('einschub.titel', { name: esc(e.name) })}</span><p style="margin:6px 0">${t('einschub.wartet')}</p>
    <div class="row wrap"><button class="ghost" data-act="home:einschubOeffnen" data-id="${esc(e.id)}">${t('einschub.oeffnen')}</button><button class="link" data-act="home:einschubBeenden">${t('einschub.beenden')}</button></div></div>`;
}

function einschubWahl(inhalte) {
  const knoepfe = inhalte.einschuebe.map((e) => `<button class="opt" data-act="home:einschubOeffnen" data-id="${esc(e.id)}"><b>${esc(e.name)}</b><br><span class="mute">${esc(e.unter)}</span></button>`).join('');
  return sheet(t('einschub.wahl'), knoepfe, 'home:einschubSchliessen');
}

function einschubDialog(state, e) {
  const teile = e.teile.map((x) => `<div class="einschub-teil"><span class="tag">${esc(x.wann)}</span><div>${esc(x.text)}</div></div>`).join('');
  const knopf = state.einschub?.id === e.id
    ? `<button class="block ghost" data-act="home:einschubBeenden">${t('einschub.beenden')}</button>`
    : `<button class="block" data-act="home:einschubAnheften" data-id="${esc(e.id)}">${t('einschub.anheften')}</button>`;
  return sheet(esc(e.name), `<p class="mute">${esc(e.unter)} ${t('einschub.nimm')}</p>${teile}${knopf}`, 'home:einschubSchliessen');
}

function kochBlock(state) {
  const w = wahlHeute(state);
  return `<div class="card">${w ? wahlInhalt(w) : ''}<button class="block btn-icon" style="margin-top:0" data-act="main:nav" data-v="kochen">${icon('kochmuetze', { groesse: 20 })} ${t('kochen.titel')}</button>
    <button class="block ghost btn-icon" style="margin-top:10px" data-act="main:nav" data-v="plan">${icon('korb', { groesse: 18 })} ${t('home.plan')}</button></div>`;
}

// Zugeklappt steht nur die Zahl da, das Beet selbst erst auf Antippen
function beetFalte(state, inhalte) {
  const n = wochenblick(state.eintraege, heute(), inhalte.lebensmittel || []).anzahl;
  return `<details class="card falte"><summary>${icon('spross', { groesse: 20 })} <span class="kopf"><b>${t('woche.titel')}</b><span class="mute">${n} ${n === 1 ? t('woche.eins') : t('woche.viele')}</span></span></summary>${beetInhalt(state, inhalte)}</details>`;
}

const abschnitt = (name) => `<h2 class="abschnitt">${t('home.abschnitt.' + name)}</h2>`;

const karte = (titel, text, knoepfe) => `<div class="task"><div class="grow"><span class="tag">${titel}</span>
  <div class="mute">${text}</div><div class="row wrap" style="margin-top:8px">${knoepfe}</div></div></div>`;

// Quiz, Rückmeldung zur Woche, Sätze, Bühne und Rückblick: nur, was gerade offen ist
function wegKarten(state, t0) {
  const tag = programmtag(state.fortschritt.programm, t0), L = state.lernpfad;
  const f = faellig(L, tag);
  const knopf = (act, text, extra = '') => `<button class="ghost" data-act="home:${act}" ${extra}>${text}</button>`;
  const teile = [];
  if (quizFaellig(L, tag) && L.spaeter !== t0) {
    const neu = !L.quiz.length;
    teile.push(karte(t(neu ? 'karte.start_titel' : 'karte.quiz_titel'), t(neu ? 'karte.start_text' : 'karte.quiz_text'),
      knopf('quiz', t('home.start')) + `<button class="link" data-act="home:quizSpaeter">${t('standort.nicht_heute')}</button>`));
  }
  const block = rueckmeldungOffen(L, state.fortschritt.programm);
  if (block !== null) {
    teile.push(karte(t('karte.woche_titel'), t('karte.woche_text'),
      ['leicht', 'passt', 'viel'].map((r) => knopf('rueckmeldung', t('karte.woche.' + r), `data-b="${block}" data-r="${r}"`)).join('')));
  }
  if (f.saetze) teile.push(karte(t('saetze.titel'), t('karte.saetze_text'), knopf('ritual', t('home.start'), `data-typ="saetze" data-nr="${f.saetze}"`)));
  if (f.buehne) teile.push(karte(t('buehne.titel'), t('karte.buehne_text'), knopf('ritual', t('karte.buehne_knopf'), `data-typ="buehne" data-nr="${f.buehne}"`)));
  if (f.rueckblick) teile.push(karte(t('rueckblick.titel'), t('karte.rueckblick_text'), knopf('ritual', t('home.start'), `data-typ="rueckblick" data-nr="${f.rueckblick}"`)));
  return teile.join('');
}

/** „Was ginge noch?“: drei Anregungen, passend zur Form des Wocheneinkaufs (vegan: kein Joghurt). Nur Anzeige, kein Knopf. */
function mehrBlock(state, inhalte) {
  const lebensmittel = inhalte.lebensmittel || [];
  const gast = inhalte.wg ? gastDer(inhalte.wg, rundeVon(inhalte.wg, heute()), state.wg.einzug) : null;
  const gastIds = zutatenDer(gast, lebensmittel).map((p) => p.id).filter(Boolean);
  const v = vorschlaege({ eintraege: state.eintraege, heute: heute(), lebensmittel, gastIds, monat: monatVon(heute()), form: state.planer.form });
  if (!v.length) return '';
  return `<h3 style="margin-top:14px">${t('woche.mehr')}</h3><p class="mute" style="margin:0 0 4px">${t('woche.mehr_text')}</p>`
    + v.map((x) => `<div style="padding:6px 0;border-top:1px solid var(--track)"><b>${esc(x.name)}</b>${x.tags.map((g) => ` <span class="tag" style="margin:0">${t('woche.tag.' + g)}</span>`).join('')}</div>`).join('');
}

/** Wochenblick im Beet: ein Spross-Icon (aus dem Icon-Satz der App) je Pflanze, grün auf Weiß, ab dem 31. dunkelgrün; darunter Fermentiertes und Ballaststoff-Futter. */
export function beetKarte(state, inhalte) {
  return `<div class="card"><h2 style="display:flex;align-items:center;gap:8px">${icon('spross', { groesse: 20 })} ${t('woche.titel')}</h2>${beetInhalt(state, inhalte)}</div>`;
}

function beetInhalt(state, inhalte) {
  const w = wochenblick(state.eintraege, heute(), inhalte.lebensmittel || []);
  const punkte = Array.from({ length: Math.max(RICHTWERT, w.anzahl) }, (_, i) => icon('spross', { klasse: `nackt bp${i < w.anzahl ? (i >= RICHTWERT ? ' mehr' : ' da') : ''}` })).join('');
  return `<div class="zahl-gross" role="status">${w.anzahl}</div><div>${w.anzahl === 1 ? t('woche.eins') : t('woche.viele')}</div>
    <div class="beet" aria-hidden="true">${punkte}</div>
    <p>${t('woche.satz.' + stufe(w.anzahl))}</p>
    ${mehrBlock(state, inhalte)}`;
}

const gemacht = (text) => `<b class="gemacht">${icon('haken', { groesse: 18, klasse: 'nackt' })} ${text}</b>`;

// Tagesaufgabe wie die Karten bei „Stattfinden“: ansehen, „Das probier ich“, dann „Da war ich“
function aufgabeKarte(state, inhalte, ui, a, t0, wartet) {
  if (!a.aufgabe) return `<div class="card mute">${t('home.programm_ende')}</div>`;
  const x = a.aufgabe, b = x.baustein;
  const offen = !a.erledigt && ui.aufgabeOffen === x.id;
  const notizDa = !!state.notizen[t0];
  const notiz = x.frage && (offen || (a.erledigt && ui.notizOffen))
    ? `<label for="notiz">${esc(x.frage)}</label><textarea id="notiz" data-input="home:notiz" placeholder="${t('home.notiz_platzhalter')}">${esc(state.notizen[t0] || '')}</textarea>` : '';
  const fuss = a.erledigt
    ? `<div class="row sp" style="margin-top:8px">${gemacht(t('home.gemacht'))}${x.frage ? `<button class="link" data-act="home:notizFalte" aria-expanded="${!!ui.notizOffen}">${t(ui.notizOffen ? 'home.notiz_zu' : notizDa ? 'home.notiz_aendern' : 'home.notiz_neu')}</button>` : ''}</div>`
    : offen
      ? `<button class="block" style="margin-top:12px" data-act="home:aufgabe">${t('statt.da_war_ich')}</button><button class="link block" data-act="home:aufgabeZu">${t('home.spaeter')}</button>`
      : `<button class="ghost" data-act="home:aufgabeOffen" data-id="${esc(x.id)}">${t('statt.probieren')}</button>`;
  return `<div class="card aufgabe${wartet ? ' wartet' : ''}"><span class="tag">${t('home.tag_nr', { n: x.position })}</span><h3>${t('typ.' + x.typ)}</h3>
    ${b ? `<div class="mute">${esc(bereichName(inhalte, b.bereich))} · ${esc(inhalte.einstieg.stufen[b.stufe - 1].name)}</div>` : ''}
    <p style="margin:8px 0">${esc(x.text)}</p>${a.erledigt ? fuss + notiz : notiz + fuss}</div>`;
}

export function render({ state, inhalte, ui = {} }) {
  const t0 = heute();
  const liste = state.eintraege[t0] || [];
  const kcal = liste.reduce((s, e) => s + e.kcal, 0), rest = state.settings.budget - kcal;
  const folge = folgeVon(state, inhalte);
  const a = aufgabeHeute(state.fortschritt.programm, folge, t0);
  // Eine Lektion pro Tag, zufällig, passend zur Woche; heute gelesene bleibt als erledigt stehen
  const woche = a.aufgabe?.woche ?? 1;
  const { lektion: L, gelesenHeute: lektionHeute } = waehleLektion(inhalte.lektionen, state.fortschritt.lektionen, t0, { seed: state.settings.seed, woche, bereich: a.aufgabe?.baustein?.bereich });
  const weg = wegKarten(state, t0);
  const stunde = new Date().getHours();
  const gruss = stunde < 11 ? t('home.morgen') : stunde < 18 ? t('home.tag') : t('home.abend');

  const angeheftet = einschubVon(inhalte, state.einschub?.id);

  return `${hinweisKarte(state)}
  ${einschubKarte(state, inhalte)}
  <div class="card"><div class="row"><div class="ring">${ring(kcal, state.settings.budget)}<div class="mid"><b>${Math.abs(rest)}</b><span class="mute">${rest >= 0 ? t('home.uebrig') : t('home.drueber')}</span></div></div>
    <div class="grow"><h2>${gruss}</h2><div class="mute">${t('home.neuanfang')}${liste.length ? '' : ' ' + t('home.noch_nichts')}</div>
    <div style="margin-top:10px">${ampelBalken(verteilung(liste))}${legende()}</div></div></div>
    <button class="block btn-icon" data-act="home:eintragen">${icon('plus', { groesse: 18 })} ${t('home.eintragen')}</button></div>

  ${abschnitt('tun')}
  ${aufgabeKarte(state, inhalte, ui, a, t0, !!angeheftet)}
  ${challengeKarte(state, inhalte)}
  <button class="block btn-icon" data-act="main:nav" data-v="stattfinden">${icon('stern', { groesse: 20 })} ${t('statt.titel')}</button>

  ${abschnitt('essen')}
  ${kochBlock(state)}
  ${entdeckenKarte(state, inhalte)}
  ${beetFalte(state, inhalte)}

  ${abschnitt('lernen')}
  <div class="card lektion"><span class="tag">${t('home.lektion')}</span><h3>${icon(L.symbol, { groesse: 24 })} ${esc(L.titel)}</h3>
    <div class="row sp wrap" style="margin-top:8px">${lektionHeute ? gemacht(t('home.lektion_erledigt')) : ''}<button class="${lektionHeute ? 'link' : 'ghost'}" data-act="home:lektion" data-id="${esc(L.id)}">${state.fortschritt.lektionen[L.id] ? t('home.nochmal') : t('home.start')}</button></div></div>
  ${weg ? `<div class="card">${weg}</div>` : ''}
  <button class="block ghost" data-act="main:nav" data-v="weg">${t('weg.titel')}</button>`;
}

export function renderModal({ state, inhalte, ui }) {
  const m = ui.modal;
  if (m.typ === 'challenge') {
    const x = aktiveChallenge(state, inhalte);
    return x ? challengeDialog(x) : '';
  }
  if (m.typ === 'einschubWahl') return einschubWahl(inhalte);
  if (m.typ === 'einschub') {
    const e = einschubVon(inhalte, m.id);
    return e ? einschubDialog(state, e) : '';
  }
  if (m.typ === 'willkommen') {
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
  aufgabeOffen: ({ setUi }, el) => setUi({ aufgabeOffen: el.dataset.id }),
  notizFalte: ({ ui, setUi }) => setUi({ notizOffen: !ui.notizOffen }),
  aufgabeZu: ({ setUi }) => setUi({ aufgabeOffen: null }),
  aufgabe: ({ store, state, inhalte, ui }) => {
    if (ui) Object.assign(ui, { aufgabeOffen: null, notizOffen: false });
    const t0 = heute();
    const a = aufgabeHeute(state.fortschritt.programm, folgeVon(state, inhalte), t0);
    if (!a.aufgabe) return;
    store.update((s) => {
      s.fortschritt.programm = a.erledigt ? macheRueckgaengig(s.fortschritt.programm, a.aufgabe.id) : erledige(s.fortschritt.programm, a.aufgabe.id, t0);
      // Ein begonnener Baustein bleibt, wie er ist, auch wenn sich Quiz oder Rückmeldung ändern
      const b = a.aufgabe.baustein;
      if (b && !a.erledigt) s.lernpfad.bloecke[bausteinVon(a.aufgabe.tag)] ??= { bereich: b.bereich, stufe: b.stufe };
    });
  },
  hinweisOk: ({ store }) => store.update((s) => { s.hinweise.letzterHinweis = heute(); }),
  lektion: ({ setUi }, el) => setUi({ modal: { von: 'learn', typ: 'lektion', id: el.dataset.id, i: 0, antwort: null } }),
  willkommenOk: ({ store, setUi }) => {
    store.update((s) => { s.settings.hinweisGelesen = true; }, { silent: true });
    setUi({ modal: null });
  },
  challengeZiehen: ({ store, state, inhalte, setUi }) => {
    const t0 = heute();
    const c = ziehe(inhalte.challenges, state.fortschritt.challenges.abgeschlossen, t0, state.settings.seed,
      challengeDerWoche(programmtag(state.fortschritt.programm, t0)));
    store.update((s) => { s.fortschritt.challenges.aktiv = starte(c.id, t0); });
    setUi({ modal: { von: 'home', typ: 'challenge' } });
  },
  challengeOeffnen: ({ setUi }) => setUi({ modal: { von: 'home', typ: 'challenge' } }),
  challengeSchliessen: ({ setUi }) => setUi({ modal: null }),
  challengeSchritt: ({ store, state, inhalte }) => {
    const x = aktiveChallenge(state, inhalte);
    if (!x || x.s.fertig) return;
    store.update((st) => { st.fortschritt.challenges.aktiv.done[x.s.index] = heute(); });
  },
  challengeZurueck: ({ store }) => store.update((s) => { s.fortschritt.challenges.aktiv = schrittZurueck(s.fortschritt.challenges.aktiv); }),
  // Erst auf Knopfdruck abschließen, damit der letzte Haken sichtbar bleibt und zurückgenommen werden kann
  challengeAbschliessen: ({ store, state, inhalte, setUi }) => {
    const x = aktiveChallenge(state, inhalte);
    if (!x || !istFertig(x.aktiv, x.c)) return;
    setUi({ modal: null });
    store.update((s) => { s.fortschritt.challenges.abgeschlossen.push(x.c.id); s.fortschritt.challenges.aktiv = null; });
  },
  challengeAbbrechen: ({ store, setUi }) => {
    setUi({ modal: null });
    store.update((s) => { s.fortschritt.challenges.aktiv = null; });
  },
  einschubWahl: ({ setUi }) => setUi({ modal: { von: 'home', typ: 'einschubWahl' } }),
  einschubOeffnen: ({ setUi }, el) => setUi({ modal: { von: 'home', typ: 'einschub', id: el.dataset.id } }),
  einschubSchliessen: ({ setUi }) => setUi({ modal: null }),
  einschubAnheften: ({ store, setUi }, el) => {
    setUi({ modal: null });
    store.update((s) => { s.einschub = { id: el.dataset.id, seit: heute() }; });
    window.scrollTo(0, 0);
  },
  einschubBeenden: ({ store, setUi }) => {
    setUi({ modal: null });
    store.update((s) => { s.einschub = null; });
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
  notiz: ({ store }, el) => store.update((s) => { s.notizen[heute()] = el.value; }, { silent: true }),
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
