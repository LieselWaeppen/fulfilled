// Lebensmittel finden und als Zeile zeigen.

import { t } from '../i18n/de.js';
import { esc, ampelZeichen } from '../util/html.js';
import { ampel } from '../rules/ampel.js';
import { quelleKurz, alsBarcode } from '../rules/offsuche.js';
import { blsLebensmittel } from '../rules/bls.js';
import { normal } from '../util/text.js';

export const WARUM = ['hunger', 'appetit', 'stress', 'langeweile', 'gesellschaft', 'belohnung', 'gewohnheit'];

/** Portionsname mit seiner Menge, denn „Portion“ kann alles heißen. Steht die Menge schon im Namen, bleibt er.
 * Pauschalen (D-279) zeigen kein Gewicht, ihre Gramm sind nur Rechengröße. */
export const portionText = (p, einheit, pauschal = false) => (pauschal || new RegExp(`(^|[^\\d,.])${p.menge} ?${einheit}\\b`).test(p.label) ? p.label : `${p.label} (${String(p.menge).replace('.', ',')} ${einheit})`);

export const NAEHRSTOFFE = [['ballaststoffe', 'g'], ['eiweiss', 'g'], ['kalzium', 'mg'], ['eisen', 'mg'], ['magnesium', 'mg'], ['kalium', 'mg']];

export const passt = (f, q) => normal(f.name).includes(q) || (f.synonyme || []).some((s) => normal(s).includes(q))
  || (f.quelle?.typ === 'bls' && !!f.quelle.beschreibung && normal(f.quelle.beschreibung).includes(q)) || (!!f.quelle?.code && f.quelle.code === alsBarcode(q));

export function naehrstoffZeile(f, gramm) {
  if (!f.naehrstoffe) return `<div class="mute">${t('naehr.keine')}</div>`;
  const teile = NAEHRSTOFFE.map(([k, einheit]) => {
    const v = f.naehrstoffe[k];
    return `${t('naehr.' + k)} ${v === null || v === undefined ? '–' : String(Math.round((v * gramm) / 10) / 10).replace('.', ',') + ' ' + einheit}`;
  });
  return `<div class="mute">${t('naehr.pro_menge', { g: Math.round(gramm) })}: ${teile.join(' · ')}</div>`;
}

// Die BLS-Zeilen werden erst beim ersten Gebrauch ausgepackt und dann behalten
export const blsSpeicher = new WeakMap();

export function bls(inhalte) {
  if (!inhalte.bls) return [];
  if (!blsSpeicher.has(inhalte.bls)) blsSpeicher.set(inhalte.bls, blsLebensmittel(inhalte.bls, normal));
  return blsSpeicher.get(inhalte.bls);
}

export function alleLebensmittel(state, inhalte, online = []) {
  return [...state.eigeneLebensmittel, ...inhalte.lebensmittel, ...online.filter((o) => !state.eigeneLebensmittel.some((e) => e.id === o.id))];
}

// Zum Nachschlagen einer Id: auch BLS-Einträge
export const findeLebensmittel = (state, inhalte, id, online) => alleLebensmittel(state, inhalte, online).find((x) => x.id === id) || bls(inhalte).find((x) => x.id === id);

export const lizenzLink = () => `<a href="https://opendatacommons.org/licenses/odbl/1-0/" target="_blank" rel="noopener noreferrer">${t('quelle.lizenz')}</a>`;

/** Quellenzeile unter dem Lebensmittel: woher die Werte stammen. */
export function quellenZeile(f) {
  const q = f.quelle;
  if (q?.typ === 'off' && /^https:\/\//.test(q.url)) return `${t('quelle.off')} <a href="${esc(q.url)}" target="_blank" rel="noopener noreferrer">${t('quelle.produkt')}</a> · ${lizenzLink()}`;
  if (q?.typ === 'usda') return t('quelle.usda');
  if (q?.typ === 'bls') return `${t('quelle.bls')} <a href="https://doi.org/10.25826/Data20251217-134202-0" target="_blank" rel="noopener noreferrer">${t('quelle.bls_daten')}</a> · <a href="https://creativecommons.org/licenses/by/4.0/deed.de" target="_blank" rel="noopener noreferrer">CC BY 4.0</a>`;
  if (f.eigen) return t('quelle.eigen');
  return t('quelle.schaetzung');
}

export function foodZeile(f) {
  const p = f.portionen[0], kcal = (q) => Math.round((f.kcal100 * q.menge) / 100);
  const spanne = f.pauschal ? `${kcal(p)}–${kcal(f.portionen.at(-1))}` : kcal(p);
  return `<button class="food" data-act="diary:waehle" data-id="${esc(f.id)}">${ampelZeichen(ampel(f.kcal100, f.art))}<span class="grow"><b>${esc(f.name)}</b><div class="mute">${f.pauschal ? '' : `${esc(p.label)} · `}<span class="m0 tag">${esc(quelleKurz(f))}</span></div></span><span>${spanne} kcal</span></button>`;
}
