// Datumsfunktionen auf Basis lokaler Kalendertage (Format JJJJ-MM-TT).

export const iso = (d) => {
  const z = d.getTimezoneOffset() * 60000;
  return new Date(d - z).toISOString().slice(0, 10);
};

export const heute = () => iso(new Date());

/** Weihnachtsfassung: 24. bis 26. Dezember, jedes Jahr. */
export const istWeihnachten = (tag = heute()) => /^\d{4}-12-2[456]$/.test(tag);

/** Weihnachtsfassung aktiv: an den drei Tagen oder durch den Testschalter in „Ich“ (bis zum Neuladen). */
export const weihnachtsfassung = (ui = {}) => istWeihnachten() || !!ui.weihnachtTest;
export const parse = (s) => new Date(s + 'T12:00:00');

export function addTage(s, n) {
  const d = parse(s);
  d.setDate(d.getDate() + n);
  return iso(d);
}

export const diffTage = (a, b) => Math.round((parse(b) - parse(a)) / 864e5);

export const langesDatum = (s) =>
  parse(s).toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long' });

export const kurzesDatum = (s) =>
  parse(s).toLocaleDateString('de-DE', { day: 'numeric', month: 'short' });
