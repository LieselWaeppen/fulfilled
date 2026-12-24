// Seite „Wo möchte ich heute stattfinden?“, gebaut wie „Was kochen wir?“. Aufgerufen von „Heute“.
// Fotos und Aufnahmen liegen nur auf dem Gerät (util/medien.js).

import { t } from '../i18n/de.js';
import { seitenkopf, wirkung } from '../util/ui.js';
import { esc, pille } from '../util/html.js';
import { icon } from '../util/icons.js';
import { heute, kurzesDatum } from '../util/date.js';
import { frage } from '../util/frage.js';
import { RUBRIKEN, MAX_TEXT, dreiVorschlaege, zieheKarte, mitFund, bunteSeite } from '../rules/stattfinden.js';
import { speichereMedium, ladeMedium, loescheMedium, raeumeMedien, verkleinere } from '../util/medien.js';

const ZEICHEN = { alles: 'stern', rueckzug: 'sofa', foto: 'foto', ton: 'mikrofon', lachen: 'lachen', albern: 'albern', wort: 'sprechblase', spur: 'spur', chaos: 'karten' };
const mitAufnahme = (a) => a === 'ton' || a === 'lachen';
let aufnahme = null; // laufender MediaRecorder

const name = (r) => t('statt.rubrik.' + r);
const unterzeile = (g) => `<div class="mute">${icon(ZEICHEN[g.a], { groesse: 18 })} ${name(g.a)} · ${t('statt.weit.' + g.r)}</div>`;
const knopfDatei = (text, zeichen, accept, extra = '') =>
  `<label class="knopfdatei">${icon(zeichen, { groesse: 18 })} ${text}<input type="file" accept="${accept}" ${extra} class="nur-sr" data-input="stattfinden:datei" data-on="change"></label>`;
const vorschau = (m) => (!m ? '' : m.typ === 'bild' ? `<img class="fund" alt="${t('statt.dein_foto')}" decoding="async" src="${m.url}">` : `<audio controls preload="metadata" src="${m.url}"></audio>`);
const adressen = new Map(); // je gespeichertem Medium genau eine Adresse: jede weitere hielte es zusätzlich im Speicher

async function adresse(id) {
  if (!adressen.has(id)) {
    const blob = await ladeMedium(id);
    if (!blob) return null;
    if (!adressen.has(id)) adressen.set(id, URL.createObjectURL(blob));
  }
  return adressen.get(id);
}

function vergiss(id) {
  URL.revokeObjectURL(adressen.get(id));
  adressen.delete(id);
}

function fangen(g, ui) {
  if (g.a === 'foto') return knopfDatei(t('statt.foto_machen'), 'foto', 'image/*', 'capture="environment"');
  if (mitAufnahme(g.a)) {
    return `<button class="block ghost btn-icon" data-act="stattfinden:aufnehmen">${icon(ui.stattLaeuft ? 'stopp' : 'mikrofon', { groesse: 18 })} ${t(ui.stattLaeuft ? 'statt.stopp' : 'statt.aufnehmen')}</button>`
      + (ui.stattHinweis ? `<p class="mute" role="status">${t('statt.kein_mikro')}</p>${knopfDatei(t('statt.datei'), 'mikrofon', 'audio/*')}` : '');
  }
  if (g.a === 'wort') return `<label for="statttext">${t('statt.dein_wort')}</label><textarea id="statttext" maxlength="${MAX_TEXT}" data-input="stattfinden:text">${esc(ui.stattText || '')}</textarea>`;
  return '';
}

const karte = (g, marke = '') =>
  `<div class="card"><span class="tag">${marke || name(g.a)}</span><h3>${esc(g.t)}</h3><div class="mute">${t('statt.weit.' + g.r)}</div><p class="mv8">${esc(g.x)}</p><button class="ghost" data-act="stattfinden:probieren" data-t="${esc(g.t)}">${t('statt.probieren')}</button></div>`;
const findeIdee = (inhalte, titel) => [...inhalte.stattfinden, ...(inhalte.stattfindenOffen || [])].find((g) => g.t === titel);

function auswahl(state, inhalte, ui, rubrik) {
  if (rubrik === 'chaos') {
    const k = ui.stattKarte;
    return k
      ? `<div class="card geheim"><span class="tag">${t('statt.geheim')}</span><h2 class="mt6">${esc(k.t)}</h2><p>${esc(k.x)}</p><button class="block" data-act="stattfinden:erfuellt">${t('statt.erfuellt')}</button><button class="link block" data-act="stattfinden:ziehen">${t('statt.andere_karte')}</button></div>`
      : `<div class="card verdeckt">${icon('karten', { groesse: 56 })}<h3>${t('statt.auftrag')}</h3><p class="mute">${t('statt.auftrag_text')}</p><button class="block" data-act="stattfinden:ziehen">${t('statt.ziehen')}</button></div>`;
  }
  const wahl = { seed: state.settings.seed, tag: heute(), seite: ui.stattSeite || 0 };
  let karten;
  if (rubrik === 'alles') {
    const { machen, mensch, frei } = bunteSeite(inhalte.stattfinden, inhalte.stattfindenOffen || [], state.stattfinden.funde.length, wahl);
    karten = karte(machen, t('statt.machen')) + karte(mensch, t('statt.mensch')) + karte(frei, t('statt.frei'));
  } else {
    karten = dreiVorschlaege(inhalte.stattfinden, rubrik, wahl).map((g) => karte(g)).join('');
  }
  return `${karten}<button class="block" data-act="stattfinden:weitere">${t('statt.weitere')}</button>`;
}

function gesammelt(state) {
  const funde = state.stattfinden.funde;
  if (!funde.length) return '';
  return `<div class="card"><h2>${t('statt.hier_warst_du')}</h2>${[...funde].sort((a, b) => b.datum.localeCompare(a.datum)).slice(0, 20).map((f) => `<div class="s-block entry">
    <div class="row sp"><b class="grow">${icon(ZEICHEN[f.rubrik] || 'stern', { groesse: 18 })} ${esc(f.titel)}</b><button class="link" data-act="stattfinden:entfernen" data-id="${esc(f.id)}" aria-label="${t('statt.entfernen', { name: esc(f.titel) })}">${icon('kreuz', { groesse: 18 })}</button></div>
    <div class="mute">${esc(kurzesDatum(f.datum))}${f.nachgetragen ? ' · ' + t('nachtragen.markiert') : ''}</div>${f.text ? `<div>${esc(f.text)}</div>` : ''}
    ${f.bewegt || f.datum === heute() ? wirkung(f.bewegt, 'stattfinden:bewegt', { daten: { id: f.id } }) : ''}
    ${f.medium ? `<div data-medium="${esc(f.id)}" data-typ="${f.medium === 'bild' ? 'bild' : 'ton'}"></div>` : ''}</div>`).join('')}</div>`;
}

export function render({ state, inhalte, ui }) {
  const rubrik = ui.stattRubrik || 'alles';
  const offen = findeIdee(inhalte, ui.stattOffen);
  const reiter = offen ? '' : `<div class="reiter">${RUBRIKEN.map((r) => pille('stattfinden:rubrik', { r }, `${icon(ZEICHEN[r], { groesse: 18 })} ${name(r)}`, rubrik === r)).join('')}</div>
    <div class="mute">${t(rubrik === 'chaos' ? 'statt.text_chaos' : rubrik === 'albern' ? 'statt.text_albern' : 'statt.text')}</div>`;
  const kopf = seitenkopf(t('statt.titel'), { symbol: 'stern', art: 'statt-kopf', inhalt: reiter });
  if (offen) {
    return `${kopf}<div class="card">${unterzeile(offen)}<h2 class="mt6">${esc(offen.t)}</h2><p>${esc(offen.x)}</p>${fangen(offen, ui)}${vorschau(ui.stattMedium)}
      <button class="mt12 block" data-act="stattfinden:dawar">${t('statt.da_war_ich')}</button><button class="link block" data-act="stattfinden:anders">${t('statt.anders')}</button></div>`;
  }
  return kopf + auswahl(state, inhalte, ui, rubrik) + gesammelt(state);
}

export function renderModal() { return ''; }

/** Gespeicherte Fotos und Aufnahmen erst nach dem Zeichnen einsetzen. */
export function nachRender() {
  for (const el of document.querySelectorAll('[data-medium]')) {
    adresse(el.dataset.medium).then((url) => {
      if (!url || !el.isConnected) return;
      el.innerHTML = vorschau({ typ: el.dataset.typ, url });
    }).catch(() => {});
  }
}

function leeren(ui) {
  aufnahme?.stop();
  if (ui.stattMedium) URL.revokeObjectURL(ui.stattMedium.url);
  Object.assign(ui, { stattOffen: null, stattMedium: null, stattText: '', stattHinweis: false, stattLaeuft: false });
}

async function merke({ store, toast }, idee, ui) {
  const id = 's-' + Date.now().toString(36);
  const m = ui.stattMedium, text = ui.stattText;
  let medium = null;
  // Vor dem Speichern leeren: ein zweites Tippen fände sonst dasselbe Foto noch einmal
  leeren(ui);
  ui.stattKarte = null;
  if (m) {
    try {
      await speichereMedium(id, m.blob);
      medium = m.typ;
    } catch { toast(t('statt.nicht_gespeichert')); }
  }
  const vorher = store.get().stattfinden.funde;
  store.update((s) => { s.stattfinden.funde = mitFund(s.stattfinden.funde, { id, datum: heute(), rubrik: idee.a, titel: idee.t, text, medium }); });
  raeumeMedien(store, vorher);
}

function setzeMedium(ui, blob, typ) {
  if (ui.stattMedium) URL.revokeObjectURL(ui.stattMedium.url);
  ui.stattMedium = { blob, typ, url: URL.createObjectURL(blob) };
}

export const beimOeffnen = (ui) => { ui.stattKarte = null; };
/** Beim Verlassen: Aufnahme beenden, Foto und Text nicht zur nächsten Idee mitnehmen. */
export const beimNavigieren = leeren;

export const actions = {
  rubrik: ({ setUi }, el) => setUi({ stattRubrik: el.dataset.r, stattSeite: 0 }),
  weitere: ({ ui, setUi }) => { setUi({ stattSeite: (ui.stattSeite || 0) + 1 }); window.scrollTo(0, 0); },
  probieren: ({ ui, setUi }, el) => { leeren(ui); setUi({ stattOffen: el.dataset.t }); window.scrollTo(0, 0); },
  bewegt: ({ store }, el) => store.update((s) => { const f = s.stattfinden.funde.find((x) => x.id === el.dataset.id); if (f) f.bewegt = true; }),
  anders: ({ ui, zeichne }) => { leeren(ui); zeichne(); },
  ziehen: ({ ui, setUi, inhalte }) => setUi({ stattKarte: zieheKarte(inhalte.stattfinden, ui.stattKarte?.t) }),
  erfuellt: (ctx) => { if (ctx.ui.stattKarte) merke(ctx, ctx.ui.stattKarte, ctx.ui); },
  dawar: (ctx) => {
    const idee = findeIdee(ctx.inhalte, ctx.ui.stattOffen);
    if (!idee) return;
    if (aufnahme) { ctx.toast(t('statt.erst_stopp')); return; }
    merke(ctx, idee, ctx.ui);
  },
  aufnehmen: async ({ ui, setUi, zeichne }) => {
    if (aufnahme) { aufnahme.stop(); return; }
    const offen = ui.stattOffen;
    try {
      const strom = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (aufnahme || ui.stattOffen !== offen) { strom.getTracks().forEach((x) => x.stop()); return; } // inzwischen woanders
      const teile = [];
      const r = new MediaRecorder(strom);
      r.ondataavailable = (e) => teile.push(e.data);
      r.onstop = () => {
        strom.getTracks().forEach((x) => x.stop()); // Mikrofon nie weiterlaufen lassen
        aufnahme = null;
        if (ui.stattOffen !== offen) return; // inzwischen woanders
        setzeMedium(ui, new Blob(teile, { type: r.mimeType }), 'ton');
        ui.stattLaeuft = false;
        zeichne();
      };
      r.start();
      aufnahme = r;
      setUi({ stattLaeuft: true, stattHinweis: false });
    } catch { if (ui.stattOffen === offen) setUi({ stattHinweis: true }); }
  },
  entfernen: async ({ store }, el) => {
    if (!(await frage(t('statt.entfernen_frage'), { ja: t('frage.loeschen'), gefahr: true }))) return;
    const id = el.dataset.id;
    loescheMedium(id).catch(() => {});
    vergiss(id);
    store.update((s) => { s.stattfinden.funde = s.stattfinden.funde.filter((f) => f.id !== id); });
  },
};

export const inputs = {
  text: ({ ui }, el) => { ui.stattText = el.value; },
  datei: async ({ ui, zeichne }, el) => {
    const f = el.files?.[0];
    if (!f) return;
    const bild = f.type.startsWith('image'), offen = ui.stattOffen;
    const blob = bild ? await verkleinere(f) : f;
    if (ui.stattOffen !== offen) return; // inzwischen woanders
    setzeMedium(ui, blob, bild ? 'bild' : 'ton');
    zeichne();
  },
};
