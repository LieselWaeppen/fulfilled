// Rückfrage als Fenster der App, statt des Systemdialogs `confirm`.
// Gleiches Aussehen wie der Willkommenshinweis, im Browser-Fenster des Claude-Programms sichtbar und testbar.
// Der sichere Knopf ("Abbrechen") hat den Fokus; Escape und ein Klick daneben antworten mit "nein".

import { t } from '../i18n/de.js';
import { esc } from './html.js';
import { icon } from './icons.js';

/**
 * @param {string} text
 * @param {{titel?: string, jaIcon?: string, ja?: string, nein?: string|null, gefahr?: boolean, dritte?: string}} opt  nein: null = nur ein Knopf (Hinweis)
 * @returns {Promise<boolean|'dritte'>}  „dritte“ nur, wenn ein dritter Knopf angegeben ist
 */
export function frage(text, { ja = t('frage.ja'), nein = t('frage.nein'), gefahr = false, dritte = '', jaIcon = '', titel = '' } = {}) {
  if (document.querySelector('.frage')) return Promise.resolve(false); // eine Rückfrage zur Zeit
  return new Promise((fertig) => {
    const vorher = document.activeElement;
    const el = document.createElement('div');
    el.className = 'sheet frage';
    el.innerHTML = `<div class="box" role="alertdialog" aria-modal="true" ${titel ? 'aria-labelledby="frage-titel" ' : ''}aria-describedby="frage-text">
      ${titel ? `<h2 id="frage-titel">${esc(titel)}</h2>` : ''}
      <p id="frage-text" class="mu14">${esc(text)}</p>
      <div class="row wrap s-rechts">
        ${nein === null ? '' : `<button type="button" class="ghost frage-nein">${esc(nein)}</button>`}
        ${dritte ? `<button type="button" class="ghost frage-dritte">${esc(dritte)}</button>` : ''}
        <button type="button" class="${gefahr ? 'danger ' : ''}frage-ja">${esc(ja)}${jaIcon ? ` ${icon(jaIcon, { groesse: 18 })}` : ''}</button></div></div>`;
    const zu = (antwort) => {
      document.removeEventListener('keydown', taste, true);
      el.remove();
      vorher?.focus?.();
      fertig(antwort);
    };
    const taste = (e) => { if (e.key === 'Escape') { e.stopPropagation(); zu(false); } };
    el.addEventListener('click', (e) => {
      if (e.target === el) zu(false);
      else if (e.target.closest('.frage-ja')) zu(true);
      else if (e.target.closest('.frage-nein')) zu(false);
      else if (e.target.closest('.frage-dritte')) zu('dritte');
    });
    document.addEventListener('keydown', taste, true);
    document.body.appendChild(el);
    (el.querySelector('.frage-nein') || el.querySelector('.frage-ja')).focus();
  });
}
