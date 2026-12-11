// Wochenblick: wie viele verschiedene Pflanzen standen in den letzten 7 Tagen im Tagebuch, und war Fermentiertes
// oder Präbiotisches dabei? Reine Funktionen, nichts wird gespeichert; alles wird aus den Einträgen abgeleitet.
// Der Richtwert 30 stammt aus einer Beobachtungsstudie und ist kein Ziel. Zählregeln sind Annahmen des Teams.

import { FERMENTIERT, PRAEBIOTISCH } from './darm.js';
import { inSaison } from './saison.js';
import { KATEGORIEN_NICHT_VEGETARISCH, KATEGORIEN_NICHT_VEGAN } from './planer.js';

export const FENSTER_TAGE = 7;
export const RICHTWERT = 30;
const PFLANZLICH = new Set(['gemuese', 'obst', 'getreide', 'huelsen', 'nuesse']); // Süßes, Fette, Getränke, Fertiges, Tierisches zählen nicht

const ms = (s) => new Date(s + 'T12:00:00').getTime();
// Dieselbe Pflanze unter mehreren Ids zählt einmal (Annahmen des Teams, nicht aus einer Quelle): rote und braune Linsen,
// Tomate frisch, aus der Dose und als Mark, Kartoffel gekocht und als Pommes, Sauerkraut ist Weißkohl, Tofu und Tempeh sind Soja.
const GLEICH = {
  rote_linsen: 'linsen', erbsen_getrocknet: 'erbsen', tomaten_dose: 'tomate', tomatenmark: 'tomate',
  paprika_gruen: 'paprika_rot', paprika_gelb: 'paprika_rot', paprikapulver: 'paprika_rot',
  pellkartoffel: 'kartoffel', kartoffel: 'kartoffel', pommes: 'kartoffel', ofenpommes: 'kartoffel', karotten: 'karotte',
  reis_vollkorn: 'reis_weiss', wildreis: 'reis_weiss', reiswaffel: 'reis_weiss', reisnudeln: 'reis_weiss', nudeln_vollkorn: 'nudeln',
  haferkleie: 'haferflocken', apfelmus: 'apfel', trockenaprikosen: 'aprikose', trockenpflaumen: 'pflaume', trockenfeigen: 'feige', rosinen: 'weintrauben',
  kokosraspel: 'kokosnuss', mandelmus: 'mandeln', erdnussbutter: 'erdnuesse', tahini: 'sesam', hummus: 'kichererbsen', falafel: 'kichererbsen',
  sojabohnen: 'tofu', tempeh: 'tofu', edamame: 'tofu', miso: 'tofu', natto: 'tofu', sauerkraut: 'weisskohl', gewuerzgurke: 'gurke', maiskolben: 'mais',
};
const MISCHUNGEN = new Set(['muesli', 'nuesse_gemischt']); // mehrere Pflanzen in einem Eintrag: zählen nicht als eine

/** Gekochte und rohe Fassung und andere Formen derselben Pflanze zählen einmal ("rote_linsen" und "linsen", "spinat" und "spinat_gekocht"). */
export const pflanzenId = (id) => { const roh = id.replace(/_gekocht$/, ''); return GLEICH[id] ?? GLEICH[roh] ?? roh; };

// Einträge aus der Online-Suche (Open Food Facts) und eigene Einträge haben eigene Ids und kennen keine Pflanze.
// Sie werden über den Namen einem bekannten Lebensmittel zugeordnet, aber nur vorsichtig: das Wort muss als ganzes Wort
// vorkommen (Linsen, nicht Linsensuppe), der Name darf kein Gericht andeuten (mit, und, Suppe, Curry …) und es darf nur
// eine Pflanze gemeint sein. Was so nicht eindeutig ist, zählt nicht. Annahme des Teams, nicht aus einer Quelle.
const GERICHT = new Set(['mit', 'und', 'suppe', 'eintopf', 'curry', 'salat', 'bolognese', 'sosse', 'sauce', 'pfanne', 'burger', 'riegel', 'chips', 'mix', 'mischung', 'aufstrich', 'pizza', 'gericht', 'bowl', 'muesli', 'auflauf']);
const klein = (x) => String(x || '').toLowerCase().replace(/\([^)]*\)/g, ' ').replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').replace(/[^a-z0-9]+/g, ' ').trim();
const mehrzahl = (w, b) => w === b || w === b + 'n' || w === b + 'en' || w === b + 's' || w === b + 'e';

export function nameZuLebensmittel(name, kandidaten) {
  const worte = klein(name).split(' ').filter(Boolean);
  if (!worte.length || worte.some((w) => GERICHT.has(w))) return null;
  const treffer = new Map(); // pflanzenId -> Lebensmittel mit dem längsten passenden Namen
  for (const f of kandidaten) {
    for (const roh of [f.name.split(',')[0], ...(f.synonyme || [])]) {
      const b = klein(roh).split(' ').filter(Boolean);
      if (!b.length || b.join('').length < 4) continue;
      for (let i = 0; i + b.length <= worte.length; i++) {
        if (b.every((bw, j) => mehrzahl(worte[i + j], bw))) {
          const k = pflanzenId(f.id), alt = treffer.get(k);
          if (!alt || b.length > alt.laenge) treffer.set(k, { f, laenge: b.length });
        }
      }
    }
  }
  return treffer.size === 1 ? [...treffer.values()][0].f : null;
}

/** Das Lebensmittel zu einem Eintrag: über die Id, sonst vorsichtig über den Namen (Online-Suche, eigene Einträge). */
function loeseAuf(e, nach, kandidaten) {
  if (!e) return null;
  const f = e.foodId ? nach.get(e.foodId) : null;
  return f || nameZuLebensmittel(e.name, kandidaten);
}
export const kandidatenAus = (lebensmittel) => lebensmittel.filter((f) => (PFLANZLICH.has(f.kategorie) && !MISCHUNGEN.has(f.id)) || FERMENTIERT.has(f.id) || PRAEBIOTISCH.has(f.id));

/**
 * @param {Object<string, Array>} eintraege  { 'JJJJ-MM-TT': [ { foodId, name } ] }
 * @param {string} heute  'JJJJ-MM-TT'
 * @param {object[]} lebensmittel  Lebensmittel mit id, name, kategorie
 * @returns {{anzahl:number, fermentiert:string[], praebiotisch:string[]}} Namen in der Reihenfolge des ersten Auftretens
 */
export function wochenblick(eintraege, heute, lebensmittel) {
  const nach = new Map(lebensmittel.map((f) => [f.id, f]));
  const kandidaten = kandidatenAus(lebensmittel);
  const pflanzen = new Set(), ferm = new Map(), praeb = new Map();
  const ende = ms(heute);
  for (const [tag, liste] of Object.entries(eintraege || {}).sort(([a], [b]) => (a < b ? -1 : 1))) {
    const alter = Math.round((ende - ms(tag)) / 864e5);
    if (!(alter >= 0 && alter < FENSTER_TAGE)) continue;
    for (const e of liste || []) {
      const f = loeseAuf(e, nach, kandidaten);
      if (!f) continue;
      if (PFLANZLICH.has(f.kategorie) && !MISCHUNGEN.has(f.id)) pflanzen.add(pflanzenId(f.id));
      if (FERMENTIERT.has(f.id) && !ferm.has(f.id)) ferm.set(f.id, f.name);
      if (PRAEBIOTISCH.has(f.id) && !praeb.has(f.id)) praeb.set(f.id, f.name);
    }
  }
  return { anzahl: pflanzen.size, fermentiert: [...ferm.values()], praebiotisch: [...praeb.values()] };
}

/** Stufe des Satzes (0 bis 4); nie eine Wertung, nur eine Beschreibung. */
export const stufe = (n) => (n === 0 ? 0 : n < 10 ? 1 : n < 20 ? 2 : n < 30 ? 3 : 4);

/**
 * „Was ginge noch?“: bis zu drei Dinge, die diese Woche noch fehlen. Zuerst Zutaten des WG-Gasts, dann Fermentiertes
 * (nur wenn noch keins dabei war), dann Ballaststoff-Futter, dann Pflanzen aus Gruppen, die diese Woche noch leer sind.
 * Nur Saisonales, nur Bekanntes, und passend zur gewählten Form des Wocheneinkaufs (vegan, vegetarisch, alles); Getreide nur, wenn es häufig gegessen wird oder präbiotisch ist. Kein Zwang, nur Anregung.
 * @param {{eintraege:object, heute:string, lebensmittel:object[], gastIds?:string[], monat?:number, anzahl?:number, form?:'vegan'|'vegetarisch'|'alles'}} o
 * @returns {Array<{id:string, name:string, tags:string[]}>} tags: 'wg' | 'fermentiert' | 'praebiotisch'
 */
export function vorschlaege({ eintraege, heute, lebensmittel, gastIds = [], monat, anzahl = 3, form = 'alles' }) {
  const nach = new Map(lebensmittel.map((f) => [f.id, f]));
  const kandidaten = kandidatenAus(lebensmittel);
  const gegessen = new Set(), gegesseneIds = new Set(), gruppen = new Set();
  const ende = ms(heute);
  for (const [tag, liste] of Object.entries(eintraege || {})) {
    const alter = Math.round((ende - ms(tag)) / 864e5);
    if (!(alter >= 0 && alter < FENSTER_TAGE)) continue;
    for (const e of liste || []) { const f = loeseAuf(e, nach, kandidaten); if (f) { gegessen.add(pflanzenId(f.id)); gegesseneIds.add(f.id); gruppen.add(f.kategorie); } }
  }
  const fermDabei = [...gegesseneIds].some((id) => FERMENTIERT.has(id)); // nach der Id, denn Sauerkraut zählt als Weißkohl
  const wg = new Set(gastIds.map(pflanzenId));
  const frei = lebensmittel.filter((f) => {
    if (MISCHUNGEN.has(f.id) || gegessen.has(pflanzenId(f.id)) || f.id.endsWith('_gekocht') || f.art === 'getraenk' || !inSaison(f.id, monat)) return false;
    if (form === 'vegan' && KATEGORIEN_NICHT_VEGAN.includes(f.kategorie)) return false; // wie beim Wocheneinkauf: bei vegan kein Joghurt, kein Ei
    if (form === 'vegetarisch' && KATEGORIEN_NICHT_VEGETARISCH.includes(f.kategorie)) return false;
    if (wg.has(pflanzenId(f.id)) || FERMENTIERT.has(f.id) || PRAEBIOTISCH.has(f.id)) return true;
    return PFLANZLICH.has(f.kategorie) && (f.kategorie !== 'getreide' || !!f.haeufig);
  });
  const rang = (f) => (wg.has(pflanzenId(f.id)) ? 0 : FERMENTIERT.has(f.id) && !fermDabei ? 1 : PRAEBIOTISCH.has(f.id) ? 2 : !gruppen.has(f.kategorie) ? 3 : 4);
  const sortiert = frei.map((f, i) => ({ f, i, r: rang(f) })).sort((a, b) => a.r - b.r || Number(!!b.f.haeufig) - Number(!!a.f.haeufig) || a.f.name.localeCompare(b.f.name, 'de'));
  const einmal = new Set(); // dieselbe Pflanze nur einmal vorschlagen (Linsen und Rote Linsen)
  const sortiert2 = sortiert.filter(({ f }) => { const k = pflanzenId(f.id); if (einmal.has(k)) return false; einmal.add(k); return true; });
  const gewaehlt = [], wgMax = Math.max(1, anzahl - 1); // mindestens ein Platz bleibt für etwas anderes als den Gast
  const wgZahl = () => gewaehlt.filter((g) => wg.has(pflanzenId(g.id))).length;
  for (const { f } of sortiert2) { // verschiedene Gruppen zuerst, damit nicht dreimal Gemüse kommt
    if (gewaehlt.length < anzahl && !gewaehlt.some((g) => g.kategorie === f.kategorie) && !(wg.has(pflanzenId(f.id)) && wgZahl() >= wgMax)) gewaehlt.push(f);
  }
  for (const { f } of sortiert2) if (gewaehlt.length < anzahl && !gewaehlt.includes(f) && !(wg.has(pflanzenId(f.id)) && wgZahl() >= wgMax)) gewaehlt.push(f);
  for (const { f } of sortiert2) if (gewaehlt.length < anzahl && !gewaehlt.includes(f)) gewaehlt.push(f);
  return gewaehlt.map((f) => ({ id: f.id, name: f.name.split(',')[0], tags: [wg.has(pflanzenId(f.id)) && 'wg', FERMENTIERT.has(f.id) && 'fermentiert', PRAEBIOTISCH.has(f.id) && 'praebiotisch'].filter(Boolean) }));
}
