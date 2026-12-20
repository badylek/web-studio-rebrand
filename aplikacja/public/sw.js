// Service worker: szybkie otwieranie panelu, API zawsze z sieci
const WERSJA = 'social-v2';
const POWLOKA = ['/', '/style.css', '/app.js', '/szablony.js', '/fonts/plus-jakarta-sans-latin.woff2', '/fonts/plus-jakarta-sans-latin-ext.woff2'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(WERSJA).then((c) => c.addAll(POWLOKA)));
  self.skipWaiting();
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x !== WERSJA).map((x) => caches.delete(x)))));
  self.clients.claim();
});
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin || url.pathname.startsWith('/api/')) return;
  // najpierw sieć (świeża wersja), przy braku zasięgu kopia
  e.respondWith(
    fetch(e.request)
      .then((odp) => {
        const kopia = odp.clone();
        caches.open(WERSJA).then((c) => c.put(e.request, kopia));
        return odp;
      })
      .catch(() => caches.match(e.request).then((r) => r || caches.match('/')))
  );
});
