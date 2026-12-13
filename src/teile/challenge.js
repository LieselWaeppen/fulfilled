// Mini-Challenge: Karte auf „Heute“, Dialog mit den Schritten und die Klicks dazu.

import { t } from '../i18n/de.js';
import { esc, sheet } from '../util/html.js';
import { heute } from '../util/date.js';
import { gewaehlt } from '../util/tageswechsel.js';
import { icon } from '../util/icons.js';
import { ziehe, challengeDerWoche, starte, naechsterSchritt, fertigAm, schrittZurueck } from '../rules/challenge.js';
import { programmtag } from '../rules/lernpfad.js';
import { karte, satz, knopf, wirkung } from '../util/ui.js';
import { gemacht } from './tagesaufgabe.js';

// Eine geschaffte Serie bleibt bis zum Ende des Tages stehen, danach ist der Platz frei
export const aktiveChallenge = (state, inhalte, tag = heute()) => {
  const aktiv = state.fortschritt.challenges.aktiv;
  const c = aktiv && inhalte.challenges.find((x) => x.id === aktiv.id);
  if (!c) return null;
  const fertig = fertigAm(aktiv, c);
  if (fertig && fertig < tag) return null;
  return { aktiv, c, s: naechsterSchritt(aktiv, c) };
};

export const punkte = (s) => `<div class="punkte" role="img" aria-label="${t('home.challenge_stand', { n: s.geschafft, m: s.anzahl })}">${Array.from({ length: s.anzahl }, (_, i) => `<i class="${i < s.geschafft ? 'f' : ''}"></i>`).join('')}</div>`;

// Auf "Heute" eingeklappt: nur Titel, Fortschritt und ein Knopf. Die Schritte stehen im Dialog.
export function challengeKarte(state, inhalte, tag = heute()) {
  const x = aktiveChallenge(state, inhalte, tag);
  if (!x) {
    return karte({ art: 'challenge', marke: t('home.challenge_titel'), titel: t('home.challenge_kurz'), inhalt: `${satz(t('home.challenge_text'))}
      ${knopf('home:challengeZiehen', t('home.challenge_ziehen'), { art: 'ghost' })}` });
  }
  const { aktiv, c, s } = x;
  const stand = `${punkte(s)}<div class="mute">${t('home.challenge_stand', { n: s.geschafft, m: s.anzahl })}</div>`;
  const fuss = s.fertig
    ? `<div class="mt8">${gemacht(t(aktiv.bewegt ? 'home.challenge_bewegt' : 'home.challenge_fertig'))}</div>
    ${wirkung(aktiv.bewegt, 'home:serieBewegt', { hinweis: false })}
    ${knopf('home:challengeOeffnen', t('home.challenge_ansehen'), { art: 'link' })}`
    : knopf('home:challengeOeffnen', t(s.geschafft ? 'home.challenge_weiter' : 'home.challenge_anfangen'), { art: 'ghost mt8' });
  return karte({ art: 'challenge', marke: t('home.challenge_titel'), titel: esc(c.titel), inhalt: stand + fuss });
}

// Alle Schritte untereinander: Erledigtes bleibt mit Haken stehen, nur der aktuelle Schritt hat den Knopf.
export function challengeDialog({ aktiv, c, s }) {
  const zeilen = c.schritte.map((text, i) => {
    const erledigt = s.fertig || i < s.index;
    const art = erledigt ? 'fertig' : i === s.index ? 'jetzt' : 'spaeter';
    return `<li class="${art}"><span class="num">${erledigt ? icon('haken', { groesse: 14 }) : i + 1}</span><div class="grow">
      ${erledigt ? `<span class="nur-sr">${t('home.challenge_erledigt')}: </span>` : ''}${esc(text)}
      ${art === 'jetzt' ? `<div class="mt8"><button data-act="home:challengeSchritt">${t('home.challenge_gemacht')}</button></div>` : ''}
      ${i === s.geschafft - 1 ? `<div><button class="link" data-act="home:challengeZurueck">${t('home.challenge_zurueck')}</button></div>` : ''}</div></li>`;
  }).join('');
  const ende = s.fertig
    ? `<p><b>${t('home.challenge_fertig')}.</b></p>`
    : `<button class="link" data-act="home:challengeAbbrechen">${t('home.challenge_abbrechen')}</button>`;
  return sheet(esc(c.titel), `${punkte(s)}<div class="mute">${t('home.challenge_stand', { n: s.geschafft, m: s.anzahl })}</div><ol class="schritte">${zeilen}</ol>${ende}`, 'home:challengeSchliessen');
}

export const challengeAktionen = {
  // Eine geschaffte Serie von früher wandert beim Ziehen ins Archiv
  challengeZiehen: ({ store, state, inhalte, setUi }) => {
    const t0 = heute();
    const { aktiv, abgeschlossen } = state.fortschritt.challenges;
    const c = ziehe(inhalte.challenges, aktiv ? [...abgeschlossen, aktiv.id] : abgeschlossen, t0, state.settings.seed,
      challengeDerWoche(programmtag(state.fortschritt.programm, t0)));
    store.update((s) => {
      const alt = s.fortschritt.challenges.aktiv;
      if (alt) {
        const schritte = Object.values(alt.done);
        s.aufgabenSpur.serien.push({ id: alt.id, datum: [...schritte].sort().at(-1), schritte, bewegt: !!alt.bewegt });
        s.fortschritt.challenges.abgeschlossen.push(alt.id);
      }
      s.fortschritt.challenges.aktiv = starte(c.id, t0);
    });
    setUi({ modal: { von: 'home', typ: 'challenge' } });
  },
  challengeOeffnen: ({ setUi }) => setUi({ modal: { von: 'home', typ: 'challenge' } }),
  challengeSchliessen: ({ setUi }) => setUi({ modal: null }),
  // Nach dem letzten Schritt schließt der Dialog, damit die Karte mit der Wirkungs-Zeile zu sehen ist
  challengeSchritt: ({ store, state, inhalte, setUi, ui }) => {
    const tag = gewaehlt(ui);
    const x = aktiveChallenge(state, inhalte, tag);
    if (!x || x.s.fertig) return;
    const letzter = x.s.geschafft + 1 >= x.s.anzahl;
    if (letzter) setUi({ modal: null });
    store.update((st) => {
      const a = st.fortschritt.challenges.aktiv;
      a.done[x.s.index] = tag;
      if (letzter) a.fertigAm = Object.values(a.done).sort().at(-1);
    });
  },
  challengeZurueck: ({ store }) => store.update((s) => {
    const { fertigAm: _, bewegt: __, ...rest } = s.fortschritt.challenges.aktiv; // die Serie ist wieder offen, die Wirkung auch
    s.fortschritt.challenges.aktiv = schrittZurueck(rest);
  }),
  serieBewegt: ({ store }) => store.update((s) => { const a = s.fortschritt.challenges.aktiv; if (a) a.bewegt = true; }),
  challengeAbbrechen: ({ store, setUi }) => {
    setUi({ modal: null });
    store.update((s) => { s.fortschritt.challenges.aktiv = null; });
  },
};
