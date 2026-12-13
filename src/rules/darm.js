// Darm-Kennzeichen für Lebensmittel, nach Id (Tabellen wie in saison.js, damit ein neuer Lauf von tools/build-foods.mjs sie nicht überschreibt).
// Annahmen des Teams, am 2026-12-13 grob gegen Quellen gehalten (docs/15, Abschnitt Beet), und kein Heilversprechen.
//  - fermentiert: gärt oder wird mit Kulturen hergestellt. Ob lebende Kulturen enthalten sind, hängt vom Produkt ab
//    (pasteurisiert oder erhitzt: meist keine mehr); das sagt dieses Kennzeichen nicht.
//  - praebiotisch: typische Quellen von Inulin und Fructanen (Zwiebelgewächse, Spargel, Artischocke, Chicorée),
//    Galacto-Oligosacchariden (Hülsenfrüchte) und Beta-Glucanen (Hafer, Gerste). Reicht nicht als Ernährungsempfehlung.

export const FERMENTIERT = new Set(['joghurt_natur', 'joghurt_fettarm', 'joghurt_griechisch', 'buttermilch', 'sauerkraut', 'miso', 'tempeh', 'natto']);

export const PRAEBIOTISCH = new Set([
  'zwiebel', 'knoblauch', 'lauch', 'fruehlingszwiebel', 'spargel', 'artischocke', 'chicoree', 'haferflocken', 'graupen',
  'linsen', 'rote_linsen', 'kichererbsen', 'kidneybohnen', 'weisse_bohnen', 'schwarze_bohnen', 'pintobohnen', 'limabohnen', 'erbsen_getrocknet', 'sojabohnen', 'lupinen',
]);

export const istFermentiert = (id) => FERMENTIERT.has(id);
export const istPraebiotisch = (id) => PRAEBIOTISCH.has(id);
