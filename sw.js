/* Hydraulics Tools: offline support for the whole app.
   Network first, so a deploy shows up on the next load; every page and
   file you open is saved, and the saved copy is used when you are offline.
   Tools with their own worker (culvert/, swp3-builder/) keep theirs. */
var CACHE = 'ht-app-v1';
var CORE = [
  './',
  './index.html',
  './home.css',
  './manifest.webmanifest',
  './icon-192.png',
  './ui/tokens.css',
  './ui/tool.css',
  './ui/shell.js',
  './ui/sense.js',
  './ui/chalk.css',
  './ui/chalk.js',
  './ui/fonts/barlow-latin-400-normal.woff2',
  './ui/fonts/barlow-latin-500-normal.woff2',
  './ui/fonts/barlow-latin-600-normal.woff2',
  './ui/fonts/barlow-latin-700-normal.woff2',
  './ui/fonts/barlow-semi-condensed-latin-600-normal.woff2',
  './ui/fonts/barlow-semi-condensed-latin-700-normal.woff2'
];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(CORE); }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k.indexOf('ht-app-') === 0 && k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  e.respondWith(fetch(req).then(function (res) {
    if (res && res.ok && res.type === 'basic') {
      var copy = res.clone();
      caches.open(CACHE).then(function (c) { c.put(req, copy); });
    }
    return res;
  }).catch(function () {
    return caches.match(req, { ignoreSearch: true }).then(function (hit) {
      if (hit) return hit;
      if (req.mode === 'navigate') return caches.match('./index.html');
      return Response.error();
    });
  }));
});
