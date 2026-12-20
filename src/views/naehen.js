// Ansicht "Nähen" (Issue #39, D-253): Alltag einmal beschreiben, dann Stücke je Situation. Die Stimmung wird nicht gemerkt.

import { t } from '../i18n/de.js';
import { esc, pille } from '../util/html.js';
import { seitenkopf, karte, knopf } from '../util/ui.js';
import { icon } from '../util/icons.js';
import { naehVorschlaege } from '../rules/naehen.js';

const MAX_NAME = 40;
const FARBE_STIMMUNG = { sicher: 'eher dunkel', neugierig: 'ein ungewohnter Ton', verspielt: 'eine Stufe kräftiger' };
const EINFACH = ['koennen'];

const frage = (titel, f, liste, gewaehlt) => `<label>${titel}</label><div>${liste.map((a) => pille('naehen:antwort', { f, a: a.id }, esc(a.name), gewaehlt.includes(a.id))).join('')}</div>`;
const eingabe = (id, ui, platzhalter, act) => `<div class="row mt8"><input id="${id}" maxlength="${MAX_NAME}" autocomplete="off" data-input="naehen:entwurf" data-k="${id}" value="${esc(ui.naehEntwurf?.[id] || '')}" placeholder="${platzhalter}" aria-label="${platzhalter}"><button class="ghost" data-act="${act}">${t('naehen.dazu')}</button></div>`;

function fragenKarte(state, N) {
  const n = state.naehen;
  return `${frage(t('naehen.situationen'), 'situationen', N.situationen, n.situationen)}
    ${frage(t('naehen.wetter'), 'wetter', N.wetter, n.wetter)}
    ${frage(t('naehen.koennen'), 'koennen', N.koennen, n.koennen)}`;
}

function stueckZeilen(s, stimmung) {
  const c = (name, text, an) => `<div${an ? ' class="frisch"' : ''}><b>${name}:</b> ${esc(text)}</div>`;
  return `${s.gruppen.map((g) => `<div class="entry"><div class="grow"><h3 class="m0">${esc(g.situationen.map((x) => x.name).join(', '))}</h3>
      <div><b>${t('naehen.schnitt')}</b> ${esc(g.schnitt)}</div><div><b>${t('naehen.material')}</b> ${esc(g.material)}</div>
      <div><b>${t('naehen.farbe')}</b> ${esc(g.situationen.map((x) => (g.situationen.length > 1 ? `${x.name}: ${x.farbe}` : x.farbe)).join(' · '))}${stimmung ? `, ${FARBE_STIMMUNG[stimmung]}` : ''}</div></div></div>`).join('')}
    <div class="mt8">${s.zeilen.map((z) => `<div>${esc(z.text)}<span class="mute">, ${t('naehen.weil')} ${esc(z.weil)}</span></div>`).join('')}</div>
    <div class="mt8">${c('Comfort', s.comfort, false)}${c('Confidence', s.confidence, stimmung === 'sicher')}${c('Creativity', s.creativity, stimmung === 'verspielt')}
    ${stimmung === 'neugierig' ? c(t('naehen.mal_anders'), s.neugier, true) : ''}</div>`;
}

export function render({ state, inhalte, ui }) {
  const N = inhalte.naehen, n = state.naehen;
  const vorschlaege = naehVorschlaege(N, state);
  const offen = new Set(ui.naehOffen || (vorschlaege[0] ? [vorschlaege[0].id] : []));
  const fragenOffen = ui.naehFragen ?? !n.situationen.length;
  const liste = vorschlaege.map((s) => `<button class="mt12 s-links ghost block row sp" data-act="naehen:stueck" data-id="${esc(s.id)}" aria-expanded="${offen.has(s.id)}"><b>${esc(s.name)}</b><span class="mute">${s.aufwand ? t('naehen.aufwand.' + s.aufwand) + ' ' : ''}${icon(offen.has(s.id) ? 'pfeil_hoch' : 'pfeil_runter', { groesse: 16, klasse: 'nackt' })}</span></button>
    ${offen.has(s.id) ? stueckZeilen(s, ui.naehStimmung) + knopf('naehen:weg', t('naehen.weg'), { art: 'link', daten: { id: s.id } }) : ''}`).join('');
  const namen = new Map([...N.stuecke, ...n.eigeneStuecke].map((s) => [s.id, s.name]));
  return seitenkopf(t('naehen.titel'), { symbol: 'blatt', inhalt: `<p class="mv8 mute">${t('naehen.text')}</p>
      <button class="link" data-act="naehen:fragen" aria-expanded="${fragenOffen}">${t(fragenOffen ? 'naehen.fragen_zu' : 'naehen.fragen_auf')}</button>${fragenOffen ? fragenKarte(state, N) : ''}` })
    + karte({ inhalt: `<h2>${t('naehen.vorschlaege')}</h2>
      ${n.situationen.length ? `<p class="mute">${t('naehen.immer')}</p><div class="mute">${t('naehen.stimmung')}</div><div>${N.stimmungen.map((x) => pille('naehen:stimmung', { s: x.id }, esc(x.name), ui.naehStimmung === x.id)).join('')}</div>${liste}` : `<p class="mute">${t('naehen.noch_offen')}</p>`}
      <label class="mt12">${t('naehen.eigenes_stueck')}</label>${eingabe('naehStueck', ui, t('naehen.eigenes_stueck_platzhalter'), 'naehen:stueckDazu')}
      ${n.weg.length ? `<div class="mt8 mute">${t('naehen.weggenommen')}</div><div>${n.weg.map((id) => pille('naehen:zurueck', { id }, esc(namen.get(id) || id), false)).join('')}</div>` : ''}
      <p class="mute">${t('naehen.hinweis')}</p>` });
}

export function renderModal() { return ''; }

const umschalten = (liste, x) => (liste.includes(x) ? liste.filter((y) => y !== x) : [...liste, x]);
/** Legt aus einem Textfeld etwas Eigenes an; leer passiert nichts. */
function anlegen({ store, ui, zeichne }, feld, fn) {
  const name = (ui.naehEntwurf?.[feld] || '').trim().slice(0, MAX_NAME);
  if (!name) return;
  ui.naehEntwurf = { ...ui.naehEntwurf, [feld]: '' };
  store.update((s) => fn(s.naehen, name, `ep${Date.now().toString(36)}`), { silent: true });
  zeichne();
}

export const actions = {
  antwort: ({ store, ui }, el) => {
    ui.naehFragen = true; // wer gerade antwortet, behält die Fragen offen (sonst klappen sie nach der ersten Antwort zu)
    store.update((s) => {
      const { f, a } = el.dataset;
      s.naehen[f] = EINFACH.includes(f) ? (s.naehen[f].includes(a) ? [] : [a]) : umschalten(s.naehen[f], a);
    });
  },
  fragen: ({ state, ui, setUi }) => setUi({ naehFragen: !(ui.naehFragen ?? !state.naehen.situationen.length) }),
  stimmung: ({ ui, setUi }, el) => setUi({ naehStimmung: ui.naehStimmung === el.dataset.s ? null : el.dataset.s }),
  stueck: ({ state, inhalte, ui, setUi }, el) => {
    const erstes = naehVorschlaege(inhalte.naehen, state)[0]?.id;
    setUi({ naehOffen: umschalten(ui.naehOffen || (erstes ? [erstes] : []), el.dataset.id) });
  },
  weg: ({ store }, el) => store.update((s) => { s.naehen.weg = umschalten(s.naehen.weg, el.dataset.id); }),
  zurueck: ({ store }, el) => store.update((s) => { s.naehen.weg = s.naehen.weg.filter((x) => x !== el.dataset.id); }),
  stueckDazu: (c) => anlegen(c, 'naehStueck', (n, name, id) => { n.eigeneStuecke.push({ id, name }); c.ui.naehOffen = [id]; }),
};

export const inputs = {
  entwurf: ({ ui }, el) => { ui.naehEntwurf = { ...ui.naehEntwurf, [el.dataset.k]: el.value }; },
};
