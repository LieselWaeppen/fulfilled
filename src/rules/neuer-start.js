// Einführung und Quiz (Mein Weg): womit ein Durchlauf beginnt.

/** Angefangenes fortsetzen, sonst neuer Ablauf; ohne Einführung, wenn schon einmal ausgefüllt wurde. */
export function neuerStart(state) {
  if (state.lernpfad.entwurf) return structuredClone(state.lernpfad.entwurf);
  const letztes = state.lernpfad.quiz.at(-1);
  return { teil: letztes ? 'quiz' : 'intro', i: 0, stufen: { ...(letztes?.stufen || {}) }, fokus: [...(letztes?.fokus || [])] };
}
