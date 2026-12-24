// Fotos und Aufnahmen bleiben auf dem Gerät, in IndexedDB (der normale Speicher ist dafür zu klein).
// In die Sicherungsdatei kommen sie über store/medien-sicherung.js.

import { verwaist } from '../rules/stattfinden.js';

const DB = 'fulfilled-medien', LAGER = 'medien';

function oeffne() {
  return new Promise((ok, fehler) => {
    const a = indexedDB.open(DB, 1);
    a.onupgradeneeded = () => a.result.createObjectStore(LAGER);
    a.onsuccess = () => ok(a.result);
    a.onerror = () => fehler(a.error);
  });
}

async function tue(art, fn) {
  const db = await oeffne();
  try {
    return await new Promise((ok, fehler) => {
      const t = db.transaction(LAGER, art);
      const a = fn(t.objectStore(LAGER));
      t.oncomplete = () => ok(a?.result);
      t.onerror = t.onabort = () => fehler(t.error);
    });
  } finally {
    db.close();
  }
}

export const speichereMedium = (id, blob) => tue('readwrite', (l) => l.put(blob, id));
export const ladeMedium = (id) => tue('readonly', (l) => l.get(id));
export const loescheMedium = (id) => tue('readwrite', (l) => l.delete(id));
export const loescheAlleMedien = () => tue('readwrite', (l) => l.clear());

/**
 * Löscht, was nur noch zu Einträgen aus `vorher` gehörte. Erst nach dem Ändern aufrufen: Ließ sich der neue Stand
 * nicht speichern, liegt der alte noch auf dem Gerät und braucht seine Fotos. Anderes im Lager bleibt unberührt.
 */
export async function raeumeMedien(store, vorher) {
  if (store.speicherFehler) return;
  for (const id of verwaist(vorher, store.get().stattfinden.funde)) await loescheMedium(id).catch(() => {});
}

/** Fotos verkleinern (längste Seite höchstens 1280 Punkte), damit der Speicher nicht vollläuft. */
export async function verkleinere(datei, max = 1280) {
  try {
    const bild = await createImageBitmap(datei, { imageOrientation: 'from-image' });
    const f = Math.min(1, max / Math.max(bild.width, bild.height));
    const c = document.createElement('canvas');
    c.width = Math.round(bild.width * f);
    c.height = Math.round(bild.height * f);
    c.getContext('2d').drawImage(bild, 0, 0, c.width, c.height);
    return await new Promise((ok) => c.toBlob((b) => ok(b || datei), 'image/jpeg', 0.82));
  } catch {
    return datei; // lieber groß speichern als gar nicht
  }
}
