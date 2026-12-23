// „Du bist eingeladen“, Einschub-Angebot und die Vorschläge bei „Jetzt“.

import { CONFIG } from '../config.js';
import { t } from '../i18n/de.js';
import { esc } from '../util/html.js';
import { heute, diffTage } from '../util/date.js';
import { icon } from '../util/icons.js';
import { stufe } from '../rules/wochenblick.js';
import { hashText } from '../rules/zufall.js';
import { angeleitet } from './meditation.js';

/** Leere eigene Strategie, so wie sie gespeichert wird. */
export const neueStrategie = () => ({ id: 's-' + Date.now().toString(36), titel: '', typ: 'glueck', situationen: [], dauer_min: null, notiz: '', herkunft: 'eigen', favorit: false, nutzungen: [] });

/** Strategie aus einer Startidee (content/ideen). */
export const ausIdee = (i) => ({ ...neueStrategie(), titel: i.titel, typ: i.typ, situationen: i.situationen, dauer_min: i.dauer_min, herkunft: 'vorschlag' });

export function passende(state, sit) {
  const alle = state.strategien;
  const trifft = (s) => !sit || s.situationen?.includes(sit) || ((sit === 'heisshunger' || sit === 'hunger') && s.situationen?.includes('stress'));
  const liste = alle.filter(trifft);
  return [...(liste.length ? liste : alle)].sort((a, b) => (b.favorit ? 1 : 0) - (a.favorit ? 1 : 0)).slice(0, 3);
}

export function kommentarStufe(state) {
  const tage = state.settings.startdatum ? diffTage(state.settings.startdatum, heute()) : 0;
  let stufe = 0;
  CONFIG.kommentarStufen.forEach((ab, i) => { if (tage >= ab) stufe = i; });
  return stufe;
}

export function hungerBand(h) {
  return h <= 3 ? 'niedrig' : h <= 6 ? 'mittel' : 'hoch';
}

// „Du bist eingeladen“: nur Angebote. Keine Frage nach dem Grund, keine Nachfrage hinterher, nichts wird gespeichert.
export const ZEICHEN = { ruhe: 'sofa', trost: 'mond', gesellschaft: 'sprechblase', machen: 'stern', leckeres: 'teller' };

export function einladung(arten) {
  return `<div class="card"><h2>${t('einladung.titel')}</h2><div class="mute">${t('einladung.text')}</div>
    ${arten.map((a) => `<button class="opt" data-act="now:einladen" data-id="${a.id}">${icon(ZEICHEN[a.id], { groesse: 24 })} <span><b>${esc(a.titel)}</b><br><span class="mute">${esc(a.kurz)}</span></span></button>`).join('')}</div>`;
}

// Einschübe (docs/13): Rückschlag, Reise, Feier. Der Dialog selbst gehört zu „Heute“ (home.js).
export const EINSCHUB_ZEICHEN = { rueckschlag: 'regen', reise: 'landkarte', feier: 'konfetti', teller: 'sprechblase', dose: 'keks', viele: 'leute' };

export function einschubAngebot(einschuebe, aktiv) {
  return `<div class="card"><h2>${t('einschub.wahl')}</h2><div class="mute">${t('einschub.wartet_wahl')}</div>
    ${einschuebe.map((e) => `<button class="opt" data-act="home:einschubOeffnen" data-id="${esc(e.id)}">${icon(EINSCHUB_ZEICHEN[e.id], { groesse: 24 })} <span><b>${esc(e.name)}</b><br><span class="mute">${esc(aktiv === e.id ? t('einschub.angeheftet') : e.unter)}</span></span></button>`).join('')}</div>`;
}

export function angebot(art, nr, seed) {
  const start = ((hashText(`einladung-${art.id}-${heute()}`) + (seed || 0)) >>> 0) % art.ideen.length; // hashText kann negativ sein
  const idee = art.ideen[(start + nr) % art.ideen.length];
  return `<div class="card"><span class="tag">${esc(art.titel)}</span><h2 class="mt6">${esc(idee.t)}</h2><p>${esc(idee.x)}</p>
    <button class="block" data-act="now:annehmen">${t('einladung.mach_ich')}</button>
    <button class="mt8 block ghost" data-act="now:anderes_angebot">${t('einladung.anderes')}</button>
    <button class="link block" data-act="now:ablehnen">${t('einladung.zurueck')}</button>${angeleitet(art)}</div>`;
}
