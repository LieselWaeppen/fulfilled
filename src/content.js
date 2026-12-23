// Lädt die Inhaltsdateien (Aufgaben, Lektionen, Situationen, Ideen, Lebensmittel).
// Neue Aufgaben-Wellen: Datei in content/tasks/ anlegen und in TASK_DATEIEN eintragen (und in sw.js).

import { mitRezepten } from './rules/rezepte.js';

const TASK_DATEIEN = ['content/tasks/phase-1.json'];

// Beim Ausliefern liegen alle Startinhalte in einer Datei (tools/buendeln.mjs setzt sie hier ein, Issue #30).
const PAKET = null;
let paket;

async function json(pfad) {
  if (PAKET) {
    const inhalt = (await (paket ??= hole(PAKET)))[pfad];
    if (inhalt) return inhalt;
  }
  return hole(pfad);
}

async function hole(pfad) {
  const r = await fetch(pfad);
  if (!r.ok) throw new Error(`${pfad}: ${r.status}`);
  return r.json();
}

/** Was der Start nicht braucht, kommt danach. Ohne Erfolg bleibt die Suche bei der eigenen Liste. */
export async function ladeNachschlag(inhalte) {
  try {
    inhalte.bls = await json('data/bls.json');
  } catch { /* beim nächsten Start wieder */ }
  try {
    inhalte.rezepte = [...inhalte.rezepte, ...(await json('content/rezepte-wg.json')).rezepte];
  } catch { /* beim nächsten Start wieder */ }
}

export async function ladeInhalte() {
  const [lektionen, situationen, ideen, lebensmittel, einstieg, buehne, rueckblick, lernpfad, bausteine, kochen, wg, rezepte, einschuebe, stattfinden, stattfindenOffen, einladung, verantwortung, weihnachten, ...taskDateien] = await Promise.all([
    json('content/lessons.json'),
    json('content/situations.json'),
    json('content/strategies-start.json'),
    json('data/foods.json'),
    json('content/einstieg.json'),
    json('content/buehne.json'),
    json('content/rueckblick.json'),
    json('content/lernpfad.json'),
    json('content/bausteine.json'),
    json('content/gerichte.json'),
    json('content/wg.json'),
    json('content/rezepte.json'),
    json('content/einschuebe.json'),
    json('content/stattfinden.json'),
    json('content/stattfinden-offen.json'),
    json('content/einladung.json'),
    json('content/verantwortung.json'),
    json('content/weihnachten.json'),
    ...TASK_DATEIEN.map(json),
  ]);
  const aufgaben = taskDateien.flatMap((d) => d.aufgaben).sort((a, b) => a.tag - b.tag);
  return {
    aufgaben,
    lektionen: lektionen.lektionen,
    situationen,
    ideen: ideen.ideen,
    lebensmittel: lebensmittel.lebensmittel,
    bls: null, // groß: kommt nach dem ersten Bild (ladeNachschlag)
    einstieg,
    buehne,
    rueckblick,
    lernpfad,
    bausteine: bausteine.bausteine,
    kochen: mitRezepten(kochen, rezepte.rezepte),
    rezepte: [...rezepte.rezepte, ...rezepte.zurListe],
    wg,
    einschuebe: einschuebe.einschuebe,
    stattfinden: stattfinden.ideen,
    stattfindenOffen: stattfindenOffen.ideen,
    einladung: einladung.arten,
    verantwortung,
    weihnachten,
  };
}
