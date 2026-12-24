// Offline-Zwischenspeicher (QS-1). Neue Version = CACHE hochzählen.
const CACHE = 'fulfilled-v152';
const DATEIEN = ["./","index.html","favicon.ico","manifest.webmanifest","css/app.css","content/rezepte-wg.json","data/bls.json","icons/icon.svg","icons/icon-180.png","icons/icon-192.png","icons/icon-512.png","app.js","content/start.json"];
// Die Klänge sind groß und selten gebraucht: erst beim ersten Abspielen laden, über neue Versionen hinweg behalten.
const KLANG = 'fulfilled-klang';
const ENTWICKLUNG = self.location.hostname === 'localhost';

// cache: 'no-cache' fragt den Server, ob die Datei neuer ist: sonst könnte der Browser-Zwischenspeicher
// (GitHub Pages: 10 Minuten) alte Dateien in eine neue Version legen.
self.addEventListener('install', (e) => e.waitUntil(caches.open(CACHE)
  .then((c) => c.addAll(DATEIEN.map((f) => new Request(f, { cache: 'no-cache' }))))
  .then(() => self.skipWaiting())));
// Nur Eigenes aufräumen: Unter derselben Adresse können andere Seiten liegen
self.addEventListener('activate', (e) => e.waitUntil(
  caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('fulfilled-') && k !== CACHE && k !== KLANG).map((k) => caches.delete(k)))).then(() => self.clients.claim())));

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
