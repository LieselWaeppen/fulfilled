// "Mein Weg": Karte der laufenden Woche (docs/13).

import { t } from '../i18n/de.js';
import { esc } from '../util/html.js';
import { heute } from '../util/date.js';
import { simuliere, programmtag, bereicheVon, bereichName, ANKOMMEN, BAUSTEIN_TAGE, bausteinVon } from '../rules/lernpfad.js';
import { neuerStart } from './start.js';

// Je Woche der ersten vier Wochen ein Motiv. Nur Schmuck, der Text trägt die Aussage.
const MOTIVE = [
  // Spüren: Ringe um einen Punkt
  '<circle class="voll" cx="180" cy="75" r="12"/><circle class="linie" cx="180" cy="75" r="28"/><circle class="linie" cx="180" cy="75" r="46" opacity=".6"/><circle class="linie" cx="180" cy="75" r="64" opacity=".3"/>',
  // Impulse: Wasser in Bewegung
  '<path class="linie" d="M56 48q31-22 62 0t62 0t62 0t62 0"/><path class="linie" d="M56 78q31-22 62 0t62 0t62 0t62 0" opacity=".65"/><path class="linie" d="M56 108q31-22 62 0t62 0t62 0t62 0" opacity=".35"/>',
  // Rückhalt: Bögen, die einen Punkt tragen
  '<circle class="voll" cx="180" cy="62" r="24"/><path class="linie" d="M110 70C116 112 148 126 180 126S244 112 250 70"/><path class="linie" d="M80 76C90 132 132 144 180 144S270 132 280 76" opacity=".35"/>',
  // Bilanz: ein Pfeil hoch, einer runter (bewusst keine Waage)
  '<path class="linie" d="M140 118V36M122 54l18-18 18 18"/><path class="linie" d="M220 32v82M202 96l18 18 18-18"/><circle class="voll" cx="180" cy="75" r="9"/>',
];

// Ab Woche 5 ein Motiv je Bereich.
// Wochen mit beiden Bereichen (D-89): Motive für Selbstakzeptanz und Selbstwirksamkeit
// Woche 1, Selbstwirksamkeit: ein umgelegter Schalter
const SCHALTER = '<rect class="linie" x="116" y="47" width="128" height="56" rx="28"/><circle class="voll" cx="216" cy="75" r="20"/><path class="linie" d="M276 56l16-10M282 75h20M276 94l16 10" opacity=".6"/>';

// Woche 2, Selbstwirksamkeit: ein Pausenzeichen in einer Linie
const PAUSE = '<path class="linie" d="M48 75H138"/><rect class="voll" x="158" y="45" width="16" height="60" rx="6"/><rect class="voll" x="186" y="45" width="16" height="60" rx="6"/><path class="linie" d="M222 75H312M296 61l16 14-16 14"/>';
// Woche 3, Selbstwirksamkeit: eine offene Tür
const TUER = '<path class="linie" d="M112 132V28H198V132M80 132H280"/><path class="voll" d="M198 28L238 44V148L198 132Z"/><path class="linie" d="M128 80H172M158 66l14 14-14 14"/>';
// Woche 4, Selbstwirksamkeit: eine Fahne
const FAHNE = '<path class="linie" d="M140 134V24M96 134H264"/><path class="voll" d="M148 28H236L216 52L236 76H148Z"/>';
const ZWEI_BEREICHE = { 1: [MOTIVE[0], SCHALTER], 2: [MOTIVE[1], PAUSE], 3: [MOTIVE[2], TUER], 4: [MOTIVE[3], FAHNE] };

const BEREICH_MOTIVE = {
  spueren: '<circle class="voll" cx="180" cy="75" r="12"/><circle class="linie" cx="180" cy="75" r="28"/><circle class="linie" cx="180" cy="75" r="46" opacity=".6"/><circle class="linie" cx="180" cy="75" r="64" opacity=".3"/>',
  gefuehle: '<path class="linie" d="M56 48q31-22 62 0t62 0t62 0t62 0"/><path class="linie" d="M56 78q31-22 62 0t62 0t62 0t62 0" opacity=".65"/><path class="linie" d="M56 108q31-22 62 0t62 0t62 0t62 0" opacity=".35"/>',
  team: '<ellipse class="linie" cx="180" cy="80" rx="62" ry="30" opacity=".35"/><circle class="voll" cx="180" cy="36" r="17"/><circle class="linie" cx="104" cy="70" r="14"/><circle class="linie" cx="256" cy="70" r="14"/><circle class="linie" cx="136" cy="118" r="11"/><circle class="linie" cx="224" cy="118" r="11"/>',
  alltag: '<path class="linie" d="M70 100H168C196 100 202 50 236 50H288M272 36l16 14-16 14"/><path class="linie" d="M168 100H288M272 86l16 14-16 14" opacity=".4"/>',
  kueche: '<path class="linie" d="M104 78H256C252 112 222 132 180 132S108 112 104 78Z"/><path class="voll" d="M180 74C152 74 140 56 142 38C168 36 182 52 180 74Z"/><circle class="voll" cx="212" cy="58" r="15"/>',
  bewegung: '<path class="linie" d="M60 118h34V96h34V74h34V52h34"/><path class="voll" d="M270 40a38 38 0 1 0 34 56a32 32 0 0 1-34-56z"/>',
  menschen: '<path class="linie" d="M80 34h112a10 10 0 0 1 10 10v36a10 10 0 0 1-10 10h-76l-24 20v-20H80a10 10 0 0 1-10-10V44a10 10 0 0 1 10-10z"/><path class="voll" d="M222 62h58a10 10 0 0 1 10 10v36a10 10 0 0 1-10 10h-6v18l-22-18h-30a10 10 0 0 1-10-10V72a10 10 0 0 1 10-10z"/>',
  wichtig: '<path class="voll" d="M180 28C186 62 194 70 228 76C194 82 186 90 180 124C174 90 166 82 132 76C166 70 174 62 180 28Z"/><path class="linie" d="M250 34v22M239 45h22M108 100v18M99 109h18"/>',
};

// Ab Woche 5, Selbstwirksamkeit: ein Motiv je Bereich (Selbstakzeptanz nutzt BEREICH_MOTIVE)
const WIRKUNG_MOTIVE = {
  spueren: SCHALTER,
  gefuehle: PAUSE,
  // Sprachrohr
  team: '<path class="voll" d="M130 62L214 34V116L130 88Z"/><path class="linie" d="M130 62H108V88H130M126 90l10 34h16l-8-30M236 52l24-12M240 75h30M236 98l24 12"/>',
  // Raster mit einer geänderten Stelle
  alltag: '<path class="linie" d="M104 42h36v28h-36zM162 42h36v28h-36zM220 42h36v28h-36zM104 86h36v28h-36zM220 86h36v28h-36z" opacity=".5"/><path class="voll" d="M162 86h36v28h-36z"/>',
  // Topf mit Deckel
  kueche: '<path class="linie" d="M122 68H238V116a14 14 0 0 1-14 14H136a14 14 0 0 1-14-14ZM104 82h18M238 82h18M114 56H246"/><path class="voll" d="M164 40h32v14h-32z"/>',
  // Schritte nach vorn
  bewegung: '<path class="linie" d="M112 45l30 30-30 30" opacity=".35"/><path class="linie" d="M164 45l30 30-30 30" opacity=".65"/><path class="linie" d="M216 45l30 30-30 30"/>',
  menschen: TUER,
  // Freigehaltener Platz
  wichtig: '<path class="linie" stroke-dasharray="10 10" d="M138 33h84v84h-84z"/><path class="linie" d="M180 55v40M160 75h40"/>',
};

export function render({ state, inhalte }) {
  const L = state.lernpfad, programm = state.fortschritt.programm;
  const tag = programmtag(programm, heute());
  // Nur die laufende Woche, ohne Vorschau. Wochen mit zwei Bereichen erklären, wozu die Impulse auf „Heute“ einladen.
  const karte = (motiv, titel, frage, text, schild = '') => `<div class="card wochenkarte"><svg viewBox="0 0 360 150" aria-hidden="true">${motiv}</svg>
    <div class="innen">${schild ? `<span class="tag">${schild}</span>` : ''}<h2>${titel}</h2><div class="frage">${frage}</div><p>${text}</p></div></div>`;
  // Jede Woche gleich aufgebaut: Einleitung, Selbstakzeptanz, Selbstwirksamkeit.
  const woche = (() => {
    let nummer, titel, text, key, motive;
    if (tag <= ANKOMMEN) {
      nummer = Math.ceil(tag / BAUSTEIN_TAGE);
      key = `weg.w${nummer}`;
      [titel, text, motive] = [t(`${key}.titel`), t(`${key}.text`), ZWEI_BEREICHE[nummer]];
    } else {
      const i = bausteinVon(tag), { bereich } = simuliere(L, bereicheVon(inhalte), i + 1).folge[i];
      nummer = ANKOMMEN / BAUSTEIN_TAGE + i + 1;
      key = `weg.bereich.${bereich}`;
      [titel, text, motive] = [esc(bereichName(inhalte, bereich)), t(`${key}.text`), [BEREICH_MOTIVE[bereich], WIRKUNG_MOTIVE[bereich]]];
    }
    const bereichsKarte = (motiv, art, schild) => karte(motiv, t(`${key}.${art}.titel`), t(`${key}.${art}.frage`), t(`${key}.${art}.text`), t(schild));
    return `<div class="card"><span class="tag">${t('start.woche', { n: nummer })}</span><h2>${titel}</h2><div>${text}</div></div>
    ${bereichsKarte(motive[0], 'akzeptanz', 'weg.akzeptanz')}
    ${bereichsKarte(motive[1], 'wirkung', 'weg.wirksamkeit')}`;
  })();

  return `<div class="card"><div class="row sp"><h2 style="margin:0">${t('weg.titel')}</h2><button class="link" data-act="main:nav" data-v="home">${t('plan.zurueck')}</button></div></div>
    ${woche}
    <button class="block ghost" data-act="weg:quiz">${t('weg.quiz_nochmal')}</button>`;
}

export function renderModal() { return ''; }

// Ohne vollständiges Quiz gibt es noch keinen Weg: dorthin weiterleiten, an die offene Stelle
export function nachRender({ state, setUi }) {
  if (state.lernpfad.quiz.length) return;
  setUi({ ansicht: 'start', modal: null, start: neuerStart(state) });
  window.scrollTo(0, 0);
}

export const actions = {
  quiz: ({ state, setUi }) => { setUi({ ansicht: 'start', modal: null, start: neuerStart(state) }); window.scrollTo(0, 0); },
};
