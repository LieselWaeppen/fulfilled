// Saisonkalender für Deutschland (Wunsch der Nutzerin, 2026-12-06).
// Eingetragen sind frische Lebensmittel mit klarer Saison, Monate 1 bis 12. Gemeint ist: aus Freiland oder Gewächshaus
// in Deutschland ODER aus dem Lager (Äpfel, Kohl, Wurzelgemüse) bzw. bei Südfrüchten die Haupterntezeit der Handelsware.
// Alles, was nicht in der Tabelle steht, gilt als ganzjährig verfügbar (Lagerware, Importware wie Banane oder Avocado,
// Tiefkühl, Dose, Trockenware, Milch, Fleisch, Fisch). Die Monate sind aus dem Gedächtnis nach den üblichen Saisonkalendern
// (Verbraucherzentrale, BZfE) zusammengestellt und nicht gegen eine Quelle geprüft; Annahme, hier änderbar.

const m = (...teile) => teile.flatMap((t) => (Array.isArray(t) ? Array.from({ length: t[1] - t[0] + 1 }, (_, i) => t[0] + i) : [t]));
const WINTER_KOHL = m([9, 12], [1, 3]);

export const SAISON = {
  // Obst
  erdbeeren: m([5, 8]), himbeeren: m([6, 9]), heidelbeeren: m([7, 9]), brombeeren: m([7, 9]), johannisbeeren: m([6, 8]), stachelbeeren: m([6, 7]),
  kirschen: m([6, 8]), aprikose: m([7, 8]), pfirsich: m([7, 9]), nektarine: m([7, 9]), pflaume: m([7, 10]), weintrauben: m([9, 10]), feige: m([8, 9]),
  apfel: m(8, 9, 10, 11, 12, 1, 2, 3, 4), birne: m([8, 12], 1), wassermelone: m([6, 9]), honigmelone: m([6, 9]), cantaloupe: m([6, 9]),
  mandarine: m([11, 12], 1, 2), clementine: m([11, 12], 1, 2), orange: m([12, 12], [1, 4]), grapefruit: m([12, 12], [1, 4]), kiwi: m([11, 12], [1, 5]),
  kaki: m([10, 12], 1), granatapfel: m([10, 12], 1),
  // Gemüse und Pilze
  spargel: m([4, 6]), spargel_gekocht: m([4, 6]), radieschen: m([4, 10]), kohlrabi: m([4, 10]), rucola: m([4, 10]), fruehlingszwiebel: m([4, 9]),
  kopfsalat: m([5, 10]), eisbergsalat: m([5, 10]), mangold: m([5, 10]), gurke: m([5, 9]), spinat: m(3, 4, 5, 6, 9, 10, 11), spinat_gekocht: m(3, 4, 5, 6, 9, 10, 11),
  blumenkohl: m([5, 11]), blumenkohl_gekocht: m([5, 11]), brokkoli: m([6, 11]), brokkoli_gekocht: m([6, 11]), zucchini: m([6, 10]), zucchini_gekocht: m([6, 10]),
  fenchel: m([6, 10]), pak_choi: m([6, 10]), tomate: m([6, 10]), pfifferlinge: m([6, 10]), paprika_rot: m([7, 10]), paprika_gruen: m([7, 10]), paprika_gelb: m([7, 10]),
  aubergine: m([7, 10]), gruene_bohnen: m([7, 10]), radicchio: m([7, 12]), endivie: m([8, 12], 1), mais: m([8, 10]), maiskolben: m([8, 10]),
  kuerbis: m([9, 12]), kuerbis_gekocht: m([9, 12]), weisskohl: WINTER_KOHL, rotkohl: WINTER_KOHL, wirsing: WINTER_KOHL, chinakohl: m([9, 12], 1, 2),
  pastinake: m([9, 12], [1, 3]), rosenkohl: m([10, 12], [1, 3]), rosenkohl_gekocht: m([10, 12], [1, 3]), steckrueben: m([10, 12], [1, 3]), chicoree: m([10, 12], [1, 4]),
  gruenkohl: m([11, 12], 1, 2), gruenkohl_gekocht: m([11, 12], 1, 2),
};

export const MONATE = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];

/** true, wenn das Lebensmittel im Monat (1 bis 12) Saison hat oder ganzjährig verfügbar ist. Ohne Monat immer true. */
export function inSaison(id, monat) {
  const s = SAISON[id];
  return !s || !monat || s.includes(monat);
}

/** true, wenn das Lebensmittel eine Saison hat und sie jetzt ist (für die Markierung in der Liste). */
export const hatSaisonJetzt = (id, monat) => !!SAISON[id] && !!monat && SAISON[id].includes(monat);

/** Monat 1 bis 12 aus einem Datum JJJJ-MM-TT. */
export const monatVon = (datum) => Number(String(datum).slice(5, 7)) || undefined;
