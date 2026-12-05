// Offline shell. Network-first: you always get the newest files when online (so edits to
// config.js show up immediately); the cache is only the fallback when offline.
const CACHE = 'logapp-v38';
const SHELL = ['./', 'index.html', 'config.js', 'css/style.css', 'js/app.js', 'js/api.js', 'js/sheet.js', 'js/records.js', 'js/loading.js', 'js/coach.js', 'js/timer.js', 'js/timerui.js', 'js/insights.js', 'js/polar.js', 'js/sets.js', 'manifest.webmanifest', 'icon.svg'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(
    fetch(e.request, { cache: 'no-cache' })
      .then((r) => { if (r.ok) { const copy = r.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); } return r; })
      .catch(() => caches.match(e.request))
  );
});
