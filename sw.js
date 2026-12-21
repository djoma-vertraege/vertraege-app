/* Service Worker: speichert nur die App selbst (keine Vertragsdaten) fuer schnellen Start und ohne Netz.
   Die Seite selbst kommt zuerst aus dem Netz (neue Fassung sofort), nur ohne Netz aus dem Speicher.
   Bilder und Einstellungen: erst gespeicherte Fassung, im Hintergrund die neue holen. */
const NAME = 'vertraege-app-', CACHE = NAME + 'v5';
const SHELL = ['./', './index.html', './config.js', './manifest.webmanifest', './icon-192.png', './icon-512.png', './apple-touch-icon.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL.map(u => new Request(u, {cache: 'reload'})))).then(() => self.skipWaiting())); });
/* nur eigene alte Fassungen loeschen: unter derselben Adresse koennen weitere Apps liegen. Offene Fenster einmal neu laden, damit die neue Fassung sofort gilt. */
/* Nur bei einem Update (alte Fassung war da) und nie mitten in der Anmeldung (Code in der Adresse). */
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(k => { const alt = k.filter(x => x.startsWith(NAME) && x !== CACHE);
    return Promise.all(alt.map(x => caches.delete(x))).then(() => self.clients.claim()).then(() => alt.length ? self.clients.matchAll({type: 'window'}) : [])
      .then(cs => Promise.all(cs.filter(c => c.navigate && !/[?#&](code|state|error)=/.test(c.url)).map(c => c.navigate(c.url).catch(() => {})))); })); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;   /* Graph/Login nie aus dem Cache */
  const seite = e.request.mode === 'navigate' || /\/(index\.html)?$/.test(u.pathname);
  if (e.request.mode === 'navigate') u.search = '';   /* Anmeldecode aus der Adresse nie speichern */
  const url = u.origin + u.pathname + u.search;
  const neu = caches.open(CACHE).then(c => fetch(url, {cache: 'no-cache'}).then(r => r.ok ? c.put(url, r.clone()).then(() => r) : r));
  if (seite) {   /* Netz zuerst, nach 5 Sekunden oder ohne Netz die gespeicherte Fassung */
    const alt = () => caches.open(CACHE).then(c => c.match(url)).then(r => r || neu);
    e.respondWith(Promise.race([neu, new Promise((_, nein) => setTimeout(nein, 5000))]).catch(alt));
    return;
  }
  e.waitUntil(neu.catch(() => {}));
  e.respondWith(caches.open(CACHE).then(c => c.match(url)).then(r => r || neu));
});
