/* Service Worker：离线缓存（PWA）。版本变动时改 CACHE 名即可刷新缓存 */
const CACHE = 'jingchao-v9';
const ASSETS = [
  './', './index.html', './manifest.webmanifest', './css/style.css',
  './data/config.js', './data/difficulties.js', './data/modules.js', './data/cards.js', './data/companions.js', './data/islands.js', './data/events.js', './data/originStory.js', './data/endings.js', './data/fates.js', './data/islandLife.js', './data/portraits.js', './data/islandPlaces.js', './data/islandArt.js',
  './js/engine.js', './js/battle.js', './js/ui.js',
  './assets/bg_title.png', './assets/bg_map.png', './assets/bg_rain.png',
  './assets/fonts/puhuiti-55.woff2', './assets/fonts/puhuiti-85.woff2',
  './assets/icon-180.png', './assets/icon-192.png', './assets/icon-512.png', './assets/icon-mask-512.png'
];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(ASSETS); }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener('fetch', function (e) {
  if (e.request.method !== 'GET') return;
  var url = new URL(e.request.url);
  if (url.origin !== self.location.origin) return;
  e.respondWith(
    caches.match(e.request, { ignoreSearch: true }).then(function (cached) {
      if (cached) return cached;
      return fetch(e.request).then(function (resp) {
        if (resp && resp.ok) { var copy = resp.clone(); caches.open(CACHE).then(function (c) { c.put(e.request, copy); }); }
        return resp;
      }).catch(function () {
        if (e.request.mode === 'navigate') return caches.match('./index.html');
      });
    })
  );
});
