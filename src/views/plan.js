// Ansicht "Wocheneinkauf": plant eine Woche mit möglichst vielen Nährstoffen bei möglichst wenigen Kalorien,
// aufgefüllt bis zum Tagesbudget, und erzeugt eine abhakbare Einkaufsliste (rules/planer.js).
// Die Nährstoffziele sind Annahmen (config.js). Das ist eine Berechnung, keine Ernährungsberatung.

import { t } from '../i18n/de.js';
import { CONFIG } from '../config.js';
import { esc, sheet, pille } from '../util/html.js';
import { icon } from '../util/icons.js';
import { plane, FORMEN } from '../rules/planer.js';
import { normal } from './diary.js';
import { heute } from '../util/date.js';

const REIHENFOLGE = ['gemuese', 'obst', 'getreide', 'huelsen', 'fleisch', 'fisch', 'ei', 'milch', 'nuesse', 'getraenke', 'fette', 'suesses', 'fertig'];
const proz = (x) => Math.round(x * 100);

function suchTreffer(state, inhalte, q) {
  const n = normal(q.trim());
  if (!n) return [];
  return inhalte.lebensmittel.filter((f) => f.naehrstoffe && (normal(f.name).includes(n) || (f.synonyme || []).some((s) => normal(s).includes(n))) && !state.planer.ausgeschlossen.includes(f.id)).slice(0, 8);
}

export function render({ state, inhalte, ui }) {
  const P = state.planer, A = P.aktuell, nach = new Map(inhalte.lebensmittel.map((f) => [f.id, f]));
  const q = ui.planSuche || '';
  const treffer = suchTreffer(state, inhalte, q);
  const kopf = `<div class="card"><div class="row sp"><h2 style="margin:0">${icon('korb', { groesse: 22 })} ${t('plan.titel')}</h2><button class="link" data-act="main:nav" data-v="home">${t('plan.zurueck')}</button></div>
    <p class="mute" style="margin:8px 0">${t('plan.text', { kcal: state.settings.budget })}</p>
    <label>${t('plan.form')}</label><div>${FORMEN.map((f) => pille('plan:form', { f }, t('plan.form.' + f), P.form === f)).join('')}</div>
    <label for="psuche">${t('plan.ausschliessen')}</label><input id="psuche" data-input="plan:suche" value="${esc(q)}" autocomplete="off" placeholder="${t('plan.suche_platzhalter')}">
    <div style="margin-top:6px">${treffer.map((f) => pille('plan:aus', { id: f.id }, '+ ' + esc(f.name), false)).join('')}</div>
    ${P.ausgeschlossen.length ? `<div class="mute" style="margin-top:6px">${t('plan.ausgeschlossen')}</div><div>${P.ausgeschlossen.map((id) => pille('plan:wieder', { id }, esc(nach.get(id)?.name ?? id) + ' ' + icon('kreuz', { groesse: 14, klasse: 'nackt' }), true)).join('')}</div>` : ''}
    <button class="block" style="margin-top:12px" data-act="plan:planen">${A ? t('plan.neu') : t('plan.planen')}</button>
    <div class="mute" style="margin-top:8px">${t('plan.hinweis')}</div></div>`;
  if (!A) return kopf;

  const bars = Object.entries(CONFIG.naehrstoffziele).map(([nid, z]) => {
    const a = A.schnitt.abdeckung[nid];
    return `<div style="margin:6px 0"><div class="row sp"><span>${z.label}</span><span class="mute">${proz(a)} % · ${t('plan.von', { ziel: z.ziel, einheit: z.einheit })}</span></div><div class="prog"><i style="width:${Math.min(100, proz(a))}%"></i></div></div>`;
  }).join('');
  const gruppen = REIHENFOLGE.map((kat) => {
    const posten = A.einkauf.filter((e) => nach.get(e.id)?.kategorie === kat).sort((a, b) => nach.get(a.id).name.localeCompare(nach.get(b.id).name, 'de'));
    if (!posten.length) return '';
    return `<h3 style="margin-top:12px">${t('kat.' + kat)}</h3>` + posten.map((e) => {
      const f = nach.get(e.id), p = f.portionen[0];
      return `<div class="entry"><button class="tick ${e.erledigt ? 'on' : ''}" data-act="plan:haken" data-id="${esc(e.id)}" aria-pressed="${!!e.erledigt}" aria-label="${esc(f.name)}">${e.erledigt ? icon('haken', { groesse: 16 }) : ''}</button>
        <div class="grow" style="${e.erledigt ? 'opacity:.5;text-decoration:line-through' : ''}"><b>${esc(f.name)}</b><div class="mute">${e.gramm} ${f.art === 'getraenk' ? 'ml' : 'g'} · ${e.portionen}× ${esc(p.label)}</div></div></div>`;
    }).join('');
  }).join('');
  const tage = A.tage.map((d, i) => `<details style="margin:6px 0"><summary><b>${t('plan.tag', { n: i + 1 })}</b> · ${d.kcal} kcal</summary>
    <div class="mute" style="margin:6px 0">${d.posten.map((p) => { const f = nach.get(p.id); return `${p.portionen > 1 ? p.portionen + '× ' : ''}${esc(f?.name ?? p.id)} (${esc(f?.portionen[0].label ?? '')})`; }).join(' · ')}</div></details>`).join('');
  return `${kopf}
  <div class="card"><h2>${t('plan.ergebnis')}</h2>
    <div class="row sp"><div><b>${A.schnitt.kcal} kcal</b><div class="mute">${t('plan.pro_tag')}</div></div><div><b>${A.schnitt.basisKcal} kcal</b><div class="mute">${t('plan.basis')}</div></div></div>
    <p class="mute" style="margin:8px 0">${t('plan.basis_text')}</p>${bars}</div>
  <div class="card"><div class="row sp"><h2 style="margin:0">${t('plan.liste')}</h2><button class="ghost" data-act="plan:kopieren">${t('plan.kopieren')}</button></div>${gruppen}</div>
  <div class="card"><h2>${t('plan.tage')}</h2>${tage}</div>`;
}

export function renderModal() { return ''; }

function listeAlsText(state, inhalte) {
  const nach = new Map(inhalte.lebensmittel.map((f) => [f.id, f]));
  const A = state.planer.aktuell;
  return REIHENFOLGE.map((kat) => {
    const zeilen = A.einkauf.filter((e) => nach.get(e.id)?.kategorie === kat && !e.erledigt).map((e) => `- ${nach.get(e.id).name}: ${e.gramm} ${nach.get(e.id).art === 'getraenk' ? 'ml' : 'g'}`);
    return zeilen.length ? `${t('kat.' + kat)}\n${zeilen.join('\n')}` : '';
  }).filter(Boolean).join('\n\n');
}

export const actions = {
  form: ({ store }, el) => store.update((s) => { s.planer.form = el.dataset.f; }),
  aus: ({ store, ui, setUi }, el) => { store.update((s) => { s.planer.ausgeschlossen.push(el.dataset.id); }); setUi({ planSuche: '' }); },
  wieder: ({ store }, el) => store.update((s) => { s.planer.ausgeschlossen = s.planer.ausgeschlossen.filter((x) => x !== el.dataset.id); }),
  planen: ({ store, state, inhalte, toast }) => {
    const seed = Math.floor(Math.random() * 2 ** 31) + 1;
    const r = plane({ lebensmittel: inhalte.lebensmittel, form: state.planer.form, ausgeschlossen: state.planer.ausgeschlossen, seed, kcalZiel: state.settings.budget });
    store.update((s) => {
      s.planer.aktuell = { erstellt: heute(), form: s.planer.form, kcalZiel: s.settings.budget, schnitt: r.schnitt, tage: r.tage, einkauf: r.einkauf.map((e) => ({ ...e, erledigt: false })) };
    });
    toast(t('plan.fertig'));
  },
  haken: ({ store }, el) => store.update((s) => { const e = s.planer.aktuell.einkauf.find((x) => x.id === el.dataset.id); if (e) e.erledigt = !e.erledigt; }),
  kopieren: ({ state, inhalte, toast }) => {
    const text = listeAlsText(state, inhalte);
    (navigator.clipboard?.writeText(text) ?? Promise.reject()).then(() => toast(t('plan.kopiert')), () => toast(t('plan.kopieren_fehler')));
  },
};

export const inputs = {
  suche: ({ setUi }, el) => {
    const pos = el.selectionStart;
    setUi({ planSuche: el.value });
    const neu = document.getElementById('psuche');
    if (neu) { neu.focus(); neu.setSelectionRange(pos, pos); }
  },
};
