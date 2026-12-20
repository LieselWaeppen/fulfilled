// Offline-Zwischenspeicher (QS-1). Neue Version = CACHE hochzählen.
const CACHE = 'fulfilled-v144';
const DATEIEN = [
  './', 'index.html', 'favicon.ico', 'manifest.webmanifest', 'css/app.css',
  'src/main.js', 'src/config.js', 'src/content.js',
  'src/i18n/de.js', 'src/util/date.js', 'src/util/frage.js', 'src/util/installieren.js', 'src/util/scanner.js', 'src/util/html.js', 'src/util/ui.js', 'src/util/protokoll.js', 'src/util/icons.js', 'src/util/logo.js', 'src/util/schnee.js', 'src/teile/weihnachten.js',
  'src/rules/ampel.js', 'src/rules/bls.js', 'src/rules/budget.js', 'src/rules/hinweise.js', 'src/rules/programm.js', 'src/rules/app-feedback.js',
  'src/rules/zufall.js', 'src/rules/eintrag.js', 'src/rules/gewichtsindex.js', 'src/rules/naehrstoffe.js', 'src/rules/hunger.js', 'src/rules/planer.js', 'src/rules/einkauf.js', 'src/rules/einkauf-rezepte.js', 'src/rules/saison.js', 'src/rules/rezepte.js', 'src/rules/offsuche.js', 'src/rules/lektion.js', 'src/rules/lernpfad.js', 'src/rules/kochen.js', 'src/rules/wg.js', 'src/rules/haeufig.js', 'src/rules/darm.js', 'src/rules/wochenblick.js', 'src/rules/naehrbeet.js', 'src/rules/schaetzung.js', 'src/rules/stattfinden.js', 'src/util/medien.js', 'src/views/stattfinden.js',
  'src/store/store.js', 'src/store/medien-sicherung.js', 'src/teile/sicherung.js', 'src/util/text.js', 'src/rules/neuer-start.js', 'src/rules/planer-masse.js', 'src/rules/planer-packungen.js', 'src/store/schema.js', 'src/teile/beet.js', 'src/teile/einladung.js', 'src/teile/einschub.js', 'src/teile/entdecken-karte.js', 'src/teile/essen-aendern.js', 'src/teile/essen-eintragen.js', 'src/teile/essen-suche.js', 'src/teile/kochwahl.js', 'src/teile/ritual.js', 'src/teile/tagesaufgabe.js', 'src/teile/tag.js', 'src/teile/verlauf.js', 'src/teile/verantwortung.js', 'src/teile/meditation.js', 'src/util/klang.js', 'src/util/atemkreis.js', 'src/rules/verlauf.js', 'src/teile/nachtragen.js', 'src/util/tageswechsel.js',
  'src/views/home.js', 'src/views/diary.js', 'src/views/now.js', 'src/views/learn.js', 'src/views/me.js', 'src/views/plan.js', 'src/views/naehen.js', 'src/rules/naehen.js', 'src/views/kochen.js', 'src/views/start.js', 'src/views/weg.js', 'src/views/rituale.js', 'src/views/entdecken.js', 'src/views/sperre.js',
  'content/lessons.json', 'content/weihnachten.json', 'content/situations.json', 'content/strategies-start.json', 'content/einstieg.json', 'content/buehne.json', 'content/rueckblick.json', 'content/lernpfad.json', 'content/bausteine.json', 'content/gerichte.json', 'content/wg.json', 'content/rezepte.json', 'content/naehen.json', 'content/rezepte-wg.json', 'content/einschuebe.json', 'content/stattfinden.json', 'content/stattfinden-offen.json', 'content/einladung.json', 'content/verantwortung.json', 'content/tasks/phase-1.json',
  'data/foods.json', 'data/bls.json', 'icons/icon.svg', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png',
];
// Die Klänge sind groß und selten gebraucht: erst beim ersten Abspielen laden, über neue Versionen hinweg behalten.
const KLANG = 'fulfilled-klang';
const ENTWICKLUNG = self.location.hostname === 'localhost';

// cache: 'no-cache' fragt den Server, ob die Datei neuer ist: sonst könnte der Browser-Zwischenspeicher
// (GitHub Pages: 10 Minuten) alte Dateien in eine neue Version legen.
self.addEventListener('install', (e) => e.waitUntil(caches.open(CACHE)
  .then((c) => c.addAll(DATEIEN.map((f) => new Request(f, { cache: 'no-cache' }))))
  .then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(
  caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE && k !== KLANG).map((k) => caches.delete(k)))).then(() => self.clients.claim())));

const holeUndMerke = (anfrage, lager) => fetch(anfrage, { cache: 'no-cache' }).then((r) => {
  if (r.status === 200) {
    const kopie = r.clone();
    caches.open(lager).then((c) => c.put(anfrage, kopie));
  }
  return r;
});

// Erst Zwischenspeicher, sonst Netz: der Start wartet auf keine Verbindung (Issue #30). Neues kommt über eine
// neue Version (CACHE), die im Hintergrund lädt. Auf localhost erst Netz, damit Änderungen sofort sichtbar sind.
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== self.location.origin) return; // fremde Adressen (Open Food Facts) nie zwischenspeichern
  const lager = new URL(e.request.url).pathname.includes('/audio/') ? KLANG : CACHE;
  const gemerkt = () => caches.open(lager).then((c) => c.match(e.request, { ignoreSearch: true }));
  e.respondWith(ENTWICKLUNG
    ? holeUndMerke(e.request, lager).catch(gemerkt)
    : gemerkt().then((r) => r || holeUndMerke(e.request, lager)));
});
