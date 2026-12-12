// Offline-Ergänzung: Bundeslebensmittelschlüssel 4.0 (app/data/bls.json, erzeugt mit tools/build-bls.py).
// Die Einträge erscheinen nur bei einer Suche und stehen hinter der kuratierten Liste. Reine Funktionen.

export const BLS_AB = 2;        // ab so vielen Zeichen wird mitgesucht
export const BLS_HOECHSTENS = 40; // mehr Treffer zeigt die Liste nicht, sonst wird sie träge

const PORTIONEN = [100, 50, 250];
const PORTIONEN_GETRAENK = [200, 100, 300];

/** Kompakte Zeilen zu Lebensmitteln wie in foods.json. `normal` macht Namen suchbar. */
export function blsLebensmittel(daten, normal) {
  const [, , , ...naehr] = daten?.felder || [];
  return (daten?.z || []).map(([code, name, kcal, ...werte]) => {
    // P: alkoholische, N: alkoholfreie Getränke (dort auch Pulver, die wie Essen rechnen)
    const art = code[0] === 'P' || (code[0] === 'N' && kcal <= 150) ? 'getraenk' : 'lebensmittel';
    const einheit = art === 'getraenk' ? 'ml' : 'g';
    return {
      id: 'bls-' + code, name, art, kcal100: kcal, such: normal(name),
      portionen: (art === 'getraenk' ? PORTIONEN_GETRAENK : PORTIONEN).map((menge) => ({ label: `${menge} ${einheit}`, menge })),
      naehrstoffe: Object.fromEntries(naehr.map((n, i) => [n, werte[i] ?? null])),
      quelle: { typ: 'bls' },
    };
  });
}

// Je kleiner, desto eher ist die Grundform gemeint: keine Speise (Gruppen X, Y), keine Zubereitung „mit/aus“
const umweg = (f) => (/^bls-[XY]/.test(f.id) ? 2 : 0) + (/ mit |\(aus /.test(f.such) ? 1 : 0);

/** Alle Wörter müssen vorkommen. Zuerst Grundformen, dann Treffer am Namensanfang, dann die kürzeren. */
export function sucheBls(liste, q, hoechstens = BLS_HOECHSTENS) {
  if (q.length < BLS_AB) return { treffer: [], weitere: 0 };
  const worte = q.split(/\s+/);
  const alle = liste.filter((f) => worte.every((w) => f.such.includes(w)))
    .sort((a, b) => umweg(a) - umweg(b) || Number(b.such.startsWith(q)) - Number(a.such.startsWith(q)) || a.name.length - b.name.length || a.name.localeCompare(b.name, 'de'));
  return { treffer: alle.slice(0, hoechstens), weitere: Math.max(0, alle.length - hoechstens) };
}
