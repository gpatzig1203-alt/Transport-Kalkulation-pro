/* Transport Kalkulator PRO. Stable scope; network-first app shell.
   Existing customer storage, licence, other app caches and admin pages are never touched. */
const CACHE = 'transport-kalkulator-pro-shell-v1';
const OLD_CACHE = 'transport-kalkulator-pro-v32-clean';
const ROOT = new URL('./', self.location.href);
const INDEX = new URL('index.html', ROOT).href;
function validShell(response) {
  return response && response.ok && (response.headers.get('content-type')||'').includes('text/html');
}
self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const response = await fetch(INDEX, {cache:'no-store'});
    if (!validShell(response)) throw new Error('App shell unavailable');
    const cache = await caches.open(CACHE);
    await cache.put(INDEX, response);
    // Existing open pages stay open; no forced page reload.
    await self.skipWaiting();
  })());
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    // Remove only the cache from this app's previous worker, not other origin caches.
    await caches.delete(OLD_CACHE);
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || request.mode !== 'navigate') return;
  const url = new URL(request.url);
  if (url.origin !== ROOT.origin ||
      (url.pathname !== ROOT.pathname && url.pathname !== new URL(INDEX).pathname)) return;
  if (url.searchParams.has('tkp-update-check')) return;
  event.respondWith((async () => {
    try {
      const response = await fetch(request, {cache:'no-store'});
      if (validShell(response)) {
        try {
          const cache = await caches.open(CACHE);
          await cache.put(INDEX, response.clone());
        } catch (error) { /* A successful online request must not fail due to caching. */ }
      }
      return response;
    } catch (error) {
      const cached = await (await caches.open(CACHE)).match(INDEX);
      if (cached) return cached;
      return new Response('Keine Internetverbindung. Bitte erneut versuchen.', {
        status:503,headers:{'Content-Type':'text/plain; charset=utf-8'}
      });
    }
  })());
});
