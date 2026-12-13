// Online-Suche in Open Food Facts (Datenbank unter ODbL, Quellenangabe nötig; Wunsch der Nutzerin, 2026-12-06).
// Nur der Suchbegriff oder die Barcode-Zahl geht ins Netz, keine Daten aus der App. Hier steht die reine Logik (URL bauen, Treffer
// in unser Lebensmittel-Format umrechnen und auf Plausibilität prüfen); der Abruf selbst steckt in teile/essen-eintragen.js.
// Die Daten bei Open Food Facts stammen von Freiwilligen und können falsch sein; offensichtlich unstimmige Treffer fliegen raus.

export const OFF_QUELLE = { typ: 'off', name: 'Open Food Facts', lizenz: 'ODbL 1.0', url: 'https://world.openfoodfacts.org' };
const FELDER = 'code,product_name,product_name_de,brands,nutriments,serving_quantity,categories_tags';

export const offUrl = (q, anzahl = 30) =>
  `https://search.openfoodfacts.org/search?q=${encodeURIComponent(q)}&page_size=${anzahl}&langs=de&fields=${FELDER}`;

/** Die Zahl unter den Strichen: 8, 12, 13 oder 14 Ziffern, Leerzeichen erlaubt. Sonst null (dann ist es ein Suchwort). */
export function alsBarcode(q) {
  const z = String(q ?? '').replace(/\s+/g, '');
  return /^(\d{8}|\d{12,14})$/.test(z) ? z : null;
}

/** Prüfziffer (GTIN): fängt vertippte oder falsch eingelesene Zahlen ab, bevor etwas ins Netz geht. */
export function pruefzifferStimmt(code) {
  const z = [...code].map(Number), letzte = z.pop();
  const summe = z.reverse().reduce((s, x, i) => s + x * (i % 2 ? 1 : 3), 0);
  return (10 - (summe % 10)) % 10 === letzte;
}

/** Aus den Treffern der Kamera die erste Zahl mit gültiger Prüfziffer; sonst null. */
export function codeAusTreffern(treffer) {
  for (const x of treffer || []) {
    const code = alsBarcode(x?.text);
    if (code && pruefzifferStimmt(code)) return code;
  }
  return null;
}

// Version 2 der Schnittstelle: Version 3.6 liefert die Nährwerte in anderer Form (leeres "nutriments"), geprüft 2026-12-10.
// Open Food Facts erlaubt 15 Abrufe je Minute; abgerufen wird nur auf Knopfdruck.
export const barcodeUrl = (code) => `https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(code)}.json?fields=${FELDER}`;

/** Antwort zum Barcode als Lebensmittel; null, wenn unbekannt oder ohne brauchbare Werte. */
export function produktAusAntwort(antwort) {
  return antwort?.product ? produktZuLebensmittel({ ...antwort.product, code: antwort.product.code || antwort.code }) : null;
}

const zahl = (x) => (Number.isFinite(Number(x)) && x !== null && x !== '' ? Number(x) : null);
const rund = (x, stellen = 1) => (x === null ? null : Math.round(x * 10 ** stellen) / 10 ** stellen);
const mg = (g) => (g === null ? null : rund(g * 1000, 1)); // OFF liefert Mineralstoffe in g pro 100 g

/** Ein Treffer von Open Food Facts als Lebensmittel; null, wenn Name oder Kalorien fehlen oder die Werte nicht zusammenpassen. */
export function produktZuLebensmittel(p) {
  const n = p?.nutriments;
  const name = String(p?.product_name_de || p?.product_name || '').trim();
  if (!name || !p.code || !n) return null;
  let kcal = zahl(n['energy-kcal_100g']);
  if (kcal === null && zahl(n['energy-kj_100g']) !== null) kcal = zahl(n['energy-kj_100g']) / 4.184;
  if (kcal === null || kcal < 0 || kcal > 900) return null;
  const eiweiss = zahl(n.proteins_100g), kh = zahl(n.carbohydrates_100g), fett = zahl(n.fat_100g);
  if (eiweiss !== null && kh !== null && fett !== null) {
    const rechnerisch = 4 * eiweiss + 4 * kh + 9 * fett; // Gegenprobe: Kalorien müssen ungefähr zu den Nährwerten passen
    if (Math.abs(rechnerisch - kcal) > Math.max(30, 0.3 * kcal)) return null;
  }
  const marke = (Array.isArray(p.brands) ? p.brands : String(p.brands || '').split(','))[0]?.replace(/^[a-z]{2}:/, '').replace(/_/g, ' ').trim();
  const art = (p.categories_tags || []).includes('en:beverages') ? 'getraenk' : 'lebensmittel';
  const einheit = art === 'getraenk' ? 'ml' : 'g';
  const portionen = [{ label: `100 ${einheit}`, menge: 100 }];
  const serving = zahl(p.serving_quantity);
  if (serving && serving >= 5 && serving <= 1000 && serving !== 100) portionen.push({ label: `1 Portion (${rund(serving, 0)} ${einheit})`, menge: serving });
  const na = zahl(n.sodium_100g) ?? (zahl(n.salt_100g) === null ? null : zahl(n.salt_100g) / 2.5);
  return {
    id: `off-${p.code}`,
    name: marke && !name.toLowerCase().includes(marke.toLowerCase()) ? `${name} (${marke})` : name,
    art,
    kcal100: rund(kcal, 0),
    portionen,
    kategorie: 'fertig', // verpackte Ware: zählt im Tagebuch, wird aber nicht für Vorschläge verwendet
    naehrstoffe: {
      eiweiss: rund(eiweiss), fett: rund(fett), kohlenhydrate: rund(kh), zucker: rund(zahl(n.sugars_100g)), ballaststoffe: rund(zahl(n.fiber_100g)),
      kalzium: mg(zahl(n.calcium_100g)), eisen: mg(zahl(n.iron_100g)), magnesium: mg(zahl(n.magnesium_100g)), kalium: mg(zahl(n.potassium_100g)),
      natrium: mg(na),
    },
    quelle: { ...OFF_QUELLE, code: String(p.code), url: `https://world.openfoodfacts.org/product/${encodeURIComponent(p.code)}` },
  };
}

/** Antwort der Suche in Lebensmittel umrechnen, ohne Dubletten (gleicher Name und gleiche Kalorien). */
export function trefferAusAntwort(antwort) {
  const gesehen = new Set(), aus = [];
  for (const h of antwort?.hits || []) {
    const f = produktZuLebensmittel(h);
    if (!f) continue;
    const schluessel = f.name.toLowerCase() + '|' + f.kcal100;
    if (gesehen.has(schluessel)) continue;
    gesehen.add(schluessel);
    aus.push(f);
  }
  return aus;
}

/** Kurzbezeichnung der Quelle für die Liste. */
export function quelleKurz(f) {
  if (f.quelle?.typ === 'off') return 'Open Food Facts';
  if (f.quelle?.typ === 'usda') return 'USDA';
  if (f.quelle?.typ === 'bls') return 'BLS';
  if (f.eigen) return 'Eigenes';
  return 'Schätzung';
}
