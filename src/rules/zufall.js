// Kleiner, wiederholbarer Zufallsgenerator (damit Reihenfolgen stabil bleiben, solange der Startwert gleich ist).

/** mulberry32: liefert Zahlen in [0, 1). */
export function mulberry32(start) {
  let a = start | 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Zeichenkette zu einer Zahl (djb2). */
export function hashText(text) {
  let h = 5381;
  for (let i = 0; i < text.length; i++) h = ((h << 5) + h + text.charCodeAt(i)) | 0;
  return h;
}

/** Fisher-Yates mit festem Startwert; verändert die Eingabe nicht. */
export function mische(liste, seed) {
  const r = mulberry32(seed);
  const a = [...liste];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Wählt reproduzierbar ein Element (pro Tag und Startwert stabil). */
export function waehle(liste, seed, schluessel) {
  if (!liste.length) return null;
  return liste[Math.floor(mulberry32(hashText(String(schluessel)) + seed)() * liste.length)];
}
