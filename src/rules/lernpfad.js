// Lernpfad über 1000 Programmtage (docs/13). Reine Regeln ohne Oberfläche.
// Programmtag = Aufgaben vor heute (erledigt oder verfallen) + 1. Tage ohne die App verschieben nur.
// Tage 1 bis 28 sind das Ankommen, danach Wochen-Bausteine je Bereich und Stufe.

import { mische } from './zufall.js';

export const MAX_TAGE = 1000;
export const ANKOMMEN = 28;
export const BAUSTEIN_TAGE = 7;
export const SCHWELLE = 6; // Bausteine eines Bereichs bis zur nächsten Stufe
export const ANZAHL_BAUSTEINE = Math.ceil((MAX_TAGE - ANKOMMEN) / BAUSTEIN_TAGE);
const QUIZ_ERSTMALS = 29; // Programmtag der ersten Wiederholung, danach alle 12 Wochen
const QUIZ_ABSTAND = 84;
const RUECKMELDUNG_TAGE = 3; // so viele Tage der nächsten Woche bleibt die Frage zur letzten offen

export const programmtag = (programm, heute) =>
  Math.min(MAX_TAGE, Object.values({ ...programm?.verfallen, ...programm?.erledigt }).filter((d) => d !== heute).length + 1);

export const aufgabenId = (tag) => `w-${String(tag).padStart(4, '0')}`;

/** Nummer des Bausteins (ab 0) zu einem Programmtag; im Ankommen -1. */
export const bausteinVon = (tag) => (tag <= ANKOMMEN ? -1 : Math.floor((tag - ANKOMMEN - 1) / BAUSTEIN_TAGE));

const tageVon = (i) => Array.from({ length: BAUSTEIN_TAGE }, (_, k) => ANKOMMEN + 1 + i * BAUSTEIN_TAGE + k).filter((d) => d <= MAX_TAGE);
const vorbei = (programm, d) => !!(programm.erledigt[aufgabenId(d)] || programm.verfallen?.[aufgabenId(d)]);
export const bausteinBegonnen = (programm, i) => tageVon(i).some((d) => vorbei(programm, d));
export const bausteinFertig = (programm, i) => i >= 0 && tageVon(i).every((d) => vorbei(programm, d));

export function fertigeBausteine(programm) {
  let n = 0;
  while (n < ANZAHL_BAUSTEINE && bausteinFertig(programm, n)) n++;
  return n;
}

/**
 * Reihenfolge: Schwerpunkt, anderer, Schwerpunkt, anderer. Niedrige Stufen zuerst.
 * Begonnene Bausteine (lernpfad.bloecke) bleiben, wie sie waren.
 * @returns {{folge: object[], stand: Record<string,{stufe:number, schritte:number, wochen:number}>}}
 */
export function simuliere(lernpfad, bereiche, anzahl) {
  const stand = Object.fromEntries(bereiche.map((id) => [id, { stufe: 1, schritte: 0, wochen: 0 }]));
  const gesehen = {}; // je Bereich und Stufe der letzte Teil, damit beim Zurückgehen nichts wiederkommt
  let vorne = [], andere = [], v = 0, a = 0;
  const ordne = (fokus) => {
    const nachStufe = [...bereiche].sort((x, y) => stand[x].stufe - stand[y].stufe);
    vorne = fokus.length ? fokus : nachStufe.slice(0, 2);
    andere = nachStufe.filter((id) => !vorne.includes(id));
  };
  const wende = (q) => {
    for (const id of bereiche) {
      const s = q.stufen[id] || stand[id].stufe; // „Weiß ich nicht“ lässt den Bereich, wo er ist
      if (s !== stand[id].stufe) Object.assign(stand[id], { stufe: s, schritte: 0 });
    }
    ordne(q.fokus.filter((id) => bereiche.includes(id)));
  };
  ordne([]);
  const folge = [];
  for (let i = 0; i <= anzahl; i++) {
    for (const q of lernpfad.quiz) if (q.abBlock === i) wende(q);
    if (i === anzahl) break;
    const fest = lernpfad.bloecke[i];
    const geplant = i % 2 === 0 ? vorne[v++ % vorne.length] : andere[a++ % andere.length];
    const bereich = fest && stand[fest.bereich] ? fest.bereich : geplant;
    const z = stand[bereich];
    const stufe = fest?.stufe ?? z.stufe;
    const teil = (gesehen[`${bereich}-${stufe}`] || 0) + 1;
    gesehen[`${bereich}-${stufe}`] = teil;
    folge.push({ i, bereich, stufe, teil, vorne: vorne.includes(bereich) });
    // Stand nach diesem Baustein, abhängig von der Rückmeldung (ohne Antwort gilt „passt“)
    const r = lernpfad.rueckmeldung[i];
    z.wochen++;
    z.schritte++;
    if (r === 'viel') Object.assign(z, { stufe: Math.max(1, stufe - 1), schritte: 0 });
    else if (r === 'leicht' || (z.schritte >= SCHWELLE && z.stufe < 4)) Object.assign(z, { stufe: Math.min(4, stufe + 1), schritte: 0 });
  }
  return { folge, stand };
}

export const bereicheVon = (inhalte) => inhalte.einstieg.fragen.map((f) => f.bereich);
export const bereichName = (inhalte, id) => inhalte.einstieg.fragen.find((f) => f.bereich === id)?.name ?? id;

/** Aufgaben der Tage 29 bis 1000 im selben Format wie die Ankommens-Aufgaben. */
export function lernAufgaben(lernpfad, inhalte) {
  const { folge } = simuliere(lernpfad, bereicheVon(inhalte), ANZAHL_BAUSTEINE);
  const L = inhalte.lernpfad;
  return folge.flatMap((b) => tageVon(b.i).map((tag, k) => {
    const rueck = k === BAUSTEIN_TAGE - 1;
    // Ausgeschriebener Baustein; sind alle Teile der Stufe gesehen, beginnen sie von vorn. Sonst der vorläufige Wochenauftrag.
    const teil = ((b.teil - 1) % SCHWELLE) + 1;
    const eigen = inhalte.bausteine?.[`${b.bereich}-${b.stufe}-${teil}`]?.[k];
    return {
      id: aufgabenId(tag), tag, position: tag, woche: 1 + (b.i % 4), typ: rueck ? 'rueckblick' : 'ausprobieren',
      text: eigen ?? (rueck ? L.rueckblick : L.auftraege[b.bereich][b.stufe - 1]),
      baustein: b,
    };
  }));
}

/* ---------- Wiederkehrendes: je eine offene Runde, Verpasstes wird nicht nachgeholt ---------- */

const buehneNr = (tag) => (tag < 3 ? 0 : Math.floor((tag - 3) / 7) + 1);
const rueckblickNr = (tag) => Math.floor(tag / 28);
const saetzeNr = (tag) => (tag < 2 ? 0 : Math.floor((tag - 2) / 168) + 1);

const offen = (liste, nr) => (nr > 0 && !liste.some((x) => x.nr === nr) ? nr : null);

export function faellig(lernpfad, tag) {
  return {
    buehne: offen(lernpfad.buehne, buehneNr(tag)),
    rueckblick: offen(lernpfad.rueckblicke, rueckblickNr(tag)),
    saetze: offen(lernpfad.saetze, saetzeNr(tag)),
  };
}

/** Quiz: sofort, solange es fehlt; später ab Tag 29 und alle 12 Wochen. */
export function quizFaellig(lernpfad, tag) {
  const letztes = lernpfad.quiz.at(-1);
  if (!letztes) return true;
  const naechstes = letztes.tag < QUIZ_ERSTMALS ? QUIZ_ERSTMALS : letztes.tag + QUIZ_ABSTAND;
  return tag >= naechstes;
}

/** Rückmeldung zur zuletzt abgeschlossenen Woche, bis drei Tage der nächsten vorbei sind; danach still weg (D-264). */
export function rueckmeldungOffen(lernpfad, programm) {
  const n = fertigeBausteine(programm);
  if (!n || lernpfad.rueckmeldung[n - 1] || tageVon(n).filter((d) => vorbei(programm, d)).length >= RUECKMELDUNG_TAGE) return null;
  return n - 1;
}

/* ---------- Bühne ---------- */

/** Gleiche Nummer ergibt dasselbe Drehbuch. Zuerst die geschriebenen Szenen, danach aus Teilen zusammengesetzt. */
export function drehbuch(B, seed, nr) {
  const n = nr - 1;
  const szene = B.szenen[n];
  if (szene) return [['Ansage', szene.ansage], ...szene.zeilen];
  const einstiege = mische(B.einstiege, seed + Math.floor(n / B.einstiege.length));
  const namen = Object.keys(B.organe);
  const wahl = [0, 1, 2].map((i) => namen[(n + i) % namen.length]);
  const w = B.wortwechsel[(n + seed) % B.wortwechsel.length];
  return [
    ['Ansage', einstiege[n % einstiege.length]],
    ...wahl.map((name, i) => [name, B.organe[name][(n + i * 3) % B.organe[name].length]]),
    ['Kritiker', w[0]], [wahl[0], w[1]], ['Kritiker', w[2]],
  ];
}

/** Ein Schritt je Satz; Reaktionen hängen am Satz davor. */
export function schritte(zeilen) {
  const liste = [];
  for (const z of zeilen) {
    if (Array.isArray(z)) liste.push({ wer: z[0], satz: z[1], reaktionen: [] });
    else liste.at(-1).reaktionen.push(z.r);
  }
  return liste;
}

/** Reaktionen auf die Entscheidung: je Ende mehrere Fassungen, reihum nach Sitzung. */
export const nachklangFuer = (B, ende, nr) => B.nachklang[ende][(nr - 1) % B.nachklang[ende].length];

export const mikroAntwort = (B, stimme, nr) => B.mikro[stimme][(nr - 1) % B.mikro[stimme].length];
