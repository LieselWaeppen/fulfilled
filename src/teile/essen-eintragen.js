// Dialog „Eintragen“: suchen, scannen, Portion wählen, eigenes Lebensmittel.

import { t } from '../i18n/de.js';
import { esc, ampelZeichen, legende, sheet, pille } from '../util/html.js';
import { ampel } from '../rules/ampel.js';
import { heute } from '../util/date.js';
import { scanne } from '../util/scanner.js';
import { offUrl, trefferAusAntwort, alsBarcode, pruefzifferStimmt, barcodeUrl, produktAusAntwort } from '../rules/offsuche.js';
import { haeufigkeit, istOft, sortiere, planIds } from '../rules/haeufig.js';
import { sucheBls } from '../rules/bls.js';
import { normal } from '../util/text.js';
import { passt, bls, alleLebensmittel, findeLebensmittel, lizenzLink, quellenZeile, foodZeile, WARUM, naehrstoffZeile, portionText } from './essen-suche.js';
import { MIN_MENGE, MAX_MENGE, mengenText, MAHLZEITEN, FAKTOREN } from '../rules/eintrag.js';
import { portionZu, letzteMenge } from '../rules/wieder.js';
import { editModal } from './essen-aendern.js';
import { wiederListe, wiederAnsicht, wiederAktionen, schonEingetragen, neueKennung } from './essen-wieder.js';

// Die Menge in g oder ml: getippt, sonst Portion mal Anzahl
const menge = (m) => m.gramm ?? m.pick.portionen[m.portionIdx || 0].menge * (m.mul || 1);
const kcalFuer = (f, gramm) => (Number.isFinite(gramm) ? Math.round((f.kcal100 * gramm) / 100) : 0);

export function eintragenDialog({ state, inhalte, ui }) {
  const m = ui.modal;
  if (m.typ === 'edit') return editModal({ state, inhalte, ui });
  // Die Mahlzeit ist nur ein Vorschlag nach der Uhrzeit und in jedem Schritt umschaltbar
  const mahlzeit = `<div class="mv8" role="group" aria-label="${t('diary.mahlzeit')}">${MAHLZEITEN.map((x) => pille('diary:mahlzeit', { m: x }, t('mahlzeit.' + x), m.mahlzeit === x)).join('')}</div>`;
  let body;
  if (m.wieder) body = wiederAnsicht(state, m);
  else if (m.pick) {
    const f = m.pick, p = f.portionen[m.portionIdx || 0], mul = m.mul || 1;
    const gramm = menge(m), kcal = kcalFuer(f, gramm), farbe = ampel(f.kcal100, f.art), einheit = f.art === 'getraenk' ? 'ml' : 'g';
    body = `<div class="s-flach card"><div class="row">${ampelZeichen(farbe)}<div class="grow"><b>${esc(f.name)}</b></div></div>
      <div class="mt6 mute">${t('ampel.hinweis.' + farbe)}</div>${f.hinweis ? `<div class="mt6 mute">${esc(f.hinweis)}</div>` : ''}<div class="mt6 mute">${quellenZeile(f)}</div>
      <div class="mt6" id="neuNaehr">${naehrstoffZeile(f, gramm || 0)}</div></div>
      ${f.portionen.length > 1 ? `<label>${t('diary.portion')}</label><div>${f.portionen.map((q, i) => pille('diary:portion', { i }, esc(portionText(q, einheit, f.pauschal)), (m.portionIdx || 0) === i)).join('')}</div>` : `<div class="mute">${t('diary.portion')}: ${esc(portionText(p, einheit))}</div>`}
      ${f.pauschal ? '' : `<label>${t('diary.anzahl')}</label><div>${FAKTOREN.map((x) => pille('diary:mul', { m: x }, String(x).replace('.', ',') + '×', m.gramm == null && mul === x)).join('')}</div>
      <label for="neuGramm">${t('diary.menge', { einheit })}</label><input id="neuGramm" type="number" inputmode="decimal" min="${MIN_MENGE}" max="${MAX_MENGE}" value="${Number.isFinite(gramm) ? gramm : ''}" data-input="diary:neuGramm">`}
      <label>${t('diary.warum')}</label><div>${WARUM.map((w) => pille('diary:warum', { w }, t('warum.' + w), m.warum === w)).join('')}</div>
      <button class="mt14 block" data-act="diary:speichern">${t('diary.eintragen')} · <span id="neuKcal">${kcal}</span> kcal</button>
      <button class="mt8 ghost block" data-act="diary:speichernWeiter">${t('diary.eintragen_weiter')}</button>
      <button class="link block" data-act="diary:zurueckZurListe">${t('diary.zurueck')}</button>`;
  } else if (m.eigenes) {
    body = `<label for="en">${t('eigen.name')}</label><input id="en" value="${esc(m.entwurf?.name || '')}">
      <label for="eg">${t('eigen.gramm')}</label><input id="eg" type="number" inputmode="numeric" value="${esc(m.entwurf?.gramm || '')}">
      <label for="ek">${t('eigen.kcal')}</label><input id="ek" type="number" inputmode="numeric" value="${esc(m.entwurf?.kcal || '')}">
      <label for="ea">${t('eigen.art')}</label><select id="ea"><option value="lebensmittel" ${m.entwurf?.art !== 'getraenk' ? 'selected' : ''}>${t('eigen.art_essen')}</option><option value="getraenk" ${m.entwurf?.art === 'getraenk' ? 'selected' : ''}>${t('eigen.art_trinken')}</option></select>
      <div class="mt8 mute">${t('eigen.ampel_berechnet')}</div>
      <button class="mt14 block" data-act="diary:eigenesWeiter">${t('diary.weiter')}</button>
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
    body = `${schonEingetragen(state, m, ui.tag)}<button class="mb10 ghost block btn-icon" data-act="diary:scannen">${t('scan.knopf')}</button>
      <label for="suche" class="mute">${t('diary.suchen')}</label><input id="suche" data-input="diary:suche" value="${esc(m.q || '')}" autocomplete="off">
      <div class="mute such-hinweis">${q ? t('diary.treffer', { n: liste.length + mehr.treffer.length + mehr.weitere }) : t('diary.such_hinweis', { n: (alle.length + bls(inhalte).filter((f) => !ids.has(f.id)).length).toLocaleString('de-DE') })}</div>${wiederListe(state, m, ui.tag, q, new Set(liste.map((f) => f.id)))}
      <div class="mv8 row wrap"><button class="link" data-act="diary:eigenes">${t('diary.eigenes')}</button>
        <button class="ghost" data-act="diary:online" ${q && o.status !== 'laedt' ? '' : 'disabled'}>${t(code ? 'off.knopf_barcode' : 'off.knopf')}</button></div>
      <div class="mb6 mute">${t('off.barcode_tipp')} ${t('off.datenschutz')}</div>
      ${offStatus ? `<div class="mute" role="status">${offStatus}</div>` : ''}
      ${liste.map(foodZeile).join('') || (online.length || mehr.treffer.length ? '' : `<div class="mute">${t('diary.nichts_gefunden')}</div>`)}
      ${mehr.treffer.length ? `<h3 class="mt12">${t('bls.titel', { n: mehr.treffer.length + mehr.weitere })}</h3>${mehr.treffer.map(foodZeile).join('')}${mehr.weitere ? `<div class="mute">${t('bls.weitere', { n: mehr.weitere })}</div>` : ''}<div class="mt6 mute">${t('quelle.bls')}</div>` : ''}
      ${online.length ? `<h3 class="mt12">${t('off.titel', { n: online.length })}</h3>${online.map(foodZeile).join('')}<div class="mt6 mute">${t('off.quelle')} ${lizenzLink()}</div>` : ''}${legende()}`;
  }
  return sheet(t('diary.eintragen'), mahlzeit + body, 'diary:schliessen');
}

/** Zustand „Essen eintragen“, frisch geöffnet. Nur hier stehen die inneren Felder des Dialogs. */
export const neuerEintrag = (mahlzeit, mehr = {}) => ({ von: 'diary', typ: 'add', mahlzeit, q: '', pick: null, ...mehr });

// Was im Formular „Eigenes Lebensmittel“ steht, damit Neuzeichnen nichts verwirft
const getippt = () => {
  const wert = (id) => globalThis.document?.getElementById(id)?.value ?? '';
  return { name: wert('en'), gramm: wert('eg'), kcal: wert('ek'), art: wert('ea') };
};

/** Vorschlag nach der Uhrzeit: nachmittags Snacks, spätabends auch. */
export const mahlzeitZur = (stunde = new Date().getHours()) => (stunde < 11 ? 'fr' : stunde < 15 ? 'mi' : stunde < 18 ? 'sn' : stunde < 20 ? 'ab' : 'sn');

// Gewähltes Lebensmittel mit der Menge vom letzten Mal, sonst mit der ersten Portion
const gewaehltes = (state, tag, f) => ({ pick: f, ...portionZu(f, letzteMenge(state.eintraege, f.id, tag)), warum: null });

export const eintragenAktionen = {
  ...wiederAktionen,
  neu: ({ setUi }, el) => setUi({ modal: neuerEintrag(el.dataset.m) }),
  mahlzeit: ({ ui, setUi }, el) => setUi({ modal: { ...ui.modal, mahlzeit: el.dataset.m, entwurf: ui.modal.eigenes ? getippt() : null } }),
  waehle: ({ state, inhalte, ui, setUi }, el) => {
    const f = findeLebensmittel(state, inhalte, el.dataset.id, ui.modal.online?.treffer);
    if (f) setUi({ modal: { ...ui.modal, ...gewaehltes(state, ui.tag, f) } });
  },
  // `lies` ist nur für den Test da: ohne Kamera
  scannen: async (ctx, el, ereignis, lies = scanne) => {
    const code = await lies();
    const { ui, setUi, state, inhalte } = ctx;
    if (!code || ui.modal?.typ !== 'add') return;
    // Schon einmal gewählt: aus dem Gerät, auch ohne Netz
    const bekannt = alleLebensmittel(state, inhalte).find((f) => f.quelle?.code === code);
    if (bekannt) { setUi({ modal: { ...ui.modal, q: code, ...gewaehltes(state, ui.tag, bekannt) } }); return; }
    setUi({ modal: { ...ui.modal, q: code, pick: null, eigenes: false } });
    await eintragenAktionen.online(ctx);
  },
  online: async ({ ui, setUi }) => {
    const q = (ui.modal?.q || '').trim();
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
    setUi({ modal: { ...ui.modal, online: neu, ...(produkt ? { pick: produkt, portionIdx: 0, mul: 1, gramm: null, warum: null } : {}) } });
  },
  portion: ({ ui, setUi }, el) => setUi({ modal: { ...ui.modal, portionIdx: +el.dataset.i, gramm: null } }),
  mul: ({ ui, setUi }, el) => setUi({ modal: { ...ui.modal, mul: +el.dataset.m, gramm: null } }),
  warum: ({ ui, setUi }, el) => setUi({ modal: { ...ui.modal, warum: ui.modal.warum === el.dataset.w ? null : el.dataset.w } }),
  zurueckZurListe: ({ ui, setUi }) => setUi({ modal: { ...ui.modal, pick: null, eigenes: false, wieder: null } }),
  eigenes: ({ ui, setUi }) => setUi({ modal: { ...ui.modal, eigenes: true, entwurf: null } }),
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
    setUi({ modal: { ...ui.modal, eigenes: false, pick: f, portionIdx: 0, mul: 1, gramm: null, warum: null } });
  },
  speichernWeiter: (ctx) => eintragenAktionen.speichern(ctx, null, null, true),
  speichern: ({ store, ui, setUi, toast }, el, ereignis, weiter = false) => {
    const m = ui.modal, f = m.pick, p = f.portionen[m.portionIdx || 0], mul = m.mul || 1;
    const gramm = menge(m);
    if (!(gramm >= MIN_MENGE && gramm <= MAX_MENGE)) { toast(t('diary.menge_ungueltig', { max: MAX_MENGE })); return; }
    const eintrag = {
      ...neueKennung(ui.tag),
      mahlzeit: m.mahlzeit, foodId: f.id, name: f.name, portion: m.gramm == null ? (mul !== 1 ? String(mul).replace('.', ',') + '× ' : '') + p.label : mengenText(f, gramm, f.art),
      gramm, kcal: kcalFuer(f, gramm), kcal100: f.kcal100, art: f.art, warum: m.warum || null,
    };
    store.update((s) => {
      (s.eintraege[ui.tag] = s.eintraege[ui.tag] || []).push(eintrag);
      // Aus Open Food Facts gewählt: lokal merken, damit es künftig auch offline in der Suche steht
      // Aus Netz oder BLS Gewähltes bleibt auf dem Gerät: steht danach oben und zählt bei den Nährstoffen
      if ((f.quelle?.typ === 'off' || f.id.startsWith('bls-')) && !s.eigeneLebensmittel.some((x) => x.id === f.id)) { const { such, ...rest } = f; s.eigeneLebensmittel.unshift({ ...rest, eigen: true }); }
    }, { silent: true });
    setUi({ modal: weiter ? neuerEintrag(m.mahlzeit, { runde: [...(m.runde || []), eintrag.id] }) : null });
    if (weiter) document.querySelector('.sheet .box')?.scrollTo(0, 0);
    toast(t('diary.eingetragen'));
  },
};

export const eintragenEingaben = {
  neuGramm: ({ ui }, el) => { // ohne Neuzeichnen, damit die Eingabe nicht springt
    const m = ui.modal;
    m.gramm = el.value === '' ? NaN : Number(el.value.replace(',', '.'));
    const k = document.getElementById('neuKcal');
    if (k) k.textContent = kcalFuer(m.pick, m.gramm);
    const n = document.getElementById('neuNaehr');
    if (n) n.innerHTML = naehrstoffZeile(m.pick, m.gramm || 0);
    // Die getippte Menge gilt, keine Anzahl mehr
    document.querySelectorAll('[data-act="diary:mul"]').forEach((x) => x.classList.remove('on'));
  },
  suche: ({ ui, setUi }, el) => {
    const pos = el.selectionStart;
    setUi({ modal: { ...ui.modal, q: el.value } });
    const neu = document.getElementById('suche');
    if (neu) { neu.focus(); neu.setSelectionRange(pos, pos); }
  },
};
