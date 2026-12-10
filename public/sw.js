// Appka aj banka otázok fungujú bez internetu. Zoznam súborov a číslo zostavenia dopĺňa vite.config.ts.
const BUILD = 'dev';
const FILES = [];
const CACHE = 'pm-' + BUILD;

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE)
      .then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' }))))
      .then(() => self.skipWaiting())
  );
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

// ignoreVary: skripty a štýly sa žiadajú s hlavičkou Origin, ktorú pri ukladaní nemali
const stored = (r) => caches.match(r, { ignoreSearch: true, ignoreVary: true }).then((m) => m || (r.mode === 'navigate' ? caches.match('./index.html', { ignoreVary: true }) : undefined));

self.addEventListener('fetch', (e) => {
  const r = e.request;
  const url = new URL(r.url);
  if (r.method !== 'GET' || url.origin !== self.location.origin || url.pathname.endsWith('/version.json')) return;
  // súbory s odtlačkom v názve sa nemenia – berieme ich rovno z úložiska
  if (url.pathname.includes('/assets/')) {
    e.respondWith(caches.match(r, { ignoreVary: true }).then((m) => m || fetch(r)));
    return;
  }
  const net = fetch(r).then((res) => {
    if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(r, copy)); }
    return res;
  });
  // pri slabom signáli nečakáme: po 4 s použijeme uloženú kópiu
  const slow = new Promise((ok) => setTimeout(() => stored(r).then((m) => m && ok(m)), 4000));
  e.respondWith(Promise.race([net, slow]).catch(() => stored(r).then((m) => m || Response.error())));
});
