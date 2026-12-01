import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { isEmbedded, persistentCacheAllowed } from "../lib/embed-context";
import { fetchWithCatalogSnapshot, readCatalogSnapshot, writeCatalogSnapshot } from "../lib/catalog-snapshot";
import { registerAppSw } from "../lib/register-sw";

beforeEach(() => {
  localStorage.clear();
  window.history.replaceState({}, "", "/");
});
afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });

function embed() {
  vi.stubGlobal("self", {});
}

describe("embedded catalog freshness", () => {
  it("disables persistence inside an iframe", () => {
    embed();
    expect(isEmbedded()).toBe(true);
    expect(persistentCacheAllowed()).toBe(false);
  });

  it("disables persistence with sw=off outside an iframe", () => {
    window.history.replaceState({}, "", "/?sw=off");
    expect(isEmbedded()).toBe(false);
    expect(persistentCacheAllowed()).toBe(false);
  });

  it("never reads or writes iframe snapshots and returns current server values", async () => {
    localStorage.setItem("catalogs-list", JSON.stringify(["old"]));
    embed();
    const get = vi.spyOn(Storage.prototype, "getItem");
    const set = vi.spyOn(Storage.prototype, "setItem");
    expect(readCatalogSnapshot("catalogs-list")).toBeNull();
    writeCatalogSnapshot("catalogs-list", ["new"]);
    expect(await fetchWithCatalogSnapshot("catalogs-list", async () => ["server"])).toEqual(["server"]);
    expect(get).not.toHaveBeenCalled();
    expect(set).not.toHaveBeenCalled();
  });

  it("never falls back to stale iframe data when the server fails", async () => {
    localStorage.setItem("catalogs-list", JSON.stringify(["old"]));
    embed();
    await expect(fetchWithCatalogSnapshot("catalogs-list", async () => { throw new Error("offline"); })).rejects.toThrow("offline");
  });

  it("uses network first and keeps standalone offline fallback", async () => {
    localStorage.setItem("catalogs-list", JSON.stringify(["old"]));
    expect(await fetchWithCatalogSnapshot("catalogs-list", async () => ["server"])).toEqual(["server"]);
    expect(await fetchWithCatalogSnapshot("catalogs-list", async () => { throw new Error("offline"); })).toEqual(["server"]);
  });

  it("still reads live data when storage is denied", async () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => { throw new DOMException("denied", "SecurityError"); });
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => { throw new DOMException("denied", "SecurityError"); });
    expect(await fetchWithCatalogSnapshot("catalogs-list", async () => ["server"])).toEqual(["server"]);
  });

  it("unregisters the app worker and clears old app caches without touching messaging", async () => {
    embed();
    const unregister = vi.fn(async () => true);
    const messaging = vi.fn(async () => true);
    const register = vi.fn();
    vi.stubGlobal("navigator", { serviceWorker: {
      register,
      getRegistrations: async () => [
        { active: { scriptURL: "http://localhost:3000/sw.js" }, unregister },
        { active: { scriptURL: "http://localhost:3000/firebase-messaging-sw.js" }, unregister: messaging },
      ],
    } });
    const remove = vi.fn(async (_name: string) => true);
    vi.stubGlobal("caches", { keys: async () => ["pages", "api", "catalog-pdfs-v1", "firebase-messaging"], delete: remove });
    await registerAppSw();
    expect(unregister).toHaveBeenCalledOnce();
    expect(register).not.toHaveBeenCalled();
    expect(remove.mock.calls.map(([name]) => name)).toEqual(["pages", "api", "catalog-pdfs-v1"]);
    expect(messaging).not.toHaveBeenCalled();
  });

  it("cleans app caches even when service-worker access is blocked", async () => {
    window.history.replaceState({}, "", "/?sw=off");
    vi.stubGlobal("navigator", { serviceWorker: { getRegistrations: async () => { throw new Error("denied"); } } });
    const remove = vi.fn(async (_name: string) => true);
    vi.stubGlobal("caches", { keys: async () => ["pages"], delete: remove });
    await expect(registerAppSw()).resolves.toBeUndefined();
    expect(remove).toHaveBeenCalledWith("pages");
  });
});