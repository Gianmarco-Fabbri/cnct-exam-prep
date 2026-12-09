/* Service worker: the site keeps working offline and can be installed as an app.
 * Network first: online, every file comes from the server and its copy in the cache is refreshed; when the network
 * fails, the copy answers. Each file is revalidated with the server (cache: 'no-cache'), never taken from the
 * browser's HTTP cache unchecked: a new version shows at once and the files of two versions never mix.
 * FILES is stored at installation: the local site tests check that it lists exactly the files the site loads. */
const CACHE = 'cnct-exam-prep';
// Caches of this site under earlier names. Only these are deleted: the other sites of the same GitHub account share
// the domain, and so the cache storage.
const OLD_CACHES = ['cnct-quiz'];
const FILES = [
  './', 'index.html', 'manifest.webmanifest', 'css/style.css', 'data/questions.json',
  'fonts/ibm-plex-mono-500.woff2', 'fonts/ibm-plex-sans-400.woff2', 'fonts/ibm-plex-sans-500.woff2', 'fonts/ibm-plex-sans-600.woff2',
  'icons/apple-touch-icon.png', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png', 'icons/icon.svg',
  'js/actions.js', 'js/app.js', 'js/data.js', 'js/dom.js', 'js/icons.js', 'js/keyboard.js', 'js/progress.js', 'js/router.js',
  'js/store.js', 'js/ui.js',
  'js/core/exam.js', 'js/core/html.js', 'js/core/practice.js', 'js/core/rules.js', 'js/core/state.js', 'js/core/util.js',
  'js/views/exam.js', 'js/views/home.js', 'js/views/practice.js', 'js/views/settings.js',
];

// cache: 'reload' skips the browser's HTTP cache, so that the stored copies are the current ones.
self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE)
    .then((cache) => cache.addAll(FILES.map((f) => new Request(f, { cache: 'reload' }))))
    .then(() => self.skipWaiting()));
});

// The caches of earlier names go; the new worker takes over the open pages at once.
self.addEventListener('activate', (event) => {
  event.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => OLD_CACHES.includes(k)).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;
  const network = request.mode === 'navigate' ? request : new Request(request, { cache: 'no-cache' });
  event.respondWith(fetch(network)
    .then((response) => {
      if (response.status === 200) {
        const copy = response.clone();
        event.waitUntil(caches.open(CACHE).then((cache) => cache.put(request, copy)));
      }
      return response;
    })
    .catch(() => caches.match(request, { ignoreSearch: true })
      .then((hit) => hit || (request.mode === 'navigate' ? caches.match('./') : undefined))
      .then((hit) => hit || Response.error())));
});
