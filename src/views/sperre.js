// Sperrseite: Der gespeicherte Stand ist nicht lesbar. Bis zu einer bewussten Wahl wird nichts geschrieben.

import { t } from '../i18n/de.js';
import { APP_ID } from '../store/store.js';
import { frage } from '../util/frage.js';

/** Inhalt der Sicherungsdatei: lesbare Stände im Export-Format (später importierbar), sonst unverändert. */
export function sicherung(roh) {
  try {
    return JSON.stringify({ app: APP_ID, daten: JSON.parse(roh) }, null, 2);
  } catch {
    return roh;
  }
}

export function render(code) {
  return `<div class="card" role="alert"><h2>${t('sperre.titel')}</h2><p>${t('sperre.grund.' + code)}</p><p>${t('sperre.sicher')}</p>
    <div class="row wrap" style="margin-top:12px"><button id="sperre-laden">${t('sperre.neu_laden')}</button><button class="ghost" id="sperre-sichern">${t('sperre.sichern')}</button></div>
    ${code === 'unlesbar' ? `<div style="margin-top:16px"><button class="danger" id="sperre-neu">${t('sperre.neu_beginnen')}</button></div>` : ''}</div>`;
}

export function zeige(fehler, adapter) {
  document.getElementById('app').innerHTML = render(fehler.code);
  document.getElementById('sperre-laden').onclick = () => location.reload();
  document.getElementById('sperre-sichern').onclick = () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([sicherung(fehler.roh)], { type: 'application/json' }));
    a.download = 'fulfilled-gerettet.json';
    a.click();
    URL.revokeObjectURL(a.href);
  };
  const neu = document.getElementById('sperre-neu');
  if (neu) neu.onclick = async () => {
    if (!(await frage(t('sperre.neu_frage'), { ja: t('frage.neu'), gefahr: true }))) return;
    if (adapter.beiseitelegen()) location.reload();
    else await frage(t('sperre.neu_fehler'), { ja: t('frage.ok'), nein: null });
  };
}
