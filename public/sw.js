// One-release kill switch for the old app-shell worker. Messaging caches are untouched.
const appCacheNames = new Set(["pages", "api", "covers", "assets", "catalog-assets", "catalog-files", "cdn"]);
function isAppCache(name) {
  return appCacheNames.has(name) || (/(^|-)precache-v\d+-|(^|-)runtime-|(^|-)googleAnalytics-/.test(name) && name.endsWith(self.registration.scope));
}
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil((async () => {
  try {
    const names = await caches.keys();
    await Promise.allSettled(names.filter(isAppCache).map((name) => caches.delete(name)));
    await self.clients.claim();
    const clients = await self.clients.matchAll({ type: "window" });
    await Promise.allSettled(clients.map((client) => client.navigate(client.url)));
  } finally {
    await self.registration.unregister();
  }
})()));