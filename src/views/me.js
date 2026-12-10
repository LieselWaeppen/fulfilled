// Ansicht "Ich": Gewicht (SI-7), Budget (SI-2), Strategien (ST-1), Hilfe (SI-6), Export/Import (QS-3), Darstellung.

import { t } from '../i18n/de.js';
import { CONFIG } from '../config.js';
import { esc, sheet, pille } from '../util/html.js';
import { pruefeBudget } from '../rules/budget.js';
import { ohneUntergrenze, gewichtsindex } from '../rules/gewichtsindex.js';
import { exportiere, importiere, ImportFehler, mitStartwerten } from '../store/store.js';
import { loescheAlleMedien } from '../util/medien.js';
import { heute, kurzesDatum, addTage } from '../util/date.js';
import { icon } from '../util/icons.js';
import { frage } from '../util/frage.js';

const TYPEN = ['glueck', 'fokus', 'beruhigen', 'energie', 'ersatzhandlung', 'ventil', 'wichtig', 'satz'];
const SITUATIONEN = ['abends', 'muede', 'stress', 'langeweile', 'heisshunger', 'unterwegs', 'kommentar'];

function gewichtKarte(state) {
  const ws = Object.entries(state.gewichte).sort();
  if (!state.settings.zeigeGewicht) {
    return `<div class="card"><h2>${icon('waage', { groesse: 22 })} ${t('me.gewicht')}</h2><div class="mute">${t('me.gewicht_aus')}</div><button class="ghost" style="margin-top:8px" data-act="me:gewichtAn">${t('me.gewicht_einblenden')}</button></div>`;
  }
  const letztes = ws.length ? ws.at(-1)[1] : null, start = ws.length ? ws[0][1] : null;
  const diff = letztes === null ? null : letztes - start;
  const grafik = ws.length > 1 ? (() => {
    const v = ws.map((x) => x[1]), mn = Math.min(...v) - 1, mx = Math.max(...v) + 1, W = 300, H = 90;
    const pts = ws.map((x, i) => [(i / (ws.length - 1)) * (W - 20) + 10, H - 8 - ((x[1] - mn) / (mx - mn)) * (H - 16)]);
    return `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="${t('me.verlauf')}" style="margin-top:10px"><polyline fill="none" style="stroke:var(--brand)" stroke-width="2.5" points="${pts.map((p) => p.join(',')).join(' ')}"/>${pts.map((p) => `<circle cx="${p[0]}" cy="${p[1]}" r="3.5" style="fill:var(--brand)"/>`).join('')}</svg>`;
  })() : '';
  const fmt = (x) => String(x).replace('.', ',');
  return `<div class="card"><div class="row sp"><h2 style="margin:0">${icon('waage', { groesse: 22 })} ${t('me.gewicht')}</h2><button class="link" data-act="me:gewichtAus">${t('me.gewicht_ausblenden')}</button></div>
    <div class="row" style="margin-top:8px"><input id="w" type="number" step="0.1" inputmode="decimal" placeholder="${t('me.kg_heute')}" aria-label="${t('me.kg_heute')}"><button data-act="me:gewichtSpeichern">${t('me.speichern')}</button></div>
    ${letztes !== null ? `<div class="row sp" style="margin-top:12px;text-align:center"><div><b>${fmt(start)} kg</b><div class="mute">${t('me.start')}</div></div><div><b>${fmt(letztes)} kg</b><div class="mute">${t('me.aktuell')}</div></div><div><b>${state.settings.zielgewicht ? fmt(state.settings.zielgewicht) + ' kg' : '–'}</b><div class="mute">${t('me.ziel')}</div></div><div><b>${(diff > 0 ? '+' : '') + fmt(Math.round(diff * 10) / 10)} kg</b><div class="mute">${t('me.differenz')}</div></div></div>` : `<div class="mute" style="margin-top:8px">${t('me.gewicht_leer')}</div>`}
    ${grafik}${ws.slice(-5).reverse().map(([d, v]) => `<div class="entry"><span class="grow mute">${kurzesDatum(d)}</span><b>${fmt(v)} kg</b></div>`).join('')}</div>`;
}

function strategieKarte(state, inhalte) {
  const eigeneTitel = new Set(state.strategien.map((s) => s.titel));
  const ideen = inhalte.ideen.filter((i) => !eigeneTitel.has(i.titel)).slice(0, 6);
  const gruppen = TYPEN.map((ty) => {
    const l = state.strategien.filter((s) => s.typ === ty);
    if (!l.length) return '';
    return `<h3 style="margin-top:12px">${t('typ.s.' + ty)}</h3>` + l.map((s) => `<div class="entry"><div class="grow"><b>${s.favorit ? icon('stern', { groesse: 14, klasse: 'nackt' }) + ' ' : ''}${esc(s.titel)}</b><div class="mute">${s.dauer_min ? s.dauer_min + ' min' : ''}${s.situationen?.length ? ' · ' + s.situationen.map((x) => t('sit.' + x)).join(', ') : ''}</div></div><button class="link" data-act="me:strategieBearbeiten" data-id="${esc(s.id)}">${t('me.bearbeiten')}</button></div>`).join('');
  }).join('');
  return `<div class="card"><h2>${icon('blatt', { groesse: 22 })} ${t('me.strategien')}</h2><div class="mute">${t('me.strategien_text')}</div>${gruppen || `<div class="mute" style="margin-top:8px">${t('me.strategien_leer')}</div>`}
    <button class="ghost block" style="margin-top:10px" data-act="me:strategieNeu">${t('me.strategie_neu')}</button>
    ${ideen.length ? `<h3 style="margin-top:14px">${t('me.ideen')}</h3><div>${ideen.map((i) => pille('me:ideeNehmen', { id: i.id }, '+ ' + esc(i.titel), false)).join('')}</div>` : ''}</div>`;
}

export function render({ state, inhalte }) {
  const hi = CONFIG.hilfe;
  return `${gewichtKarte(state)}
  <div class="card"><h2>${t('me.budget')}</h2>
    <label for="budget">${t('me.budget_label')}</label><div class="row"><input id="budget" type="number" inputmode="numeric" value="${state.settings.budget}"><button data-act="me:budgetSpeichern">${t('me.speichern')}</button></div>
    <label for="groesse">${t('me.groesse')}</label><input id="groesse" type="number" inputmode="numeric" min="100" max="240" value="${state.settings.koerpergroesse ?? ''}" data-input="me:groesse" data-on="change">
    ${ohneUntergrenze(state) ? `<div class="mute" style="margin-top:6px">${t('me.ohne_schwelle')}</div>` : ''}
    <label for="ziel">${t('me.zielgewicht')}</label><input id="ziel" type="number" step="0.1" inputmode="decimal" value="${state.settings.zielgewicht ?? ''}" data-input="me:ziel" data-on="change"></div>
  ${strategieKarte(state, inhalte)}
  <div class="card"><h2>${t('me.hilfe')}</h2><p style="margin:6px 0">${t('me.hilfe_text')}</p><p style="margin:6px 0"><b>${esc(hi.name)}</b><br>${esc(hi.telefon)} · ${esc(hi.zeiten)}<br><span class="mute">${esc(hi.kosten)}</span></p>
    <div class="mute">${t('me.hilfe_quelle')} <a href="${esc(hi.quelle)}" target="_blank" rel="noopener">${t('me.hilfe_seite')}</a>, ${t('me.geprueft')} ${esc(hi.geprueft)}.</div></div>
  <div class="card"><h2>${t('me.reihenfolge')}</h2><div class="mute">${t('me.reihenfolge_text')}</div>
    <div style="margin-top:8px">${['zufall', 'fest'].map((m) => pille('me:reihenfolge', { m }, t('me.reihenfolge.' + m), state.settings.reihenfolge === m)).join('')}</div>
    <div class="row wrap" style="margin-top:8px"><button class="ghost" data-act="me:neuMischen">${t('me.neu_mischen')}</button></div></div>
  <div class="card"><h2>${t('me.darstellung')}</h2><div>${['auto', 'hell', 'dunkel'].map((m) => pille('me:modus', { m }, t('modus.' + m), state.settings.modus === m)).join('')}</div></div>
  <div class="card"><h2>${t('me.daten')}</h2><div class="mute">${t('me.daten_text')}</div>
    <div class="row wrap" style="margin-top:10px"><button class="ghost" data-act="me:export">${t('me.export')}</button><label class="pill" style="margin:0">${t('me.import')}<input type="file" accept="application/json,.json" data-input="me:import" data-on="change" style="display:none"></label></div>
    <div style="margin-top:12px"><button class="danger" data-act="me:loeschen">${t('me.alles_loeschen')}</button></div></div>
  <div class="card"><h2>${t('me.test')}</h2><div class="mute">${t('me.test_text')}</div>
    <div class="row wrap" style="margin-top:8px"><button class="ghost" data-act="me:testNaechste">${t('me.test_naechste')}</button></div></div>
  <p class="mute" style="padding:0 6px">${t('me.kein_rat')}</p>`;
}

export function renderModal({ state, ui }) {
  const m = ui.modal;
  const s = m.s;
  const body = `<label for="st">${t('me.s_titel')}</label><input id="st" value="${esc(s.titel)}">
    <label>${t('me.s_typ')}</label><div>${TYPEN.map((ty) => pille('me:sTyp', { t: ty }, t('typ.s.' + ty), s.typ === ty)).join('')}</div>
    <label for="sd">${t('me.s_dauer')}</label><input id="sd" type="number" inputmode="numeric" value="${s.dauer_min ?? ''}">
    <label>${t('me.s_situationen')}</label><div>${SITUATIONEN.map((x) => pille('me:sSit', { s: x }, t('sit.' + x), s.situationen.includes(x))).join('')}</div>
    <label for="sn">${t('me.s_notiz')}</label><textarea id="sn">${esc(s.notiz || '')}</textarea>
    <label class="row" style="color:var(--ink)"><input type="checkbox" id="sf" style="width:auto" ${s.favorit ? 'checked' : ''}> ${t('me.s_favorit')}</label>
    <div class="row wrap" style="margin-top:12px"><button class="grow" data-act="me:sSpeichern">${t('me.speichern')}</button>${m.neu ? '' : `<button class="danger" data-act="me:sLoeschen">${t('me.loeschen')}</button>`}</div>`;
  return sheet(m.neu ? t('me.strategie_neu') : t('me.strategie_bearbeiten'), body, 'me:schliessen');
}

function lesen(ui) { // aktuelle Formularwerte in den Entwurf übernehmen
  const s = ui.modal.s;
  s.titel = document.getElementById('st').value;
  s.dauer_min = document.getElementById('sd').value === '' ? null : +document.getElementById('sd').value;
  s.notiz = document.getElementById('sn').value;
  s.favorit = document.getElementById('sf').checked;
}

export const actions = {
  gewichtSpeichern: ({ store, toast }) => {
    const v = parseFloat(document.getElementById('w').value.replace(',', '.'));
    if (!(v > 20 && v < 400)) { toast(t('me.gewicht_ungueltig')); return; }
    store.update((s) => { s.gewichte[heute()] = v; });
  },
  gewichtAus: ({ store }) => store.update((s) => { s.settings.zeigeGewicht = false; }),
  gewichtAn: ({ store }) => store.update((s) => { s.settings.zeigeGewicht = true; }),
  budgetSpeichern: async ({ store, state, toast }) => {
    const v = +document.getElementById('budget').value;
    const frei = ohneUntergrenze(state);
    const p = pruefeBudget(v, { ohneUntergrenze: frei });
    if (!p.gueltig) { toast(t('me.budget_ungueltig', { min: frei ? CONFIG.budget.minOhneUntergrenze : CONFIG.budget.min, max: CONFIG.budget.max })); return; }
    if (p.warnung && !(await frage(t('budget.warnung', { schwelle: CONFIG.budget.warnschwelle }), { ja: t('frage.speichern') }))) return;
    store.update((s) => { s.settings.budget = v; });
    toast(t('me.gespeichert'));
  },
  reihenfolge: ({ store }, el) => store.update((s) => { s.settings.reihenfolge = el.dataset.m; }),
  neuMischen: ({ store, toast }) => { store.update((s) => { s.settings.seed = Math.floor(Math.random() * 2 ** 31) + 1; }); toast(t('me.gemischt')); },
  // Zum Testen: heutige Erledigungen auf gestern setzen, damit sofort die nächste Aufgabe, Lektion und Challenge-Stufe kommt
  testNaechste: ({ store, toast }) => {
    const t0 = heute(), gestern = addTage(t0, -1);
    store.update((s) => {
      for (const [k, d] of Object.entries(s.fortschritt.programm.erledigt)) if (d === t0) s.fortschritt.programm.erledigt[k] = gestern;
      for (const [k, d] of Object.entries(s.fortschritt.lektionen)) if (d === t0) s.fortschritt.lektionen[k] = gestern;
      const a = s.fortschritt.challenges.aktiv;
      if (a) for (const [k, d] of Object.entries(a.done)) if (d === t0) a.done[k] = gestern;
      s.lernpfad.spaeter = null;
    });
    toast(t('me.test_weiter'));
  },
  modus: ({ store }, el) => store.update((s) => { s.settings.modus = el.dataset.m; }),
  strategieNeu: ({ setUi }) => setUi({ modal: { von: 'me', neu: true, s: { id: 's-' + Date.now().toString(36), titel: '', typ: 'glueck', situationen: [], dauer_min: null, notiz: '', herkunft: 'eigen', favorit: false, nutzungen: [] } } }),
  strategieBearbeiten: ({ state, setUi }, el) => setUi({ modal: { von: 'me', neu: false, s: structuredClone(state.strategien.find((x) => x.id === el.dataset.id)) } }),
  ideeNehmen: ({ store, inhalte, toast }, el) => {
    const i = inhalte.ideen.find((x) => x.id === el.dataset.id);
    store.update((s) => { s.strategien.push({ id: 's-' + Date.now().toString(36), titel: i.titel, typ: i.typ, situationen: i.situationen, dauer_min: i.dauer_min, notiz: '', herkunft: 'vorschlag', favorit: false, nutzungen: [] }); });
    toast(t('me.uebernommen'));
  },
  sTyp: ({ ui, setUi }, el) => { lesen(ui); ui.modal.s.typ = el.dataset.t; setUi({ modal: ui.modal }); },
  sSit: ({ ui, setUi }, el) => {
    lesen(ui);
    const l = ui.modal.s.situationen, x = el.dataset.s;
    ui.modal.s.situationen = l.includes(x) ? l.filter((y) => y !== x) : [...l, x];
    setUi({ modal: ui.modal });
  },
  sSpeichern: ({ store, ui, setUi, toast }) => {
    lesen(ui);
    const s = ui.modal.s;
    if (!s.titel.trim()) { toast(t('me.s_titel_fehlt')); return; }
    store.update((st) => {
      const i = st.strategien.findIndex((x) => x.id === s.id);
      if (i >= 0) st.strategien[i] = { ...s, titel: s.titel.trim() }; else st.strategien.push({ ...s, titel: s.titel.trim() });
    }, { silent: true });
    setUi({ modal: null });
  },
  sLoeschen: async ({ store, ui, setUi }) => {
    const id = ui.modal.s.id;
    if (!(await frage(t('me.s_loeschen_frage'), { ja: t('frage.loeschen'), gefahr: true }))) return;
    store.update((st) => { st.strategien = st.strategien.filter((x) => x.id !== id); }, { silent: true });
    setUi({ modal: null });
  },
  schliessen: ({ setUi }) => setUi({ modal: null }),
  export: ({ state, toast }) => {
    const blob = new Blob([exportiere(state)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `fulfilled-${heute()}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
    toast(t('me.exportiert'));
  },
  loeschen: async ({ store, toast }) => {
    if (!(await frage(t('me.loeschen_1'), { ja: t('frage.weiter') }))) return;
    if (!(await frage(t('me.loeschen_2'), { ja: t('frage.loeschen'), gefahr: true }))) return;
    store.zuruecksetzen();
    loescheAlleMedien().catch(() => {});
    store.ersetze(mitStartwerten(store.get(), heute()));
    toast(t('me.geloescht'));
  },
};

export const inputs = {
  groesse: ({ store, toast }, el) => {
    const v = el.value === '' ? null : Math.round(Number(el.value.replace(',', '.')));
    if (v !== null && !(v >= 100 && v <= 240)) { toast(t('me.groesse_ungueltig')); return; }
    store.update((s) => { s.settings.koerpergroesse = v; });
  },
  ziel: ({ store }, el) => store.update((s) => { s.settings.zielgewicht = el.value ? +el.value.replace(',', '.') : null; }, { silent: true }),
  import: ({ store, toast }, el) => {
    const datei = el.files?.[0];
    if (!datei) return;
    datei.text().then(async (text) => {
      try {
        const neu = importiere(text);
        if (!(await frage(t('me.import_frage'), { ja: t('frage.ersetzen') }))) return;
        store.ersetze(mitStartwerten(neu, heute()));
        toast(t('me.importiert'));
      } catch (e) {
        toast(e instanceof ImportFehler ? t('import.fehler.' + e.code) : t('import.fehler.unbekannt'));
      }
    });
  },
};
