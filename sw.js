/* CritiABX service worker — cache critiabx-v90-all-remaining-order.
   A new version installs into its own cache and then waits: it does
   not take over until the reader taps Update now on the big flashing
   New update card over the Disclaimer (SKIP_WAITING message below). Later keeps
   the current version, which is why the app shell is served from this
   version's cache first instead of straight from the network. */
const C = 'critiabx-v90-all-remaining-order';
const A = ['./', 'index.html', 'manifest.json', 'icon-192.png',
  'icon-512.png', 'apple-touch-icon.png'];

self.addEventListener('install', (e) => {
  /* Precache fresh from the network (cache: 'reload'), so the new
     cache can never be filled with the previous version's files from
     the HTTP cache. No skipWaiting here: the new version waits for
     the reader's Update now. */
  e.waitUntil(
    caches.open(C).then((cache) => Promise.all(A.map((url) =>
      fetch(url, { cache: 'reload' }).then((response) => {
        if (!response.ok) throw new Error('precache failed: ' + url);
        return cache.put(url, response);
      })
    )))
  );
});

self.addEventListener('message', (e) => {
  if (!e.data) return;
  if (e.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  } else if (e.data.type === 'GET_VERSION' && e.ports && e.ports[0]) {
    e.ports[0].postMessage({ version: C });
  }
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys.filter((key) => key !== C).map((key) => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  if (url.origin !== self.location.origin) return;
  if (e.request.mode === 'navigate') {
    e.respondWith(
      caches.match('index.html', { ignoreSearch: true })
        .then((cached) => cached || fetch(e.request))
    );
    return;
  }
  e.respondWith(
    caches.match(e.request, { ignoreSearch: true }).then((cached) => {
      if (cached) return cached;
      return fetch(e.request).then((response) => {
        if (response.ok) {
          const copy = response.clone();
          caches.open(C).then((cache) => cache.put(e.request, copy));
        }
        return response;
      });
    })
  );
});
