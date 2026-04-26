/**
 * Brouwer WPI – Service Worker
 * Cachet app-shell, pagina's en assets voor offline gebruik.
 * Bump CACHE_VERSION bij elke release zodat oude caches opgeruimd worden.
 */
const CACHE_VERSION = 'v114';
const CACHE_NAME = `brouwer-wpi-${CACHE_VERSION}`;

const PRECACHE_URLS = [
  './',
  './brouwer-home.html',
  './werkorder.html',
  './werkorder-overzicht.html',
  './meetbon.html',
  './catalogus.html',
  './bonnetjes.html',
  './bon.html',
  './foto.html',
  './hema.html',
  './agenda.html',
  './klanten.html',
  './document.html',
  './offline.html',
  './firebase-config.js',
  './sync.js',
  './manifest.json',
  './brouwer-logo.png',
  './shortcut-werkorder.png',
  './shortcut-meetbon.png',
  './shortcut-klanten.png',
  'https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;500;600;700&display=swap'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(PRECACHE_URLS).catch(() => {
        return Promise.all(
          PRECACHE_URLS.map((url) =>
            cache.add(url).catch((err) => console.warn('[SW] Skip precache:', url, err))
          )
        );
      }))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;

  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return;
  if (url.hostname === 'localhost') {
    event.respondWith(fetch(req));
    return;
  }

  if (req.mode === 'navigate' || req.destination === 'document') {
    event.respondWith(
      fetch(req)
        .then((response) => {
          const clone = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, clone));
          return response;
        })
        .catch(() =>
          caches.match(req)
            .then((cached) => cached || caches.match('./offline.html'))
        )
    );
    return;
  }

  event.respondWith(
    caches.match(req).then((cached) => {
      if (cached) return cached;

      return fetch(req)
        .then((response) => {
          if (!response || response.status !== 200) return response;

          const shouldCache =
            response.type === 'basic' ||
            response.type === 'cors' ||
            response.type === 'default';

          if (shouldCache) {
            const clone = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(req, clone));
          }
          return response;
        })
        .catch(() => {
          return new Response('', { status: 504, statusText: 'Offline' });
        });
    })
  );
});

self.addEventListener('message', (event) => {
  if (event.data === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const targetUrl = event.notification.data?.url || './brouwer-home.html';
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clients) => {
      const existing = clients.find((client) => client.url.includes(targetUrl));
      if (existing) return existing.focus();
      return self.clients.openWindow(targetUrl);
    })
  );
});
