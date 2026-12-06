// Kleine Helfer für HTML-Zeichenketten. Nutzereingaben immer mit esc() ausgeben.

import { AMPEL } from '../rules/ampel.js';
import { icon } from './icons.js';

export const esc = (s) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

/** Ampel mit Form und Wort, nie nur Farbe (QS-5). */
export const ampelZeichen = (farbe) =>
  `<i class="dot ${farbe}" aria-hidden="true"></i><span>${AMPEL[farbe].wort}</span>`;

export function ampelBalken(v) {
  if (!v.summe) return '<div class="bar" role="img" aria-label="Noch nichts eingetragen"></div>';
  const p = (x) => ((x / v.summe) * 100).toFixed(1);
  return `<div class="bar" role="img" aria-label="Verteilung nach Ampel"><i class="g" style="width:${p(v.g)}%"></i><i class="y" style="width:${p(v.y)}%"></i><i class="r" style="width:${p(v.r)}%"></i></div>`;
}

export const legende = () =>
  `<div class="legend"><span><i class="dot g" aria-hidden="true"></i>leicht</span><span><i class="dot y" aria-hidden="true"></i>solide</span><span><i class="dot r" aria-hidden="true"></i>dicht</span></div>`;

export function ring(kcal, ziel) {
  const p = Math.min(1, kcal / ziel), r = 56, C = 2 * Math.PI * r;
  return `<svg viewBox="0 0 132 132" width="132" height="132" aria-hidden="true"><circle cx="66" cy="66" r="${r}" fill="none" style="stroke:var(--track)" stroke-width="12"/><circle cx="66" cy="66" r="${r}" fill="none" style="stroke:${kcal > ziel ? 'var(--y)' : 'var(--brand)'}" stroke-width="12" stroke-linecap="round" stroke-dasharray="${(C * p).toFixed(1)} ${C.toFixed(1)}" transform="rotate(-90 66 66)"/></svg>`;
}

export const sheet = (titel, inhalt, schliessen) =>
  `<div class="sheet" data-act="${schliessen}"><div class="box" role="dialog" aria-modal="true"><div class="row sp"><h2 style="margin:0">${titel}</h2><button class="link" data-act="${schliessen}" aria-label="Schließen">${icon('kreuz', { groesse: 20 })}</button></div>${inhalt}</div></div>`;

export const pille = (act, daten, text, an) =>
  `<button class="pill ${an ? 'on' : ''}" data-act="${act}" ${Object.entries(daten).map(([k, v]) => `data-${k}="${esc(v)}"`).join(' ')} aria-pressed="${!!an}">${text}</button>`;
