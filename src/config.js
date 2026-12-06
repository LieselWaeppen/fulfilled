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
    max: 6000,
  },
  hinweis: {                // Muster-Hinweis SI-5
    tageInFolge: 3,
    minMahlzeiten: 2,
    kgProWoche: 1,
    wochenFuerGewicht: 2,
    tageZwischenHinweisen: 7,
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
