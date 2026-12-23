// Bump when ASSETS changes. Content updates need no bump: the app's files are fetched network-first.
const CACHE = 'chord-practice-v6';
const ASSETS = [
  './',
  './index.html',
  './engine.js',
  './manifest.json',
  './icon.svg',
];

self.addEventListener('install', e => {
  e.waitUntil(
    // 'reload' skips the browser's HTTP cache, so the offline copy is never an older file.
    caches.open(CACHE).then(cache => cache.addAll(ASSETS.map(url => new Request(url, { cache: 'reload' }))))
  );
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))
    )
  );
  self.clients.claim();
});

// The app's own files: network first, so an online open always runs the latest version, and each
// fresh copy refreshes the offline cache. Offline, the cached copy is used. Cross-origin requests
// (smplr CDN, samples, fonts) are left to the browser.
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  e.respondWith(
    fetch(req, { cache: 'no-cache' })
      .then(res => {
        if (res.ok) {
          const copy = res.clone();
          e.waitUntil(caches.open(CACHE).then(cache => cache.put(req, copy)));
        }
        return res;
      })
      .catch(() => caches.match(req).then(cached => cached || Response.error()))
  );
});
