// Lädt die Inhaltsdateien (Aufgaben, Lektionen, Situationen, Ideen, Lebensmittel).
// Neue Aufgaben-Wellen: Datei in content/tasks/ anlegen und in TASK_DATEIEN eintragen (und in sw.js).

const TASK_DATEIEN = ['content/tasks/phase-1.json'];

async function json(pfad) {
  const r = await fetch(pfad);
  if (!r.ok) throw new Error(`${pfad}: ${r.status}`);
  return r.json();
}

export async function ladeInhalte() {
  const [lektionen, situationen, ideen, lebensmittel, bls, challenges, einstieg, buehne, rueckblick, lernpfad, bausteine, kochen, wg, einschuebe, stattfinden, stattfindenOffen, einladung, verantwortung, ...taskDateien] = await Promise.all([
    json('content/lessons.json'),
    json('content/situations.json'),
    json('content/strategies-start.json'),
    json('data/foods.json'),
    json('data/bls.json'),
    json('content/challenges.json'),
    json('content/einstieg.json'),
    json('content/buehne.json'),
    json('content/rueckblick.json'),
    json('content/lernpfad.json'),
    json('content/bausteine.json'),
    json('content/gerichte.json'),
    json('content/wg.json'),
    json('content/einschuebe.json'),
    json('content/stattfinden.json'),
    json('content/stattfinden-offen.json'),
    json('content/einladung.json'),
    json('content/verantwortung.json'),
    ...TASK_DATEIEN.map(json),
  ]);
  const aufgaben = taskDateien.flatMap((d) => d.aufgaben).sort((a, b) => a.tag - b.tag);
  return {
    aufgaben,
    lektionen: lektionen.lektionen,
    situationen,
    ideen: ideen.ideen,
    lebensmittel: lebensmittel.lebensmittel,
    bls,
    challenges: challenges.challenges,
    einstieg,
    buehne,
    rueckblick,
    lernpfad,
    bausteine: bausteine.bausteine,
    kochen,
    wg,
    einschuebe: einschuebe.einschuebe,
    stattfinden: stattfinden.ideen,
    stattfindenOffen: stattfindenOffen.ideen,
    einladung: einladung.arten,
    verantwortung,
  };
}
