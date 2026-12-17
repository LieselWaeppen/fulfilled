// Weihnachtsfassung (24. bis 26. Dezember, D-237, D-239): Karten auf „Heute“ und „Jetzt“, Texte aus content/weihnachten.json.
// Nichts wird gespeichert: „Das probier ich“ und „Da war ich“ merken sich nur bis zum Neuladen, ohne Zähler.

import { esc } from '../util/html.js';
import { icon } from '../util/icons.js';
import { karte, knopf } from '../util/ui.js';
import { gemacht } from './tagesaufgabe.js';

/** Auszeit-Karte: eine kleine Aufgabe ohne Haken und Punkte. */
export function weihnachtsAufgabe(inhalte, ui) {
  const a = inhalte.weihnachten?.aufgabe;
  if (!a) return '';
  return karte({ art: 'aufgabe', marke: esc(a.marke), titel: esc(a.titel), inhalt: `<p class="mv8">${esc(a.text)}</p>
    ${ui.weihAuszeit ? gemacht(esc(a.gemerkt)) : knopf('home:weihAuszeit', esc(a.knopf), { art: 'ghost' })}` });
}

/** Vier schöne Gelegenheiten; „Da war ich“ wird nicht gespeichert und nicht gezählt. */
export function gelegenheiten(inhalte, ui) {
  const g = inhalte.weihnachten?.gelegenheiten;
  if (!g) return '';
  const da = ui.weihDa || {};
  return karte({ marke: esc(g.titel), inhalt: g.eintraege.map((e) => `<div class="entry"><div class="grow"><b>${esc(e.titel)}</b><div class="mute">${esc(e.text)}</div></div>
    ${da[e.id] ? gemacht(esc(g.gemerkt)) : knopf('home:weihDa', esc(g.knopf), { art: 'link', daten: { id: e.id } })}</div>`).join('') });
}

/** „Beides stimmt“ unter „Jetzt“: Spannungspaare, antippen zeigt, wie beides Platz hat. */
export function beidesStimmt(inhalte, ui) {
  const b = inhalte.weihnachten?.beides;
  if (!b) return '';
  const offen = ui.weihBeides || {};
  return karte({ marke: icon('leute', { groesse: 18 }) + ' ' + esc(b.titel), inhalt: `<div class="mute">${esc(b.text)}</div>
    ${b.paare.map((p, i) => `<div class="paar"><div>${esc(p.a)}</div><b aria-hidden="true">↔</b><div>${esc(p.b)}</div></div>
      ${knopf('now:beides', esc(b.knopf), { art: 'link', daten: { i }, zusatz: `aria-expanded="${!!offen[i]}"` })}
      ${offen[i] ? `<div class="beides">${esc(p.text)}</div>` : ''}`).join('')}` });
}

export const weihnachtsAktionen = {
  weihAuszeit: ({ ui, setUi }) => setUi({ weihAuszeit: true }),
  weihDa: ({ ui, setUi }, el) => setUi({ weihDa: { ...(ui.weihDa || {}), [el.dataset.id]: true } }),
};

export const beidesAktionen = {
  beides: ({ ui, setUi }, el) => setUi({ weihBeides: { ...(ui.weihBeides || {}), [el.dataset.i]: !(ui.weihBeides || {})[el.dataset.i] } }),
};
