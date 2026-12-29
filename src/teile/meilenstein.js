// Meilensteine (#29, D-275): Was sich bei 5, 10 und 15 % im Körper tun kann. Erscheint unter „Lernen“ ab dem Tag
// nach dem Erreichen, eine Woche lang. Belege in docs/24-feiern.md. Gespeichert wird nichts, angekündigt auch nichts.

import { addTage } from '../util/date.js';
import { karte, knopf } from '../util/ui.js';
import { sheet, esc } from '../util/html.js';
import { icon } from '../util/icons.js';

export const SICHTBAR_TAGE = 7;

export const STUFEN = {
  5: {
    titel: 'In dir hat sich etwas getan.',
    wuerdigung: 'Das ist nicht vom Himmel gefallen. Du bist für dich eingestanden, auch an Tagen, die keiner gesehen hat.',
    fakten: [
      ['Blutzucker und Blutfette', 'werden in Studien schon ab hier besser, der Blutdruck auch.'],
      ['Knie', 'Weniger Schmerz und leichtere Treppen, in der Studie zusammen mit Bewegung.'],
      ['Leber', 'In einer kleinen Studie lag rund 13 % weniger Fett darin.'],
      ['Blase und Zyklus', 'Beides kann sich beruhigen.'],
      ['Diabetes-Vorstufe', 'Bei im Schnitt knapp 7 % bekamen 58 % weniger Menschen Diabetes.'],
    ],
  },
  10: {
    titel: 'Deine Leber hätte da eine Mitteilung.',
    wuerdigung: 'Du hast an dir festgehalten, ohne dass jemand klatschen musste. Das zählt, auch wenn gerade keiner hinsieht.',
    fakten: [
      ['Leber', 'In einer kleinen Studie etwa halb so viel Fett. Auch Entzündung in der Fettleber geht messbar zurück.'],
      ['Nachts', 'Atemaussetzer im Schlaf werden oft deutlich weniger.'],
      ['Herz', 'Weniger Herzereignisse, allerdings in einem Vergleich ohne Auslosung. Sicher ist das nicht.'],
      ['Entzündungswerte', 'Ab hier sinken sie.'],
      ['Diabetes Typ 2', 'Bei 10 bis 15 kg weniger war er nach einem Jahr bei gut der Hälfte zurückgedrängt (Studie, Diabetes höchstens sechs Jahre alt).'],
    ],
  },
  15: {
    titel: 'Hier ist Platz für ein Staunen.',
    wuerdigung: 'Das bist du gewesen, mit allen Umwegen. Du darfst das groß finden.',
    fakten: [
      ['Leber', 'In einer kleinen Studie rund zwei Drittel weniger Fett.'],
      ['Diabetes Typ 2', 'Ab 15 kg weniger war er nach einem Jahr bei 31 von 36 Menschen zurückgedrängt (Studie, Diabetes höchstens sechs Jahre alt).'],
      ['Entzündung', 'Auch CRP, ein Entzündungswert, sinkt.'],
      ['Lebensdauer', 'Nach Operationen mit etwa 16 % Verlust lebten mehr Menschen länger. Ob das ohne Operation auch so ist, weiß man nicht.'],
    ],
  },
};

export const GRENZEN = 'Das sind Ergebnisse aus Studiengruppen, kein Versprechen für dich. Manches lässt mit der Zeit nach, und oft kommt ein Teil des Gewichts zurück. In einer großen Studie mit Typ-2-Diabetes gab es außerdem etwas mehr Knochenbrüche bei kleinen Anlässen. Und Fitness wirkt auch dann, wenn die Waage schweigt.';

const BELEGE = [
  ['Ryan & Yockey 2017', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC5497590/'],
  ['Vilar-Gomez 2015', 'https://pubmed.ncbi.nlm.nih.gov/25865049/'],
  ['DiRECT 2017', 'https://pubmed.ncbi.nlm.nih.gov/29221645/'],
];

/** Höchste Stufe, die vor heute zum ersten Mal erreicht wurde und noch in ihrer Woche ist; sonst null. Start ist der erste Wert. */
export function meilenstein(gewichte, heute) {
  const ws = Object.entries(gewichte).sort();
  if (ws.length < 2) return null;
  const start = ws[0][1];
  const sichtbar = Object.keys(STUFEN).map(Number).filter((s) => {
    const tag = ws.find(([, kg]) => kg * 100 <= start * (100 - s) + 1e-6)?.[0];
    return tag && tag < heute && heute <= addTage(tag, SICHTBAR_TAGE);
  });
  return sichtbar.length ? Math.max(...sichtbar) : null;
}

export function meilensteinKarte(state, heute) {
  const s = state.settings.zeigeGewicht && meilenstein(state.gewichte, heute);
  if (!s) return '';
  return karte({ marke: 'Neu in deinem Körper', titel: `${icon('blatt', { groesse: 24 })} ${STUFEN[s].titel}`,
    inhalt: `<div class="mt8">${knopf('home:meilenstein', 'Ansehen', { art: 'ghost', daten: { stufe: s } })}</div>` });
}

export function meilensteinDialog(stufe) {
  const m = STUFEN[stufe];
  if (!m) return '';
  return sheet(`${icon('blatt', { groesse: 22 })} ${esc(m.titel)}`, `<p class="quote">${esc(m.wuerdigung)}</p>
    ${m.fakten.map(([a, b]) => `<div class="task"><div><b>${esc(a)}</b><br>${esc(b)}</div></div>`).join('')}
    <details class="mute"><summary>Was das nicht heißt</summary><p>${esc(GRENZEN)}</p></details>
    <p class="mute">${BELEGE.map(([n, url]) => `<a href="${url}" target="_blank" rel="noopener noreferrer">${esc(n)}</a>`).join(' · ')}</p>`, 'home:meilensteinZu');
}
