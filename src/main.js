// Einstieg: Speicher laden, Inhalte laden, Ansichten zeichnen, Ereignisse verteilen.
// Jede Ansicht (src/views/*.js) exportiert render(ctx), optional renderModal(ctx), actions, inputs.
// Elemente mit data-act="ansicht:aktion" lösen beim Klick actions[aktion] aus,
// data-input="ansicht:aktion" bei Eingabe oder Änderung inputs[aktion].
// Optional: beimOeffnen(ui) vor dem Öffnen über die Navigation, beimNavigieren(ui) bei jedem Wechsel.

import { createStore, localStorageAdapter, persistenzAnfragen, mitStartwerten, LadeFehler } from './store/store.js';
import { ladeInhalte, ladeNachschlag } from './content.js';
import * as sperre from './views/sperre.js';
import { t } from './i18n/de.js';
import { heute, weihnachtsfassung } from './util/date.js';
import { tagNachziehen, dialogVerfaellt } from './util/tageswechsel.js';
import { schneeSteuern } from './util/schnee.js';
import * as home from './views/home.js';
import * as diary from './views/diary.js';
import * as now from './views/now.js';
import * as learn from './views/learn.js';
import * as me from './views/me.js';
import * as plan from './views/plan.js';
import * as kochen from './views/kochen.js';
import * as start_ from './views/start.js';
import * as weg from './views/weg.js';
import * as rituale from './views/rituale.js';
import * as entdecken from './views/entdecken.js';
import * as stattfinden from './views/stattfinden.js';
import { icon } from './util/icons.js';
import { speicherHinweis, behalten } from './util/ui.js';
import { kopfzeile } from './util/logo.js';
import { notiere } from './util/protokoll.js';
import { frage } from './util/frage.js';
import { merkeAngebot, istInstalliert, installAktionen } from './util/installieren.js';

merkeAngebot(); // das Installationsangebot des Browsers kommt oft vor „Ich“

const ansichten = { home, diary, now, learn, me, plan, kochen, start: start_, weg, rituale, entdecken, stattfinden };
const NAV = [['home', 'haus', 'nav.heute'], ['diary', 'buch', 'nav.tagebuch'], ['now', 'moment', 'nav.jetzt'], ['me', 'person', 'nav.ich']];

const ui = { ansicht: 'home', tag: heute(), heute: heute(), modal: null, now: null };
let store, inhalte, toastTimer;

const ctx = () => ({ store, state: store.get(), inhalte, ui, zeichne, toast, setUi });

function setUi(patch) {
  Object.assign(ui, patch);
  zeichne();
}

function modus(state) {
  const m = state.settings.modus;
  if (m === 'hell') return 'light';
  if (m === 'dunkel') return 'dark';
  return matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function toast(text) {
  clearTimeout(toastTimer);
  document.querySelectorAll('.toast').forEach((x) => x.remove());
  const el = document.createElement('div');
  el.className = 'toast';
  el.setAttribute('role', 'status');
  el.textContent = text;
  document.body.appendChild(el);
  toastTimer = setTimeout(() => el.remove(), 2600);
}

export function zeichne() {
  tagNachziehen(ui);
  if (!ui.modal) ansichten[ui.ansicht].vorRender?.(ctx());
  const c = ctx();
  const dialogOben = document.querySelector('.sheet .box')?.scrollTop ?? 0; // Position im Dialog behalten
  document.documentElement.dataset.mode = modus(c.state);
  const v = ansichten[ui.ansicht];
  const modal = ui.modal ? ansichten[ui.modal.von].renderModal(c) : '';
  const zurueck = behalten(document.getElementById('app'));
  document.getElementById('app').innerHTML =
    `${kopfzeile(t('app.name'), t('vielfalt.flagge'), weihnachtsfassung(ui), istInstalliert() ? '' : t('install.knopf'))}${speicherHinweis(store.speicherFehler)}${v.render(c)}${modal}`;
  zurueck();
  document.getElementById('nav').innerHTML = NAV.map(([k, ic, lb]) =>
    `<button data-act="main:nav" data-v="${k}" class="${ui.ansicht === k ? 'on' : ''}" aria-label="${t(lb)}">${icon(ic, { groesse: 24 })}<span>${t(lb)}</span></button>`).join('');
  const box = document.querySelector('.sheet .box');
  if (box && dialogOben) box.scrollTop = dialogOben;
  schneeSteuern(weihnachtsfassung(ui), ui.ansicht);
  v.nachRender?.(c);
}

function ausfuehren(attr, el, ereignis) {
  if (dialogVerfaellt(ui)) { zeichne(); return; } // sonst landet der Eintrag noch auf gestern
  const [ansicht, aktion] = el.dataset[attr].split(':');
  // Nur Klicks, nur der Name der Aktion: so zeigt das App-Feedback, wo ein Weg endet
  if (attr === 'act') notiere(aktion === 'nav' ? `nav:${el.dataset.v}` : `${ansicht}:${aktion}`);
  if (ansicht === 'main') {
    if (aktion === 'vielfalt') frage(t('vielfalt.text'), { titel: t('vielfalt.titel'), ja: t('vielfalt.knopf'), jaIcon: 'stern', nein: null });
    if (aktion === 'installieren') installAktionen.installieren(ctx());
    if (aktion === 'nav') {
      ui.modal = null;
      ui.ansicht = el.dataset.v;
      ui.tag = heute(); // jeder Wechsel beginnt bei heute, nachgetragen wird bewusst
      // Jede Ansicht räumt ihren Zustand selbst auf
      for (const a of Object.values(ansichten)) a.beimNavigieren?.(ui);
      ansichten[ui.ansicht].beimOeffnen?.(ui);
      zeichne();
      window.scrollTo(0, 0);
    }
    return;
  }
  const fn = ansichten[ansicht]?.[attr === 'act' ? 'actions' : 'inputs']?.[aktion];
  fn?.(ctx(), el, ereignis);
}

document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-act]');
  if (!el) return;
  // Klick auf den Hintergrund eines Dialogs schließt nur, wenn wirklich der Hintergrund getroffen wurde.
  if (el.classList.contains('sheet') && e.target !== el) return;
  ausfuehren('act', el, e);
});
for (const art of ['input', 'change']) {
  document.addEventListener(art, (e) => {
    const el = e.target.closest('[data-input]');
    if (el && (el.dataset.on || 'input') === art) ausfuehren('input', el, e);
  });
}

// Zurück in der App nach Mitternacht: neu zeichnen, sonst steht noch der Stand von gestern da (Issue #37)
const neuerTag = () => inhalte && !document.hidden && ui.heute !== heute() && (!ui.modal || dialogVerfaellt(ui));
document.addEventListener('visibilitychange', () => { if (neuerTag()) zeichne(); });
// Bleibt die App über Mitternacht sichtbar, wechselt sie von selbst. Wer außerhalb eines Dialogs gerade tippt, behält den Text.
setInterval(() => {
  if (!neuerTag()) return;
  const getippt = [...document.querySelectorAll('#app input, #app textarea')].some((x) => x.value !== x.defaultValue);
  if (ui.modal || (['home', 'diary', 'me'].includes(ui.ansicht) && !getippt)) zeichne();
}, 10000);

// Wo die App verlassen wird und wo etwas schiefgeht (nur Art und Stelle, keine Meldung)
document.addEventListener('visibilitychange', () => notiere(document.hidden ? 'app:verlassen' : 'app:zurueck'));
addEventListener('error', (e) => notiere(`fehler:${e.error?.name || 'Error'} ${String(e.filename).split('/').pop()}:${e.lineno}`));
addEventListener('unhandledrejection', (e) => notiere(`fehler:${e.reason?.name || 'Promise'}`));

async function start() {
  notiere('app:start');
  // Zuerst registrieren, damit auch von der Sperrseite aus eine neue Version ankommt.
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) haltAktuell();
  const adapter = localStorageAdapter();
  try {
    store = createStore(adapter);
  } catch (e) {
    if (!(e instanceof LadeFehler)) throw e;
    sperre.zeige(e, adapter);
    return;
  }
  try {
    inhalte = await ladeInhalte();
  } catch (e) {
    document.getElementById('app').innerHTML = `<div class="card"><h2>${t('fehler.inhalte')}</h2><p class="mute">${String(e.message)}</p></div>`;
    return;
  }
  // Startwert für die Zufallsreihenfolge und Startdatum einmalig setzen
  if (!store.get().settings.seed || !store.get().settings.startdatum) store.ersetze(mitStartwerten(store.get(), heute()));
  store.subscribe(zeichne);
  addEventListener('storage', (e) => {
    if (e.key !== adapter.key) return;
    try { if (store.nachladen() && !ui.modal) zeichne(); } catch { location.reload(); } // dort läuft eine neuere Version
  });
  zeichne();
  notiere(`app:bereit ${Math.round(performance.now())}ms`); // Ladezeit fürs App-Feedback (Issue #30)
  ladeNachschlag(inhalte);
  persistenzAnfragen();
}

// Die App startet aus dem Zwischenspeicher. Eine neue Version lädt im Hintergrund; neu geladen wird erst,
// wenn die App nicht zu sehen ist und auf „Heute“ nichts offen ist.
function haltAktuell() {
  const sw = navigator.serviceWorker;
  const hatteVersion = !!sw.controller;
  let neu = false;
  sw.addEventListener('controllerchange', () => { neu = hatteVersion; });
  sw.register('sw.js').then((r) => {
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) r.update().catch(() => {});
      else if (neu && !ui.modal && ui.ansicht === 'home') location.reload();
    });
  }).catch(() => {});
}

start();
