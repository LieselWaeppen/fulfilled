// Eigener Icon-Satz (Ersatz für Emojis). 24 × 24, abgerundete Linien, eine Quelle für alle Stile.
// Geschlossene Formen tragen class="f": In den Stilen "Duoton" und "Plakette" werden sie leicht gefüllt.
// Namen sind inhaltlich (ampel, herz, …), damit Inhaltsdateien sie ohne Emoji referenzieren können.

export const PFADE = {
  haus: '<path class="f" d="M5 10.5V20h5v-6h4v6h5v-9.5L12 4z"/><path d="M3 11.5L12 4l9 7.5"/>',
  buch: '<path class="f" d="M5 5.5A2.5 2.5 0 0 1 7.5 3H18a1 1 0 0 1 1 1v13H7.5A2.5 2.5 0 0 0 5 19.5z"/><path d="M5 19.5A2.5 2.5 0 0 0 7.5 22H19v-5"/>',
  moment: '<circle class="f" cx="12" cy="12" r="3"/><circle cx="12" cy="12" r="8.5"/>',
  gluehbirne: '<path class="f" d="M12 3a6 6 0 0 0-3.6 10.8c.7.6 1.1 1.3 1.1 2.2h5c0-.9.4-1.6 1.1-2.2A6 6 0 0 0 12 3z"/><path d="M9.5 18.5h5M10.5 21h3"/>',
  person: '<circle class="f" cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  ampel: '<rect class="f" x="8" y="2.5" width="8" height="19" rx="3"/><circle cx="12" cy="7" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="12" cy="17" r="1.3"/>',
  teller: '<circle class="f" cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4.5"/>',
  wolke: '<path class="f" d="M7 18a4 4 0 0 1-.6-7.95 5.5 5.5 0 0 1 10.6-1.3A4.7 4.7 0 0 1 17 18z"/>',
  herz: '<path class="f" d="M12 20.5s-8-4.7-8.5-10A4.6 4.6 0 0 1 12 7.2a4.6 4.6 0 0 1 8.5 3.3c-.5 5.3-8.5 10-8.5 10z"/>',
  blatt: '<path class="f" d="M5 19C5 10 10 5 20 5c0 10-5 15-13 15"/><path d="M5 19l8-8"/>',
  lupe: '<circle class="f" cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L21 21"/>',
  spiegel: '<ellipse class="f" cx="12" cy="10" rx="6" ry="7.5"/><path d="M12 17.5V21M8.5 21h7"/>',
  regen: '<path class="f" d="M7 15a4 4 0 0 1-.6-7.95 5.5 5.5 0 0 1 10.6-1A3.7 3.7 0 0 1 17 15z"/><path d="M8 18l-1 3M12 18l-1 3M16 18l-1 3"/>',
  mond: '<path class="f" d="M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5z"/>',
  spross: '<path d="M12 21V11"/><path class="f" d="M12 11C12 7 9 5 5 5c0 4 2 6 7 6z"/><path class="f" d="M12 15c0-3 2-5.5 7-5.5 0 3.500-2 5.500-7 5.500z"/>',
  berg: '<path class="f" d="M3 20l6.500-11 4 6.500 2-3L21 20z"/>',
  sofa: '<path d="M5 11V8a3 3 0 0 1 3-3h8a3 3 0 0 1 3 3v3"/><path class="f" d="M3 14a2 2 0 0 1 4 0v1.500h10V14a2 2 0 0 1 4 0v5H3z"/><path d="M6 19v1.500M18 19v1.500"/>',
  batterie: '<rect class="f" x="3" y="8" width="16" height="8" rx="2"/><path d="M21.500 11v2M6.500 12h3"/>',
  wind: '<path d="M3 9h10.500a3 3 0 1 0-3-3"/><path d="M3 14h14a3 3 0 1 1-3 3"/>',
  leute: '<circle class="f" cx="9" cy="8" r="3"/><circle class="f" cx="17" cy="9" r="2.500"/><path d="M3 20a6 6 0 0 1 12 0"/><path d="M15.500 14.500A5 5 0 0 1 21 20"/>',
  waage: '<rect class="f" x="3.500" y="3.500" width="17" height="17" rx="4"/><path d="M8 9.500a5 5 0 0 1 8 0"/><path d="M12 12l2-2.500"/>',
  stern: '<path class="f" d="M12 3l2.400 5.600L20 11l-5.600 2.400L12 19l-2.400-5.600L4 11l5.600-2.400z"/>',
  haken: '<path d="M5 12.500l4.500 4.500L19 7.500"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  pfeil_hoch: '<path d="M6 15l6-6 6 6"/>',
  pfeil_runter: '<path d="M6 9l6 6 6-6"/>',
  kreuz: '<path d="M6 6l12 12M18 6L6 18"/>',
  links: '<path d="M14.5 6l-6 6 6 6"/>',
  rechts: '<path d="M9.5 6l6 6-6 6"/>',
  schloss: '<rect class="f" x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  schild: '<path class="f" d="M12 3l7 3v5c0 5-3 8.500-7 10-4-1.500-7-5-7-10V6z"/><path d="M9 12l2 2 4-4"/>',
  stift: '<path class="f" d="M4 20l1-4L16.500 4.500a2.100 2.100 0 0 1 3 3L8 19z"/><path d="M14.500 6.500l3 3"/>',
  kochmuetze: '<path class="f" d="M7 15a4 4 0 1 1 1-7.900 4.500 4.500 0 0 1 8 0A4 4 0 1 1 17 15v5H7z"/><path d="M7 17h10"/>',
  korb: '<path class="f" d="M4 9h16l-1.500 10a2 2 0 0 1-2 1.700H7.500a2 2 0 0 1-2-1.700z"/><path d="M8 9l3-5M16 9l-3-5"/>',
  hilfe: '<circle class="f" cx="12" cy="12" r="9"/><path d="M9.500 9.500a2.500 2.500 0 1 1 3.500 2.300c-.7.400-1 1-1 1.700M12 17v.1"/>',
  foto: '<path class="f" d="M4 8h3.5L9 5.5h6L16.5 8H20a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z"/><circle cx="12" cy="13" r="3.5"/>',
  mikrofon: '<rect class="f" x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21M9 21h6"/>',
  lachen: '<circle class="f" cx="12" cy="12" r="9"/><path d="M7.5 13.5a4.5 4.5 0 0 0 9 0zM8.5 9.5v.1M15.500 9.5v.1"/>',
  albern: '<circle class="f" cx="12" cy="12" r="9"/><path d="M8.500 9.500v.1M15.500 9.500v.1M7.500 14h9M11 14v2.5a2 2 0 0 0 4 0V14"/>',
  sprechblase: '<path class="f" d="M4 5.5h16a1 1 0 0 1 1 1V16a1 1 0 0 1-1 1h-9l-5 4v-4H4a1 1 0 0 1-1-1V6.5a1 1 0 0 1 1-1z"/>',
  spur: '<ellipse class="f" cx="8" cy="8" rx="2.8" ry="4"/><path d="M6.5 15h3"/><ellipse class="f" cx="16" cy="13" rx="2.8" ry="4"/><path d="M14.5 20h3"/>',
  stopp: '<rect class="f" x="6" y="6" width="12" height="12" rx="2"/>',
  karten: '<rect x="4" y="6" width="11" height="15" rx="2" transform="rotate(-9 9.5 13.5)"/><rect class="f" x="9.5" y="4" width="11" height="15" rx="2" transform="rotate(8 15 11.5)"/>',
};

/** Liefert ein <svg> als Zeichenkette. Farbe kommt aus currentColor, Stil aus der Elternklasse. */
export function icon(name, { groesse = 24, klasse = '' } = {}) {
  const inhalt = PFADE[name];
  if (!inhalt) throw new RangeError(`Unbekanntes Icon: ${name}`);
  return `<svg class="ic ${klasse}" viewBox="0 0 24 24" width="${groesse}" height="${groesse}" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${inhalt}</svg>`;
}
