// Service worker for Kocie dni: caches the app shell so the game works offline.
// Bump VERSION when releasing changes.
const VERSION = 'v24';
const CACHE = `game-of-cat-${VERSION}`;
const ASSETS = [
  './',
  'index.html',
  'styles.css',
  'manifest.webmanifest',
  'js/main.js',
  'js/ui.js',
  'js/minigames.js',
  'js/state.js',
  'js/cats.js',
  'js/art.js',
  'js/data.js',
  'js/util.js',
  'js/lake.js',
  'js/lake-art.js',
  'js/season.js',
  'js/i18n.js',
  'js/lang/grammar.js',
  'js/lang/pl-data.js',
  'js/lang/pl-misc.js',
  'js/lang/pl-main.js',
  'js/lang/pl-lake.js',
  'js/lang/pl-town.js',
  'js/town.js',
  'icons/icon.svg',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/icon-maskable-512.png',
  'icons/apple-touch-icon.png',
  'img/asylum-room.webp',
  'img/intro.webp',
  'img/shop.webp',
  'img/vet-room.webp',
];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('game-of-cat-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

// Stale-while-revalidate: answer from the cache, refresh it in the background.
self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  event.respondWith(
    caches.open(CACHE).then(async (cache) => {
      const cached = await cache.match(req, { ignoreSearch: true });
      const network = fetch(req)
        .then((res) => {
          if (res.ok) cache.put(req, res.clone());
          return res;
        })
        .catch(() => cached);
      return cached || network;
    }),
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(
    self.clients.matchAll({ type: 'window' }).then((list) => {
      if (list.length) return list[0].focus();
      return self.clients.openWindow('./');
    }),
  );
});
