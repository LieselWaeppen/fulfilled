// Begleitung durch die Schritte zur Verantwortung („Es ist etwas passiert“). Nichts daraus landet im Speicher.
import { esc } from '../util/html.js';

/** Die eigene Karte oben auf „Jetzt“. */
export const karte = (V) => `<div class="card"><span class="tag">${esc(V.karte.marke)}</span><h2>${esc(V.karte.titel)}</h2>
  <p>${esc(V.karte.satz)}</p><button class="block" data-act="now:begleiten">${esc(V.karte.knopf)}</button></div>`;

export function begleitung(V, n) {
  const genug = `<button class="link" data-act="now:fertig">${esc(V.genug)}</button>`;
  if (n.schritt === 'rp_vorstellung') {
    return `<h2>${esc(V.vorstellung.titel)}</h2>${V.vorstellung.text.map((x) => `<p>${esc(x)}</p>`).join('')}
      <button class="mt12 block" data-act="now:rpWahl">${esc(V.vorstellung.los)}</button>${genug}`;
  }
  const phase = V.phasen.find((x) => x.id === n.phase);
  const tun = V.phasen.flatMap((x) => x.optionen || []).find((o) => o.id === n.tun);
  if (n.schritt === 'rp_tun' && tun) {
    const zurueck = `<button class="link" data-act="now:rpPhase" data-id="verantwortung">${esc(V.andereHandlung)}</button>`;
    return tun.frage
      ? `<h2>${esc(tun.titel)}</h2><label for="at">${esc(tun.frage)}</label><textarea id="at" data-input="now:ausrutscherText">${esc(n.ausrutscherText)}</textarea>
        <button class="mt12 block" data-act="now:ende">${esc(V.fertig)}</button>${zurueck}`
      : `<h2>${esc(tun.titel)}</h2><p>${esc(tun.text)}</p><button class="mt12 block" data-act="now:fertig">${esc(V.fertig)}</button>${zurueck}`;
  }
  if (n.schritt === 'rp_wahl' || !phase) {
    return `<h2>${esc(V.frage)}</h2>${V.phasen.map((x) => `<button class="opt" data-act="now:rpPhase" data-id="${esc(x.id)}">${esc(x.satz)}</button>`).join('')}
      <div class="mute">${esc(V.still)}</div>${genug}`;
  }
  return `<span class="tag">${esc(phase.name)}</span><div class="quote">${esc(phase.satz)}</div>
    <p>${esc(phase.willkommen)}</p><p><b>${esc(phase.einladung)}</b></p>
    ${(phase.optionen || []).map((o) => `<button class="opt" data-act="${o.essen ? 'now:essenEintragen' : 'now:rpTun'}" data-id="${esc(o.id)}">${esc(o.titel)}</button>`).join('')}
    ${phase.naechste ? `<button class="mt12 block" data-act="now:rpPhase" data-id="${esc(phase.naechste)}">${esc(V.weiter)}</button>` : ''}
    <button class="mt8 block ghost" data-act="now:rpWahl">${esc(V.andere)}</button>${phase.genug ? genug.replace(esc(V.genug), esc(phase.genug)) : genug}`;
}

const zeige = ({ ui, setUi }, patch) => { setUi({ now: { ...ui.now, ...patch } }); globalThis.scrollTo?.(0, 0); };

export const begleitAktionen = {
  begleiten: (c) => zeige(c, { situation: 'ausrutscher', schritt: 'rp_vorstellung', ausrutscherText: '' }),
  rpTun: (c, el) => zeige(c, { schritt: 'rp_tun', tun: el.dataset.id }),
  rpWahl: (c) => zeige(c, { schritt: 'rp_wahl', phase: null }),
  rpPhase: (c, el) => zeige(c, { schritt: 'rp_phase', phase: el.dataset.id }),
};
