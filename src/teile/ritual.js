// Ausgangszustand des Dialogs für Bühne, Rückblick und Sätze.

export const oeffne = (typ, nr) => ({ von: 'rituale', typ, nr, felder: {}, schritt: 1, nach: 0, mikro: null, ende: null, haken: null, gespeichert: false });
