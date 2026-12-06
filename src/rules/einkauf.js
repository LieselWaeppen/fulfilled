// Handelsübliche Mengen für die Einkaufsliste: aus Gramm (Summe der Portionen) wird, was man im Laden kauft.
// Drei Arten: Stückware ("6 Stück"), Packung/Dose/Becher ("2 × 500 g") und lose Ware in 250-g-Schritten ("750 g").
// Packungsgrößen und Gewichte sind Annahmen (übliche Größen im deutschen Supermarkt), keine Messwerte.
// Viele Beilagen stehen in der Liste als gekochte Portion; "trocken" rechnet auf das Gewicht der trockenen Ware um.

const S = (g, name = 'Stück') => ({ typ: 'stueck', g, name });
const P = (g, name = 'Packung', trocken = 1) => ({ typ: 'packung', g, name, trocken });
const L = (schritt = 250) => ({ typ: 'lose', schritt });

// Standard je Kategorie, wenn für ein Lebensmittel nichts Eigenes steht
const STANDARD = {
  obst: L(250), gemuese: L(250), getreide: P(500), huelsen: P(250), fleisch: P(250), fisch: P(250),
  ei: S(1, 'Ei'), milch: P(250), nuesse: P(200), getraenke: P(1000, 'Flasche'), fette: P(250), suesses: P(100), fertig: P(500),
};

const TABELLE = {
  // Obst: Stückware, Beeren in Schalen
  apfel: S(180), birne: S(170), banane: S(120), orange: S(150), mandarine: S(80), clementine: S(75), pfirsich: S(150), nektarine: S(140),
  pflaume: S(65), kiwi: S(75), kaki: S(170), granatapfel: S(280), grapefruit: S(230), aprikose: S(35), feige: S(50), mango: S(320), avocado: S(200),
  erdbeeren: P(250, 'Schale'), himbeeren: P(125, 'Schale'), heidelbeeren: P(125, 'Schale'), brombeeren: P(125, 'Schale'), johannisbeeren: P(250, 'Schale'),
  stachelbeeren: P(250, 'Schale'), kirschen: L(250), weintrauben: L(250), wassermelone: L(500), honigmelone: S(900), cantaloupe: S(700),
  ananas: S(900), papaya: S(500), apfelmus: P(360, 'Glas'), rosinen: P(250), trockenaprikosen: P(200), trockenpflaumen: P(250), trockenfeigen: P(250), datteln: P(200), cranberries: P(125),
  // Gemüse
  karotte: L(500), kartoffel_gekocht: L(1000), pellkartoffel: L(1000), suesskartoffel: L(500), zwiebel: L(500),
  gurke: S(400), tomate: L(500), paprika_rot: S(180), paprika_gruen: S(180), paprika_gelb: S(180), aubergine: S(300), zucchini: S(250), zucchini_gekocht: S(250),
  brokkoli: S(450), brokkoli_gekocht: S(450), blumenkohl: S(900), blumenkohl_gekocht: S(900), kohlrabi: S(250), fenchel: S(250), lauch: S(200), sellerie: S(500), chicoree: S(100),
  weisskohl: S(1200), rotkohl: S(1200), wirsing: S(900), chinakohl: S(900), pak_choi: S(250), gruenkohl: P(500), gruenkohl_gekocht: P(500), rosenkohl: L(500), rosenkohl_gekocht: L(500),
  spinat: P(250, 'Beutel'), spinat_gekocht: P(450, 'Packung (Tiefkühl)'), rucola: P(100, 'Beutel'), kopfsalat: S(300, 'Kopf'), eisbergsalat: S(500, 'Kopf'),
  endivie: S(300, 'Kopf'), radicchio: S(200, 'Kopf'), mangold: P(500, 'Bund'), radieschen: S(100, 'Bund'), rote_bete: L(500), rote_bete_gekocht: P(500, 'Packung'),
  kuerbis: L(1000), kuerbis_gekocht: L(1000), spargel: L(500), spargel_gekocht: L(500), pastinake: L(500), steckrueben: L(1000), rettich: S(300),
  champignons: P(250, 'Schale'), pfifferlinge: L(250), shiitake: P(150, 'Schale'), austernpilze: P(150, 'Schale'), portobello: P(250, 'Schale'),
  mais: P(285, 'Dose'), maiskolben: S(300, 'Kolben'), erbsen: P(450, 'Packung (Tiefkühl)'), gruene_bohnen: L(500), sauerkraut: P(500, 'Beutel'),
  tomaten_dose: P(400, 'Dose'), fruehlingszwiebel: S(100, 'Bund'), artischocke: S(300), okra: P(300),
  // Getreide: gekochte Beilagen auf trockene Ware umgerechnet, Brot als Laib/Packung
  reis_weiss: P(500, 'Packung', 0.4), reis_vollkorn: P(500, 'Packung', 0.4), wildreis: P(250, 'Packung', 0.4), nudeln: P(500, 'Packung', 0.45), nudeln_vollkorn: P(500, 'Packung', 0.45),
  reisnudeln: P(250, 'Packung', 0.4), couscous: P(500, 'Packung', 0.4), bulgur: P(500, 'Packung', 0.4), quinoa: P(500, 'Packung', 0.4), hirse: P(500, 'Packung', 0.4),
  dinkel: P(500, 'Packung', 0.4), graupen: P(500, 'Packung', 0.4), buchweizen: P(500, 'Packung', 0.4), amaranth: P(500, 'Packung', 0.4),
  haferflocken: P(500), muesli: P(500), cornflakes: P(500), vollkornbrot: P(500, 'Laib'), roggenbrot: P(750, 'Laib'), pumpernickel: P(500, 'Packung'), weissbrot: P(500, 'Laib'),
  knaeckebrot: P(250), reiswaffel: P(100), fladenbrot: P(300), tortilla: P(320), bagel: S(90), broetchen: S(60, 'Brötchen'), baguette: S(250), brezel: S(100), croissant: S(60),
  // Hülsenfrüchte: Dose (Abtropfgewicht ca. 240 g) oder trocken
  kichererbsen: P(240, 'Dose'), kidneybohnen: P(240, 'Dose'), weisse_bohnen: P(240, 'Dose'), schwarze_bohnen: P(240, 'Dose'), pintobohnen: P(240, 'Dose'), limabohnen: P(240, 'Dose'),
  linsen: P(500, 'Packung', 0.4), rote_linsen: P(500, 'Packung', 1), erbsen_getrocknet: P(500, 'Packung', 0.4), sojabohnen: P(240, 'Dose'), lupinen: P(200, 'Glas'),
  tofu: P(200), tempeh: P(200), edamame: P(400, 'Packung (Tiefkühl)'), hummus: P(200, 'Becher'), falafel: P(200),
  // Eier
  ei_gekocht: S(55, 'Ei'), ruehrei: S(55, 'Ei'), spiegelei: S(55, 'Ei'), eigelb: S(17, 'Ei'), eiklar: S(33, 'Ei'),
  // Milch
  milch_voll: P(1000, 'Packung'), milch_fettarm: P(1000), milch_mager: P(1000), sojadrink: P(1000), buttermilch: P(500, 'Becher'), ziegenmilch: P(1000), mandelmilch: P(1000), kokosmilch: P(400, 'Dose'),
  joghurt_natur: P(500, 'Becher'), joghurt_fettarm: P(500, 'Becher'), joghurt_griechisch: P(500, 'Becher'), quark_mager: P(500, 'Becher'), huettenkaese: P(200, 'Becher'), ricotta: P(250, 'Becher'),
  mozzarella: P(125, 'Kugel'), feta: P(200), parmesan: P(100), camembert: P(125), brie: P(125), ziegenkaese: P(150), gorgonzola: P(150), gouda: P(200), emmentaler: P(200), edamer: P(200), cheddar: P(200), schmelzkaese: P(200),
  frischkaese: P(200, 'Becher'), butter: P(250), sahne: P(200, 'Becher'), schmand: P(200, 'Becher'),
  // Fleisch und Fisch: frisch von der Theke oder aus SB-Packungen, auf 100 g genau (Annahme); Aufschnitt und Konserven in Packungen
  haehnchenbrust: L(100), pute: L(100), rinderhack: L(100), schweinehack: L(100), schweinefilet: L(100), rinderbraten: L(100), rindersteak: L(100), rinderfilet: L(100), schweinekotelett: L(100), lamm: L(100), kalb: L(100),
  schinken: P(100), salami: P(100), putenaufschnitt: P(100), mortadella: P(100), lyoner: P(100), corned_beef: P(200, 'Dose'), bratwurst: P(300), wiener: P(250), haehnchenfluegel: P(1000), speck: P(100), leberwurst: P(200),
  lachs: L(100), thunfisch: P(150, 'Dose'), sardinen: P(120, 'Dose'), forelle: S(300), kabeljau: L(100), seelachs: L(100), scholle: L(100), zander: L(100), heilbutt: L(100), barsch: L(100), makrele: S(300),
  thunfisch_frisch: L(100), hering: P(200, 'Glas'), hering_frisch: S(150), garnelen: L(250), fischstaebchen: P(450), miesmuscheln: L(250), tintenfisch: L(100), raeucherlachs: P(100), karpfen: L(100),
  // Nüsse und Samen
  mandeln: P(200), walnuesse: P(200), haselnuesse: P(200), cashew: P(200), erdnuesse: P(200), pistazien: P(150), macadamia: P(150), pekan: P(150), paranuesse: P(200), nuesse_gemischt: P(200),
  sonnenblumenkerne: P(250), leinsamen: P(250), chiasamen: P(250), kuerbiskerne: P(200), sesam: P(200), hanfsamen: P(200), pinienkerne: P(100), maronen: P(200),
  erdnussbutter: P(350, 'Glas'), mandelmus: P(250, 'Glas'), tahini: P(250, 'Glas'), kokosraspel: P(200),
};

/** Menge in Gramm auf Wunsch lesbar: 750 g, 1,5 kg. */
export function grammText(g) {
  if (g >= 1000) return `${String(Math.round(g / 10) / 100).replace('.', ',')} kg`;
  return `${Math.round(g)} g`;
}

const mehrzahl = { Packung: 'Packungen', Dose: 'Dosen', Becher: 'Becher', Glas: 'Gläser', Schale: 'Schalen', Beutel: 'Beutel', Laib: 'Laibe', Flasche: 'Flaschen',
  Kugel: 'Kugeln', Bund: 'Bund', Kopf: 'Köpfe', Kolben: 'Kolben', Stück: 'Stück', Ei: 'Eier', Brötchen: 'Brötchen', 'Packung (Tiefkühl)': 'Packungen (Tiefkühl)' };

/**
 * @param {{id:string, kategorie:string, art?:string}} f
 * @param {number} gramm Summe der geplanten Portionen in g (bei gekochten Beilagen: gekochtes Gewicht)
 * @returns {{text:string, anzahl:number, gekauftGramm:number}}  text z. B. "2 × Packung à 500 g" oder "6 Stück"
 */
export function handelsmenge(f, gramm) {
  const r = TABELLE[f.id] ?? STANDARD[f.kategorie] ?? L(250);
  if (r.typ === 'stueck') {
    const n = Math.max(1, Math.ceil(gramm / r.g - 0.25)); // höchstens ein Viertel Stück weniger als geplant
    const gekauft = n * r.g;
    const einheit = n === 1 ? r.name : mehrzahl[r.name] ?? r.name;
    return { text: `${n} ${einheit}`, anzahl: n, gekauftGramm: gekauft };
  }
  if (r.typ === 'lose') {
    const g = Math.max(r.schritt, Math.ceil(gramm / r.schritt) * r.schritt);
    return { text: grammText(g), anzahl: 1, gekauftGramm: g };
  }
  const bedarf = gramm * r.trocken;
  const n = Math.max(1, Math.ceil(bedarf / r.g - 0.15)); // bis 15 % einer Packung Überschuss ist ok, sonst eine mehr
  const ml = f.art === 'getraenk' || /milch|drink/.test(f.id);
  const groesse = ml && r.g >= 1000 ? `${r.g / 1000} l` : r.g >= 1000 ? grammText(r.g) : `${r.g} ${ml ? 'ml' : 'g'}`;
  const einheit = n === 1 ? r.name : mehrzahl[r.name] ?? r.name;
  return { text: `${n} × ${r.name} à ${groesse}`.replace(`${n} × ${r.name}`, `${n} ${einheit}`), anzahl: n, gekauftGramm: n * r.g / r.trocken };
}

const FRISCHES_BROT = new Set(['vollkornbrot', 'roggenbrot', 'weissbrot', 'broetchen', 'baguette', 'croissant', 'fladenbrot', 'bagel', 'tortilla', 'brezel']);

/** Hält die Ware lange (Trockenware, Nüsse, Brot-Alternativen ohne Frische), sodass ein Rest in der Packung aufgehoben werden kann? */
export function haltbar(f) {
  if (f.kategorie === 'nuesse') return true;
  if (f.kategorie === 'getreide') return !FRISCHES_BROT.has(f.id);
  const r = TABELLE[f.id];
  return !!r && r.typ === 'packung' && r.trocken < 1;
}

/** Anteil der gekauften Menge, der nicht zur Planung passt (zu viel oder zu wenig), 0 bis 1. */
export function restAnteil(f, gramm) {
  if (!(gramm > 0)) return 0;
  const h = handelsmenge(f, gramm);
  return Math.abs(h.gekauftGramm - gramm) / h.gekauftGramm;
}
