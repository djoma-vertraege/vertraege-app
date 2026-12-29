/* Service Worker: speichert nur die App selbst (keine Vertragsdaten) fuer sofortigen Start und ohne Netz.
   Alles kommt zuerst aus dem Speicher auf dem Geraet (Start in Millisekunden), im Hintergrund wird die neue Fassung geholt.
   Ist die Seite neu, bekommt die App eine Nachricht und laedt sie beim naechsten Wechsel in den Hintergrund (Wunsch 22.12.2026). */
const NAME = 'vertraege-app-', CACHE = NAME + 'v7';
const SHELL = ['./', './index.html', './config.js', './manifest.webmanifest', './icon-192.png', './icon-512.png', './apple-touch-icon.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL.map(u => new Request(u, {cache: 'reload'})))).then(() => self.skipWaiting())); });
/* nur eigene alte Fassungen loeschen: unter derselben Adresse koennen weitere Apps liegen. Kein Neuladen offener Fenster mehr. */
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith(NAME) && x !== CACHE).map(x => caches.delete(x)))).then(() => self.clients.claim())); });
const melden = () => self.clients.matchAll({type: 'window'}).then(cs => cs.forEach(c => c.postMessage({typ: 'neueFassung'})));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;   /* Graph/Login nie aus dem Cache */
  const seite = e.request.mode === 'navigate' || /\/(index\.html)?$/.test(u.pathname);
  if (seite) u.search = '';   /* Anmeldecode aus der Adresse nie speichern */
  const url = u.origin + u.pathname + u.search;
  const neu = caches.open(CACHE).then(c => c.match(url).then(alt => fetch(url, {cache: 'no-cache'}).then(async r => {
    if (!r.ok) return r;
    if (seite && alt) {   /* nur melden, wenn sich die Seite wirklich geaendert hat */
      const [a, b] = await Promise.all([alt.clone().text(), r.clone().text()]);
      if (a !== b) { await c.put(url, r.clone()); melden(); }
      return r;
    }
    await c.put(url, r.clone()); return r;
  })));
  e.waitUntil(neu.catch(() => {}));
  e.respondWith(caches.open(CACHE).then(c => c.match(url)).then(r => r || neu));
});
/* Mitteilungen (29.12.2026): der PC schickt nur eine Anzahl. Rote Zahl = Neues seit dem letzten Oeffnen; die App setzt sie beim Oeffnen zurueck.
   iOS verlangt zu jedem Push eine sichtbare Mitteilung, sonst entzieht es die Erlaubnis. */
self.addEventListener('push', e => e.waitUntil((async () => {
  let n = 1; try { n = Math.min(99, Math.max(1, Math.floor(e.data.json().n) || 1)); } catch (x) {}
  try {
    const c = await caches.open('vapp-push'), alt = await c.match('./zahl'); n += alt ? Number(await alt.text()) || 0 : 0;
    await c.put('./zahl', new Response(String(n)));
    if (self.navigator.setAppBadge) await self.navigator.setAppBadge(n);
  } catch (x) {}
  await self.registration.showNotification('Neues in der Verträge-App', {body: n === 1 ? '1 neuer Eintrag' : n + ' neue Einträge', tag: 'neues', renotify: true, icon: './icon-192.png'});
  (await self.clients.matchAll({type: 'window'})).forEach(c => c.postMessage({typ: 'neues'}));
})()));
self.addEventListener('notificationclick', e => { e.notification.close(); e.waitUntil(self.clients.matchAll({type: 'window'}).then(l => l.length ? l[0].focus() : self.clients.openWindow('./'))); });
