// Sicherung unter „Ich → Daten“: Export und Import samt Fotos und Aufnahmen.

import { t } from '../i18n/de.js';
import { heute } from '../util/date.js';
import { frage } from '../util/frage.js';
import { herunterladen } from '../util/ui.js';
import { ladeMedium, speichereMedium, raeumeMedien } from '../util/medien.js';
import { exportiere, importiere, ImportFehler, mitStartwerten } from '../store/store.js';
import { appFeedback } from '../rules/app-feedback.js';
import { liesProtokoll } from '../util/protokoll.js';
import { packe, entpacke } from '../store/medien-sicherung.js';
import { verwaist } from '../rules/stattfinden.js';

export const sicherungsAktionen = {
  // Vor jedem Export warnen: die Datei ist unverschlüsselt. Gibt es Fotos oder Aufnahmen, lassen sie sich weglassen.
  export: async ({ state, toast }) => {
    const hatMedien = state.stattfinden.funde.some((f) => f.medium);
    const wahl = await frage(t(hatMedien ? 'me.export_warnung_medien' : 'me.export_warnung'), hatMedien
      ? { ja: t('me.export_mit'), dritte: t('me.export_ohne') }
      : { ja: t('me.export') });
    if (!wahl) return;
    const ohne = wahl === 'dritte';
    const { medien, fehlt } = ohne ? { medien: {}, fehlt: 0 } : await packe(state, ladeMedium);
    const n = Object.keys(medien).length;
    herunterladen(exportiere(state, new Date(), medien), `fulfilled-${heute()}.json`);
    toast(ohne ? t('me.exportiert_ohne') : fehlt ? t('me.exportiert_luecke', { n: fehlt }) : n ? t('me.exportiert_medien', { n }) : t('me.exportiert'));
  },
  // Ohne Inhalte, deshalb ohne Warnung
  appFeedback: async ({ state, toast }) => {
    // Nur die Größe: was App, Daten, Fotos und Aufnahmen zusammen belegen (Issue #30); null, wenn das Gerät es nicht sagt
    const belegt = await navigator.storage?.estimate?.().then((e) => e.usage).catch(() => null);
    const daten = { ...appFeedback(state, new Date(), liesProtokoll()), speicherMB: belegt == null ? null : Math.round(belegt / 1e5) / 10 };
    herunterladen(JSON.stringify(daten, null, 2), `fulfilled-app-feedback-${heute()}.json`);
    toast(t('me.feedback_exportiert'));
  },
};

export const sicherungsEingaben = {
  import: async ({ store, toast }, el) => {
    const datei = el.files?.[0];
    if (!datei) return;
    el.value = ''; // sonst meldet der Browser dieselbe Datei nach einem Abbruch kein zweites Mal
    try {
      const text = await datei.text();
      const neu = importiere(text);
      const { liste, fehlt } = entpacke(text, neu);
      const vorher = store.get().stattfinden.funde, weg = verwaist(vorher, neu.stattfinden.funde).length;
      const zusatz = weg ? ' ' + t(weg === 1 ? 'me.import_medium_weg' : 'me.import_medien_weg', { n: weg }) : '';
      if (!(await frage(t('me.import_frage') + zusatz, { ja: t('frage.ersetzen') }))) return;
      // Erst die Medien, dann der Stand: so sind sie da, wenn die Seite neu gezeichnet wird
      let ohne = fehlt;
      for (const [id, blob] of liste) await speichereMedium(id, blob).catch(() => { ohne++; });
      store.ersetze(mitStartwerten(neu, heute()));
      await raeumeMedien(store, vorher);
      toast(ohne ? t('me.importiert_luecke', { n: ohne }) : t('me.importiert'));
    } catch (e) {
      toast(e instanceof ImportFehler ? t('import.fehler.' + e.code) : t('import.fehler.unbekannt'));
    }
  },
};
