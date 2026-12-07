// Ansicht "Heute": Ring, Ampel, Tagesaufgabe, Lektion, Mini-Challenge, Standortbestimmung,
// Muster-Hinweis (SI-5), Willkommenshinweis (SI-1).

import { t } from '../i18n/de.js';
import { CONFIG } from '../config.js';
import { esc, ring, ampelBalken, legende, sheet } from '../util/html.js';
import { verteilung } from '../rules/ampel.js';
import { reihenfolge, aufgabeHeute, erledige, macheRueckgaengig } from '../rules/programm.js';
import { lektionHeute as waehleLektion } from '../rules/lektion.js';
import { ziehe, starte, naechsterSchritt, istFertig, schrittZurueck } from '../rules/challenge.js';
import { faellig, auswertung } from '../rules/standort.js';
import { musterHinweis } from '../rules/hinweise.js';
import { heute } from '../util/date.js';
import { ohneUntergrenze } from '../rules/gewichtsindex.js';
import { icon } from '../util/icons.js';
import { wahlHeute, wahlInhalt } from './kochen.js';

const folgeVon = (state, inhalte) => reihenfolge(inhalte.aufgaben, { seed: state.settings.seed, modus: state.settings.reihenfolge });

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
    return `<div class="task challenge"><div class="grow"><span class="tag">${t('home.challenge_titel')}</span>
      <div class="mute">${t('home.challenge_text')}</div><button class="ghost" style="margin-top:8px" data-act="home:challengeZiehen">${t('home.challenge_ziehen')}</button></div></div>`;
  }
  const { c, s } = x;
  const knopf = s.fertig ? t('home.challenge_ansehen') : s.geschafft ? t('home.challenge_weiter') : t('home.challenge_anfangen');
  return `<div class="task challenge"><div class="grow"><span class="tag">${t('home.challenge_titel')}</span>
    <h3>${esc(c.titel)}</h3>${punkte(s)}<div class="mute">${t('home.challenge_stand', { n: s.geschafft, m: s.anzahl })}</div>
    <button class="ghost" style="margin-top:8px" data-act="home:challengeOeffnen">${knopf}</button></div></div>`;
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

function kochBlock(state) {
  const w = wahlHeute(state);
  return `<div class="card">${w ? wahlInhalt(w) : ''}<button class="block btn-icon" style="margin-top:0" data-act="main:nav" data-v="kochen">${icon('kochmuetze', { groesse: 20 })} ${t('kochen.titel')}</button></div>`;
}

function standortKarte(state, t0) {
  if (!faellig(state, t0)) return '';
  return `<div class="task"><span class="tick" role="img" aria-label="${t('standort.karte_titel')}"></span><div class="grow"><span class="tag">${t('standort.karte_titel')}</span>
    <div class="mute">${t('standort.karte_text')}</div>
    <div class="row wrap" style="margin-top:8px"><button class="ghost" data-act="home:standortStart">${t('standort.starten')}</button><button class="link" data-act="home:standortSpaeter">${t('standort.nicht_heute')}</button></div></div></div>`;
}

export function render({ state, inhalte }) {
  const t0 = heute();
  const liste = state.eintraege[t0] || [];
  const kcal = liste.reduce((s, e) => s + e.kcal, 0), rest = state.settings.budget - kcal;
  const folge = folgeVon(state, inhalte);
  const a = aufgabeHeute(state.fortschritt.programm, folge, t0);
  // Eine Lektion pro Tag, zufällig, passend zur Woche; heute gelesene bleibt als erledigt stehen
  const woche = a.aufgabe?.woche ?? 1;
  const { lektion: L, gelesenHeute: lektionHeute } = waehleLektion(inhalte.lektionen, state.fortschritt.lektionen, t0, { seed: state.settings.seed, woche });
  const stunde = new Date().getHours();
  const gruss = stunde < 11 ? t('home.morgen') : stunde < 18 ? t('home.tag') : t('home.abend');

  const aufgabe = a.aufgabe
    ? `<div class="task"><button class="tick ${a.erledigt ? 'on' : ''}" data-act="home:aufgabe" aria-label="${t('home.erledigt_markieren')}" aria-pressed="${a.erledigt}">${a.erledigt ? icon('haken', { groesse: 16 }) : ''}</button>
        <div class="grow"><span class="tag">${t('typ.' + a.aufgabe.typ)} · ${t('home.tag_nr', { n: a.aufgabe.position })}</span>
        <h3>${esc(a.aufgabe.text)}</h3>
        ${a.aufgabe.frage ? `<label for="notiz">${esc(a.aufgabe.frage)}</label><textarea id="notiz" data-input="home:notiz" placeholder="${t('home.notiz_platzhalter')}">${esc(state.notizen[t0] || '')}</textarea>` : ''}
        </div></div>`
    : `<div class="mute">${t('home.programm_ende')}</div>`;

  return `${hinweisKarte(state)}
  <div class="card"><div class="row"><div class="ring">${ring(kcal, state.settings.budget)}<div class="mid"><b>${Math.abs(rest)}</b><span class="mute">${rest >= 0 ? t('home.uebrig') : t('home.drueber')}</span></div></div>
    <div class="grow"><h2>${gruss}</h2><div class="mute">${liste.length ? t('home.neuanfang') : t('home.noch_nichts')}</div>
    <div style="margin-top:10px">${ampelBalken(verteilung(liste))}${legende()}</div></div></div>
    <button class="block btn-icon" data-act="home:eintragen">${icon('plus', { groesse: 18 })} ${t('home.eintragen')}</button></div>

  ${kochBlock(state)}

  <div class="card"><h2>${t('home.tageskarten')}</h2>
    ${aufgabe}
    <div class="task"><span class="tick ${lektionHeute ? 'on' : ''}" role="img" aria-label="${lektionHeute ? t('home.lektion_erledigt') : t('home.lektion_offen')}">${lektionHeute ? icon('haken', { groesse: 16 }) : ''}</span>
      <div class="grow"><span class="tag">${t('home.lektion')}</span><h3>${icon(L.symbol, { groesse: 20 })} ${esc(L.titel)}</h3>
      <button class="ghost" data-act="home:lektion" data-id="${esc(L.id)}">${state.fortschritt.lektionen[L.id] ? t('home.nochmal') : t('home.start')}</button></div></div>
    ${challengeKarte(state, inhalte)}
    ${standortKarte(state, t0)}
  </div>
  <button class="block ghost" data-act="main:nav" data-v="now">${t('home.gerade_jetzt')}</button>
  <button class="block ghost btn-icon" style="margin-top:10px" data-act="main:nav" data-v="plan">${icon('korb', { groesse: 18 })} ${t('home.plan')}</button>`;
}

export function renderModal({ state, inhalte, ui }) {
  const m = ui.modal;
  if (m.typ === 'challenge') {
    const x = aktiveChallenge(state, inhalte);
    return x ? challengeDialog(x) : '';
  }
  if (m.typ === 'willkommen') {
    return `<div class="sheet"><div class="box" role="dialog" aria-modal="true"><h2>${t('willkommen.titel')}</h2>
      <p>${t('willkommen.text1')}</p><p>${t('willkommen.text2')}</p><p class="mute">${t('willkommen.text3')}</p>
      <button class="block" data-act="home:willkommenOk">${t('willkommen.ok')}</button></div></div>`;
  }
  const S = inhalte.standort;
  if (m.typ === 'standort') {
    const zeilen = S.aussagen.map((a) => `<div style="margin:14px 0"><div>${esc(a.text)}</div>
      <div class="row wrap" style="margin-top:6px">${[1, 2, 3, 4, 5].map((w) => `<button class="pill ${m.antworten[a.id] === w ? 'on' : ''}" data-act="home:standortAntwort" data-a="${esc(a.id)}" data-w="${w}" aria-pressed="${m.antworten[a.id] === w}" aria-label="${esc(a.text)}: ${w}">${w}</button>`).join('')}</div></div>`).join('');
    return `<div class="sheet" data-act="home:standortSchliessen"><div class="box" role="dialog" aria-modal="true"><div class="row sp"><h2 style="margin:0">${esc(S.titel)}</h2><button class="link" data-act="home:standortSchliessen" aria-label="${t('standort.schliessen')}">${icon('kreuz', { groesse: 20 })}</button></div>
      <p class="mute">${esc(S.einleitung)}</p><div class="mute">1 = ${esc(S.skala.min)} · 5 = ${esc(S.skala.max)}</div>${zeilen}
      <button class="block" data-act="home:standortSpeichern">${t('standort.speichern')}</button></div></div>`;
  }
  if (m.typ === 'standortErgebnis') {
    const nenne = (l) => l.map((b) => esc(S.bereiche[b])).join(', ');
    const e = m.ergebnis;
    return `<div class="sheet" data-act="home:standortSchliessen"><div class="box" role="dialog" aria-modal="true"><h2>${t('standort.ergebnis_titel')}</h2>
      ${e.beantwortet < 3 ? `<p>${t('standort.nichts')}</p>` : `<p>${t('standort.schwerpunkte')} <b>${nenne(e.schwerpunkte)}</b>.</p><p class="mute">${t('standort.staerken')} ${nenne(e.staerken)}.</p>`}
      <p class="mute">${t('standort.hinweis')}</p>
      <button class="block" data-act="home:standortSchliessen">${t('standort.schliessen')}</button></div></div>`;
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
    const a = aufgabeHeute(state.fortschritt.programm, folgeVon(state, inhalte), t0);
    if (!a.aufgabe) return;
    store.update((s) => {
      s.fortschritt.programm = a.erledigt ? macheRueckgaengig(s.fortschritt.programm, a.aufgabe.id) : erledige(s.fortschritt.programm, a.aufgabe.id, t0);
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
    const c = ziehe(inhalte.challenges, state.fortschritt.challenges.abgeschlossen, t0, state.settings.seed);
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
  standortStart: ({ setUi }) => setUi({ modal: { von: 'home', typ: 'standort', antworten: {} } }),
  standortSpaeter: ({ store }) => store.update((s) => { s.settings.standortVerschoben = heute(); }),
  standortAntwort: ({ ui, setUi }, el) => {
    const a = ui.modal.antworten, w = Number(el.dataset.w);
    a[el.dataset.a] = a[el.dataset.a] === w ? null : w; // zweites Antippen nimmt die Antwort zurück (überspringen)
    setUi({ modal: ui.modal });
  },
  standortSpeichern: ({ store, ui, inhalte, setUi }) => {
    const antworten = { ...ui.modal.antworten };
    store.update((s) => { s.standort.push({ datum: heute(), antworten }); s.settings.standortVerschoben = null; }, { silent: true });
    setUi({ modal: { von: 'home', typ: 'standortErgebnis', ergebnis: auswertung(antworten, inhalte.standort.aussagen) } });
  },
  standortSchliessen: ({ setUi }) => setUi({ modal: null }),
};

export const inputs = {
  notiz: ({ store }, el) => store.update((s) => { s.notizen[heute()] = el.value; }, { silent: true }),
};

export function nachRender({ state, ui, setUi }) {
  // SI-1: beim ersten Start den Hinweis zeigen
  if (!state.settings.hinweisGelesen && !ui.modal) setUi({ modal: { von: 'home', typ: 'willkommen' } });
}
