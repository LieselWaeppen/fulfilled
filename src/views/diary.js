// Ansicht "Tagebuch": Mahlzeiten, Einträge, Hinzufügen (Suche, Portion, "Warum esse ich?"), eigene Lebensmittel.

import { t } from '../i18n/de.js';
import { esc, ampelZeichen, ampelBalken, legende, sheet, pille } from '../util/html.js';
import { ampel, verteilung } from '../rules/ampel.js';
import { addTage, heute, langesDatum } from '../util/date.js';
import { icon } from '../util/icons.js';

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

export function render({ state, ui }) {
  const liste = state.eintraege[ui.tag] || [];
  const kcal = liste.reduce((s, e) => s + e.kcal, 0);
  const istHeute = ui.tag === heute();
  const meals = MAHLZEITEN.map((m) => {
    const es = liste.filter((e) => e.mahlzeit === m);
    const summe = es.reduce((s, e) => s + e.kcal, 0);
    return `<div class="card"><div class="row sp"><h2 style="margin:0">${t('mahlzeit.' + m)}</h2><span class="mute">${summe} kcal</span></div>
      ${es.map((e) => `<div class="entry">${ampelZeichen(ampel(e.kcal100, e.art))}<div class="grow"><b>${esc(e.name)}</b><div class="mute">${esc(e.portion)}${e.warum ? ' · ' + t('warum.' + e.warum) : ''}</div></div><span>${e.kcal}</span><button class="link" data-act="diary:loeschen" data-id="${esc(e.id)}" aria-label="${t('diary.loeschen')}">${icon('kreuz', { groesse: 18 })}</button></div>`).join('')}
      <button class="ghost block" style="margin-top:8px" data-act="diary:neu" data-m="${m}">${t('diary.hinzufuegen')}</button></div>`;
  }).join('');
  return `<div class="row sp" style="margin:6px 0"><button class="ghost" data-act="diary:tag" data-n="-1" aria-label="${t('diary.zurueck')}">${icon('links', { groesse: 20 })}</button><b>${istHeute ? t('diary.heute') : esc(langesDatum(ui.tag))}</b><button class="ghost" data-act="diary:tag" data-n="1" ${istHeute ? 'disabled' : ''} aria-label="${t('diary.vor')}">${icon('rechts', { groesse: 20 })}</button></div>
  <div class="card"><div class="row sp"><b>${kcal} / ${state.settings.budget} kcal</b><span class="mute">${Math.max(0, state.settings.budget - kcal)} ${t('home.uebrig')}</span></div>
  <div style="margin-top:8px">${ampelBalken(verteilung(liste))}</div>${legende()}</div>${meals}`;
}

function alleLebensmittel(state, inhalte) {
  return [...state.eigeneLebensmittel, ...inhalte.lebensmittel];
}

function foodZeile(f) {
  const p = f.portionen[0];
  return `<button class="food" data-act="diary:waehle" data-id="${esc(f.id)}">${ampelZeichen(ampel(f.kcal100, f.art))}<span class="grow"><b>${esc(f.name)}</b><div class="mute">${esc(p.label)}</div></span><span>${Math.round((f.kcal100 * p.menge) / 100)} kcal</span></button>`;
}

export function renderModal({ state, inhalte, ui }) {
  const m = ui.modal;
  const titel = `${t('mahlzeit.' + m.mahlzeit)}`;
  let body;
  if (m.pick) {
    const f = m.pick, p = f.portionen[m.portionIdx || 0], mul = m.mul || 1;
    const kcal = Math.round((f.kcal100 * p.menge * mul) / 100), farbe = ampel(f.kcal100, f.art);
    body = `<div class="card" style="box-shadow:none;border:1px solid var(--line)"><div class="row">${ampelZeichen(farbe)}<div class="grow"><b>${esc(f.name)}</b></div></div>
      <div class="mute" style="margin-top:6px">${t('ampel.hinweis.' + farbe)}</div>${f.hinweis ? `<div class="mute" style="margin-top:6px">${esc(f.hinweis)}</div>` : ''}
      <div style="margin-top:6px">${naehrstoffZeile(f, p.menge * mul)}</div></div>
      ${f.portionen.length > 1 ? `<label>${t('diary.portion')}</label><div>${f.portionen.map((q, i) => pille('diary:portion', { i }, esc(q.label), (m.portionIdx || 0) === i)).join('')}</div>` : `<div class="mute">${esc(p.label)}</div>`}
      <label>${t('diary.anzahl')}</label><div>${FAKTOREN.map((x) => pille('diary:mul', { m: x }, x + '×', mul === x)).join('')}</div>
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
    const alle = alleLebensmittel(state, inhalte);
    // ohne Suche: häufige und eigene Lebensmittel; mit Suche: alle, Treffer am Namensanfang zuerst
    const liste = (q ? alle.filter((f) => passt(f, q)) : alle.filter((f) => f.haeufig || f.eigen))
      .sort((a, b) => (q ? Number(normal(b.name).startsWith(q)) - Number(normal(a.name).startsWith(q)) : 0) || a.name.localeCompare(b.name, 'de'));
    body = `<label for="suche" class="mute">${t('diary.suchen')}</label><input id="suche" data-input="diary:suche" value="${esc(m.q || '')}" autocomplete="off">
      <div class="mute">${q ? t('diary.treffer', { n: liste.length }) : t('diary.such_hinweis', { n: alle.length })}</div>
      <div style="margin:8px 0"><button class="link" data-act="diary:eigenes">${t('diary.eigenes')}</button></div>
      ${liste.map(foodZeile).join('') || `<div class="mute">${t('diary.nichts_gefunden')}</div>`}${legende()}`;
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
    const f = alleLebensmittel(state, inhalte).find((x) => x.id === el.dataset.id);
    if (f) setUi({ modal: { ...ui.modal, pick: f, portionIdx: 0, mul: 1, warum: null } });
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
    store.update((s) => { (s.eintraege[ui.tag] = s.eintraege[ui.tag] || []).push(eintrag); }, { silent: true });
    setUi({ modal: null });
    toast(t('diary.eingetragen'));
  },
  loeschen: ({ store, ui }, el) => store.update((s) => { s.eintraege[ui.tag] = (s.eintraege[ui.tag] || []).filter((e) => e.id !== el.dataset.id); }),
};

export const inputs = {
  suche: ({ ui, setUi }, el) => {
    const pos = el.selectionStart;
    setUi({ modal: { ...ui.modal, q: el.value } });
    const neu = document.getElementById('suche');
    if (neu) { neu.focus(); neu.setSelectionRange(pos, pos); }
  },
};
