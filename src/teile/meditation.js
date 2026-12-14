// Meditationsmomente unter „Jetzt“: die Pause mit Atemkreis und die geführten Momente unter „Ruhe“. Nichts wird gespeichert.
import { CONFIG } from '../config.js';
import { t } from '../i18n/de.js';
import { esc, pille } from '../util/html.js';
import { waehlbar, klingt, wecken, spiele, stille } from '../util/klang.js';
import { atemStart, atemEnde } from '../util/atemkreis.js';

export const SCHRITT_SEKUNDEN = 20;
const klang = (state) => klingt(state.settings.klang);
const uhr = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
const rest = (ende) => Math.max(0, Math.round((ende - Date.now()) / 1000));
const seit = (n) => Math.max(0, CONFIG.pauseSekunden - (n.timerEnde - Date.now()) / 1000);

// Der Kreis läuft ab Beginn durch; nach einem Neuzeichnen steigt er an derselben Stelle wieder ein
const kreis = (seitSekunden) => `<div class="atemfeld" aria-hidden="true"><canvas id="atem" width="360" height="360" data-seit="${seitSekunden.toFixed(1)}"></canvas></div>`;
const klangWahl = (state) => `<div class="s-mitte mt12"><div class="mute mb6">${t('klang.titel')}</div>${waehlbar().map((k) => pille('now:klang', { k }, t('klang.' + k), klang(state) === k)).join('')}${waehlbar().includes('amsel') ? '' : `<div class="mute">${t('klang.netz')}</div>`}</div>`;

export function pause(state, n) {
  return `${kreis(seit(n))}<div class="s-mitte" id="timer" role="timer">${uhr(rest(n.timerEnde))}</div>
    <div class="s-mitte mute">${t('now.timer_text')}</div>
    <button class="mt12 block ghost" data-act="now:timerFertig">${t('now.timer_vorbei')}</button>
    ${klangWahl(state)}`;
}

/** Die angeleiteten Momente, die unter einem Angebot zur Wahl stehen. */
export const angeleitet = (art) => (art.gefuehrt?.length
  ? `<div class="mt12 mute">${t('meditation.angeleitet')}</div><div class="row wrap">${art.gefuehrt.map((m) => `<button class="ghost" data-act="now:gefuehrt" data-id="${esc(m.id)}">${esc(m.t)}</button>`).join('')}</div>`
  : '');

const finde = (arten, id) => arten.flatMap((a) => a.gefuehrt || []).find((m) => m.id === id);

export function gefuehrt(state, inhalte, n) {
  const m = finde(inhalte.einladung, n.meditation);
  if (!m || n.teil >= m.schritte.length) {
    return `<h2>${t('meditation.ende')}</h2><button class="mt12 block" data-act="now:fertig">${t('now.schliessen')}</button>`;
  }
  return `<span class="tag">${esc(m.t)}</span>${kreis(n.teil * SCHRITT_SEKUNDEN + SCHRITT_SEKUNDEN - rest(n.teilEnde))}
    <p class="s-mitte" aria-live="assertive"><b>${esc(m.schritte[n.teil])}</b></p>
    <div class="s-mitte mute">${t('now.schritt_von', { n: n.teil + 1, m: m.schritte.length })}</div>
    <button class="mt12 block ghost" data-act="now:teilWeiter">${t('meditation.weiter')}</button>
    ${klangWahl(state)}<div class="s-mitte"><button class="link" data-act="now:fertig">${t('meditation.genug')}</button></div>`;
}

const naechsterTeil = ({ ui, setUi }) => {
  setUi({ now: { ...ui.now, teil: ui.now.teil + 1, teilEnde: Date.now() + SCHRITT_SEKUNDEN * 1000 } });
};

export const meditationAktionen = {
  gefuehrt: ({ ui, setUi }, el) => {
    wecken();
    setUi({ now: { ...ui.now, einladung: null, schritt: 'gefuehrt', meditation: el.dataset.id, teil: 0, teilEnde: Date.now() + SCHRITT_SEKUNDEN * 1000 } });
    globalThis.scrollTo?.(0, 0);
  },
  teilWeiter: (c) => naechsterTeil(c),
  klang: ({ store, zeichne }, el) => {
    wecken(); // aus dem Antippen heraus, sonst bleibt das Gerät still
    store.update((s) => { s.settings.klang = el.dataset.k; }, { silent: true });
    zeichne();
  },
  timerFertig: ({ ui, setUi }) => { beenden(); setUi({ now: { ...ui.now, schritt: 'danach' } }); },
};

let timerId = null;

/** Stoppt Uhr, Kreis und Klang. */
export function beenden() {
  clearInterval(timerId);
  timerId = null;
  atemEnde();
  stille();
}

/** Nach jedem Zeichnen: Uhr und Klang passend zum Schritt laufen lassen. */
export function takt(c) {
  const { ui, state, setUi, toast } = c, n = ui.now;
  clearInterval(timerId);
  timerId = null;
  const inPause = n?.schritt === 'timer', gefuehrtLaeuft = n?.schritt === 'gefuehrt';
  if (ui.ansicht !== 'now' || (!inPause && !gefuehrtLaeuft)) { atemEnde(); stille(); return; }
  spiele(klang(state));
  const leinwand = document.getElementById('atem');
  if (leinwand) atemStart(leinwand, Number(leinwand.dataset.seit));
  const tick = () => {
    // Die Ansicht wurde verlassen, ohne neu zu takten: Uhr, Kreis und Klang anhalten
    if (!ui.now || ui.ansicht !== 'now') { beenden(); return; }
    if (gefuehrtLaeuft) {
      const m = finde(c.inhalte.einladung, n.meditation);
      if (m && n.teil < m.schritte.length && rest(n.teilEnde) <= 0) naechsterTeil(c);
      return;
    }
    const r = rest(n.timerEnde), el = document.getElementById('timer');
    if (el) el.textContent = uhr(r);
    if (r <= 0) { beenden(); toast(t('now.timer_vorbei_toast')); setUi({ now: { ...n, schritt: 'danach' } }); }
  };
  tick();
  timerId = setInterval(tick, 1000);
}
