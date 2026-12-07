// "Mein Weg": Fortschritt je Bereich und das eigene Denken im Verlauf (docs/13).

import { t } from '../i18n/de.js';
import { esc } from '../util/html.js';
import { heute, kurzesDatum } from '../util/date.js';
import { simuliere, fertigeBausteine, programmtag, bereicheVon, bereichName, SCHWELLE, ANKOMMEN } from '../rules/lernpfad.js';
import { neuerStart } from './start.js';

const balken = (n, von) => `<div class="punkte" aria-hidden="true">${Array.from({ length: von }, (_, i) => `<i class="${i < n ? 'f' : ''}"></i>`).join('')}</div>`;

export function render({ state, inhalte }) {
  const E = inhalte.einstieg, L = state.lernpfad, programm = state.fortschritt.programm;
  const fertig = fertigeBausteine(programm);
  const { stand } = simuliere(L, bereicheVon(inhalte), fertig);
  // Solange noch keine Themenwoche abgeschlossen ist, wären Zähler und Balken leer: dann Startpunkt und Ausblick zeigen
  const anfang = fertig === 0;
  const vorrang = L.quiz.at(-1)?.fokus || [];
  const start = L.quiz[0]?.stufen || {};
  const zahl = (n, key) => `<div style="text-align:center" class="grow"><b style="font-size:22px">${n}</b><div class="mute">${t(key)}</div></div>`;
  const bereiche = bereicheVon(inhalte).map((id) => {
    const z = stand[id], von = start[id] || 1;
    const seit = z.stufe > von ? ' · ' + t('weg.gestartet', { name: esc(E.stufen[von - 1].name) }) : '';
    const naechste = z.stufe < 4
      ? `${balken(Math.min(z.schritte, SCHWELLE), SCHWELLE)}<div class="mute">${t('weg.zur_naechsten', { n: Math.min(z.schritte, SCHWELLE), m: SCHWELLE, name: esc(E.stufen[z.stufe].name) })}</div>` : '';
    const marke = vorrang.includes(id) ? ` <span class="tag">${t('start.vorrang')}</span>` : '';
    if (anfang) return `<div class="entry"><div class="grow"><b>${esc(bereichName(inhalte, id))}</b>${marke}<div class="mute">${esc(E.stufen[z.stufe - 1].name)}: ${esc(E.stufen[z.stufe - 1].bedeutet)}</div></div></div>`;
    return `<div class="entry"><div class="grow"><b>${esc(bereichName(inhalte, id))}</b>${marke}<div class="mute">${esc(E.stufen[z.stufe - 1].name)}${seit} · ${t('weg.wochen', { n: z.wochen })}</div>${naechste}</div></div>`;
  }).join('');

  const tag = programmtag(programm, heute());
  const ausblick = anfang ? `<div class="card"><h2>${t('weg.kommt')}</h2><p class="mute">${tag <= ANKOMMEN ? t('weg.ankommen', { n: tag, m: ANKOMMEN }) : t('weg.erste_woche')}</p>
    ${simuliere(L, bereicheVon(inhalte), 8).folge.map((b) => `<div class="entry"><span class="mute">${t('start.woche', { n: b.i + 5 })}</span><span class="grow">${esc(bereichName(inhalte, b.bereich))}</span></div>`).join('')}</div>` : '';

  const runden = L.saetze;
  const verlauf = runden.length ? inhalte.rueckblick.satzanfaenge.map((s, i) =>
    `<div style="margin:12px 0"><b>${esc(s)}</b>${runden.map((r) => `<div class="entry"><span class="mute">${kurzesDatum(r.datum)}</span><span class="grow">${esc(r.antworten[i] || '–')}</span></div>`).join('')}</div>`).join('')
    : `<div class="mute">${t('weg.noch_keine_saetze')}</div>`;

  const rueck = L.rueckblicke.slice(-5).reverse().map((r) =>
    `<div class="entry"><span class="mute">${kurzesDatum(r.datum)}</span><span class="grow">${esc(inhalte.rueckblick.felder.map((f) => r.antworten[f.id]).filter(Boolean).join(' · ') || '–')}</span></div>`).join('');

  return `<div class="card"><div class="row sp"><h2 style="margin:0">${t('weg.titel')}</h2><button class="link" data-act="main:nav" data-v="home">${t('plan.zurueck')}</button></div>
    <div class="row" style="margin-top:10px">${zahl(Object.keys(programm.erledigt).length, 'weg.aufgaben')}${zahl(L.buehne.filter((x) => !x.zu).length, 'weg.buehnen')}${zahl(L.rueckblicke.length, 'weg.rueckblicke')}</div></div>
    ${ausblick}
    <div class="card"><h2>${t(anfang ? 'weg.startpunkt' : 'weg.bereiche')}</h2>${bereiche}<p class="mute">${t('weg.kein_koennen')}</p></div>
    <div class="card"><h2>${t('weg.denken')}</h2>${verlauf}</div>
    ${rueck ? `<div class="card"><h2>${t('weg.rueck_titel')}</h2>${rueck}</div>` : ''}
    <button class="block ghost" data-act="weg:quiz">${t('weg.quiz_nochmal')}</button>`;
}

export function renderModal() { return ''; }

// Ohne vollständiges Quiz gibt es noch keinen Weg: dorthin weiterleiten, an die offene Stelle
export function nachRender({ state, setUi }) {
  if (state.lernpfad.quiz.length) return;
  setUi({ ansicht: 'start', modal: null, start: neuerStart(state) });
  window.scrollTo(0, 0);
}

export const actions = {
  quiz: ({ state, setUi }) => { setUi({ ansicht: 'start', modal: null, start: neuerStart(state) }); window.scrollTo(0, 0); },
};
