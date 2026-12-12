// Wochenblick im Beet.

import { t } from '../i18n/de.js';
import { esc } from '../util/html.js';
import { heute } from '../util/date.js';
import { icon } from '../util/icons.js';
import { rundeVon, gastDer, zutatenDer } from '../rules/wg.js';
import { wochenblick, vorschlaege, stufe, RICHTWERT } from '../rules/wochenblick.js';
import { monatVon } from '../rules/saison.js';
import { punkte } from './challenge.js';

// Zugeklappt steht nur die Zahl da, das Beet selbst erst auf Antippen
export function beetFalte(state, inhalte) {
  const n = wochenblick(state.eintraege, heute(), inhalte.lebensmittel || []).anzahl;
  return `<details class="card falte"><summary>${icon('spross', { groesse: 20 })} <span class="kopf"><b>${t('woche.titel')}</b><span class="mute">${n} ${n === 1 ? t('woche.eins') : t('woche.viele')}</span></span></summary>${beetInhalt(state, inhalte)}</details>`;
}

/** „Was ginge noch?“: drei Anregungen, passend zur Form des Wocheneinkaufs (vegan: kein Joghurt). Nur Anzeige, kein Knopf. */
export function mehrBlock(state, inhalte) {
  const lebensmittel = inhalte.lebensmittel || [];
  const gast = inhalte.wg ? gastDer(inhalte.wg, rundeVon(inhalte.wg, heute()), state.wg.einzug) : null;
  const gastIds = zutatenDer(gast, lebensmittel).map((p) => p.id).filter(Boolean);
  const v = vorschlaege({ eintraege: state.eintraege, heute: heute(), lebensmittel, gastIds, monat: monatVon(heute()), form: state.planer.form });
  if (!v.length) return '';
  return `<h3 class="mt14">${t('woche.mehr')}</h3><p class="mu4 mute">${t('woche.mehr_text')}</p>`
    + v.map((x) => `<div class="s-listenzeile"><b>${esc(x.name)}</b>${x.tags.map((g) => ` <span class="m0 tag">${t('woche.tag.' + g)}</span>`).join('')}</div>`).join('');
}

/** Wochenblick im Beet: ein Spross-Icon (aus dem Icon-Satz der App) je Pflanze, grün auf Weiß, ab dem 31. dunkelgrün; darunter Fermentiertes und Ballaststoff-Futter. */
export function beetKarte(state, inhalte) {
  return `<div class="card"><h2 class="s-titelzeile">${icon('spross', { groesse: 20 })} ${t('woche.titel')}</h2>${beetInhalt(state, inhalte)}</div>`;
}

export function beetInhalt(state, inhalte) {
  const w = wochenblick(state.eintraege, heute(), inhalte.lebensmittel || []);
  const punkte = Array.from({ length: Math.max(RICHTWERT, w.anzahl) }, (_, i) => icon('spross', { klasse: `nackt bp${i < w.anzahl ? (i >= RICHTWERT ? ' mehr' : ' da') : ''}` })).join('');
  return `<div class="zahl-gross" role="status">${w.anzahl}</div><div>${w.anzahl === 1 ? t('woche.eins') : t('woche.viele')}</div>
    <div class="beet" aria-hidden="true">${punkte}</div>
    <p>${t('woche.satz.' + stufe(w.anzahl))}</p>
    ${mehrBlock(state, inhalte)}`;
}
