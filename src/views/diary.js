// Ansicht "Tagebuch": Mahlzeiten, Einträge, Hinzufügen (Suche, Portion, "Warum esse ich?"), eigene Lebensmittel.

import { t } from '../i18n/de.js';
import { esc, ampelZeichen, ampelBalken, legende, sheet, pille } from '../util/html.js';
import { ampel, verteilung } from '../rules/ampel.js';
import { addTage, heute, langesDatum } from '../util/date.js';
import { icon } from '../util/icons.js';
import { frage } from '../util/frage.js';
import { scanne } from '../util/scanner.js';
import { offUrl, trefferAusAntwort, quelleKurz, alsBarcode, pruefzifferStimmt, barcodeUrl, produktAusAntwort } from '../rules/offsuche.js';
import { haeufigkeit, istOft, sortiere, planIds } from '../rules/haeufig.js';
import { blsLebensmittel, sucheBls } from '../rules/bls.js';
import { aendere, mengenText, EintragFehler, MAX_MENGE } from '../rules/eintrag.js';

const MAHLZEITEN = ['fr', 'mi', 'ab', 'sn'];
const WARUM = ['hunger', 'appetit', 'stress', 'langeweile', 'gesellschaft', 'belohnung', 'gewohnheit'];
const FAKTOREN = [0.5, 1, 1.5, 2, 3];
const NAEHRSTOFFE = [['ballaststoffe', 'g'], ['eiweiss', 'g'], ['kalzium', 'mg'], ['eisen', 'mg'], ['magnesium', 'mg'], ['kalium', 'mg']];

// Suche ohne Groß-/Kleinschreibung und ohne Umlaute: "kase" findet "Käse"
export const normal = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ß/g, 'ss');
const passt = (f, q) => normal(f.name).includes(q) || (f.synonyme || []).some((s) => normal(s).includes(q))
  || (f.quelle?.typ === 'bls' && !!f.quelle.beschreibung && normal(f.quelle.beschreibung).includes(q)) || (!!f.quelle?.code && f.quelle.code === alsBarcode(q));

function naehrstoffZeile(f, gramm) {
  if (!f.naehrstoffe) return `<div class="mute">${t('naehr.keine')}</div>`;
  const teile = NAEHRSTOFFE.map(([k, einheit]) => {
    const v = f.naehrstoffe[k];
    return `${t('naehr.' + k)} ${v === null || v === undefined ? '–' : String(Math.round((v * gramm) / 10) / 10).replace('.', ',') + ' ' + einheit}`;
  });
  return `<div class="mute">${t('naehr.pro_menge', { g: Math.round(gramm) })}: ${teile.join(' · ')}</div>`;
}

export function render({ state, ui }) {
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
  <div style="margin-top:8px">${ampelBalken(verteilung(liste))}</div>${legende()}</div>${meals}`;
}

// Die BLS-Zeilen werden erst beim ersten Gebrauch ausgepackt und dann behalten
const blsSpeicher = new WeakMap();
function bls(inhalte) {
  if (!inhalte.bls) return [];
  if (!blsSpeicher.has(inhalte.bls)) blsSpeicher.set(inhalte.bls, blsLebensmittel(inhalte.bls, normal));
  return blsSpeicher.get(inhalte.bls);
}

function alleLebensmittel(state, inhalte, online = []) {
  return [...state.eigeneLebensmittel, ...inhalte.lebensmittel, ...online.filter((o) => !state.eigeneLebensmittel.some((e) => e.id === o.id))];
}

// Zum Nachschlagen einer Id: auch BLS-Einträge
const findeLebensmittel = (state, inhalte, id, online) => alleLebensmittel(state, inhalte, online).find((x) => x.id === id) || bls(inhalte).find((x) => x.id === id);

const lizenzLink = () => `<a href="https://opendatacommons.org/licenses/odbl/1-0/" target="_blank" rel="noopener noreferrer">${t('quelle.lizenz')}</a>`;

/** Quellenzeile unter dem Lebensmittel: woher die Werte stammen. */
function quellenZeile(f) {
  const q = f.quelle;
  if (q?.typ === 'off') return `${t('quelle.off')} <a href="${esc(q.url)}" target="_blank" rel="noopener noreferrer">${t('quelle.produkt')}</a> · ${lizenzLink()}`;
  if (q?.typ === 'usda') return t('quelle.usda');
  if (q?.typ === 'bls') return `${t('quelle.bls')} <a href="https://doi.org/10.25826/Data20251217-134202-0" target="_blank" rel="noopener noreferrer">${t('quelle.bls_daten')}</a> · <a href="https://creativecommons.org/licenses/by/4.0/deed.de" target="_blank" rel="noopener noreferrer">CC BY 4.0</a>`;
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
    // Nichts doppelt: Gewähltes steht schon oben, ebenso was die gewohnte Liste aus dem BLS hat
    for (const f of inhalte.lebensmittel) if (f.quelle?.bls_code) ids.add('bls-' + f.quelle.bls_code);
    const mehr = sucheBls(bls(inhalte).filter((f) => !ids.has(f.id)), q);
    const online = o.q === (m.q || '').trim() ? o.treffer.filter((f) => !ids.has(f.id)) : []; // nur Treffer zur aktuellen Eingabe
    const code = alsBarcode(m.q);
    const passend = o.q === (m.q || '').trim(); // Meldungen gehören nur zur aktuellen Eingabe
    const offStatus = passend ? { laedt: t('off.laedt'), fehler: t('off.fehler'), offline: t('off.offline'), unbekannt: t('off.unbekannt'), zahl: t('off.zahl') }[o.status] || '' : '';
    body = `<button class="ghost block btn-icon" style="margin-bottom:10px" data-act="diary:scannen">${t('scan.knopf')}</button>
      <label for="suche" class="mute">${t('diary.suchen')}</label><input id="suche" data-input="diary:suche" value="${esc(m.q || '')}" autocomplete="off">
      <div class="mute such-hinweis">${q ? t('diary.treffer', { n: liste.length + mehr.treffer.length + mehr.weitere }) : t('diary.such_hinweis', { n: (alle.length + bls(inhalte).filter((f) => !ids.has(f.id)).length).toLocaleString('de-DE') })}</div>
      <div class="row wrap" style="margin:8px 0"><button class="link" data-act="diary:eigenes">${t('diary.eigenes')}</button>
        <button class="ghost" data-act="diary:online" ${q && o.status !== 'laedt' ? '' : 'disabled'}>${t(code ? 'off.knopf_barcode' : 'off.knopf')}</button></div>
      <div class="mute" style="margin-bottom:6px">${t('off.barcode_tipp')} ${t('off.datenschutz')}</div>
      ${offStatus ? `<div class="mute" role="status">${offStatus}</div>` : ''}
      ${liste.map(foodZeile).join('') || (online.length || mehr.treffer.length ? '' : `<div class="mute">${t('diary.nichts_gefunden')}</div>`)}
      ${mehr.treffer.length ? `<h3 style="margin-top:12px">${t('bls.titel', { n: mehr.treffer.length + mehr.weitere })}</h3>${mehr.treffer.map(foodZeile).join('')}${mehr.weitere ? `<div class="mute">${t('bls.weitere', { n: mehr.weitere })}</div>` : ''}<div class="mute" style="margin-top:6px">${t('quelle.bls')}</div>` : ''}
      ${online.length ? `<h3 style="margin-top:12px">${t('off.titel', { n: online.length })}</h3>${online.map(foodZeile).join('')}<div class="mute" style="margin-top:6px">${t('off.quelle')} ${lizenzLink()}</div>` : ''}${legende()}`;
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
  waehle: ({ state, inhalte, ui, setUi }, el) => {
    const f = findeLebensmittel(state, inhalte, el.dataset.id, ui.modal.online?.treffer);
    if (f) setUi({ modal: { ...ui.modal, pick: f, portionIdx: 0, mul: 1, warum: null } });
  },
  scannen: async (ctx) => {
    const code = await scanne();
    const { ui, setUi, state, inhalte } = ctx;
    if (!code || ui.modal?.typ !== 'add') return;
    // Schon einmal gewählt: aus dem Gerät, auch ohne Netz
    const bekannt = alleLebensmittel(state, inhalte).find((f) => f.quelle?.code === code);
    if (bekannt) { setUi({ modal: { ...ui.modal, q: code, pick: bekannt, portionIdx: 0, mul: 1, warum: null } }); return; }
    setUi({ modal: { ...ui.modal, q: code, pick: null, eigenes: false } });
    await actions.online(ctx);
  },
  online: async ({ ui, setUi }) => {
    const q = (ui.modal.q || '').trim();
    if (!q) return;
    const melde = (status) => setUi({ modal: { ...ui.modal, online: { status, q, treffer: [] } } });
    const code = alsBarcode(q);
    if (code && !pruefzifferStimmt(code)) { melde('zahl'); return; }
    if (navigator.onLine === false) { melde('offline'); return; }
    melde('laedt');
    let neu, produkt = null;
    try {
      const r = await fetch(code ? barcodeUrl(code) : offUrl(q), { signal: AbortSignal.timeout(12000) });
      if (code && r.status === 404) neu = { status: 'unbekannt', q, treffer: [] };
      else {
        if (!r.ok) throw new Error('http ' + r.status);
        if (code) {
          produkt = produktAusAntwort(await r.json());
          neu = { status: produkt ? 'fertig' : 'unbekannt', q, treffer: produkt ? [produkt] : [] };
        } else neu = { status: 'fertig', q, treffer: trefferAusAntwort(await r.json()) };
      }
    } catch { neu = { status: 'fehler', q, treffer: [] }; }
    if (!ui.modal || ui.modal.typ !== 'add' || ui.modal.pick || (ui.modal.q || '').trim() !== q) return;
    // Ein Barcode meint genau ein Produkt: direkt zur Portion
    setUi({ modal: { ...ui.modal, online: neu, ...(produkt ? { pick: produkt, portionIdx: 0, mul: 1, warum: null } : {}) } });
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
      // Aus Netz oder BLS Gewähltes bleibt auf dem Gerät: steht danach oben und zählt bei den Nährstoffen
      if ((f.quelle?.typ === 'off' || f.id.startsWith('bls-')) && !s.eigeneLebensmittel.some((x) => x.id === f.id)) { const { such, ...rest } = f; s.eigeneLebensmittel.unshift({ ...rest, eigen: true }); }
    }, { silent: true });
    setUi({ modal: null });
    toast(t('diary.eingetragen'));
  },
  bearbeiten: ({ state, inhalte, ui, setUi }, el) => {
    const e = (state.eintraege[ui.tag] || []).find((x) => x.id === el.dataset.id);
    if (!e) return;
    const f = e.foodId ? findeLebensmittel(state, inhalte, e.foodId) : null;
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
