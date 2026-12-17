// „Wie geht es dir heute?“ und „Heute war was los“: freiwillig, ohne Erinnerung, ohne Lücken anzumahnen.

import { t } from '../i18n/de.js';
import { esc } from '../util/html.js';
import { icon, PFADE } from '../util/icons.js';
import { heute } from '../util/date.js';
import { karte, knopf } from '../util/ui.js';

// Befinden als Wetter: Stufe 1 (Gewitter) bis 5 (Sonne)
export const WETTER = ['gewitter', 'regen', 'wolke', 'heiter', 'sonne'];
// Die Bewegung beginnt beim Wetter eine Stufe davor (D-232): Was davon verschwindet, liegt für sie mit im Bild
const teile = (name) => PFADE[name].match(/<[^>]+\/>/g);
const VORHER = { regen: () => teile('gewitter')[1], wolke: () => teile('regen')[1], // der Rand in Hintergrundfarbe hält die Sonne auf Abstand, wie im Symbol „eher gut“
  sonne: () => teile('heiter')[1].replace('class="f"', 'class="rand"') + teile('heiter')[1] };
// „gut“ pulsiert: jeder Strahl einzeln und bis zur größten Länge gezeichnet, sichtbar ist in Ruhe nur ein Teil davon
const PULS_STRAHLEN = Array.from({ length: 8 }, (_, i) => {
  const w = (i * Math.PI) / 4, bei = (r) => `${+(12 + r * Math.cos(w)).toFixed(2)} ${+(12 + r * Math.sin(w)).toFixed(2)}`;
  return `<path class="strahl${i < 4 ? ' neu' : ''}" pathLength="1" d="M${bei(7)}L${bei(11.2)}"/>`;
}).join('');
export function himmelBild(name, lebt) {
  let bild = icon(name, { groesse: 60, klasse: 'nackt' });
  if (lebt && name === 'sonne') bild = bild.replace(teile('sonne')[1], PULS_STRAHLEN);
  return lebt && VORHER[name] ? bild.replace('</svg>', `<g class="vorher">${VORHER[name]()}</g></svg>`) : bild;
}
const uhrzeit = () => new Date().toTimeString().slice(0, 5);

export function tagKarte(state, ui, tag = heute(), weih = null) {
  const wert = state.stimmung[tag]?.wert, text = state.ereignisse[tag];
  const stufeName = (n) => (weih ? esc(weih.namen[n - 1]) : t('tag.stufe.' + n)); // Weihnachtsfassung: andere Namen, dieselben fünf Stufen
  const knoepfe = WETTER.map((name, i) => `<button class="wetter w${i + 1}" data-act="home:stimmung" data-tag="${tag}" data-n="${i + 1}" aria-pressed="${wert === i + 1}">${icon(name, { groesse: 30 })}<span>${stufeName(i + 1)}</span></button>`).join('');
  // Bewegt sich nur kurz nach dem Antippen, nicht bei jedem Neuzeichnen
  const lebt = Date.now() - (ui.wetterNeu || 0) < 4200 ? ' lebt' : '';
  return karte({ art: 'befinden', inhalt: `
    <div class="row"><div class="himmel ${wert ? `w${wert} ${WETTER[wert - 1]}${lebt}` : 'leer'}">${wert ? himmelBild(WETTER[wert - 1], lebt) : icon(weih ? 'schneemann' : 'windsack', { groesse: 60, klasse: 'nackt' })}</div>
    <div class="grow"><h2>${t(tag === heute() ? 'tag.frage' : 'tag.frage_frueher')}</h2><div class="mute">${wert ? (weih ? esc(`${weih.namen[wert - 1]} · ${weih.saetze[wert - 1]}`) : t('tag.stufe.' + wert)) : t('tag.offen')}</div></div></div>
    <div class="wetterreihe">${knoepfe}</div>
    <div class="mt8">${tag === heute()
      ? `${text ? `<div class="mute">${esc(text)}</div>` : ''}${knopf('main:nav', t('tag.los'), { art: 'link', daten: { v: 'now' } })}`
      : losFeld(state, tag, 'home:los')}</div>` });
}

/** Freitext „Heute war was los“, steht bei „Gerade jetzt“: ein Ort für das, was passiert ist. */
export const losFeld = (state, tag = heute(), act = 'now:los') => `<label for="los">${t(tag === heute() ? 'tag.los' : 'tag.los_frueher')}</label><textarea id="los" maxlength="200" data-tag="${tag}" data-input="${act}" placeholder="${t('tag.los_platzhalter')}">${esc(state.ereignisse[tag] || '')}</textarea>`;

export const tagAktionen = {
  stimmung: ({ store, ui }, el) => {
    if (ui) ui.wetterNeu = Date.now();
    const tag = el.dataset.tag || heute(), wert = Number(el.dataset.n);
    // Nachgetragen ist Erinnerung: ohne Uhrzeit und als solche markiert
    store.update((s) => { s.stimmung[tag] = tag === heute() ? { wert, zeit: uhrzeit() } : { wert, nachgetragen: true }; });
  },
};

export const tagEingaben = {
  los: ({ store }, el) => store.update((s) => {
    const tag = el.dataset?.tag || heute();
    if (el.value.trim()) s.ereignisse[tag] = el.value; else delete s.ereignisse[tag];
  }, { silent: true }),
};
