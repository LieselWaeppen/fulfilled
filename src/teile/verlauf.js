// Verlaufskarte unter „Ich“: Kurven übereinander oder einzeln, jede ein- und ausblendbar, darunter was los war.
// Jede Kurve ist auf ihre eigene Spanne gestreckt; die echten Werte stehen beim angetippten Tag.

import { t } from '../i18n/de.js';
import { esc, pille } from '../util/html.js';
import { heute, kurzesDatum, addTage } from '../util/date.js';
import { karte } from '../util/ui.js';
import { zeitraum, reihen, ereignisse, ersterTag, ZEITRAEUME, WENIGE } from '../rules/verlauf.js';
import { blaetterleiste } from '../util/tageswechsel.js';
import { budgetAm } from '../rules/budget.js';

const STELLEN = { stimmung: 1, kcal: 0, wirkung: 0, gewicht: 1, taille: 1 };
const AUS_ANFANGS = []; // alle Kurven sind an; was ausgeblendet wird, steht in ui.vAus

const zeichen = (art, x, y) => (art === 'app' ? `<circle class="v-punkt" cx="${x}" cy="${y}" r="4"/>` : `<path class="v-punkt" d="M${x} ${y - 5}l5 5l-5 5l-5 -5Z"/>`);

// Stufenlinie: an dem Tag, an dem das Budget geändert wurde, springt sie
function budgetLinie(werte, x, y) {
  const d = werte.map((w, i) => (i === 0 ? `M8 ${y(w)}` : w === werte[i - 1] ? '' : `L${x(i).toFixed(1)} ${y(werte[i - 1])}L${x(i).toFixed(1)} ${y(w)}`)).join('');
  const schild = (w, ort, anker = '') => `<text x="${ort}" y="${Number(y(w)) + (y(w) < 16 ? 12 : -3)}"${anker}>${t('verlauf.budget', { n: w.toLocaleString('de-DE') })}</text>`;
  const erster = werte[0], letzter = werte.at(-1);
  return `<path class="v-budget v-kcal" d="${d}L332 ${y(letzter)}"/>${schild(erster, 10)}${erster === letzter ? '' : schild(letzter, 330, ' text-anchor="end"')}`;
}

function diagramm(liste, tage, wahl, was, { hoehe, titel, punkteImmer, feld, budget }) {
  const x = (i) => 8 + i * 324 / (tage.length - 1);
  const linien = liste.map((r) => {
    const zeigen = punkteImmer || r.roh.filter((w) => w !== null).length < WENIGE;
    const vorgaben = r.id === 'kcal' ? budget : []; // das Budget gehört mit auf die Skala
    const da = [...r.werte, ...(zeigen ? r.roh : []), ...vorgaben].filter((w) => w !== null);
    if (!da.length) return '';
    const min = Math.min(...da), spanne = Math.max(...da) - min;
    const y = (w) => (spanne ? hoehe - 8 - (w - min) / spanne * (hoehe - 16) : hoehe / 2).toFixed(1);
    let d = '', offen = false;
    r.werte.forEach((w, i) => {
      // Gewogen und gemessen wird nicht täglich: diese Linien überbrücken Lücken, die anderen zeigen sie
      if (w === null) { offen = offen && (r.id === 'gewicht' || r.id === 'taille'); return; }
      d += `${offen ? 'L' : 'M'}${x(i).toFixed(1)} ${y(w)}`; offen = true;
    });
    // Datenpunkte sind die echten Tageswerte: in Woche und Monat, und wenn es nur wenige sind
    const punkte = zeigen ? r.roh.map((w, i) => (w === null ? '' : `<circle class="v-${r.id} v-ende" cx="${x(i).toFixed(1)}" cy="${y(w)}" r="${tage.length > 14 ? 2 : 3.5}"/>`)).join('') : '';
    const gewaehlt = r.werte[wahl] === null ? '' : `<circle class="v-${r.id} v-ende" cx="${x(wahl)}" cy="${y(r.werte[wahl])}" r="4"/>`;
    const linie = vorgaben.length ? budgetLinie(vorgaben, x, y) : '';
    return `${linie}<path class="v-kurve v-${r.id}" d="${d}"/>${punkte}${gewaehlt}`;
  }).join('');
  const marken = punkteImmer || was.length < WENIGE ? was.map((e) => zeichen(e.art, x(tage.indexOf(e.tag)), hoehe + 9)).join('') : '';
  // Höchstens rund fünfzig Tippflächen, sonst trifft man bei langen Zeiträumen nichts
  const treffer = tage.filter((_, i) => i % feld === 0).map((d, k) => `<rect class="v-treffer" x="${x(k * feld) - 162 / (tage.length - 1)}" y="0" width="${324 * feld / (tage.length - 1)}" height="${hoehe + 18}" data-act="me:verlaufTag" data-tag="${tage[Math.min(tage.length - 1, k * feld + Math.floor(feld / 2))]}"/>`).join('');
  return `${titel ? `<p class="mute">${titel}</p>` : ''}<svg class="verlauf" viewBox="0 0 340 ${hoehe + 34}" role="img" aria-label="${t('verlauf.titel')}">
    <line class="v-gitter" x1="8" x2="332" y1="${hoehe}" y2="${hoehe}"/><line class="v-faden" x1="${x(wahl)}" x2="${x(wahl)}" y1="0" y2="${hoehe}"/>
    ${linien}${marken}<text x="8" y="${hoehe + 30}">${datum(tage[0], tage)}</text><text x="332" y="${hoehe + 30}" text-anchor="end">${datum(tage.at(-1), tage)}</text>${treffer}</svg>`;
}

// Über ein Jahr hinaus braucht das Datum die Jahreszahl
const datum = (d, tage) => (tage.length > 180 || d.slice(0, 4) !== heute().slice(0, 4) ? `${kurzesDatum(d)} ${d.slice(0, 4)}` : kurzesDatum(d));

export function verlaufKarte(state, ui = {}) {
  const art = ui.vZeit || 'woche', Z = ZEITRAEUME[art];
  const seite = Z.tage ? ui.vSeite || 0 : 0; // 0 ist der Zeitraum bis heute
  const tage = zeitraum(state, addTage(heute(), -seite * (Z.tage || 0)), art), glatt = !ui.vTageswerte && Z.schnitt > 1, aus = ui.vAus || AUS_ANFANGS;
  const alle = reihen(state, tage, { schnitt: glatt ? Z.schnitt : 1 }), an = alle.filter((r) => !aus.includes(r.id));
  const was = ereignisse(state, tage);
  const wahl = tage.includes(ui.vTag) ? tage.indexOf(ui.vTag) : tage.length - 1, tag = tage[wahl];
  const feld = Math.ceil(tage.length / 50);
  const umschalter = Object.keys(ZEITRAEUME).map((z) => pille('me:verlaufZeit', { z }, t('verlauf.zeit.' + z), z === art)).join('');
  const schalter = alle.map((r) => pille('me:verlaufReihe', { id: r.id }, `<i class="v-strich v-${r.id}"></i>${t('verlauf.' + r.id)}`, !aus.includes(r.id))).join('')
    + (Z.schnitt > 1 ? pille('me:verlaufGlatt', {}, t('verlauf.glatt.' + Z.schnitt), glatt) : '') + pille('me:verlaufEinzeln', {}, t('verlauf.einzeln'), ui.vEinzeln);
  const mass = { punkteImmer: Z.punkte, feld, budget: tage.map((d) => budgetAm(state, d)) };
  const leiste = Z.tage ? blaetterleiste(`${datum(tage[0], tage)} bis ${datum(tage.at(-1), tage)}`, 'me:verlaufBlaettern',
    { zurueck: 'verlauf.zurueck', vor: 'verlauf.vor', amAnfang: tage[0] <= ersterTag(state, heute()), amEnde: seite === 0 }) : '';
  const grafik = ui.vEinzeln
    ? an.map((r) => diagramm([r], tage, wahl, was, { ...mass, hoehe: 60, titel: t('verlauf.' + r.id) })).join('')
    : diagramm(an, tage, wahl, was, { ...mass, hoehe: 160 });
  const zahl = (r) => (r.werte[wahl] === null ? t('verlauf.leer') : t('verlauf.einheit.' + r.id, { n: r.werte[wahl].toLocaleString('de-DE', { maximumFractionDigits: STELLEN[r.id] }) }));
  const text = (e) => (e.art === 'extra' ? esc(e.text) : t('verlauf.ereignis.' + e.typ));
  return karte({ art: 'verlaufkarte', inhalt: `<h2>${t('verlauf.titel')}</h2><div class="mute">${t('verlauf.hinweis')}</div>
    <div class="mt8 verlaufzeit">${umschalter}</div><div class="mt8">${schalter}</div>${leiste}${grafik}
    <p><b>${datum(tag, tage)}</b></p>${an.map((r) => `<div class="row sp"><span><i class="v-strich v-${r.id}"></i>${t('verlauf.' + r.id)}</span><b>${zahl(r)}</b></div>`).join('')}
    ${was.filter((e) => Math.floor(tage.indexOf(e.tag) / feld) === Math.floor(wahl / feld)).map((e) => `<p class="mute">${text(e)}</p>`).join('')}
    <div class="mt8 mute">${t('verlauf.legende')}</div>` });
}

export const verlaufAktionen = {
  verlaufZeit: ({ setUi }, el) => setUi({ vZeit: el.dataset.z, vTag: null, vSeite: 0 }),
  verlaufBlaettern: ({ ui, setUi }, el) => setUi({ vSeite: Math.max(0, (ui.vSeite || 0) - Number(el.dataset.n)), vTag: null }),
  verlaufTag: ({ setUi }, el) => setUi({ vTag: el.dataset.tag }),
  verlaufReihe: ({ ui, setUi }, el) => {
    const id = el.dataset.id, aus = ui.vAus || AUS_ANFANGS;
    setUi({ vAus: aus.includes(id) ? aus.filter((x) => x !== id) : [...aus, id] });
  },
  verlaufGlatt: ({ ui, setUi }) => setUi({ vTageswerte: !ui.vTageswerte }),
  verlaufEinzeln: ({ ui, setUi }) => setUi({ vEinzeln: !ui.vEinzeln }),
};
