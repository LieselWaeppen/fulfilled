// Ansicht "Wocheneinkauf": plant eine Woche mit möglichst vielen Nährstoffen bei möglichst wenigen Kalorien,
// aufgefüllt bis zum Tagesbudget, und erzeugt eine abhakbare Einkaufsliste (rules/planer.js).
// Die Nährstoffziele sind Annahmen (config.js). Das ist eine Berechnung, keine Ernährungsberatung.

import { t } from '../i18n/de.js';
import { esc, pille } from '../util/html.js';
import { seitenkopf } from '../util/ui.js';
import { icon } from '../util/icons.js';
import { plane, FORMEN } from '../rules/planer.js';
import { handelsmenge, grammText } from '../rules/einkauf.js';
import { MONATE, hatSaisonJetzt, monatVon } from '../rules/saison.js';
import { heute } from '../util/date.js';
import { normal } from '../util/text.js';
import { rundeVon, gastDer, zutatenDer } from '../rules/wg.js';
import { pflanzenId } from '../rules/wochenblick.js';
import { rezepteZurListe, zutatSchluessel } from '../rules/einkauf-rezepte.js';
import { knopf } from '../util/ui.js';

const REIHENFOLGE = ['gemuese', 'obst', 'getreide', 'huelsen', 'fleisch', 'fisch', 'ei', 'milch', 'nuesse', 'getraenke', 'fette', 'suesses', 'fertig'];

function suchTreffer(state, inhalte, q) {
  const n = normal(q.trim());
  if (!n) return [];
  return inhalte.lebensmittel.filter((f) => f.naehrstoffe && (normal(f.name).includes(n) || (f.synonyme || []).some((s) => normal(s).includes(n))) && !state.planer.ausgeschlossen.includes(f.id)).slice(0, 8);
}

/**
 * Vorschläge der WG: Zutaten des Gasts dieser Woche, ohne Ausgeschlossenes. Was schon im Wochenplan steht (auch in anderer Form,
 * z. B. roh oder gekocht), gehört nur hierher und fehlt in den Gruppen darunter; was nicht im Plan steht, hat keine Menge.
 * Gespeichert wird nichts (D-121), abgehakt wird nur, was im Plan steht.
 */
export function wgVorschlag(state, inhalte, tag = heute()) {
  if (!inhalte.wg) return null;
  const wg = inhalte.wg, r = rundeVon(wg, tag), gast = gastDer(wg, r, state.wg.einzug);
  if (!gast) return null;
  const aus = new Set(state.planer.ausgeschlossen.map(pflanzenId));
  const nach = new Map(inhalte.lebensmittel.map((f) => [f.id, f]));
  const posten = zutatenDer(gast, inhalte.lebensmittel).filter((p) => !(p.id && aus.has(pflanzenId(p.id))));
  const plan = (state.planer.aktuell?.einkauf || []).filter((e) => nach.get(e.id));
  const ids = new Set(posten.filter((p) => p.id).map((p) => pflanzenId(p.id)));
  const imPlan = plan.filter((e) => ids.has(pflanzenId(e.id)));
  const gedeckt = new Set(imPlan.map((e) => pflanzenId(e.id)));
  const ohnePlan = posten.filter((p) => !(p.id && gedeckt.has(pflanzenId(p.id))));
  const haken = new Set(state.wg.haken?.[r] || []);
  return posten.length ? { gast: gast.gast, r, imPlan, ohnePlan: ohnePlan.map((p) => ({ ...(p.id ? { id: p.id } : {}), name: p.name.split(',')[0] })).map((x) => ({ ...x, erledigt: haken.has(x.name) })) } : null;
}

/** Die Einkaufsliste des Wochenplans, nach Gruppe geordnet; ohne das, was die WG-Rubrik oben schon zeigt. */
function liste(state, nach, wgv) {
  const doppelt = wgv ? new Set(wgv.imPlan.map((e) => e.id)) : new Set();
  const posten = (state.planer.aktuell?.einkauf || []).filter((e) => nach.get(e.id) && !doppelt.has(e.id)).map((e) => ({ kat: nach.get(e.id).kategorie, name: nach.get(e.id).name, e }));
  return REIHENFOLGE.map((kat) => ({ kat, posten: posten.filter((x) => x.kat === kat).sort((a, b) => a.name.localeCompare(b.name, 'de')) })).filter((g) => g.posten.length);
}

/** Der Link neben einer Zutat: öffnet das passendste Rezept, die übrigen stehen darunter zur Wahl. */
function rezeptZur(R, schluessel, name) {
  const [erstes, ...weitere] = R(schluessel);
  return erstes ? `<div>${knopf('kochen:rezept', t('rezepte.ansehen'), { art: 'link', daten: { id: erstes.id, zutat: name, auch: weitere.map((r) => r.id).join(' ') } })}</div>` : '';
}

function zeile(x, nach, A, R) {
  const f = nach.get(x.e.id), p = f.portionen[0], geplant = x.e.portionen * p.menge, h = handelsmenge(f, geplant);
  const saison = A.saison !== false && hatSaisonJetzt(x.e.id, A.monat);
  return `<div class="entry"><button class="tick ${x.e.erledigt ? 'on' : ''}" data-act="plan:haken" data-id="${esc(x.e.id)}" aria-pressed="${!!x.e.erledigt}" aria-label="${esc(f.name)}">${x.e.erledigt ? icon('haken', { groesse: 16 }) : ''}</button>
    <div class="grow"><b>${esc(f.name)}</b> <span class="mute">· ${esc(h.text)}</span>${saison ? ` <span class="m0 tag">${t('plan.saison.tag')}</span>` : ''}<div class="mute">${t('plan.geplant', { menge: grammText(geplant), n: x.e.portionen, portion: esc(p.label) })}</div>${rezeptZur(R, zutatSchluessel(x.e.id), f.name)}</div></div>`;
}

function wgRubrik(wgv, nach, A, zu, R) {
  if (!wgv) return '';
  const offen = !zu.has('wg'), posten = wgv.imPlan.map((e) => ({ e })), erledigt = posten.filter((x) => x.e.erledigt).length + wgv.ohnePlan.filter((x) => x.erledigt).length;
  const ohne = wgv.ohnePlan.map((x) => `<div class="entry"><button class="tick ${x.erledigt ? 'on' : ''}" data-act="plan:wghaken" data-r="${wgv.r}" data-n="${esc(x.name)}" aria-pressed="${x.erledigt}" aria-label="${esc(x.name)}">${x.erledigt ? icon('haken', { groesse: 16 }) : ''}</button>
    <div class="grow"><b>${esc(x.name)}</b>${rezeptZur(R, zutatSchluessel(x.id, x.name), x.name)}</div></div>`).join('');
  return `<button class="mt12 s-links ghost block row sp" data-act="plan:gruppe" data-k="wg" aria-expanded="${offen}"><b>${t('plan.wg', { gast: esc(wgv.gast) })}</b><span class="mute">${erledigt} / ${posten.length + wgv.ohnePlan.length} ${icon(offen ? 'pfeil_hoch' : 'pfeil_runter', { groesse: 16, klasse: 'nackt' })}</span></button>${offen ? posten.map((x) => zeile(x, nach, A, R)).join('') + ohne : ''}`;
}

function listeKarte(nach, A, ui, gruppen, wgv, R) {
  const zu = new Set(ui.planZu || []);
  const html = wgRubrik(wgv, nach, A, zu, R) + gruppen.map(({ kat, posten }) => {
    const offen = !zu.has(kat), erledigt = posten.filter((x) => x.e.erledigt).length;
    return `<button class="mt12 s-links ghost block row sp" data-act="plan:gruppe" data-k="${kat}" aria-expanded="${offen}"><b>${t('kat.' + kat)}</b><span class="mute">${erledigt} / ${posten.length} ${icon(offen ? 'pfeil_hoch' : 'pfeil_runter', { groesse: 16, klasse: 'nackt' })}</span></button>${offen ? posten.map((x) => zeile(x, nach, A, R)).join('') : ''}`;
  }).join('');
  return `<div class="card"><div class="row sp"><h2 class="m0">${t('plan.liste')}</h2><button class="ghost" data-act="plan:kopieren">${t('plan.kopieren')}</button></div>
    <div class="mt6 row wrap"><button class="link" data-act="plan:alle" data-v="auf">${t('plan.alle_auf')}</button><button class="link" data-act="plan:alle" data-v="zu">${t('plan.alle_zu')}</button></div>${html}</div>`;
}

export function render({ state, inhalte, ui }) {
  const P = state.planer, A = P.aktuell, nach = new Map(inhalte.lebensmittel.map((f) => [f.id, f]));
  const q = ui.planSuche || '';
  const treffer = suchTreffer(state, inhalte, q);
  const kopf = seitenkopf(t('plan.titel'), { symbol: 'korb', inhalt: `
    <p class="mv8 mute">${t('plan.text', { kcal: state.settings.budget })}</p>
    <label>${t('plan.form')}</label><div>${FORMEN.map((f) => pille('plan:form', { f }, t('plan.form.' + f), P.form === f)).join('')}</div>
    <label>${t('plan.saison')}</label><div>${pille('plan:saison', {}, t('plan.saison.an', { monat: MONATE[monatVon(heute()) - 1] }), P.saison !== false)}</div>
    <div class="mt4 mute">${t('plan.saison.text')}</div>
    <label for="psuche">${t('plan.ausschliessen')}</label><input id="psuche" data-input="plan:suche" value="${esc(q)}" autocomplete="off" placeholder="${t('plan.suche_platzhalter')}">
    <div class="mt6">${treffer.map((f) => pille('plan:aus', { id: f.id }, '+ ' + esc(f.name), false)).join('')}</div>
    ${P.ausgeschlossen.length ? `<div class="mt6 mute">${t('plan.ausgeschlossen')}</div><div>${P.ausgeschlossen.map((id) => pille('plan:wieder', { id }, esc(nach.get(id)?.name ?? id) + ' ' + icon('kreuz', { groesse: 14, klasse: 'nackt' }), true)).join('')}</div>` : ''}
    <button class="mt12 block" data-act="plan:planen">${A ? t('plan.neu') : t('plan.planen')}</button>
    <div class="mt8 mute">${t('plan.hinweis')}</div>` });
  const wgv = wgVorschlag(state, inhalte, ui.wgTag || heute()), gruppenListe = liste(state, nach, wgv);
  const R = rezepteZurListe({ gerichte: inhalte.kochen?.gerichte, zutatenIds: inhalte.kochen?.zutaten_ids, rezepte: inhalte.rezepte, ausgeschlossen: P.ausgeschlossen,
    liste: [...(A?.einkauf || []).map((e) => zutatSchluessel(e.id)), ...(wgv?.ohnePlan || []).map((x) => zutatSchluessel(x.id, x.name))] });
  const listenKarte = gruppenListe.length || wgv ? listeKarte(nach, A, ui, gruppenListe, wgv, R) : '';
  return kopf + listenKarte; // Ergebnis (Nährstoffe) und Tagesansicht sind ausgeblendet (D-120); der Plan rechnet sie weiter mit
}

export function renderModal() { return ''; }

// Nur das Angehakte, unter Überschriften, ohne Striche und Leerzeilen: in Google Keep wird jede Zeile ein Haken (Issue #40).
function listeAlsText(state, inhalte) {
  const nach = new Map(inhalte.lebensmittel.map((f) => [f.id, f]));
  const wgv = wgVorschlag(state, inhalte);
  const zeile = (x) => { const f = nach.get(x.e.id); return `${f.name}: ${handelsmenge(f, x.e.portionen * f.portionen[0].menge).text}`; };
  const wgZeilen = wgv ? [...wgv.imPlan.filter((e) => e.erledigt).map((e) => zeile({ e })), ...wgv.ohnePlan.filter((x) => x.erledigt).map((x) => x.name)] : [];
  const gruppen = liste(state, nach, wgv).map(({ kat, posten }) => ({ titel: t('kat.' + kat), zeilen: posten.filter((x) => x.e.erledigt).map(zeile) }));
  return [{ titel: wgv && t('plan.wg', { gast: wgv.gast }), zeilen: wgZeilen }, ...gruppen].filter((g) => g.zeilen.length).flatMap((g) => [g.titel, ...g.zeilen]).join('\n');
}

export const actions = {
  saison: ({ store }) => store.update((s) => { s.planer.saison = s.planer.saison === false; }),
  gruppe: ({ ui, setUi }, el) => { const zu = new Set(ui.planZu || []); zu.has(el.dataset.k) ? zu.delete(el.dataset.k) : zu.add(el.dataset.k); setUi({ planZu: [...zu] }); },
  alle: ({ setUi }, el) => setUi({ planZu: el.dataset.v === 'zu' ? ['wg', ...REIHENFOLGE] : [] }),
  form: ({ store }, el) => store.update((s) => { s.planer.form = el.dataset.f; }),
  aus: ({ store, ui, setUi }, el) => { store.update((s) => { s.planer.ausgeschlossen.push(el.dataset.id); }); setUi({ planSuche: '' }); },
  wieder: ({ store }, el) => store.update((s) => { s.planer.ausgeschlossen = s.planer.ausgeschlossen.filter((x) => x !== el.dataset.id); }),
  planen: ({ store, state, inhalte, toast }) => {
    const seed = Math.floor(Math.random() * 2 ** 31) + 1;
    const saison = state.planer.saison !== false, monat = saison ? monatVon(heute()) : undefined;
    const r = plane({ lebensmittel: inhalte.lebensmittel, form: state.planer.form, ausgeschlossen: state.planer.ausgeschlossen, seed, kcalZiel: state.settings.budget, monat });
    store.update((s) => {
      s.planer.aktuell = { erstellt: heute(), form: s.planer.form, saison, monat, kcalZiel: s.settings.budget, schnitt: r.schnitt, tage: r.tage, einkauf: r.einkauf.map((e) => ({ ...e, erledigt: false })) };
    });
    toast(t('plan.fertig'));
  },
  wghaken: ({ store }, el) => store.update((s) => {
    const liste = s.wg.haken[el.dataset.r] || [], n = el.dataset.n;
    s.wg.haken[el.dataset.r] = liste.includes(n) ? liste.filter((x) => x !== n) : [...liste, n];
  }),
  haken: ({ store }, el) => store.update((s) => { const e = s.planer.aktuell.einkauf.find((x) => x.id === el.dataset.id); if (e) e.erledigt = !e.erledigt; }),
  kopieren: ({ state, inhalte, toast }) => {
    const text = listeAlsText(state, inhalte);
    if (!text) return toast(t('plan.nichts_angehakt'));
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
