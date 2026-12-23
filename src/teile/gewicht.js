// Gewicht unter „Ich“: Feld mit − und +, die vom letzten Wert ausgehen (D-265), darunter Start, Aktuell, Ziel, Differenz.

import { t } from '../i18n/de.js';
import { heute, kurzesDatum } from '../util/date.js';
import { icon } from '../util/icons.js';
import { knopf } from '../util/ui.js';
import { gewaehlt } from '../util/tageswechsel.js';

const MIN = 20, MAX = 400; // beide ausgeschlossen
const HALTEN_AB = 400, HALTEN_TAKT = 90; // ms

const fmt = (x) => String(x).replace('.', ',');
const gueltig = (v) => v > MIN && v < MAX;

/** Letzter Wert vor dem Tag; beim Nachtragen also nicht der neueste. */
export const letztesVor = (gewichte, tag) => Object.entries(gewichte).filter(([d]) => d < tag).sort().at(-1)?.[1] ?? null;

/** Ein Schritt in kg vom getippten Wert aus, sonst vom letzten; ohne beides oder außerhalb der Grenzen null. */
export function schritt(getippt, letztes, d) {
  const von = parseFloat(String(getippt).replace(',', '.')) || letztes;
  const neu = von ? Math.round((von + d) * 10) / 10 : null;
  return gueltig(neu) ? neu : null;
}

export function gewichtKarte(state, tag, ui = {}) {
  const ws = Object.entries(state.gewichte).sort();
  if (!state.settings.zeigeGewicht) {
    return `<div class="card"><h2>${icon('waage', { groesse: 22 })} ${t('me.gewicht')}</h2><div class="mute">${t('me.gewicht_aus')}</div><button class="mt8 ghost" data-act="me:gewichtAn">${t('me.gewicht_einblenden')}</button></div>`;
  }
  const letztes = ws.length ? ws.at(-1)[1] : null, start = ws.length ? ws[0][1] : null;
  const diff = letztes === null ? null : letztes - start;
  const eigenes = state.gewichte[tag], davor = letztesVor(state.gewichte, tag);
  const name = t(tag === heute() ? 'me.kg_heute' : 'me.kg_tag');
  const stufe = (d, zeichen, label) => (eigenes || davor
    ? knopf('me:gewichtSchritt', icon(zeichen, { groesse: 20 }), { art: 'ghost schritt', daten: { d }, zusatz: `aria-label="${t(label)}"` }) : '');
  return `<div class="card"><div class="row sp"><h2 class="m0">${icon('waage', { groesse: 22 })} ${t('me.gewicht')}</h2><button class="link" data-act="me:gewichtAus">${t('me.gewicht_ausblenden')}</button></div>
    ${davor && !eigenes ? knopf('me:gewichtLetztes', t('me.gewicht_letztes', { kg: fmt(davor) }), { art: 'link' }) : ''}
    <div class="mt8 row">${stufe(-0.1, 'minus', 'me.gewicht_weniger')}<input id="w" class="grow" data-behalten="w-${tag}" type="number" step="0.1" inputmode="decimal" value="${eigenes ?? ''}" placeholder="${name}" aria-label="${name}">${stufe(0.1, 'plus', 'me.gewicht_mehr')}</div>
    <button class="mt8 block" data-act="me:gewichtSpeichern">${t('me.speichern')}</button>
    ${letztes !== null ? `<div class="mt12 s-mitte row sp"><div><b>${fmt(start)} kg</b><div class="mute">${t('me.start')}</div></div><div><b>${fmt(letztes)} kg</b><div class="mute">${t('me.aktuell')}</div></div><div><b>${state.settings.zielgewicht ? fmt(state.settings.zielgewicht) + ' kg' : '–'}</b><div class="mute">${t('me.ziel')}</div></div><div><b>${(diff > 0 ? '+' : '') + fmt(Math.round(diff * 10) / 10)} kg</b><div class="mute">${t('me.differenz')}</div></div></div>` : `<div class="mt8 mute">${t('me.gewicht_leer')}</div>`}
    ${ws.length ? `<button class="link" data-act="me:gewichtListe" aria-expanded="${!!ui.gewichtListe}">${t(ui.gewichtListe ? 'me.liste_zu' : 'me.liste_auf', { n: Math.min(5, ws.length) })}</button>` : ''}
    ${ui.gewichtListe ? ws.slice(-5).reverse().map(([d, v]) => `<div class="entry"><span class="grow mute">${kurzesDatum(d)}</span><b>${fmt(v)} kg</b></div>`).join('') : ''}</div>`;
}

// Nur das Feld ändern, nicht neu zeichnen: gespeichert wird erst mit „Speichern“
function setze({ state, ui }, d) {
  const feld = document.getElementById('w');
  const neu = feld && schritt(d === 0 ? '' : feld.value, letztesVor(state.gewichte, gewaehlt(ui)), d);
  if (neu) feld.value = neu;
}

let gehalten = false; // nach dem Halten kommt noch ein Klick, der nicht mehr zählt

/** Gedrückt halten zählt weiter. Der einzelne Schritt läuft über den Klick, damit auch Tastatur und Vorlesen gehen. */
export function haltenVerbinden(ctx) {
  document.querySelectorAll('[data-act="me:gewichtSchritt"]').forEach((knopf) => {
    knopf.oncontextmenu = (e) => e.preventDefault();
    knopf.onpointerdown = () => {
      gehalten = false;
      let uhr = setTimeout(function weiter() {
        if (!knopf.isConnected) return;
        gehalten = true;
        setze(ctx, +knopf.dataset.d);
        uhr = setTimeout(weiter, HALTEN_TAKT);
      }, HALTEN_AB);
      const stopp = () => clearTimeout(uhr);
      for (const art of ['pointerup', 'pointercancel', 'pointerleave']) knopf.addEventListener(art, stopp, { once: true });
    };
  });
}

export const gewichtAktionen = {
  gewichtListe: ({ ui, setUi }) => setUi({ gewichtListe: !ui.gewichtListe }),
  gewichtSchritt: (ctx, el, ereignis) => {
    if (!gehalten || ereignis?.detail === 0) /* Tastatur */ setze(ctx, +el.dataset.d);
    gehalten = false;
  },
  gewichtLetztes: (ctx) => setze(ctx, 0),
  gewichtSpeichern: ({ store, toast, ui }) => {
    const v = parseFloat(document.getElementById('w').value.replace(',', '.'));
    if (!gueltig(v)) { toast(t('me.gewicht_ungueltig')); return; }
    store.update((s) => { s.gewichte[gewaehlt(ui)] = v; });
  },
  gewichtAus: ({ store }) => store.update((s) => { s.settings.zeigeGewicht = false; }),
  gewichtAn: ({ store }) => store.update((s) => { s.settings.zeigeGewicht = true; }),
};
