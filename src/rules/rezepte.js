// Rezeptkatalog (content/rezepte.json): ein Rezept je id, egal von wo aus ein Gericht darauf verweist
// (eigene Gerichte g…, Weihnachten w…, Hülsen-WG h…). Gerichtlisten tragen nur Name, Zutaten und die id.

export const rezeptVon = (rezepte, id) => (rezepte || []).find((r) => r.id === id);

/** Hängt Zeit, Mengen, Schritte und kcal aus dem Katalog an die Gerichte (gerichte, weihnachten, winter). */
export function mitRezepten(kochen, rezepte) {
  const nach = new Map((rezepte || []).map((r) => [r.id, r]));
  const an = (liste) => (liste || []).map((g) => (nach.has(g.id) ? { ...nach.get(g.id), ...g } : g));
  return { ...kochen, gerichte: an(kochen.gerichte), weihnachten: an(kochen.weihnachten), winter: an(kochen.winter) };
}
