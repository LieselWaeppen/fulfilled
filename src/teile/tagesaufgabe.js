// Tagesaufgabe auf „Heute“.

import { reihenfolge, aufgabeHeute, aufgabeAm, beginneTag, erledige, macheRueckgaengig } from '../rules/programm.js';
import { lernAufgaben, bausteinVon, bereichName } from '../rules/lernpfad.js';
import { t } from '../i18n/de.js';
import { esc } from '../util/html.js';
import { gewaehlt } from '../util/tageswechsel.js';
import { heute } from '../util/date.js';
import { icon } from '../util/icons.js';
import { karte, satz, wirkung } from '../util/ui.js';

// Ankommen (Tage 1 bis 28), danach die Bausteine des Lernpfads
export const folgeVon = (state, inhalte) => [
  ...reihenfolge(inhalte.aufgaben, { seed: state.settings.seed, modus: state.settings.reihenfolge }),
  ...lernAufgaben(state.lernpfad, inhalte),
];

// Ein begonnener Baustein bleibt, wie er ist, auch wenn sich Quiz oder Rückmeldung ändern
const haltBausteinFest = (s, aufgabe) => {
  const b = aufgabe?.baustein;
  if (b) s.lernpfad.bloecke[bausteinVon(aufgabe.tag)] ??= { bereich: b.bereich, stufe: b.stufe };
};

/** Vor dem Zeichnen von „Heute“: einmal je Tag die Aufgabe des Tages festhalten. */
export function tagBeginnen(store, inhalte, t0 = heute()) {
  const state = store.get(), alt = state.fortschritt.programm;
  if (alt.gezeigt?.datum >= t0) return;
  const folge = folgeVon(state, inhalte);
  const programm = beginneTag(alt, folge, t0, !!state.einschub);
  store.update((s) => {
    s.fortschritt.programm = programm;
    if (alt.gezeigt?.id in programm.verfallen) haltBausteinFest(s, folge.find((x) => x.id === alt.gezeigt.id));
  }, { silent: true });
}

export const gemacht = (text) => `<b class="gemacht">${icon('haken', { groesse: 18, klasse: 'nackt' })} ${text}</b>`;

// Tagesaufgabe wie die Karten bei „Stattfinden“: ansehen, „Das probier ich“, dann „Da war ich“
export function aufgabeKarte(state, inhalte, ui, a, t0, wartet) {
  if (!a.aufgabe) return karte({ art: 'mute', inhalt: t('home.programm_ende') });
  const x = a.aufgabe, b = x.baustein;
  const offen = !a.erledigt && ui.aufgabeOffen === x.id;
  const notizDa = !!state.notizen[t0];
  const notiz = x.frage && (offen || (a.erledigt && ui.notizOffen))
    ? `<label for="notiz">${esc(x.frage)}</label><textarea id="notiz" data-input="home:notiz" placeholder="${t('home.notiz_platzhalter')}">${esc(state.notizen[t0] || '')}</textarea>` : '';
  const bewegt = !!state.aufgabenSpur.bewegt[x.id];
  const fuss = a.erledigt
    ? `<div class="mt8 row sp">${gemacht(t(bewegt ? 'home.gemacht_bewegt' : 'home.gemacht'))}${x.frage ? `<button class="link" data-act="home:notizFalte" aria-expanded="${!!ui.notizOffen}">${t(ui.notizOffen ? 'home.notiz_zu' : notizDa ? 'home.notiz_aendern' : 'home.notiz_neu')}</button>` : ''}</div>
      ${wirkung(bewegt, 'home:bewegt', { daten: { id: x.id }, hinweis: false })}`
    : offen
      ? `<button class="mt12 block" data-act="home:aufgabe">${t('statt.da_war_ich')}</button><button class="link block" data-act="home:aufgabeZu">${t('home.spaeter')}</button>`
      : `<button class="ghost" data-act="home:aufgabeOffen" data-id="${esc(x.id)}">${t('statt.probieren')}</button>`;
  return karte({ art: wartet ? 'aufgabe wartet' : 'aufgabe', marke: t('home.tag_nr', { n: x.position }), titel: t('typ.' + x.typ), inhalt: `
    ${b ? `<div class="mute">${esc(bereichName(inhalte, b.bereich))} · ${esc(inhalte.einstieg.stufen[b.stufe - 1].name)}</div>` : ''}
    ${satz(esc(x.text))}${a.erledigt ? fuss + notiz : notiz + fuss}` });
}

export const aufgabenAktionen = {
  aufgabeOffen: ({ store, setUi, ui }, el) => {
    store.update((s) => { s.aufgabenSpur.vorgenommen[el.dataset.id] ??= gewaehlt(ui); }, { silent: true });
    setUi({ aufgabeOffen: el.dataset.id });
  },
  bewegt: ({ store, ui }, el) => store.update((s) => { s.aufgabenSpur.bewegt[el.dataset.id] = gewaehlt(ui); }),
  notizFalte: ({ ui, setUi }) => setUi({ notizOffen: !ui.notizOffen }),
  aufgabeZu: ({ setUi }) => setUi({ aufgabeOffen: null }),
  aufgabe: ({ store, state, inhalte, ui }) => {
    if (ui) Object.assign(ui, { aufgabeOffen: null, notizOffen: false });
    const t0 = gewaehlt(ui);
    const a = (t0 < heute() ? aufgabeAm : aufgabeHeute)(state.fortschritt.programm, folgeVon(state, inhalte), t0);
    if (!a.aufgabe) return;
    store.update((s) => {
      if (a.erledigt) delete s.aufgabenSpur.bewegt[a.aufgabe.id];
      s.fortschritt.programm = a.erledigt ? macheRueckgaengig(s.fortschritt.programm, a.aufgabe.id) : erledige(s.fortschritt.programm, a.aufgabe.id, t0);
      if (!a.erledigt) haltBausteinFest(s, a.aufgabe);
    });
  },
};

export const aufgabenEingaben = {
  notiz: ({ store, ui }, el) => store.update((s) => { s.notizen[gewaehlt(ui)] = el.value; }, { silent: true }),
};
