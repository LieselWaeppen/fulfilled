// Nähvorschläge (Issue #39, D-253): jedes Stück wird aus den Antworten zusammengesetzt.
// Passform: liegt der Gewichtsindex über 40 oder fehlt ein Wert, gibt es überall Gummibund, weil er in der Bewegung mitgeht.
// Der Index wird nie angezeigt und nicht beim Namen genannt (Sperrliste).

import { gewichtsindex, neuestesGewicht } from './gewichtsindex.js';

export const GUMMI_AB = 40;
export function immerGummibund(state) {
  const i = gewichtsindex(neuestesGewicht(state.gewichte), state.settings.koerpergroesse);
  return i === null || i > GUMMI_AB;
}

// Für selbst eingetragene Stücke
const ALLGEMEIN = {
  fein: ['schlichte, klare Form', 'glatter, fließender Stoff'], fest: ['eine Form, die Raum nimmt', 'Stoff mit Glanz oder Fall'],
  robust: ['weit, an den Belastungsstellen doppelt', 'kräftiger Baumwollstoff'], aktiv: ['dehnbar, mit Bewegungsfalten', 'Funktions- oder Stretchstoff'],
  weich: ['locker, ohne Verschluss', 'weicher Jersey'], bad: ['anliegend mit breiten Abschlüssen', 'Badelycra'],
};
const WETTER_UNTEN = ['hose', 'rock', 'shorts', 'jumpsuit'];
const STUFE = { leicht: 0, mittel: 1, anspruchsvoll: 2 };

function zeilen(stueck, naehen, gummi) {
  const hat = (k, x) => naehen[k].includes(x), z = [];
  const eigen = stueck.eigen;
  if (stueck.bund || eigen) {
    const wo = eigen ? 'Wo ein Bund ist: ' : '';
    if (gummi) z.push({ text: wo + 'Gummibund, in jeder Situation', weil: 'er in der Bewegung mitgeht' });
    else z.push({ text: wo + 'Formbund, hinten mit Gummizug', weil: 'er die Form hält und nachgibt' });
  }
  if (hat('wetter', 'regen') && WETTER_UNTEN.includes(stueck.id)) z.push({ text: 'Stoff, der schnell trocknet', weil: 'du oft im Regen bist' });
  if (hat('wetter', 'kalt') && !['bade', 'unter', 'tasche'].includes(stueck.id)) z.push({ text: 'Dickere Stoffvariante oder Futter', weil: 'dir schnell kalt ist' });
  if (hat('wetter', 'schwitzt') && !['bade', 'tasche', 'regen'].includes(stueck.id)) z.push({ text: 'Luftiger Stoff, der Feuchtigkeit weitergibt', weil: 'du schnell schwitzt' });
  return z;
}

/**
 * @returns {object[]} Stücke, die zu den gewählten Situationen passen: { id, name, aufwand, eigen, comfort, confidence, creativity,
 *   neugier, zeilen:[{text, weil}], gruppen:[{schnitt, material, situationen:[{name, farbe}]}] }
 */
export function naehVorschlaege(N, state) {
  const n = state.naehen, gewaehlt = N.situationen.filter((s) => n.situationen.includes(s.id));
  if (!gewaehlt.length) return [];
  const gummi = immerGummibund(state), anfang = n.koennen[0] === 'anfang';
  const eigene = n.eigeneStuecke.map((e) => ({ ...e, eigen: true, comfort: 'Weite dort, wo du dich bewegst', confidence: 'eine klare Linie oder Kante', creativity: 'ein Detail in Kontrast', neugier: 'eine Form, die du noch nie getragen hast' }));
  return [...N.stuecke, ...eigene]
    .filter((s) => !n.weg.includes(s.id) && (!s.nur || s.nur.some((w) => n.wetter.includes(w))))
    .map((s) => {
      const gruppen = new Map();
      for (const sit of gewaehlt) {
        if (!s.eigen && !s.situationen.includes(sit.id)) continue;
        // Passt das Profil der Situation nicht, gilt die erste Variante des Stücks
        const p = s.eigen ? { schnitt: ALLGEMEIN[sit.profil][0], material: ALLGEMEIN[sit.profil][1] } : s.profile[sit.profil] || Object.values(s.profile)[0];
        const k = p.schnitt + '|' + p.material;
        if (!gruppen.has(k)) gruppen.set(k, { ...p, situationen: [] });
        gruppen.get(k).situationen.push({ name: sit.name, farbe: sit.farbe });
      }
      return { ...s, zeilen: zeilen(s, n, gummi), gruppen: [...gruppen.values()] };
    })
    .filter((s) => s.gruppen.length)
    .sort((a, b) => (anfang ? (STUFE[a.aufwand] ?? 1) - (STUFE[b.aufwand] ?? 1) : 0));
}
