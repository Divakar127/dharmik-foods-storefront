/* Dharmik Foods service worker.
 * Keeps the app installable and gives a friendly page when there is no connection.
 * It never caches the shop API, carts, accounts or orders: prices, stock and
 * payments always come from the network.
 */
const VERSION = "df-v2";
const STATIC = `${VERSION}-static`;
const OFFLINE = "/offline.html";

self.addEventListener("install", event => {
  event.waitUntil(caches.open(STATIC).then(cache => cache.addAll([OFFLINE, "/icons/icon-192.png"])).then(() => self.skipWaiting()));
});

self.addEventListener("activate", event => {
  event.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(key => !key.startsWith(VERSION)).map(key => caches.delete(key))))
    .then(() => self.clients.claim()));
});

function cacheable(url) {
  // The dev server reuses file names after an edit, so a cached copy there would hide the change.
  if (["localhost", "127.0.0.1"].includes(self.location.hostname)) return false;
  // Build output is content-hashed, so a cached copy can never be stale.
  return url.origin === self.location.origin && (url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/icons/"));
}

self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin || url.pathname.startsWith("/api/")) return;

  if (request.mode === "navigate") {
    event.respondWith(fetch(request).catch(() => caches.match(OFFLINE)));
    return;
  }
  if (cacheable(url)) {
    event.respondWith(caches.open(STATIC).then(cache => cache.match(request).then(hit => hit || fetch(request).then(response => {
      if (response.ok) cache.put(request, response.clone());
      return response;
    }))));
  }
});
