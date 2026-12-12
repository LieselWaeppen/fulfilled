// Textvergleich für die Suche.

// Suche ohne Groß-/Kleinschreibung und ohne Umlaute: "kase" findet "Käse"
export const normal = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ß/g, 'ss');
