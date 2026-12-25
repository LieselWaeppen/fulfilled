// Messwerte unter „Ich“ (Gewicht, Taillenumfang): Feld mit − und +, die vom letzten Wert ausgehen (D-265), darunter Start, Aktuell, Differenz, beim Gewicht auch Ziel.

import { t } from '../i18n/de.js';
import { heute, kurzesDatum } from '../util/date.js';
import { icon } from '../util/icons.js';
import { knopf } from '../util/ui.js';
import { gewaehlt } from '../util/tageswechsel.js';

// Je Messwert: wo er liegt, womit man ihn ausblendet, Schrittweite und Eingabegrenzen (beide ausgeschlossen).
// Der Taillenumfang (Issue #41) hat bewusst kein Ziel.
export const MASSE = {
  gewicht: { feld: 'gewichte', zeige: 'zeigeGewicht', eingabe: 'w', einheit: 'kg', schritt: 0.1, min: 20, max: 400, symbol: 'waage', ziel: 'zielgewicht' },
  taille: { feld: 'taille', zeige: 'zeigeTaille', eingabe: 'umfang', einheit: 'cm', schritt: 0.5, min: 40, max: 250, symbol: 'massband', ziel: null },
};
const HALTEN_AB = 400, HALTEN_TAKT = 90; // ms

const fmt = (x) => String(x).replace('.', ',');
const gueltig = (v, m) => v > m.min && v < m.max;

/** Letzter Wert vor dem Tag; beim Nachtragen also nicht der neueste. */
export const letztesVor = (werte, tag) => Object.entries(werte).filter(([d]) => d < tag).sort().at(-1)?.[1] ?? null;

/** Ein Schritt vom getippten Wert aus, sonst vom letzten; ohne beides oder außerhalb der Grenzen null. */
export function schritt(getippt, letztes, d, m = MASSE.gewicht) {
  const von = parseFloat(String(getippt).replace(',', '.')) || letztes;
  const neu = von ? Math.round((von + d) * 10) / 10 : null;
  return gueltig(neu, m) ? neu : null;
}

export function massKarte(art, state, tag, ui = {}) {
  const m = MASSE[art], werte = state[m.feld];
  const titel = `${icon(m.symbol, { groesse: 22 })} ${t(`me.${art}`)}`;
  const ws = Object.entries(werte).sort();
  if (!state.settings[m.zeige]) {
    return `<div class="card"><h2>${titel}</h2><div class="mute">${t(`me.${art}_aus`)}</div>${knopf('me:massAn', t('me.einblenden'), { art: 'mt8 ghost', daten: { art } })}</div>`;
  }
  const letztes = ws.length ? ws.at(-1)[1] : null, start = ws.length ? ws[0][1] : null;
  const diff = letztes === null ? null : letztes - start;
  const eigenes = werte[tag], davor = letztesVor(werte, tag);
  const name = t(tag === heute() ? `me.${m.einheit}_heute` : `me.${m.einheit}_tag`);
  const mit = (x) => `${fmt(x)} ${m.einheit}`;
  const stufe = (d, zeichen, label) => (eigenes || davor
    ? knopf('me:massSchritt', icon(zeichen, { groesse: 20 }), { art: 'ghost schritt', daten: { art, d }, zusatz: `aria-label="${t(label)}"` }) : '');
  const zahl = (wert, label) => `<div><b>${wert}</b><div class="mute">${t(label)}</div></div>`;
  const ziel = m.ziel ? zahl(state.settings[m.ziel] ? mit(state.settings[m.ziel]) : '–', 'me.ziel') : '';
  const offen = art === 'gewicht' ? ui.gewichtListe : ui.tailleListe;
  return `<div class="card"><div class="row sp"><h2 class="m0">${titel}</h2>${knopf('me:massAus', t('me.ausblenden'), { art: 'link', daten: { art } })}</div>
    ${davor && !eigenes ? knopf('me:massLetztes', t('me.wert_letztes', { wert: mit(davor) }), { art: 'link', daten: { art } }) : ''}
    <div class="mt8 row">${stufe(-m.schritt, 'minus', `me.${art}_weniger`)}<input id="${m.eingabe}" class="grow" data-behalten="${m.eingabe}-${tag}" type="number" step="0.1" inputmode="decimal" value="${eigenes ?? ''}" placeholder="${name}" aria-label="${name}">${stufe(m.schritt, 'plus', `me.${art}_mehr`)}</div>
    ${knopf('me:massSpeichern', t('me.speichern'), { art: 'mt8 block', daten: { art } })}
    ${letztes !== null ? `<div class="mt12 s-mitte row sp">${zahl(mit(start), 'me.start')}${zahl(mit(letztes), 'me.aktuell')}${ziel}${zahl((diff > 0 ? '+' : '') + mit(Math.round(diff * 10) / 10), 'me.differenz')}</div>` : `<div class="mt8 mute">${t(`me.${art}_leer`)}</div>`}
    ${ws.length ? knopf('me:massListe', t(offen ? 'me.liste_zu' : 'me.liste_auf', { n: Math.min(5, ws.length) }), { art: 'link', daten: { art }, zusatz: `aria-expanded="${!!offen}"` }) : ''}
    ${offen ? ws.slice(-5).reverse().map(([d, v]) => `<div class="entry"><span class="grow mute">${kurzesDatum(d)}</span><b>${mit(v)}</b></div>`).join('') : ''}</div>`;
}

// Nur das Feld ändern, nicht neu zeichnen: gespeichert wird erst mit „Speichern“
function setze({ state, ui }, art, d) {
  const m = MASSE[art], feld = document.getElementById(m.eingabe);
  const neu = feld && schritt(d === 0 ? '' : feld.value, letztesVor(state[m.feld], gewaehlt(ui)), d, m);
  if (neu) feld.value = neu;
}

let gehalten = false; // nach dem Halten kommt noch ein Klick, der nicht mehr zählt

/** Gedrückt halten zählt weiter. Der einzelne Schritt läuft über den Klick, damit auch Tastatur und Vorlesen gehen. */
export function haltenVerbinden(ctx) {
  document.querySelectorAll('[data-act="me:massSchritt"]').forEach((knopf) => {
    knopf.oncontextmenu = (e) => e.preventDefault();
    knopf.onpointerdown = () => {
      gehalten = false;
      let uhr = setTimeout(function weiter() {
        if (!knopf.isConnected) return;
        gehalten = true;
        setze(ctx, knopf.dataset.art, +knopf.dataset.d);
        uhr = setTimeout(weiter, HALTEN_TAKT);
      }, HALTEN_AB);
      const stopp = () => clearTimeout(uhr);
      for (const art of ['pointerup', 'pointercancel', 'pointerleave']) knopf.addEventListener(art, stopp, { once: true });
    };
  });
}

const listeSchluessel = { gewicht: 'gewichtListe', taille: 'tailleListe' };

export const massAktionen = {
  massListe: ({ ui, setUi }, el) => { const k = listeSchluessel[el.dataset.art]; setUi({ [k]: !ui[k] }); },
  massSchritt: (ctx, el, ereignis) => {
    if (!gehalten || ereignis?.detail === 0) /* Tastatur */ setze(ctx, el.dataset.art, +el.dataset.d);
    gehalten = false;
  },
  massLetztes: (ctx, el) => setze(ctx, el.dataset.art, 0),
  massSpeichern: ({ store, toast, ui }, el) => {
    const art = el.dataset.art, m = MASSE[art];
    const v = parseFloat(document.getElementById(m.eingabe).value.replace(',', '.'));
    if (!gueltig(v, m)) { toast(t(`me.${art}_ungueltig`)); return; }
    store.update((s) => { s[m.feld][gewaehlt(ui)] = v; });
  },
  massAus: ({ store }, el) => store.update((s) => { s.settings[MASSE[el.dataset.art].zeige] = false; }),
  massAn: ({ store }, el) => store.update((s) => { s.settings[MASSE[el.dataset.art].zeige] = true; }),
};
