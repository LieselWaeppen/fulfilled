// App auf den Home-Bildschirm legen (Issue #34). Ein Knopf unter „Ich → Die App“:
// Wo der Browser den Installationsdialog anbietet (Chrome, Android), öffnet der Knopf ihn.
// Sonst, vor allem auf dem iPhone, öffnet er eine Anleitung. Ist die App schon installiert, fehlt der Knopf.
// Vorbild: Pattern Projector (install-button.tsx), eigenständig gebaut.

import { t } from '../i18n/de.js';
import { frage } from './frage.js';

let angebot = null; // das Ereignis `beforeinstallprompt`, solange der Browser den Dialog anbietet

/** Früh aufrufen (beim Start): das Ereignis kommt oft, bevor „Ich“ gezeichnet wird. */
export function merkeAngebot(ziel = globalThis) {
  ziel.addEventListener?.('beforeinstallprompt', (e) => { e.preventDefault(); angebot = e; });
  ziel.addEventListener?.('appinstalled', () => { angebot = null; });
}

/** 'ios' | 'android' | 'desktop' */
export function plattform(ua = globalThis.navigator?.userAgent || '', istTouchMac = false) {
  if (/Android/.test(ua)) return 'android';
  if (/iPad|iPhone|iPod/.test(ua) || istTouchMac) return 'ios'; // iPadOS meldet sich als Mac, hat aber Touch
  return 'desktop';
}

/** Läuft die App schon als installierte App? Nicht gemerkt, sondern abgefragt: wer sie löscht, sieht den Knopf wieder. */
export function istInstalliert(win = globalThis) {
  return win.navigator?.standalone === true || !!win.matchMedia?.('(display-mode: standalone)').matches;
}

/** Gibt es schon Eintragungen, die beim Wechsel in die installierte App fehlen könnten? */
export function hatEintraege(state) {
  const voll = (o) => Object.keys(o || {}).length > 0;
  return voll(state.eintraege) || voll(state.gewichte) || voll(state.notizen) || voll(state.stimmung) || voll(state.ereignisse)
    || (state.stattfinden?.funde?.length ?? 0) > 0 || (state.strategien?.length ?? 0) > 0 || (state.begleitung?.length ?? 0) > 0;
}

export const anleitungsschluessel = (p) => `install.anleitung_${p}`;

export function installierbar() { return !!angebot; }

export const installAktionen = {
  installieren: async ({ state, toast }) => {
    if (hatEintraege(state)) {
      const wahl = await frage(t('install.speicher'), { titel: t('install.titel'), ja: t('install.weiter'), dritte: t('install.erst_export') });
      if (wahl === 'dritte') return (await import('../teile/sicherung.js')).sicherungsAktionen.export({ state, toast });
      if (!wahl) return;
    }
    if (angebot) {
      const e = angebot;
      angebot = null; // der Browser erlaubt den Dialog nur einmal je Ereignis
      e.prompt();
      return;
    }
    const touchMac = /Macintosh/.test(globalThis.navigator?.userAgent || '') && (globalThis.navigator?.maxTouchPoints || 0) > 1;
    await frage(t(anleitungsschluessel(plattform(undefined, touchMac))), { titel: t('install.titel'), ja: t('frage.ok'), nein: null });
  },
};
