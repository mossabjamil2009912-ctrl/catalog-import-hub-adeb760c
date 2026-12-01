import { persistentCacheAllowed } from "./embed-context";

export function readCatalogSnapshot<T>(key: string): T | null {
  if (!persistentCacheAllowed()) return null;
  try {
    const value = localStorage.getItem(key);
    return value ? JSON.parse(value) as T : null;
  } catch {
    return null;
  }
}

export function writeCatalogSnapshot(key: string, value: unknown) {
  if (!persistentCacheAllowed()) return;
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* Storage may be blocked. */ }
}

// Always use current server data; saved data is an offline-only standalone fallback.
export async function fetchWithCatalogSnapshot<T>(key: string, fetcher: () => Promise<T>): Promise<T> {
  try {
    const value = await fetcher();
    writeCatalogSnapshot(key, value);
    return value;
  } catch (error) {
    const saved = readCatalogSnapshot<T>(key);
    if (saved !== null) return saved;
    throw error;
  }
}