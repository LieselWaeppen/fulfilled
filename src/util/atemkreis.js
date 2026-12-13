// Atemkreis „am Rand auflösen“: 4 Sekunden wachsen, der Rand wird dabei weich, 6 Sekunden zurück.

const EIN = 4, AUS = 6, GRUEN = '52,199,89';
const weich = (x) => x * x * (3 - 2 * x);
/** 0 = ausgeatmet, 1 = eingeatmet */
export const fuelle = (sekunden) => {
  const p = sekunden % (EIN + AUS);
  return p < EIN ? weich(p / EIN) : 1 - weich((p - EIN) / AUS);
};
let bild = null;

export function atemEnde() {
  if (bild !== null) globalThis.cancelAnimationFrame?.(bild);
  bild = null;
}

/** Zeichnet in die Leinwand, bis atemEnde(). `seit` = Sekunden seit Beginn, damit es nach einem Neuzeichnen weiterläuft. */
export function atemStart(leinwand, seit) {
  atemEnde();
  const g = leinwand?.getContext?.('2d');
  if (!g) return;
  const M = leinwand.width / 2, R = M / 1.45, beginn = Date.now() - seit * 1000;
  const ruhig = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const male = () => {
    const f = ruhig ? 0.6 : fuelle((Date.now() - beginn) / 1000);
    const r = R * (0.55 + 0.45 * f), aus = 0.04 + f * 0.6, aussen = r * (1 + aus * 0.45);
    const v = g.createRadialGradient(M, M, r * (1 - aus), M, M, aussen);
    v.addColorStop(0, `rgba(${GRUEN},.38)`);
    v.addColorStop(1, `rgba(${GRUEN},0)`);
    g.clearRect(0, 0, leinwand.width, leinwand.height);
    g.fillStyle = v;
    g.beginPath();
    g.arc(M, M, aussen, 0, 2 * Math.PI);
    g.fill();
    if (!ruhig) bild = globalThis.requestAnimationFrame?.(male) ?? null;
  };
  male();
}
