// Prüft beim Import, ob die Werte einer Sicherung die Form haben, mit der die Ansichten rechnen (D-268).
// Nur für den Import: Was schon auf dem Gerät liegt, wird nie deswegen abgelehnt.
// Fehlende und leere Werte sind erlaubt, außer bei muss(). Texte maskieren die Ansichten selbst mit esc().

const zahl = (v) => Number.isFinite(v) || (typeof v === 'string' && /^-?\d+(\.\d+)?$/.test(v));
const text = (v) => typeof v === 'string';
const positiv = (v) => Number.isFinite(v) && v >= 0;
const von = (min, max) => (v) => Number.isInteger(v) && v >= min && v <= max;

const muss = (form) => ({ muss: form });
const liste = (form) => ({ liste: form });
const je = (form) => ({ je: form }); // Objekt mit freien Schlüsseln, meist Tagen
const felder = (form) => ({ felder: form });

const FORM = felder({
  settings: felder({ budget: zahl, zielgewicht: zahl, koerpergroesse: zahl, seed: zahl }),
  budgetVerlauf: liste(felder({ ab: text, wert: zahl })),
  eintraege: je(liste(felder({ name: text, kcal: zahl, kcal100: muss(positiv), gramm: zahl }))),
  gewichte: je(zahl),
  taille: je(zahl),
  stimmung: je(felder({ wert: von(1, 5) })),
  fortschritt: felder({ challenges: felder({ abgeschlossen: liste() }) }),
  aufgabenSpur: felder({ serien: liste(felder({ schritte: liste(text) })) }),
  lernpfad: felder({ quiz: liste(felder({ stufen: muss(je(von(0, 4))), fokus: muss(liste(text)) })),
    entwurf: felder({ i: muss(von(0, 7)), stufen: muss(je(von(0, 4))), fokus: muss(liste(text)) }), bloecke: je(felder({ stufe: von(1, 4) })),
    buehne: liste(felder({})), rueckblicke: liste(felder({})), saetze: liste(felder({ antworten: muss(liste()) })),
  }),
  begleitung: liste(felder({})),
  stattfinden: felder({ funde: liste(felder({ datum: muss(text) })) }),
  strategien: liste(felder({ titel: text, dauer_min: zahl, situationen: liste(text), nutzungen: liste(felder({})) })),
  eigeneLebensmittel: liste(felder({
    id: muss(text), name: muss(text), kcal100: muss(positiv), naehrstoffe: je(zahl),
    portionen: muss(liste(felder({ label: text, menge: muss(zahl) }))),
  })),
  planer: felder({ ausgeschlossen: liste(text), aktuell: felder({ einkauf: liste(felder({ id: muss(text), portionen: zahl })), schnitt: felder({ kcal: zahl, basisKcal: zahl, abdeckung: je(zahl) }) }) }),
  kochen: felder({ klassiker: liste(felder({ name: muss(text) })) }),
});

const istObjekt = (v) => typeof v === 'object' && !Array.isArray(v);

/** true, wenn `v` zur Form passt. */
export function passt(v, form = FORM) {
  if (!form) return true;
  if (form.muss) return v !== null && v !== undefined && passt(v, form.muss);
  if (v === null || v === undefined) return true;
  if (typeof form === 'function') return form(v);
  if ('liste' in form) return Array.isArray(v) && v.every((x) => !form.liste || passt(x, muss(form.liste)));
  if (!istObjekt(v)) return false;
  if (form.je) return Object.values(v).every((x) => passt(x, form.je));
  return Object.entries(form.felder).every(([k, f]) => passt(v[k], f));
}
