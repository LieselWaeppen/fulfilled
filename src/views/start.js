// Einführung und Quiz (docs/13): vier Karten, acht Szenen, Vorrang, Startpunkt.
// Der Zwischenstand wird gemerkt (lernpfad.entwurf), damit man weitermachen kann; gültig wird er erst am Ende.

import { t } from '../i18n/de.js';
import { esc } from '../util/html.js';
import { heute } from '../util/date.js';
import { mische } from '../rules/zufall.js';
import { programmtag, fertigeBausteine, bausteinBegonnen, simuliere, bereicheVon, bereichName } from '../rules/lernpfad.js';

/** Angefangenes fortsetzen, sonst neuer Ablauf; ohne Einführung, wenn schon einmal ausgefüllt wurde. */
export function neuerStart(state) {
  if (state.lernpfad.entwurf) return structuredClone(state.lernpfad.entwurf);
  const letztes = state.lernpfad.quiz.at(-1);
  return { teil: letztes ? 'quiz' : 'intro', i: 0, stufen: { ...(letztes?.stufen || {}) }, fokus: [...(letztes?.fokus || [])] };
}

/** Ab welchem Baustein das Ergebnis gilt: dem ersten noch nicht begonnenen. */
function abBlock(programm) {
  const n = fertigeBausteine(programm);
  return bausteinBegonnen(programm, n) ? n + 1 : n;
}

const knoepfe = (zurueck, weiter) => `<div class="row" style="margin-top:12px">${zurueck ? `<button class="ghost" data-act="start:zurueck">${t('start.zurueck')}</button>` : ''}${weiter ? `<button class="grow" data-act="start:weiter">${weiter}</button>` : ''}</div>`;

export function render({ state, inhalte, ui }) {
  const E = inhalte.einstieg, m = ui.start || neuerStart(state);
  const spaeter = `<button class="link" data-act="start:spaeter">${t('start.spaeter')}</button>`;
  if (m.teil === 'intro') {
    const k = E.einfuehrung[m.i];
    return `<div class="card"><div class="step">${t('start.intro_nr', { n: m.i + 1, m: E.einfuehrung.length })}</div><h2>${esc(k.titel)}</h2>${k.absaetze.map((p) => `<p>${esc(p)}</p>`).join('')}
      ${knoepfe(m.i > 0, m.i === E.einfuehrung.length - 1 ? t('start.zum_quiz') : t('start.weiter'))}</div>${spaeter}`;
  }
  if (m.teil === 'quiz') {
    const f = E.fragen[m.i];
    const wahl = mische([1, 2, 3, 4], 97 + m.i * 31);
    return `<div class="card"><div class="step">${t('start.quiz_nr', { n: m.i + 1, m: E.fragen.length })} · ${esc(f.name)}</div><h2>${esc(f.szene)}</h2>${m.i ? '' : `<p class="mute">${esc(E.quizEinleitung)}</p>`}
      ${wahl.map((w) => `<button class="opt ${m.stufen[f.bereich] === w ? 'ok' : ''}" data-act="start:antwort" data-w="${w}">${esc(f.antworten[w - 1])}</button>`).join('')}
      <button class="opt" data-act="start:antwort" data-w="0">${t('start.weiss_nicht')}</button>${knoepfe(true, '')}</div>${spaeter}`;
  }
  if (m.teil === 'fokus') {
    return `<div class="card"><h2>${t('start.fokus_titel')}</h2><p class="mute">${t('start.fokus_text')}</p>
      ${E.fragen.map((f) => `<button class="opt ${m.fokus.includes(f.bereich) ? 'ok' : ''}" data-act="start:fokus" data-b="${esc(f.bereich)}" aria-pressed="${m.fokus.includes(f.bereich)}">${esc(f.name)}</button>`).join('')}
      ${knoepfe(true, t('start.ergebnis'))}</div>`;
  }
  const ab = abBlock(state.fortschritt.programm);
  const entwurf = { ...state.lernpfad, quiz: [...state.lernpfad.quiz, { abBlock: ab, stufen: m.stufen, fokus: m.fokus }] };
  const { folge } = simuliere(entwurf, bereicheVon(inhalte), ab + 8);
  // Wo ein Bereich beim Start dieses Ergebnisses steht (gilt für „Weiß ich nicht“)
  const { stand } = simuliere(state.lernpfad, bereicheVon(inhalte), ab);
  return `<div class="card"><h2>${t('start.hier')}</h2><p class="mute">${t('start.hier_text')}</p>
    ${E.fragen.map((f) => { const s = E.stufen[(m.stufen[f.bereich] || stand[f.bereich].stufe) - 1]; return `<div class="entry"><div class="grow"><b>${esc(f.name)}</b><div class="mute">${esc(s.name)}: ${esc(s.bedeutet)}</div></div><button class="link" data-act="start:aendern" data-b="${esc(f.bereich)}" aria-label="${t('start.aendern_fuer', { name: esc(f.name) })}">${t('start.aendern')}</button></div>`; }).join('')}</div>
    <div class="card"><h2>${t('start.themen')}</h2><p class="mute">${t('start.themen_text')}</p>${folge.slice(ab).map((b) => `<div class="entry"><span class="mute">${t('start.woche', { n: b.i + 5 })}</span><span class="grow">${esc(bereichName(inhalte, b.bereich))}${b.vorne ? ' · ' + t('start.vorrang') : ''}</span></div>`).join('')}
    ${knoepfe(true, t('start.los'))}</div>`;
}

export function renderModal() { return ''; }

const setze = (ctx, patch) => {
  const start = { ...(ctx.ui.start || neuerStart(ctx.state)), ...patch };
  ctx.store.update((s) => { s.lernpfad.entwurf = start; }, { silent: true });
  ctx.setUi({ start });
};
const aktuell = ({ ui, state }) => ui.start || neuerStart(state);
const nachOben = () => window.scrollTo(0, 0);

/** Ein angefangener Durchlauf verfällt, sobald man woanders hin navigiert. */
export const beimNavigieren = (ui) => { ui.start = null; };

export const actions = {
  weiter: (ctx) => {
    const m = aktuell(ctx), E = ctx.inhalte.einstieg;
    if (m.teil === 'intro') setze(ctx, m.i < E.einfuehrung.length - 1 ? { i: m.i + 1 } : { teil: 'quiz', i: 0 });
    else if (m.teil === 'fokus') setze(ctx, { teil: 'ergebnis' });
    else {
      const tag = programmtag(ctx.state.fortschritt.programm, heute());
      ctx.store.update((s) => {
        s.lernpfad.quiz.push({ datum: heute(), tag, abBlock: abBlock(s.fortschritt.programm), stufen: m.stufen, fokus: m.fokus });
        s.lernpfad.spaeter = null;
        s.lernpfad.entwurf = null;
      }, { silent: true });
      ctx.setUi({ ansicht: 'home', start: null });
    }
    nachOben();
  },
  zurueck: (ctx) => {
    const m = aktuell(ctx), E = ctx.inhalte.einstieg;
    if (m.teil === 'ergebnis') setze(ctx, { teil: 'fokus' });
    else if (m.teil === 'fokus') setze(ctx, { teil: 'quiz', i: E.fragen.length - 1 });
    else if (m.teil === 'quiz' && m.i === 0) setze(ctx, { teil: 'intro', i: E.einfuehrung.length - 1 });
    else setze(ctx, { i: m.i - 1 });
    nachOben();
  },
  antwort: (ctx, el) => {
    const m = aktuell(ctx), E = ctx.inhalte.einstieg, w = Number(el.dataset.w);
    const stufen = { ...m.stufen, [E.fragen[m.i].bereich]: w }; // 0 = „Weiß ich nicht“
    setze(ctx, m.i < E.fragen.length - 1 ? { stufen, i: m.i + 1 } : { stufen, teil: 'fokus' });
    nachOben();
  },
  fokus: (ctx, el) => {
    const m = aktuell(ctx), b = el.dataset.b;
    setze(ctx, { fokus: m.fokus.includes(b) ? m.fokus.filter((x) => x !== b) : [...m.fokus, b].slice(-2) });
  },
  aendern: (ctx, el) => {
    const m = aktuell(ctx), b = el.dataset.b;
    setze(ctx, { stufen: { ...m.stufen, [b]: ((m.stufen[b] || simuliere(ctx.state.lernpfad, bereicheVon(ctx.inhalte), abBlock(ctx.state.fortschritt.programm)).stand[b].stufe) % 4) + 1 } });
  },
  spaeter: ({ store, setUi }) => {
    store.update((s) => { s.lernpfad.spaeter = heute(); }, { silent: true });
    setUi({ ansicht: 'home', start: null });
    nachOben();
  },
};
