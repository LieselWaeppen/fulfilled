// „Heute“ für einen früheren Tag: nur, was zu diesem Tag gehört und sich nachtragen lässt.

import { t } from '../i18n/de.js';
import { esc } from '../util/html.js';
import { icon } from '../util/icons.js';
import { karte, knopf, wirkung } from '../util/ui.js';
import { aufgabeAm } from '../rules/programm.js';
import { folgeVon, aufgabeKarte } from './tagesaufgabe.js';
import { tagKarte } from './tag.js';
import { mitFund } from '../rules/stattfinden.js';
import { raeumeMedien } from '../util/medien.js';
import { gewaehlt } from '../util/tageswechsel.js';

const MAX_TITEL = 80;

export function frueherTag(state, inhalte, ui, tag) {
  const kcal = (state.eintraege[tag] || []).reduce((s, e) => s + e.kcal, 0);
  const a = aufgabeAm(state.fortschritt.programm, folgeVon(state, inhalte), tag);
  const funde = state.stattfinden.funde.filter((f) => f.datum === tag);
  return `<p class="mute">${t('nachtragen.hinweis')}</p>
  ${karte({ titel: t('nachtragen.essen', { n: kcal }), inhalt: knopf('home:eintragen', t('home.eintragen'), { art: 'ghost mt8' }) })}
  ${tagKarte(state, ui, tag)}
  ${a.aufgabe ? aufgabeKarte(state, inhalte, ui, a, tag, false) : ''}
  ${karte({ titel: t('statt.hier_warst_du'), inhalt: `${funde.map((f) => `<div class="s-block"><b>${icon('stern', { groesse: 18 })} ${esc(f.titel)}</b>${f.nachgetragen ? ` <span class="mute">${t('nachtragen.markiert')}</span>` : ''}<div>${wirkung(f.bewegt, 'home:fundBewegt', { daten: { id: f.id } })}</div></div>`).join('')}
    <label for="nf">${t('nachtragen.stattfinden')}</label><input id="nf" data-behalten="nf-${tag}" maxlength="${MAX_TITEL}">${knopf('home:fundNachtragen', t('nachtragen.stattfinden_knopf'), { art: 'ghost mt8' })}` })}`;
}

export const nachtragenAktionen = {
  fundNachtragen: ({ store, ui, toast }) => {
    const feld = document.getElementById('nf'), titel = feld.value.trim().slice(0, MAX_TITEL);
    if (!titel) { toast(t('nachtragen.leer')); return; }
    const fund = { id: 's-' + Date.now().toString(36), datum: gewaehlt(ui), rubrik: 'alles', titel, text: '', medium: null, nachgetragen: true };
    feld.value = ''; // gespeichert, sonst stünde es nach dem Zeichnen wieder da
    const vorher = store.get().stattfinden.funde;
    store.update((s) => { s.stattfinden.funde = mitFund(s.stattfinden.funde, fund); });
    raeumeMedien(store, vorher);
  },
  fundBewegt: ({ store }, el) => store.update((s) => { const f = s.stattfinden.funde.find((x) => x.id === el.dataset.id); if (f) f.bewegt = true; }),
};
