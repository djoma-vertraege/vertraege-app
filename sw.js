/* Service Worker: speichert nur die App selbst (keine Vertragsdaten) für schnellen Start.
   Erst die gespeicherte Fassung zeigen, im Hintergrund die neue holen; sie gilt ab dem nächsten Öffnen. */
const NAME = 'vertraege-app-', CACHE = NAME + 'v4';
const SHELL = ['./', './index.html', './config.js', './manifest.webmanifest', './icon-192.png', './icon-512.png', './apple-touch-icon.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL.map(u => new Request(u, {cache: 'reload'})))).then(() => self.skipWaiting())); });
/* nur eigene alte Fassungen löschen: unter derselben Adresse können weitere Apps liegen */
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith(NAME) && x !== CACHE).map(x => caches.delete(x)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;   /* Graph/Login nie aus dem Cache */
  if (e.request.mode === 'navigate') u.search = '';   /* Anmeldecode aus der Adresse nie speichern */
  const url = u.origin + u.pathname + u.search;
  const neu = caches.open(CACHE).then(c => fetch(url, {cache: 'no-cache'}).then(r => r.ok ? c.put(url, r.clone()).then(() => r) : r));
  e.waitUntil(neu.catch(() => {}));
  e.respondWith(caches.open(CACHE).then(c => c.match(url)).then(r => r || neu));
});
