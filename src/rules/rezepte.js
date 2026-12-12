// Rezepte aus Wikibooks (app/data/rezepte.json, gebaut mit tools/build-rezepte.py). Reine Funktionen.

export const KATEGORIEN = ['H', 'S', 'Z', 'B', 'A', 'W', 'D', 'G', 'V', 'alle'];
export const SCHRITTWEISE = 15;

const normal = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ß/g, 'ss');

/** Ohne Suche: die gewählte Kategorie. Mit Suche: alle, jedes Wort in Titel oder Zutaten; Treffer im Titel zuerst. */
export function findeRezepte(rezepte, { kategorie = 'H', q = '' } = {}) {
  const worte = normal(q.trim()).split(/\s+/).filter(Boolean);
  if (!worte.length) return rezepte.filter((r) => kategorie === 'alle' || r.k === kategorie);
  const imTitel = (r) => Number(worte.every((w) => normal(r.t).includes(w)));
  return rezepte.filter((r) => { const text = normal(r.t + ' ' + r.z.join(' ')); return worte.every((w) => text.includes(w)); })
    .sort((a, b) => imTitel(b) - imTitel(a));
}

/** Adresse der Vorlage, genau in der Fassung, die übersetzt wurde. */
export const quellAdresse = ([sprache, titel, version]) =>
  `https://${sprache}.wikibooks.org/w/index.php?title=${encodeURIComponent(titel.replace(/ /g, '_'))}&oldid=${version}`;
