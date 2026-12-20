// Rezepte zur Einkaufsliste (Issue #38): zu einer Zutat der Liste alle Gerichte, die sie verwenden.
// Quellen: die eigenen Gerichte (zutaten) und die Rezepte zur Liste im Katalog (e…, Feld "fuer").
// Gekocht und roh gelten als dasselbe, sonst nur dasselbe Lebensmittel (Tofu steht nicht für Edamame).

/** Schlüssel einer Zutat: die Lebensmittel-Id, für WG-Zutaten ohne Id "name:…". */
export const zutatSchluessel = (id, name = '') => (id ? id.replace(/_gekocht$/, '').replace(/^karotten$/, 'karotte') : `name:${name.toLowerCase()}`);

/**
 * @returns {(schluessel:string) => object[]} Rezepte zu einer Zutat; vorn die, die am meisten anderes von der Liste mitnehmen.
 */
export function rezepteZurListe({ gerichte = [], zutatenIds = {}, rezepte = [], liste = [], ausgeschlossen = [] }) {
  const k = (id) => (id.startsWith('name:') ? id : zutatSchluessel(id));
  const alle = [
    ...gerichte.filter((g) => g.schritte).map((g) => ({ id: g.id, name: g.name, zutaten: (g.zutaten || []).map((z) => zutatenIds[z]).filter(Boolean).map(k) })),
    ...rezepte.filter((r) => r.fuer).map((r) => ({ id: r.id, name: r.name, zutaten: r.fuer.map(k) })),
  ];
  const gesperrt = new Set(ausgeschlossen.map(k)), auf = new Set(liste);
  const erlaubt = alle.filter((r) => !r.zutaten.some((z) => gesperrt.has(z)));
  const mit = (r) => r.zutaten.filter((z) => auf.has(z)).length;
  return (schluessel) => erlaubt.filter((r) => r.zutaten.includes(schluessel)).sort((a, b) => mit(b) - mit(a));
}
