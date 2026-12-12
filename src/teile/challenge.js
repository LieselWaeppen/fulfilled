// Mini-Challenge: Karte auf „Heute“, Dialog mit den Schritten und die Klicks dazu.

import { t } from '../i18n/de.js';
import { esc, sheet } from '../util/html.js';
import { heute } from '../util/date.js';
import { icon } from '../util/icons.js';
import { ziehe, challengeDerWoche, starte, naechsterSchritt, istFertig, schrittZurueck } from '../rules/challenge.js';
import { programmtag } from '../rules/lernpfad.js';
import { karte, satz, knopf } from '../util/ui.js';

export const aktiveChallenge = (state, inhalte) => {
  const aktiv = state.fortschritt.challenges.aktiv;
  const c = aktiv && inhalte.challenges.find((x) => x.id === aktiv.id);
  return c ? { aktiv, c, s: naechsterSchritt(aktiv, c) } : null;
};

export const punkte = (s) => `<div class="punkte" role="img" aria-label="${t('home.challenge_stand', { n: s.geschafft, m: s.anzahl })}">${Array.from({ length: s.anzahl }, (_, i) => `<i class="${i < s.geschafft ? 'f' : ''}"></i>`).join('')}</div>`;

// Auf "Heute" eingeklappt: nur Titel, Fortschritt und ein Knopf. Die Schritte stehen im Dialog.
export function challengeKarte(state, inhalte) {
  const x = aktiveChallenge(state, inhalte);
  if (!x) {
    return karte({ art: 'challenge', marke: t('home.challenge_titel'), titel: t('home.challenge_kurz'), inhalt: `${satz(t('home.challenge_text'))}
      ${knopf('home:challengeZiehen', t('home.challenge_ziehen'), { art: 'ghost' })}` });
  }
  const { c, s } = x;
  const beschriftung = s.fertig ? t('home.challenge_ansehen') : s.geschafft ? t('home.challenge_weiter') : t('home.challenge_anfangen');
  return karte({ art: 'challenge', marke: t('home.challenge_titel'), titel: esc(c.titel), inhalt: `
    ${punkte(s)}<div class="mute">${t('home.challenge_stand', { n: s.geschafft, m: s.anzahl })}</div>
    ${knopf('home:challengeOeffnen', beschriftung, { art: 'ghost mt8' })}` });
}

// Alle Schritte untereinander: Erledigtes bleibt mit Haken stehen, nur der aktuelle Schritt hat den Knopf.
export function challengeDialog({ c, s }) {
  const zeilen = c.schritte.map((text, i) => {
    const erledigt = s.fertig || i < s.index;
    const art = erledigt ? 'fertig' : i === s.index ? 'jetzt' : 'spaeter';
    return `<li class="${art}"><span class="num">${erledigt ? icon('haken', { groesse: 14 }) : i + 1}</span><div class="grow">
      ${erledigt ? `<span class="nur-sr">${t('home.challenge_erledigt')}: </span>` : ''}${esc(text)}
      ${art === 'jetzt' ? `<div class="mt8"><button data-act="home:challengeSchritt">${t('home.challenge_gemacht')}</button></div>` : ''}
      ${i === s.geschafft - 1 ? `<div><button class="link" data-act="home:challengeZurueck">${t('home.challenge_zurueck')}</button></div>` : ''}</div></li>`;
  }).join('');
  const ende = s.fertig
    ? `<p><b>${t('home.challenge_fertig')}.</b></p><button class="block" data-act="home:challengeAbschliessen">${t('home.challenge_abschliessen')}</button>`
    : `<button class="link" data-act="home:challengeAbbrechen">${t('home.challenge_abbrechen')}</button>`;
  return sheet(esc(c.titel), `${punkte(s)}<div class="mute">${t('home.challenge_stand', { n: s.geschafft, m: s.anzahl })}</div><ol class="schritte">${zeilen}</ol>${ende}`, 'home:challengeSchliessen');
}

export const challengeAktionen = {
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
};
