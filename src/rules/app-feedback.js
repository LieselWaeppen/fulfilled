// Export „App-Feedback“: je Tag, was genutzt wurde (Anzahlen, Aufgaben-Nummern), dazu die Klickwege.
// Nie enthalten: Lebensmittel, Gewicht, eigene Texte und Antworten.

export function appFeedback(state, jetzt = new Date(), protokoll = []) {
  const tage = {};
  const tag = (d) => (tage[d] ??= { essen: 0, aufgaben: {}, buehne: 0, rueckblicke: 0, saetze: 0, funde: 0, fundeBewegt: 0, begleitung: 0, lektionen: 0, challengeSchritte: 0, serien: {} });
  const zaehle = (liste, feld) => { for (const x of liste || []) if (x?.datum) tag(x.datum)[feld]++; };

  for (const [d, liste] of Object.entries(state.eintraege || {})) if (liste.length) tag(d).essen = liste.length;
  const stufen = {
    vorgenommen: state.aufgabenSpur?.vorgenommen,
    getan: state.fortschritt?.programm?.erledigt,
    bewegt: state.aufgabenSpur?.bewegt,
  };
  for (const [stufe, spur] of Object.entries(stufen)) {
    for (const [id, d] of Object.entries(spur || {})) (tag(d).aufgaben[id] ??= []).push(stufe);
  }
  zaehle(state.lernpfad?.buehne, 'buehne');
  zaehle(state.lernpfad?.rueckblicke, 'rueckblicke');
  zaehle(state.lernpfad?.saetze, 'saetze');
  zaehle(state.stattfinden?.funde, 'funde');
  zaehle((state.stattfinden?.funde || []).filter((f) => f.bewegt), 'fundeBewegt');
  for (const d of Object.values(state.fortschritt?.lektionen || {})) tag(d).lektionen++;
  const aktiv = state.fortschritt?.challenges?.aktiv;
  const serien = state.aufgabenSpur?.serien || [];
  for (const d of [...serien.flatMap((x) => x.schritte || []), ...Object.values(aktiv?.done || {})]) tag(d).challengeSchritte++;
  // Die zuletzt geschaffte Serie liegt noch unter „aktiv“, bis die nächste gezogen wird
  const offen = aktiv?.fertigAm ? [{ id: aktiv.id, datum: aktiv.fertigAm, bewegt: !!aktiv.bewegt }] : [];
  for (const x of [...serien, ...offen]) tag(x.datum).serien[x.id] = x.bewegt ? ['fertig', 'bewegt'] : ['fertig'];
  zaehle(state.begleitung, 'begleitung');

  const klickwege = {};
  for (const [d, zeit, was] of protokoll) (klickwege[d] ??= []).push(`${zeit} ${was}`);

  return {
    app: 'fulfilled',
    art: 'app-feedback',
    exportiertAm: jetzt.toISOString(),
    tage: Object.fromEntries(Object.entries(tage).sort(([a], [b]) => a.localeCompare(b))),
    klickwege,
  };
}
