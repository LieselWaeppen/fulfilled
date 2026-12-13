// „Heute“ für einen früheren Tag: nur, was zu diesem Tag gehört und sich nachtragen lässt.

import { t } from '../i18n/de.js';
import { esc } from '../util/html.js';
import { icon } from '../util/icons.js';
import { karte, knopf, wirkung } from '../util/ui.js';
import { aufgabeHeute } from '../rules/programm.js';
import { folgeVon, aufgabeKarte } from './tagesaufgabe.js';
import { aktiveChallenge, challengeKarte } from './challenge.js';
import { tagKarte } from './tag.js';

export function frueherTag(state, inhalte, ui, tag) {
  const kcal = (state.eintraege[tag] || []).reduce((s, e) => s + e.kcal, 0);
  const a = aufgabeHeute(state.fortschritt.programm, folgeVon(state, inhalte), tag);
  const x = aktiveChallenge(state, inhalte, tag);
  const funde = state.stattfinden.funde.filter((f) => f.datum === tag);
  return `<p class="mute">${t('nachtragen.hinweis')}</p>
  ${karte({ titel: t('nachtragen.essen', { n: kcal }), inhalt: knopf('home:eintragen', t('home.eintragen'), { art: 'ghost mt8' }) })}
  ${tagKarte(state, ui, tag)}
  ${aufgabeKarte(state, inhalte, ui, a, tag, false)}
  ${x && x.aktiv.start <= tag ? challengeKarte(state, inhalte, tag) : ''}
  ${funde.length ? karte({ titel: t('statt.hier_warst_du'), inhalt: funde.map((f) => `<div class="s-block"><b>${icon('stern', { groesse: 18 })} ${esc(f.titel)}</b><div>${wirkung(f.bewegt, 'home:fundBewegt', { daten: { id: f.id } })}</div></div>`).join('') }) : ''}`;
}

export const nachtragenAktionen = {
  fundBewegt: ({ store }, el) => store.update((s) => { const f = s.stattfinden.funde.find((x) => x.id === el.dataset.id); if (f) f.bewegt = true; }),
};
