import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/catalog.functions", () => ({ getCatalog: vi.fn() }));
vi.mock("@/lib/catalog-updates", () => ({
  updatedCatalogAssets: { replacement: { file: "/old-assets/current.pdf", cover: "/cover.jpg" } },
}));

const storage = new Map<string, Response>();
const pdf = () => new Response("%PDF-1.7\nverified PDF bytes", { headers: { "content-type": "application/pdf" } });

beforeEach(() => {
  vi.resetModules();
  storage.clear();
  vi.stubGlobal("caches", { open: async () => ({
    match: async (key: string) => storage.get(key)?.clone(),
    put: async (key: string, response: Response) => { storage.set(key, response); },
  }) });
  Object.defineProperty(navigator, "onLine", { configurable: true, value: true });
  localStorage.clear();
});

afterEach(() => { vi.unstubAllGlobals(); });

describe("offline PDF saving", () => {
  it("bypasses saved PDFs, metadata and memory memoization inside an iframe", async () => {
    vi.stubGlobal("self", {});
    const open = vi.fn();
    vi.stubGlobal("caches", { open });
    const fetch = vi.fn(async () => pdf());
    vi.stubGlobal("fetch", fetch);
    const { loadPdfBytes, isPdfSaved, loadCatalogInfo } = await import("../lib/pdf-cache");
    await loadPdfBytes("embedded", "/catalogs/embedded.pdf");
    await loadPdfBytes("embedded", "/catalogs/embedded.pdf");
    expect(fetch).toHaveBeenCalledTimes(2);
    expect(fetch).toHaveBeenCalledWith("/catalogs/embedded.pdf", expect.objectContaining({ cache: "no-store" }));
    expect(open).not.toHaveBeenCalled();
    expect(await isPdfSaved("embedded")).toBe(false);
    const metadata = vi.fn(async () => null);
    await loadCatalogInfo("embedded", metadata);
    await loadCatalogInfo("embedded", metadata);
    expect(metadata).toHaveBeenCalledTimes(2);
    expect(localStorage.getItem("cat-info:embedded")).toBeNull();
  });

  it("uses a bundled PDF when an imported replacement URL returns 404, without poisoning the official cache", async () => {
    const fetch = vi.fn(async (url: string) => url === "/catalogs/replacement.pdf" ? pdf() : new Response("missing", { status: 404 }));
    vi.stubGlobal("fetch", fetch);
    const { loadPdfBytes, isPdfSaved } = await import("../lib/pdf-cache");
    expect(new TextDecoder().decode(await loadPdfBytes("replacement", "/old-assets/current.pdf"))).toContain("%PDF-");
    expect(await isPdfSaved("replacement")).toBe(true);
    expect(storage.has("/old-assets/current.pdf")).toBe(false);
    expect(storage.has("/catalogs/replacement.pdf?offline-fallback=1")).toBe(true);
    Object.defineProperty(navigator, "onLine", { configurable: true, value: false });
    vi.resetModules();
    fetch.mockClear();
    const offline = await import("../lib/pdf-cache");
    expect(new TextDecoder().decode(await offline.loadPdfBytes("replacement", "/old-assets/current.pdf"))).toContain("%PDF-");
    expect(fetch).not.toHaveBeenCalled();
  });

  it("processes all 66 catalogs, saves the 63 available PDFs and reports the three missing files", async () => {
    const ids = Array.from({ length: 66 }, (_, index) => `catalog-${index}`);
    vi.stubGlobal("fetch", vi.fn(async (url: string) => {
      const match = /catalog-(\d+)\.pdf/.exec(url);
      return match?.[1] && Number(match[1]) < 63 ? pdf() : new Response("<html>not a PDF</html>");
    }));
    const { downloadAll, isPdfSaved } = await import("../lib/pdf-cache");
    const progress = vi.fn();
    const result = await downloadAll(ids, async () => null, progress);
    expect(result).toEqual({ saved: 63, processed: 66, total: 66, failed: ["catalog-63", "catalog-64", "catalog-65"] });
    expect(progress).toHaveBeenLastCalledWith(result);
    expect((await Promise.all(ids.map(isPdfSaved))).filter(Boolean)).toHaveLength(63);
  });

  it("does not count PDFs as saved when device storage rejects writes", async () => {
    vi.stubGlobal("caches", { open: async () => ({ match: async () => undefined, put: async () => { throw new Error("quota exceeded"); } }) });
    vi.stubGlobal("fetch", vi.fn(async () => pdf()));
    const { downloadAll } = await import("../lib/pdf-cache");
    expect(await downloadAll(["full-device"], async () => null, vi.fn())).toEqual({ saved: 0, processed: 1, total: 1, failed: ["full-device"] });
  });
});