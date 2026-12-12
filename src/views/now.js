// Ansicht "Gerade jetzt": geführter Weg in schwierigen Momenten (docs/07-situative-begleitung.md).
// Dreischritt: Was erlebst du gerade? – Was ist dir jetzt wichtig? – Was wählst du?
// Immer ein Ausweg ohne Schuld; Essen ist eine gleichwertige Option (SB-11).

import { t } from '../i18n/de.js';
import { CONFIG } from '../config.js';
import { esc, pille } from '../util/html.js';
import { heute, diffTage } from '../util/date.js';
import { stufe1, stufe2, stufe3 } from '../rules/hunger.js';
import { tagesSumme, luecken, foodsNachId } from '../rules/naehrstoffe.js';
import { icon } from '../util/icons.js';
import { hashText } from '../rules/zufall.js';

let timerId = null;

const neu = () => ({ schritt: 'start', situation: null, hunger: 5, gefuehl: null, energie: null, wichtig: null, wichtigText: '', wahl: null, strategieId: null, timerEnde: null, wirkung: null, ausrutscherText: '' });

function passende(state, sit) {
  const alle = state.strategien;
  const trifft = (s) => !sit || s.situationen?.includes(sit) || ((sit === 'heisshunger' || sit === 'hunger') && s.situationen?.includes('stress'));
  const liste = alle.filter(trifft);
  return (liste.length ? liste : alle).sort((a, b) => (b.favorit ? 1 : 0) - (a.favorit ? 1 : 0)).slice(0, 3);
}

function kommentarStufe(state) {
  const tage = state.settings.startdatum ? diffTage(state.settings.startdatum, heute()) : 0;
  let stufe = 0;
  CONFIG.kommentarStufen.forEach((ab, i) => { if (tage >= ab) stufe = i; });
  return stufe;
}

function hungerBand(h) {
  return h <= 3 ? 'niedrig' : h <= 6 ? 'mittel' : 'hoch';
}

// „Du bist eingeladen“: nur Angebote. Keine Frage nach dem Grund, keine Nachfrage hinterher, nichts wird gespeichert.
const ZEICHEN = { ruhe: 'sofa', trost: 'mond', gesellschaft: 'sprechblase', machen: 'stern', leckeres: 'teller' };

function einladung(arten) {
  return `<div class="card"><h2>${t('einladung.titel')}</h2><div class="mute">${t('einladung.text')}</div>
    ${arten.map((a) => `<button class="opt" data-act="now:einladen" data-id="${a.id}">${icon(ZEICHEN[a.id], { groesse: 24 })} <span><b>${esc(a.titel)}</b><br><span class="mute">${esc(a.kurz)}</span></span></button>`).join('')}</div>`;
}

// Einschübe (docs/13): Rückschlag, Reise, Feier. Der Dialog selbst gehört zu „Heute“ (home.js).
const EINSCHUB_ZEICHEN = { rueckschlag: 'regen', reise: 'landkarte', feier: 'konfetti' };

function einschubAngebot(einschuebe, aktiv) {
  return `<div class="card"><h2>${t('einschub.wahl')}</h2><div class="mute">${t('einschub.wartet_wahl')}</div>
    ${einschuebe.map((e) => `<button class="opt" data-act="home:einschubOeffnen" data-id="${esc(e.id)}">${icon(EINSCHUB_ZEICHEN[e.id], { groesse: 24 })} <span><b>${esc(e.name)}</b><br><span class="mute">${esc(aktiv === e.id ? t('einschub.angeheftet') : e.unter)}</span></span></button>`).join('')}</div>`;
}

function angebot(art, nr, seed) {
  const start = ((hashText(`einladung-${art.id}-${heute()}`) + (seed || 0)) >>> 0) % art.ideen.length; // hashText kann negativ sein
  const idee = art.ideen[(start + nr) % art.ideen.length];
  return `<div class="card"><span class="tag">${esc(art.titel)}</span><h2 style="margin-top:6px">${esc(idee.t)}</h2><p>${esc(idee.x)}</p>
    <button class="block" data-act="now:annehmen">${t('einladung.mach_ich')}</button>
    <button class="block ghost" style="margin-top:8px" data-act="now:anderes_angebot">${t('einladung.anderes')}</button>
    <button class="link block" data-act="now:ablehnen">${t('einladung.zurueck')}</button></div>`;
}

export function render({ state, inhalte, ui }) {
  const n = (ui.now = ui.now || neu());
  const S = inhalte.situationen;
  const sit = S.situationen.find((x) => x.id === n.situation);
  const kopf = (nr, titel) => `<div class="step">${nr ? t('now.schritt', { n: nr }) : ''}</div><h2>${titel}</h2>`;
  const arten = inhalte.einladung || [];
  const eingeladen = n.schritt === 'start' && arten.find((a) => a.id === n.einladung);
  if (eingeladen) return angebot(eingeladen, n.angebot || 0, state.settings.seed);
  let inhalt = '';

  if (n.schritt === 'start') {
    inhalt = `<h2>${t('now.titel')}</h2><div class="mute">${t('now.einleitung')}</div>` +
      S.situationen.map((s) => `<button class="opt" data-act="now:situation" data-id="${s.id}">${icon(s.symbol, { groesse: 24 })} <span>${esc(s.titel)}</span></button>`).join('') +
      `<button class="link" data-act="now:ohneSituation">${t('now.ohne_situation')}</button>`;
  } else if (n.schritt === 'kommentar') {
    const K = S.kommentar, st = K.stufen[Math.min(kommentarStufe(state), K.stufen.length - 1)];
    const eigene = state.strategien.filter((s) => s.situationen?.includes('kommentar') || ['ventil', 'energie', 'beruhigen'].includes(s.typ)).slice(0, 3);
    const ideen = !eigene.length ? inhalte.ideen.filter((i) => i.situationen.includes('kommentar')).slice(0, 3) : [];
    inhalt = `${kopf(0, esc(sit?.titel || ''))}<div class="quote"><b>${esc(st.titel)}</b><br>${esc(st.text)}</div>
      <h3 style="margin-top:14px">${t('now.kommentar_danach')}</h3><div class="mute">${esc(K.auffangen)}</div>
      ${eigene.map((s) => `<div class="entry"><div class="grow"><b>${esc(s.titel)}</b><div class="mute">${t('typ.s.' + s.typ)}${s.dauer_min ? ' · ' + s.dauer_min + ' min' : ''}</div></div></div>`).join('')}
      ${ideen.map((i) => `<div class="entry"><div class="grow"><b>${esc(i.titel)}</b><div class="mute">${t('now.idee')}</div></div></div>`).join('')}
      <button class="block" style="margin-top:12px" data-act="now:ende">${t('now.fertig')}</button>`;
  } else if (n.schritt === 'ausrutscher') {
    inhalt = `${kopf(0, esc(sit?.titel || ''))}<div class="quote">${esc(S.ausrutscher.satz)}</div>
      <label for="at">${esc(S.ausrutscher.frage)}</label><textarea id="at" data-input="now:ausrutscherText" placeholder="${t('home.notiz_platzhalter')}">${esc(n.ausrutscherText)}</textarea>
      <button class="block" style="margin-top:12px" data-act="now:ende">${t('now.fertig')}</button>`;
  } else if (n.schritt === 'erleben') {
    inhalt = `${sit ? `<div class="mute">${esc(sit.einstieg)}</div>` : ''}${kopf(1, t('now.erleben'))}
      ${n.hunger === null
        ? `<label>${t('now.hunger')}</label><div class="quote" id="hh">${esc(S.hunger.nichtGespuert)}</div><button class="link" data-act="now:hungerWieder">${t('now.hunger_doch')}</button>`
        : `<label for="hunger">${t('now.hunger')}: <b id="hv">${n.hunger}</b> (${esc(S.hunger.skala[0])} … ${esc(S.hunger.skala[1])})</label>
      <input id="hunger" type="range" min="1" max="10" value="${n.hunger}" data-input="now:hunger">
      <div class="quote" id="hh">${esc(S.hunger.hinweise[hungerBand(n.hunger)])}</div>
      <button class="ghost" data-act="now:hungerNichts">${t('now.hunger_nichts')}</button>`}
      <label>${t('now.gefuehl')}</label><div>${S.gefuehle.map((g) => pille('now:gefuehl', { g }, esc(g), n.gefuehl === g)).join('')}</div>
      <label>${t('now.energie')}</label><div>${S.energie.map((g) => pille('now:energie', { g }, esc(g), n.energie === g)).join('')}</div>
      <button class="block" style="margin-top:12px" data-act="now:weiter" data-s="wichtig">${t('now.weiter')}</button>`;
  } else if (n.schritt === 'wichtig') {
    inhalt = `${kopf(2, t('now.wichtig'))}<div>${S.wichtig.map((g) => pille('now:wichtig', { g }, esc(g), n.wichtig === g)).join('')}</div>
      <label for="wt">${t('now.eigenes_wort')}</label><input id="wt" value="${esc(n.wichtigText)}" data-input="now:wichtigText">
      <button class="block" style="margin-top:12px" data-act="now:weiter" data-s="waehlen">${t('now.weiter')}</button>`;
  } else if (n.schritt === 'waehlen') {
    const eigene = passende(state, n.situation);
    const ideen = !state.strategien.length ? inhalte.ideen.filter((i) => !n.situation || i.situationen.includes(n.situation) || i.situationen.includes('stress')).slice(0, 3) : [];
    inhalt = `${kopf(3, t('now.waehlen'))}
      ${n.wichtig || n.wichtigText ? `<div class="mute">${t('now.dir_wichtig', { w: esc(n.wichtigText || n.wichtig) })}</div>` : ''}
      <button class="opt" data-act="now:wahl" data-w="essen"><b>${esc(S.optionen.essen.titel)}</b><div class="mute">${esc(S.optionen.essen.text)}</div></button>
      ${eigene.map((s) => `<button class="opt" data-act="now:wahl" data-w="strategie" data-id="${esc(s.id)}"><b>${esc(s.titel)}</b><div class="mute">${t('typ.s.' + s.typ)}${s.dauer_min ? ' · ' + s.dauer_min + ' min' : ''}</div></button>`).join('')}
      ${ideen.map((i) => `<button class="opt" data-act="now:wahl" data-w="idee" data-id="${esc(i.id)}"><b>${esc(i.titel)}</b><div class="mute">${t('now.idee')}</div></button>`).join('')}
      <button class="opt" data-act="now:wahl" data-w="pause"><b>${esc(S.optionen.pause.titel)}</b><div class="mute">${esc(S.optionen.pause.text)}</div></button>
      <button class="opt" data-act="now:wahl" data-w="anderes"><b>${esc(S.optionen.anderes.titel)}</b><div class="mute">${esc(S.optionen.anderes.text)}</div></button>`;
  } else if (n.schritt === 'essen') {
    const foods = inhalte.lebensmittel, stufe = n.stufe || 1;
    const liste = stufe === 1 ? stufe1(foods, luecken(tagesSumme(state.eintraege[heute()] || [], foodsNachId([...foods, ...state.eigeneLebensmittel])))) : stufe === 2 ? stufe2(foods) : stufe3(foods);
    inhalt = `${kopf(0, t('hunger.stufe' + stufe))}<div class="mute">${t('hunger.stufe' + stufe + '_text')}</div>
      ${liste.map((x) => `<div class="entry"><div class="grow"><b>${esc(x.name)}</b><div class="mute">${esc(x.portion)} · ${x.kcal} kcal${x.grund ? ' · ' + t('hunger.grund', { n: x.grund.join(', ') }) : ''}</div></div><button class="ghost" data-act="now:essenWaehlen" data-id="${esc(x.id)}">${t('hunger.eintragen')}</button></div>`).join('')}
      <div class="mute" style="margin-top:8px">${t('hunger.hinweis')}</div>
      <div class="row wrap" style="margin-top:12px">${stufe < 3 ? `<button class="grow" data-act="now:stufeWeiter">${t('hunger.noch')}</button>` : `<div class="mute grow">${t('hunger.ende')}</div>`}<button class="ghost" data-act="now:essenFertig">${t('hunger.reicht')}</button></div>`;
  } else if (n.schritt === 'timer') {
    inhalt = `${kopf(0, t('now.timer_titel'))}<div class="timer" id="timer" role="timer">10:00</div>
      <div class="mute" style="text-align:center">${t('now.timer_text')}</div>
      <button class="block ghost" style="margin-top:12px" data-act="now:timerFertig">${t('now.timer_vorbei')}</button>`;
  } else if (n.schritt === 'danach') {
    const w = n.wahl === 'essen' ? `<button class="ghost block" data-act="now:essenEintragen" style="margin-bottom:8px">${t('now.essen_eintragen')}</button>` : '';
    inhalt = `${kopf(0, esc(S.danach.frage))}${w}${S.danach.antworten.map(([k, l]) => `<button class="opt" data-act="now:wirkung" data-k="${k}">${esc(l)}</button>`).join('')}`;
  } else if (n.schritt === 'ende') {
    const text = S.abschluss[(new Date().getDate()) % S.abschluss.length];
    inhalt = `<h2>${esc(text)}</h2>${n.wirkung === 'gleich' || n.wirkung === 'staerker' ? `<div class="quote">${t('now.nochmal_text')}</div><button class="ghost block" data-act="now:nochmal">${t('now.nochmal')}</button>` : ''}
      <div class="row wrap" style="margin-top:12px"><button class="grow" data-act="now:merken">${t('now.merken')}</button><button class="ghost grow" data-act="now:fertig">${t('now.schliessen')}</button></div>`;
  }
  const start = n.schritt === 'start';
  return (start && arten.length ? einladung(arten) : '') + `<div class="card">${inhalt}</div>`
    + (start && inhalte.einschuebe?.length ? einschubAngebot(inhalte.einschuebe, state.einschub?.id) : '');
}

/** Über die Navigation geöffnet beginnt „Jetzt“ von vorn. */
export const beimOeffnen = (ui) => { ui.now = null; };

export const actions = {
  einladen: ({ ui, setUi }, el) => { setUi({ now: { ...(ui.now || neu()), einladung: el.dataset.id, angebot: 0 } }); window.scrollTo(0, 0); },
  anderes_angebot: ({ ui, setUi }) => setUi({ now: { ...ui.now, angebot: (ui.now.angebot || 0) + 1 } }),
  ablehnen: ({ ui, setUi }) => setUi({ now: { ...ui.now, einladung: null } }),
  annehmen: ({ setUi, toast }) => { toast(t('einladung.viel_freude')); setUi({ ansicht: 'home', now: null }); window.scrollTo(0, 0); },
  situation: ({ ui, setUi }, el) => {
    const id = el.dataset.id;
    setUi({ now: { ...(ui.now || neu()), situation: id, schritt: id === 'ausrutscher' ? 'ausrutscher' : id === 'kommentar' ? 'kommentar' : 'erleben' } });
  },
  ohneSituation: ({ ui, setUi }) => setUi({ now: { ...(ui.now || neu()), schritt: 'erleben' } }),
  hungerNichts: ({ ui, setUi }) => setUi({ now: { ...ui.now, hunger: null } }),
  hungerWieder: ({ ui, setUi }) => setUi({ now: { ...ui.now, hunger: 5 } }),
  gefuehl: ({ ui, setUi }, el) => setUi({ now: { ...ui.now, gefuehl: ui.now.gefuehl === el.dataset.g ? null : el.dataset.g } }),
  energie: ({ ui, setUi }, el) => setUi({ now: { ...ui.now, energie: ui.now.energie === el.dataset.g ? null : el.dataset.g } }),
  wichtig: ({ ui, setUi }, el) => setUi({ now: { ...ui.now, wichtig: ui.now.wichtig === el.dataset.g ? null : el.dataset.g } }),
  weiter: ({ ui, setUi }, el) => setUi({ now: { ...ui.now, schritt: el.dataset.s } }),
  wahl: ({ ui, setUi, store, state, inhalte }, el) => {
    const w = el.dataset.w;
    const n = { ...ui.now, wahl: w, strategieId: el.dataset.id || null };
    if (w === 'idee') { // Startidee in die eigene Liste übernehmen
      const i = inhalte.ideen.find((x) => x.id === el.dataset.id);
      store.update((s) => { s.strategien.push({ id: 's-' + Date.now().toString(36), titel: i.titel, typ: i.typ, situationen: i.situationen, dauer_min: i.dauer_min, notiz: '', herkunft: 'vorschlag', favorit: false, nutzungen: [] }); }, { silent: true });
      n.strategieId = store.get().strategien.at(-1).id;
    }
    if (w === 'pause') { n.timerEnde = Date.now() + CONFIG.pauseSekunden * 1000; n.schritt = 'timer'; }
    else if (w === 'essen') { n.schritt = 'essen'; n.stufe = 1; }
    else n.schritt = 'danach';
    setUi({ now: n });
  },
  stufeWeiter: ({ ui, setUi }) => setUi({ now: { ...ui.now, stufe: Math.min(3, (ui.now.stufe || 1) + 1) } }),
  essenFertig: ({ ui, setUi }) => setUi({ now: { ...ui.now, schritt: 'danach' } }),
  essenWaehlen: ({ state, inhalte, setUi, ui }, el) => {
    const f = [...state.eigeneLebensmittel, ...inhalte.lebensmittel].find((x) => x.id === el.dataset.id);
    if (!f) return;
    const h = new Date().getHours();
    setUi({ ansicht: 'diary', now: null, tag: heute(), modal: { von: 'diary', typ: 'add', mahlzeit: h < 10 ? 'fr' : h < 15 ? 'mi' : h < 20 ? 'ab' : 'sn', q: '', pick: f, portionIdx: 0, mul: 1, warum: 'hunger' } });
  },
  timerFertig: ({ ui, setUi }) => { stoppe(); setUi({ now: { ...ui.now, schritt: 'danach' } }); },
  essenEintragen: ({ setUi }) => { stoppe(); setUi({ ansicht: 'diary', now: null, tag: heute(), modal: { von: 'diary', typ: 'add', mahlzeit: 'sn', q: '', pick: null } }); },
  wirkung: ({ ui, setUi, store }, el) => {
    const k = el.dataset.k, n = { ...ui.now, wirkung: k, schritt: 'ende' };
    if (n.strategieId) {
      store.update((s) => {
        const st = s.strategien.find((x) => x.id === n.strategieId);
        if (st) (st.nutzungen = st.nutzungen || []).push({ datum: heute(), wirkung: k });
      }, { silent: true });
    }
    setUi({ now: n });
  },
  nochmal: ({ ui, setUi }) => setUi({ now: { ...ui.now, schritt: 'waehlen', wahl: null, wirkung: null, strategieId: null } }),
  merken: ({ ui, store, setUi, toast }) => {
    const n = ui.now;
    store.update((s) => { s.begleitung.push({ datum: heute(), situation: n.situation, hunger: n.hunger, gefuehl: n.gefuehl, energie: n.energie, wichtig: n.wichtigText || n.wichtig, wahl: n.wahl, strategieId: n.strategieId, wirkung: n.wirkung, text: n.ausrutscherText || null }); }, { silent: true });
    toast(t('now.gemerkt'));
    setUi({ ansicht: 'home', now: null });
  },
  ende: ({ ui, setUi }) => setUi({ now: { ...ui.now, schritt: 'ende' } }),
  fertig: ({ setUi }) => { stoppe(); setUi({ ansicht: 'home', now: null }); },
};

export const inputs = {
  hunger: ({ ui, inhalte }, el) => { // ohne Neuzeichnen, damit der Regler nicht springt
    ui.now.hunger = +el.value;
    document.getElementById('hv').textContent = el.value;
    document.getElementById('hh').textContent = inhalte.situationen.hunger.hinweise[hungerBand(+el.value)];
  },
  wichtigText: ({ ui }, el) => { ui.now.wichtigText = el.value; },
  ausrutscherText: ({ ui }, el) => { ui.now.ausrutscherText = el.value; },
};

function stoppe() {
  clearInterval(timerId);
  timerId = null;
}

export function nachRender({ ui, setUi, toast }) {
  stoppe();
  const n = ui.now;
  if (ui.ansicht !== 'now' || !n || n.schritt !== 'timer') return;
  const tick = () => {
    const rest = Math.max(0, Math.round((n.timerEnde - Date.now()) / 1000));
    const el = document.getElementById('timer');
    if (el) el.textContent = `${String(Math.floor(rest / 60)).padStart(2, '0')}:${String(rest % 60).padStart(2, '0')}`;
    if (rest <= 0) { stoppe(); toast(t('now.timer_vorbei_toast')); setUi({ now: { ...n, schritt: 'danach' } }); }
  };
  tick();
  timerId = setInterval(tick, 1000);
}
