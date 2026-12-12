// Fotos und Aufnahmen in der Sicherungsdatei: als Text (Base64) unter „medien“, je Fund aus „Hier warst du“.
// Die Datei ist nicht verschlüsselt.

const ERLAUBT = /^(image|audio|video)\//;

async function zuBase64(blob) {
  const b = new Uint8Array(await blob.arrayBuffer());
  let s = '';
  for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode(...b.subarray(i, i + 0x8000));
  return btoa(s);
}

const mitMedium = (state) => state.stattfinden.funde.filter((f) => f.medium);

/** Holt zu jedem Fund das Medium über `lade(id)`. Was sich nicht lesen lässt, wird gezählt statt den Export abzubrechen. */
export async function packe(state, lade) {
  const medien = {};
  let fehlt = 0;
  for (const f of mitMedium(state)) {
    try {
      const blob = await lade(f.id);
      if (!blob) { fehlt++; continue; }
      medien[f.id] = { typ: blob.type, daten: await zuBase64(blob) };
    } catch {
      fehlt++;
    }
  }
  return { medien, fehlt };
}

/** Liest die Medien aus dem Text einer Sicherung: nur zu Funden des importierten Stands. Kaputtes wird gezählt. */
export function entpacke(text, state) {
  const medien = JSON.parse(text).medien || {};
  const liste = [];
  let fehlt = 0;
  for (const f of mitMedium(state)) {
    const m = Object.hasOwn(medien, f.id) ? medien[f.id] : null;
    if (!m) continue; // ältere Sicherung ohne Medien: was auf dem Gerät liegt, bleibt
    try {
      const bytes = Uint8Array.from(atob(m.daten), (c) => c.charCodeAt(0));
      liste.push([f.id, new Blob([bytes], { type: ERLAUBT.test(m.typ) ? m.typ : '' })]);
    } catch {
      fehlt++;
    }
  }
  return { liste, fehlt };
}
