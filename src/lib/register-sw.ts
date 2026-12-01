import { persistentCacheAllowed } from "./embed-context";

const oldAppCaches = new Set(["pages", "api", "covers", "assets", "catalog-assets", "catalog-files", "cdn"]);

export async function registerAppSw() {
  if (typeof window === "undefined") return;
  // New app-shell registrations stay disabled for this cleanup release, everywhere.
  const tasks: Promise<unknown>[] = [];
  if ("serviceWorker" in navigator) {
    tasks.push(navigator.serviceWorker.getRegistrations().then(async (registrations) => {
      await Promise.allSettled(registrations.filter((registration) =>
        [registration.active, registration.waiting, registration.installing].some((worker) =>
          worker && ["/sw.js", "/service-worker.js"].includes(new URL(worker.scriptURL).pathname),
        ),
      ).map((registration) => registration.unregister()));
    }));
  }
  if ("caches" in window) {
    tasks.push(caches.keys().then(async (names) => {
      const scope = `${window.location.origin}/`;
      const obsolete = names.filter((name) => oldAppCaches.has(name) ||
        (!persistentCacheAllowed() && name === "catalog-pdfs-v1") ||
        (/(^|-)precache-v\d+-|(^|-)runtime-|(^|-)googleAnalytics-/.test(name) && name.endsWith(scope)));
      await Promise.allSettled(obsolete.map((name) => caches.delete(name)));
    }));
  }
  await Promise.allSettled(tasks);
}
