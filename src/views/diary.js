// Ansicht "Tagebuch": Mahlzeiten, Einträge, Hinzufügen (Suche, Portion, "Warum esse ich?"), eigene Lebensmittel.

import { t } from '../i18n/de.js';
import { esc, ampelZeichen, ampelBalken, legende, sheet, pille } from '../util/html.js';
import { ampel, verteilung } from '../rules/ampel.js';
import { addTage, heute, langesDatum } from '../util/date.js';
import { icon } from '../util/icons.js';
import { frage } from '../util/frage.js';
import { offUrl, trefferAusAntwort, quelleKurz } from '../rules/offsuche.js';
import { haeufigkeit, istOft, sortiere, planIds } from '../rules/haeufig.js';
import { aendere, mengenText, EintragFehler, MAX_MENGE } from '../rules/eintrag.js';
import { naehrBeet, anregungen, AB_TAGEN } from '../rules/naehrbeet.js';
import { monatVon } from '../rules/saison.js';

const MAHLZEITEN = ['fr', 'mi', 'ab', 'sn'];
const WARUM = ['hunger', 'appetit', 'stress', 'langeweile', 'gesellschaft', 'belohnung', 'gewohnheit'];
const FAKTOREN = [0.5, 1, 1.5, 2, 3];
const NAEHRSTOFFE = [['ballaststoffe', 'g'], ['eiweiss', 'g'], ['kalzium', 'mg'], ['eisen', 'mg'], ['magnesium', 'mg'], ['kalium', 'mg']];

// Suche ohne Groß-/Kleinschreibung und ohne Umlaute: "kase" findet "Käse"
export const normal = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ß/g, 'ss');
const passt = (f, q) => normal(f.name).includes(q) || (f.synonyme || []).some((s) => normal(s).includes(q));

function naehrstoffZeile(f, gramm) {
  if (!f.naehrstoffe) return `<div class="mute">${t('naehr.keine')}</div>`;
  const teile = NAEHRSTOFFE.map(([k, einheit]) => {
    const v = f.naehrstoffe[k];
    return `${t('naehr.' + k)} ${v === null || v === undefined ? '–' : String(Math.round((v * gramm) / 10) / 10).replace('.', ',') + ' ' + einheit}`;
  });
  return `<div class="mute">${t('naehr.pro_menge', { g: Math.round(gramm) })}: ${teile.join(' · ')}</div>`;
}

/** Die letzten sieben Tage: eine Pflanze je Nährstoff; antippen zeigt, wo mehr davon steckt. Unabhängig vom gewählten Tag. */
function beetKarte(state, inhalte, ui) {
  const { tage, pflanzen: beet } = naehrBeet(state.eintraege, heute(), [...inhalte.lebensmittel, ...state.eigeneLebensmittel]);
  const rahmen = (inhalt) => `<div class="card naehrkarte"><h2>${t('naehrbeet.titel')}</h2>${inhalt}</div>`;
  if (!beet.length) return rahmen(`<p class="mute" style="margin-bottom:0">${t('naehrbeet.waechst_noch', { n: AB_TAGEN, m: tage })}</p>`);
  const offen = beet.find((x) => x.id === ui.naehrOffen);
  const pflanzen = beet.map((x) => `<button class="pflanze ${x.groesse}" data-act="diary:pflanze" data-id="${x.id}" aria-expanded="${offen === x}" aria-label="${x.name}: ${t('naehrbeet.' + x.groesse)}">${icon('spross', { klasse: 'nackt' })}<span>${x.name}</span></button>`).join('');
  let info = `<p class="mute">${t('naehrbeet.tipp')}</p>`;
  if (offen) {
    const P = state.planer;
    const tipps = offen.groesse === 'voll' ? [] : anregungen(offen.id, inhalte.lebensmittel, { form: P.form, ausgeschlossen: P.ausgeschlossen, monat: P.saison !== false ? monatVon(heute()) : undefined });
    const satz = offen.groesse === 'voll' ? t('naehrbeet.genug') : tipps.length ? t('naehrbeet.mehr', { liste: tipps.map((n) => `<b>${esc(n)}</b>`).join(` ${t('naehrbeet.oder')} `) }) : '';
    info = `<div class="quote" role="status"><b>${offen.name}: ${t('naehrbeet.' + offen.groesse)}.</b> ${satz}</div>`;
  }
  return rahmen(`<div class="naehrbeet">${pflanzen}</div>${info}
    <p class="mute" style="margin-bottom:0">${t('naehrbeet.grob')}</p>`);
}

export function render({ state, inhalte, ui }) {
  const liste = state.eintraege[ui.tag] || [];
  const kcal = liste.reduce((s, e) => s + e.kcal, 0);
  const istHeute = ui.tag === heute();
  const meals = MAHLZEITEN.map((m) => {
    const es = liste.filter((e) => e.mahlzeit === m);
    const summe = es.reduce((s, e) => s + e.kcal, 0);
    return `<div class="card"><div class="row sp"><h2 style="margin:0">${t('mahlzeit.' + m)}</h2><span class="mute">${summe} kcal</span></div>
      ${es.map((e) => `<div class="entry">${ampelZeichen(ampel(e.kcal100, e.art))}<button class="link grow" style="text-align:left;color:var(--ink)" data-act="diary:bearbeiten" data-id="${esc(e.id)}" aria-label="${t('diary.bearbeiten')}: ${esc(e.name)}"><b>${esc(e.name)}</b><div class="mute" style="font-weight:400">${esc(e.portion)}${e.warum ? ' · ' + t('warum.' + e.warum) : ''}</div></button><span>${e.kcal}</span><button class="link" data-act="diary:loeschen" data-id="${esc(e.id)}" aria-label="${t('diary.loeschen')}">${icon('kreuz', { groesse: 18 })}</button></div>`).join('')}
      <button class="ghost block" style="margin-top:8px" data-act="diary:neu" data-m="${m}">${t('diary.hinzufuegen')}</button></div>`;
  }).join('');
  return `<div class="row sp" style="margin:6px 0"><button class="ghost" data-act="diary:tag" data-n="-1" aria-label="${t('diary.zurueck')}">${icon('links', { groesse: 20 })}</button><b>${istHeute ? t('diary.heute') : esc(langesDatum(ui.tag))}</b><button class="ghost" data-act="diary:tag" data-n="1" ${istHeute ? 'disabled' : ''} aria-label="${t('diary.vor')}">${icon('rechts', { groesse: 20 })}</button></div>
  <div class="card"><div class="row sp"><b>${kcal} / ${state.settings.budget} kcal</b><span class="mute">${Math.max(0, state.settings.budget - kcal)} ${t('home.uebrig')}</span></div>
  <div style="margin-top:8px">${ampelBalken(verteilung(liste))}</div>${legende()}</div>${meals}${beetKarte(state, inhalte, ui)}`;
}

function alleLebensmittel(state, inhalte, online = []) {
  return [...state.eigeneLebensmittel, ...inhalte.lebensmittel, ...online.filter((o) => !state.eigeneLebensmittel.some((e) => e.id === o.id))];
}

/** Quellenzeile unter dem Lebensmittel: woher die Werte stammen. */
function quellenZeile(f) {
  const q = f.quelle;
  if (q?.typ === 'off') return `${t('quelle.off')} <a href="${esc(q.url)}" target="_blank" rel="noopener noreferrer">${t('quelle.produkt')}</a>`;
  if (q?.typ === 'usda') return t('quelle.usda');
  if (f.eigen) return t('quelle.eigen');
  return t('quelle.schaetzung');
}

function foodZeile(f) {
  const p = f.portionen[0];
  return `<button class="food" data-act="diary:waehle" data-id="${esc(f.id)}">${ampelZeichen(ampel(f.kcal100, f.art))}<span class="grow"><b>${esc(f.name)}</b><div class="mute">${esc(p.label)} · <span class="tag" style="margin:0">${esc(quelleKurz(f))}</span></div></span><span>${Math.round((f.kcal100 * p.menge) / 100)} kcal</span></button>`;
}

function editModal({ state, inhalte, ui }) {
  const m = ui.modal;
  const e = (state.eintraege[m.tag] || []).find((x) => x.id === m.id);
  if (!e) return '';
  const f = m.food, einheit = e.art === 'getraenk' ? 'ml' : 'g';
  const kcal = Number.isFinite(m.gramm) ? Math.round((e.kcal100 * m.gramm) / 100) : 0;
  const portionen = f ? `<label>${t('diary.portion')}</label><div>${f.portionen.map((p, i) => pille('diary:editPortion', { i }, `${esc(p.label)} (${p.menge} ${einheit})`, m.portionIdx === i)).join('')}</div>
      <label>${t('diary.anzahl')}</label><div>${FAKTOREN.map((x) => pille('diary:editMul', { m: x }, String(x).replace('.', ',') + '×', m.mul === x)).join('')}</div>` : '';
  const body = `<div class="card" style="box-shadow:none;border:1px solid var(--line)"><div class="row">${ampelZeichen(ampel(e.kcal100, e.art))}<div class="grow"><b>${esc(e.name)}</b></div></div></div>
    ${portionen}
    <label for="eg">${t('diary.menge', { einheit })}</label><input id="eg" type="number" inputmode="decimal" min="1" max="${MAX_MENGE}" value="${Number.isFinite(m.gramm) ? m.gramm : ''}" data-input="diary:editGramm">
    <label>${t('diary.mahlzeit')}</label><div>${MAHLZEITEN.map((x) => pille('diary:editMahlzeit', { m: x }, t('mahlzeit.' + x), m.mahlzeit === x)).join('')}</div>
    <label>${t('diary.warum')}</label><div>${WARUM.map((w) => pille('diary:editWarum', { w }, t('warum.' + w), m.warum === w)).join('')}</div>
    <button class="block" style="margin-top:14px" id="editSpeichern" data-act="diary:editSpeichern">${t('diary.aendern')} · <span id="editKcal">${kcal}</span> kcal</button>
    <div class="row sp"><button class="link" data-act="diary:editLoeschen">${t('diary.loeschen')}</button><button class="link" data-act="diary:schliessen">${t('diary.abbrechen')}</button></div>`;
  return sheet(`${icon('stift', { groesse: 22 })} ${t('diary.bearbeiten')}`, body, 'diary:schliessen');
}

export function renderModal({ state, inhalte, ui }) {
  const m = ui.modal;
  if (m.typ === 'edit') return editModal({ state, inhalte, ui });
  const titel = `${t('mahlzeit.' + m.mahlzeit)}`;
  let body;
  if (m.pick) {
    const f = m.pick, p = f.portionen[m.portionIdx || 0], mul = m.mul || 1;
    const kcal = Math.round((f.kcal100 * p.menge * mul) / 100), farbe = ampel(f.kcal100, f.art);
    body = `<div class="card" style="box-shadow:none;border:1px solid var(--line)"><div class="row">${ampelZeichen(farbe)}<div class="grow"><b>${esc(f.name)}</b></div></div>
      <div class="mute" style="margin-top:6px">${t('ampel.hinweis.' + farbe)}</div>${f.hinweis ? `<div class="mute" style="margin-top:6px">${esc(f.hinweis)}</div>` : ''}<div class="mute" style="margin-top:6px">${quellenZeile(f)}</div>
      <div style="margin-top:6px">${naehrstoffZeile(f, p.menge * mul)}</div></div>
      ${f.portionen.length > 1 ? `<label>${t('diary.portion')}</label><div>${f.portionen.map((q, i) => pille('diary:portion', { i }, esc(q.label), (m.portionIdx || 0) === i)).join('')}</div>` : `<div class="mute">${esc(p.label)}</div>`}
      <label>${t('diary.anzahl')}</label><div>${FAKTOREN.map((x) => pille('diary:mul', { m: x }, String(x).replace('.', ',') + '×', mul === x)).join('')}</div>
      <label>${t('diary.warum')}</label><div>${WARUM.map((w) => pille('diary:warum', { w }, t('warum.' + w), m.warum === w)).join('')}</div>
      <button class="block" style="margin-top:14px" data-act="diary:speichern">${t('diary.eintragen')} · ${kcal} kcal</button>
      <button class="link block" data-act="diary:zurueckZurListe">${t('diary.zurueck')}</button>`;
  } else if (m.eigenes) {
    body = `<label for="en">${t('eigen.name')}</label><input id="en" value="${esc(m.entwurf?.name || '')}">
      <label for="eg">${t('eigen.gramm')}</label><input id="eg" type="number" inputmode="numeric" value="${esc(m.entwurf?.gramm || '')}">
      <label for="ek">${t('eigen.kcal')}</label><input id="ek" type="number" inputmode="numeric" value="${esc(m.entwurf?.kcal || '')}">
      <label for="ea">${t('eigen.art')}</label><select id="ea"><option value="lebensmittel" ${m.entwurf?.art !== 'getraenk' ? 'selected' : ''}>${t('eigen.art_essen')}</option><option value="getraenk" ${m.entwurf?.art === 'getraenk' ? 'selected' : ''}>${t('eigen.art_trinken')}</option></select>
      <div class="mute" style="margin-top:8px">${t('eigen.ampel_berechnet')}</div>
      <button class="block" style="margin-top:14px" data-act="diary:eigenesWeiter">${t('diary.weiter')}</button>
      <button class="link block" data-act="diary:zurueckZurListe">${t('diary.zurueck')}</button>`;
  } else {
    const q = normal((m.q || '').trim());
    const o = m.online || { status: 'leer', treffer: [] };
    const alle = alleLebensmittel(state, inhalte);
    // ohne Suche: häufige, eigene, von dir oft zur Mahlzeit eingetragene und aus dem aktuellen Wocheneinkauf; Häufiges oben, dann der Wocheneinkauf;
    // mit Suche: alle, Treffer am Namensanfang zuerst, Häufigkeit nur bei Gleichstand
    const zaehler = haeufigkeit(state.eintraege, m.mahlzeit, heute());
    const plan = planIds(state.planer?.aktuell, heute());
    const liste = sortiere(q ? alle.filter((f) => passt(f, q)) : alle.filter((f) => f.haeufig || f.eigen || istOft(zaehler, f.id) || plan.has(f.id)),
      { q, zaehler, plan, praefix: (f) => normal(f.name).startsWith(q) });
    const ids = new Set(alle.map((f) => f.id));
    const online = o.q === (m.q || '').trim() ? o.treffer.filter((f) => !ids.has(f.id)) : []; // nur Treffer zur aktuellen Eingabe
    const offStatus = { laedt: t('off.laedt'), fehler: t('off.fehler'), offline: t('off.offline'), leer: '' }[o.status] || '';
    body = `<label for="suche" class="mute">${t('diary.suchen')}</label><input id="suche" data-input="diary:suche" value="${esc(m.q || '')}" autocomplete="off">
      <div class="mute">${q ? t('diary.treffer', { n: liste.length }) : t('diary.such_hinweis', { n: alle.length })}</div>
      <div class="row wrap" style="margin:8px 0"><button class="link" data-act="diary:eigenes">${t('diary.eigenes')}</button>
        <button class="ghost" data-act="diary:online" ${q && o.status !== 'laedt' ? '' : 'disabled'}>${t('off.knopf')}</button></div>
      <div class="mute" style="margin-bottom:6px">${t('off.datenschutz')}</div>
      ${offStatus ? `<div class="mute" role="status">${offStatus}</div>` : ''}
      ${liste.map(foodZeile).join('') || (online.length ? '' : `<div class="mute">${t('diary.nichts_gefunden')}</div>`)}
      ${online.length ? `<h3 style="margin-top:12px">${t('off.titel', { n: online.length })}</h3>${online.map(foodZeile).join('')}<div class="mute" style="margin-top:6px">${t('off.quelle')}</div>` : ''}${legende()}`;
  }
  return sheet(titel, body, 'diary:schliessen');
}

export const actions = {
  tag: ({ ui, setUi }, el) => {
    const neu = addTage(ui.tag, +el.dataset.n);
    setUi({ tag: neu > heute() ? heute() : neu });
  },
  neu: ({ setUi }, el) => setUi({ modal: { von: 'diary', typ: 'add', mahlzeit: el.dataset.m, q: '', pick: null } }),
  schliessen: ({ setUi }) => setUi({ modal: null }),
  pflanze: ({ ui, setUi }, el) => setUi({ naehrOffen: ui.naehrOffen === el.dataset.id ? null : el.dataset.id }),
  waehle: ({ state, inhalte, ui, setUi }, el) => {
    const f = alleLebensmittel(state, inhalte, ui.modal.online?.treffer).find((x) => x.id === el.dataset.id);
    if (f) setUi({ modal: { ...ui.modal, pick: f, portionIdx: 0, mul: 1, warum: null } });
  },
  online: async ({ ui, setUi }) => {
    const q = (ui.modal.q || '').trim();
    if (!q) return;
    if (navigator.onLine === false) { setUi({ modal: { ...ui.modal, online: { status: 'offline', q, treffer: [] } } }); return; }
    setUi({ modal: { ...ui.modal, online: { status: 'laedt', q, treffer: [] } } });
    let neu;
    try {
      const r = await fetch(offUrl(q), { signal: AbortSignal.timeout(12000) });
      if (!r.ok) throw new Error('http ' + r.status);
      neu = { status: 'fertig', q, treffer: trefferAusAntwort(await r.json()) };
    } catch { neu = { status: 'fehler', q, treffer: [] }; }
    if (ui.modal && ui.modal.typ === 'add' && !ui.modal.pick) setUi({ modal: { ...ui.modal, online: neu } });
  },
  portion: ({ ui, setUi }, el) => setUi({ modal: { ...ui.modal, portionIdx: +el.dataset.i } }),
  mul: ({ ui, setUi }, el) => setUi({ modal: { ...ui.modal, mul: +el.dataset.m } }),
  warum: ({ ui, setUi }, el) => setUi({ modal: { ...ui.modal, warum: ui.modal.warum === el.dataset.w ? null : el.dataset.w } }),
  zurueckZurListe: ({ ui, setUi }) => setUi({ modal: { ...ui.modal, pick: null, eigenes: false } }),
  eigenes: ({ ui, setUi }) => setUi({ modal: { ...ui.modal, eigenes: true } }),
  eigenesWeiter: ({ ui, setUi, store, toast }) => {
    const name = document.getElementById('en').value.trim();
    const gramm = +document.getElementById('eg').value;
    const kcal = +document.getElementById('ek').value;
    const art = document.getElementById('ea').value;
    if (!name || !(gramm > 0) || !(kcal >= 0) || document.getElementById('ek').value === '') {
      toast(t('eigen.unvollstaendig'));
      return;
    }
    const f = { id: 'eigen-' + Date.now().toString(36), name, art, kcal100: (kcal / gramm) * 100, portionen: [{ label: `${gramm} ${art === 'getraenk' ? 'ml' : 'g'}`, menge: gramm }], eigen: true };
    store.update((s) => { s.eigeneLebensmittel.unshift(f); }, { silent: true });
    setUi({ modal: { ...ui.modal, eigenes: false, pick: f, portionIdx: 0, mul: 1, warum: null } });
  },
  speichern: ({ store, ui, setUi, toast }) => {
    const m = ui.modal, f = m.pick, p = f.portionen[m.portionIdx || 0], mul = m.mul || 1;
    const gramm = p.menge * mul;
    const eintrag = {
      id: Date.now().toString(36) + Math.random().toString(36).slice(2, 5),
      mahlzeit: m.mahlzeit, foodId: f.id, name: f.name, portion: (mul !== 1 ? mul + '× ' : '') + p.label,
      gramm, kcal: Math.round((f.kcal100 * gramm) / 100), kcal100: f.kcal100, art: f.art, warum: m.warum || null,
    };
    store.update((s) => {
      (s.eintraege[ui.tag] = s.eintraege[ui.tag] || []).push(eintrag);
      // Aus Open Food Facts gewählt: lokal merken, damit es künftig auch offline in der Suche steht
      if (f.quelle?.typ === 'off' && !s.eigeneLebensmittel.some((x) => x.id === f.id)) s.eigeneLebensmittel.unshift({ ...f, eigen: true });
    }, { silent: true });
    setUi({ modal: null });
    toast(t('diary.eingetragen'));
  },
  bearbeiten: ({ state, inhalte, ui, setUi }, el) => {
    const e = (state.eintraege[ui.tag] || []).find((x) => x.id === el.dataset.id);
    if (!e) return;
    const f = e.foodId ? alleLebensmittel(state, inhalte).find((x) => x.id === e.foodId) : null;
    // passende Portion und Vielfaches vorauswählen, falls die Menge einer Portion entspricht
    let portionIdx = null, mul = null;
    (f?.portionen || []).forEach((p, i) => [0.5, 1, 1.5, 2, 3].forEach((x) => { if (Math.abs(p.menge * x - e.gramm) < 0.01 && portionIdx === null) { portionIdx = i; mul = x; } }));
    setUi({ modal: { von: 'diary', typ: 'edit', id: e.id, tag: ui.tag, food: f, kcal100: e.kcal100, gramm: e.gramm, portionIdx, mul, mahlzeit: e.mahlzeit, warum: e.warum || null } });
  },
  editPortion: ({ ui, setUi }, el) => {
    const m = ui.modal, i = +el.dataset.i, mul = m.mul || 1;
    setUi({ modal: { ...m, portionIdx: i, mul, gramm: m.food.portionen[i].menge * mul } });
  },
  editMul: ({ ui, setUi }, el) => {
    const m = ui.modal, mul = +el.dataset.m, i = m.portionIdx ?? 0;
    setUi({ modal: { ...m, portionIdx: i, mul, gramm: m.food.portionen[i].menge * mul } });
  },
  editMahlzeit: ({ ui, setUi }, el) => setUi({ modal: { ...ui.modal, mahlzeit: el.dataset.m } }),
  editWarum: ({ ui, setUi }, el) => setUi({ modal: { ...ui.modal, warum: ui.modal.warum === el.dataset.w ? null : el.dataset.w } }),
  editSpeichern: ({ store, state, ui, setUi, toast }) => {
    const m = ui.modal;
    const alt = (state.eintraege[m.tag] || []).find((x) => x.id === m.id);
    try {
      const neu = aendere(alt, { gramm: m.gramm, mahlzeit: m.mahlzeit, warum: m.warum, food: m.food });
      store.update((s) => { s.eintraege[m.tag] = s.eintraege[m.tag].map((x) => (x.id === m.id ? neu : x)); }, { silent: true });
      setUi({ modal: null });
      toast(t('diary.geaendert'));
    } catch (e) {
      if (e instanceof EintragFehler) toast(t('diary.menge_ungueltig', { max: MAX_MENGE }));
      else throw e;
    }
  },
  editLoeschen: async ({ store, ui, setUi }) => {
    const m = ui.modal;
    if (!(await frage(t('diary.loeschen_frage'), { ja: t('frage.loeschen'), gefahr: true }))) return;
    store.update((s) => { s.eintraege[m.tag] = (s.eintraege[m.tag] || []).filter((x) => x.id !== m.id); }, { silent: true });
    setUi({ modal: null });
  },
  loeschen: ({ store, ui }, el) => store.update((s) => { s.eintraege[ui.tag] = (s.eintraege[ui.tag] || []).filter((e) => e.id !== el.dataset.id); }),
};

export const inputs = {
  editGramm: ({ ui }, el) => { // ohne Neuzeichnen, damit die Eingabe nicht springt
    const m = ui.modal;
    m.gramm = el.value === '' ? NaN : Number(el.value.replace(',', '.'));
    const k = document.getElementById('editKcal');
    if (k) k.textContent = Number.isFinite(m.gramm) ? Math.round((m.kcal100 * m.gramm) / 100) : 0;
  },
  suche: ({ ui, setUi }, el) => {
    const pos = el.selectionStart;
    setUi({ modal: { ...ui.modal, q: el.value } });
    const neu = document.getElementById('suche');
    if (neu) { neu.focus(); neu.setSelectionRange(pos, pos); }
  },
};
