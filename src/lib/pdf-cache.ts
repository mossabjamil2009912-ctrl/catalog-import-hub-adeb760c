// Browser-only helpers. Official replacements and bundled fallbacks have separate cache keys.
import { getCatalog } from "@/lib/catalog.functions";
import { updatedCatalogAssets } from "@/lib/catalog-updates";
import { persistentCacheAllowed } from "./embed-context";
import { fetchWithCatalogSnapshot } from "./catalog-snapshot";

type Cat = Awaited<ReturnType<typeof getCatalog>>;
const infoMemo = new Map<string, Promise<Cat>>();
const bytesMemo = new Map<string, Promise<ArrayBuffer>>();
const CACHE = "catalog-pdfs-v1";
const cacheKey = (id: string) => updatedCatalogAssets[id]?.file ?? `/__catalog/${id}`;
const bundledUrl = (id: string) => `/catalogs/${id}.pdf`;
const fallbackKey = (id: string) => `${bundledUrl(id)}?offline-fallback=1`;
const currentInfo = (c: Cat): Cat => {
  if (!c) return c;
  const update = updatedCatalogAssets[c.id];
  return update ? { ...c, file_url: update.file, download_url: update.file } : c;
};

export function loadCatalogInfo(id: string, fetcher: (a: { data: { id: string } }) => Promise<Cat>) {
  if (!persistentCacheAllowed()) return fetcher({ data: { id } }).then(currentInfo);
  let p = infoMemo.get(id);
  if (!p) {
    p = fetchWithCatalogSnapshot<Cat>(`cat-info:${id}`, () => fetcher({ data: { id } }))
      .then(currentInfo)
      .catch((e) => {
        infoMemo.delete(id);
        throw e;
      });
    infoMemo.set(id, p);
  }
  return p;
}

export function loadPdfBytes(id: string, url: string): Promise<ArrayBuffer> {
  const persist = persistentCacheAllowed();
  const memoKey = `${id}:${url}`;
  let p = persist ? bytesMemo.get(memoKey) : undefined;
  if (!p) {
    p = (async () => {
      const key = cacheKey(id);
      const cache = persist && "caches" in window ? await caches.open(CACHE).catch(() => null) : null;
      const hit = await cache?.match(key);
      if (hit) return hit.arrayBuffer();
      // A previously saved bundled copy remains usable when offline.
      if (!navigator.onLine) {
        const fallback = await cache?.match(fallbackKey(id));
        if (fallback) return fallback.arrayBuffer();
      }
      const preferred = updatedCatalogAssets[id]?.file;
      const candidates = [...new Set([preferred, bundledUrl(id), url].filter((value): value is string => !!value))];
      for (const candidate of candidates) {
        try {
          const targetKey = preferred && candidate !== preferred ? fallbackKey(id) : key;
          const saved = await cache?.match(targetKey);
          if (saved) return saved.arrayBuffer();
          const res = await fetch(candidate, { signal: AbortSignal.timeout(20_000), ...(persist ? {} : { cache: "no-store" as const }) });
          if (!res.ok) continue;
          const buf = await res.arrayBuffer();
          // A missing static file can return the site's HTML with status 200.
          const signature = new TextDecoder().decode(buf.slice(0, 1024));
          if (!signature.includes("%PDF-")) continue;
          await cache?.put(targetKey, new Response(buf.slice(0), { headers: { "content-type": "application/pdf" } }));
          return buf;
        } catch {
          // Continue to the bundled copy or original URL after a failed asset request.
        }
      }
      throw new Error("PDF unavailable or could not be saved");
    })().catch((e) => {
      bytesMemo.delete(memoKey);
      throw e;
    });
    if (persist) bytesMemo.set(memoKey, p);
  }
  return p;
}

export function prefetchCatalog(id: string, fetcher: (a: { data: { id: string } }) => Promise<Cat>) {
  loadCatalogInfo(id, fetcher)
    .then((c) => (c?.file_url ? loadPdfBytes(id, c.file_url) : undefined))
    .catch(() => {});
}

const RECENT = "recent-catalogs";
export function getRecent(): string[] {
  try {
    return JSON.parse(localStorage.getItem(RECENT) || "[]");
  } catch {
    return [];
  }
}
export function pushRecent(id: string) {
  const list = [id, ...getRecent().filter((x) => x !== id)].slice(0, 4);
  try { localStorage.setItem(RECENT, JSON.stringify(list)); } catch { /* Blocked third-party storage. */ }
  window.dispatchEvent(new Event("recent-changed"));
}

export async function isPdfSaved(id: string) {
  if (!persistentCacheAllowed() || !("caches" in window)) return false;
  const cache = await caches.open(CACHE);
  return !!(await cache.match(cacheKey(id)) || await cache.match(fallbackKey(id)));
}

let downloading = false;
export type DownloadProgress = { saved: number; processed: number; total: number; failed: string[] };
/** Saves every catalog PDF on the device, one after another, so all of them open without internet. */
export async function downloadAll(
  ids: string[],
  fetcher: (a: { data: { id: string } }) => Promise<Cat>,
  onProgress: (progress: DownloadProgress) => void,
) {
  if (downloading || !persistentCacheAllowed() || !("caches" in window)) return;
  downloading = true;
  let saved = 0;
  let processed = 0;
  const failed: string[] = [];
  try {
    for (const id of ids) {
      try {
        // Also keep the full cover so the viewer's first page shows offline.
        const cover = updatedCatalogAssets[id]?.cover ?? `/catalogs/${id}.jpg`;
        fetch(cover, { signal: AbortSignal.timeout(20_000) }).catch(() => {});
        if (!(await isPdfSaved(id))) {
          const c = await loadCatalogInfo(id, fetcher).catch(() => null);
          await loadPdfBytes(id, c?.file_url ?? "");
          if (!(await isPdfSaved(id))) throw new Error("PDF not cached");
        } else {
          await loadCatalogInfo(id, fetcher).catch(() => null);
        }
        saved++;
      } catch {
        failed.push(id);
      }
      processed++;
      onProgress({ saved, processed, total: ids.length, failed: [...failed] });
    }
  } finally {
    downloading = false;
  }
  return { saved, processed, total: ids.length, failed };
}
