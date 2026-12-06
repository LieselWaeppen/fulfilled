// Zentrale Einstellungen. Alle Zahlen hier sind Setzungen aus der Knowledge Base
// (docs/04-ampel-regel.md, docs/05-sicherheitsregeln.md), nicht wissenschaftlich belegt.
// Änderungen gehören in den Entscheidungslog (docs/entscheidungen.md).

export const CONFIG = {
  ampel: {
    gruenBis: 1.0,          // kcal pro g, wie verzehrt
    gelbBis: 2.4,
    getraenkGruenBis: 10,   // kcal pro 100 ml
    getraenkGelbBis: 40,
  },
  budget: {
    standard: 1800,
    warnschwelle: 1200,     // Warnschwelle, keine medizinische Grenze (SI-2)
    min: 500,
    minOhneUntergrenze: 300, // nur Eingabeprüfung gegen Tippfehler, keine Schutzgrenze
    max: 6000,
  },
  gewichtsindexGrenze: 25,  // darüber gilt keine Warnschwelle beim Budget (Nutzerin, 2026-12-06)
  hinweis: {                // Muster-Hinweis SI-5
    tageInFolge: 3,
    minMahlzeiten: 2,
    kgProWoche: 1,
    wochenFuerGewicht: 2,
    tageZwischenHinweisen: 7,
  },
  standort: {              // Standortbestimmung (Formular)
    nachErledigten: 7,      // erste: nach der ersten Woche
    ersteNachTagen: 7,
    zweiteNachTagen: 30,    // zweite: ab Tag 30 seit Start
    danachAlleTage: 84,     // danach alle 12 Wochen
  },
  kommentarStufen: [0, 28, 120, 300], // ab wie vielen Tagen seit Start welche Stufe der Notfallkarte gilt (Vorschlag)
  // Tagesziele für die Nährstoffdeckung (Annahme, NICHT gegen die DGE-Tabelle geprüft; hier änderbar).
  // Orientiert an üblichen Referenzwerten für Erwachsene, jeweils der höhere Wert von Frauen und Männern.
  naehrstoffziele: {
    ballaststoffe: { label: 'Ballaststoffe', einheit: 'g', ziel: 30 },
    eiweiss: { label: 'Eiweiß', einheit: 'g', ziel: 60 },
    kalzium: { label: 'Kalzium', einheit: 'mg', ziel: 1000 },
    eisen: { label: 'Eisen', einheit: 'mg', ziel: 15 },
    magnesium: { label: 'Magnesium', einheit: 'mg', ziel: 350 },
    kalium: { label: 'Kalium', einheit: 'mg', ziel: 4000 },
    zink: { label: 'Zink', einheit: 'mg', ziel: 11 },
    vitamin_c: { label: 'Vitamin C', einheit: 'mg', ziel: 110 },
    folat: { label: 'Folat', einheit: 'µg', ziel: 300 },
  },
  planer: {                 // Wocheneinkauf-Planer
    tage: 7,
    abdeckungZiel: 0.9,     // Ziel: 90 % jedes Nährstoffs, mit möglichst wenig Kalorien
    maxPortionenProLebensmittelUndTag: 3,
    maxNatriumPro100g: 500, // keine Salzbomben (mg Natrium pro 100 g)
    maxProKategorieUndTag: { fleisch: 1, fisch: 1, ei: 1, milch: 2, nuesse: 1, getreide: 5, huelsen: 2, obst: 3, gemuese: 6 },
    ausgeschlosseneKategorien: ['suesses', 'fette', 'getraenke', 'fertig'],
    // Zutaten, Gewürze und Dinge, die man nicht in Portionen isst, sowie Innereien (nur selten)
    ausgeschlosseneIds: ['roggenmehl', 'vollkornmehl', 'weizenmehl', 'weizenkeime', 'weizenkleie', 'haferkleie', 'zitrone', 'limette', 'meerrettich', 'ingwer', 'knoblauch',
      'schnittlauch', 'basilikum', 'dill', 'minze', 'petersilie', 'rhabarber', 'kokosnuss', 'natto', 'miso', 'rinderleber', 'haehnchenleber',
      'gruenkohl', 'gruenkohl_gekocht', 'hummer', 'krabben', 'kaninchen', 'ente', 'wild', 'aal', 'sardellen'],
    auffuellen: { maxPortionenProLebensmittelUndTag: 4, maxProKategorieUndTag: { fleisch: 2, fisch: 1, ei: 2, milch: 3, nuesse: 2, getreide: 8, huelsen: 3, obst: 4, gemuese: 8 } },
    brot: { ids: ['vollkornbrot', 'roggenbrot', 'pumpernickel'], scheibenProTag: 2, mindestensProTag: 2 }, // Abendbrot (Wunsch der Nutzerin, 2026-12-06): jeden Tag Brot, solange das Budget es hergibt
    seltene: { rinderleber: 1, haehnchenleber: 1 }, // höchstens so viele Portionen pro Woche
  },
  pauseSekunden: 600,       // 10-Minuten-Pause (SB-4)
  hilfe: {                  // SI-6
    name: 'Beratungstelefon zu Essstörungen (BIÖG, früher BZgA)',
    telefon: '0221 892031',
    zeiten: 'Mo–Do 10–22 Uhr, Fr–So 10–18 Uhr',
    kosten: 'Kosten wie ein Gespräch ins Kölner Ortsnetz',
    quelle: 'https://www.bundesgesundheitsministerium.de/service/begriffe-von-a-z/e/essstoerungen',
    geprueft: '2026-12-06 (Stand der Seite: 30.10.2026)',
  },
};
