// Allergene eines Rezepts, abgelesen aus seinen Zutatenzeilen (kein Etikett, keine Spuren).
// „sicher“: steckt in der Zutat selbst. „oft“: je nach Produkt, deshalb zum Nachsehen.

const REGELN = [
  ['Gluten',
    /nudeln|dinkel|grünkern|graupen|roggen|bulgur|couscous|gnocchi|brot|brötchen|bagel|croissant|wraps?\b|toast|mehl\b|grieß|semmelbrösel|hefeteig|blätterteig|seitan|hafer|pumpernickel|fischstäbchen|sojasauce/,
    /falafel|misopaste|aufschnitt|cornflakes|müsli/],
  ['Soja', /soja|tofu|tempeh|edamame|misopaste/, /pflanzencreme|schokolade|aufschnitt|käsealternative/],
  ['Sesam', /sesam|tahin|hummus|za'atar/, /falafel|fladenbrot|bagel/],
  ['Erdnuss', /erdnuss/, null],
  ['Nüsse', /nüsse|mandel|cashew|pistazien|macadamia/, /käsealternative/],
  ['Sellerie', /sellerie/, /brühe|tk-gemüse|currypulver|currypaste|garam masala/],
  ['Senf', /senf/, /currypulver|gyrosgewürz/],
  ['Lupine', /lupine/, null],
  ['Milch', /(^|[\s(])(milch|buttermilch|joghurt|magerquark|hüttenkäse|mozzarella|emmentaler|schmand|frischkäse|ziegenkäse|ricotta|sahne|butter|eis)\b/, /croissant|schokolade/],
  ['Ei', /(^|\s)(ei|eier)\b/, /gnocchi/],
  ['Fisch', /fisch|makrele|sardinen/, /kimchi/],
  ['Krebstiere', /garnelen/, /kimchi/],
  ['Weichtiere', /muscheln|kalmar/, null],
  ['Sulfite', null, /balsamico|rosinen|cranberr|(aprikosen?|feigen), getrocknet|getrocknete aprikose/],
];

// Wörter, die ein Allergen nur im Namen tragen. Kein Lookbehind in den Regeln: ältere iPhones brechen daran beim Laden ab.
const klar = (m) => String(m).toLowerCase().replace(/reisnudeln|fischsauce/g, '').replace(/tintenfisch/g, 'kalmar').replace(/erdnüsse/g, 'erdnuss');

/** @returns {{sicher: string[], oft: string[]}} Namen in fester Reihenfolge; was sicher drin ist, steht nicht noch einmal unter „oft“. */
export function allergene(mengen = []) {
  const zeilen = mengen.map(klar);
  const trifft = (regel) => !!regel && zeilen.some((z) => regel.test(z));
  const sicher = REGELN.filter(([, r]) => trifft(r)).map(([name]) => name);
  return { sicher, oft: REGELN.filter(([name, , r]) => !sicher.includes(name) && trifft(r)).map(([name]) => name) };
}
