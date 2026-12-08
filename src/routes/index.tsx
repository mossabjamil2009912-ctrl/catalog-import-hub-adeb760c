import { shareLink } from "@/components/ShareSheet";
import { PublishUrlSettings } from "@/components/PublishUrlSettings";
import { catalogUrl } from "@/lib/site-url";
import { createFileRoute, Link } from "@tanstack/react-router";
import { queryOptions, useQuery, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { FileText, Search, Share2 } from "lucide-react";
import { toast } from "sonner";
import { OfflineDownload } from "@/components/OfflineDownload";
import { CatalogViewer } from "@/components/CatalogViewer";
import { getCatalog, listCatalogs, searchCatalogs } from "@/lib/catalog.functions";
import { filterByLang } from "@/lib/lang-filter";
import { filterManualVisibility } from "@/lib/catalog-manuals";
import { CATALOG_BRANDS as BRANDS, matchesCatalogBrand } from "@/lib/catalog-brands";
import { getRecent, prefetchCatalog } from "@/lib/pdf-cache";
import { updatedCatalogAssets } from "@/lib/catalog-updates";
import { fetchWithCatalogSnapshot } from "@/lib/catalog-snapshot";
import { BrandDocList, brandDocsQuery } from "@/components/BrandDocs";
import { DOC_TYPES, type DocType } from "@/lib/brand-docs";
import { Button } from "@/components/ui/button";
import { docsForPylontechModel, PYLONTECH_FAMILIES, pylontechModel, type PylontechFamilyId, type PylontechModel } from "@/lib/pylontech-families";
const logo = { url: "/actes-logo.png" };
// Version corrected covers so saved catalog lists and browser caches cannot reuse old images.
const correctedCoverIds = new Set([
  "ac6af250-c20a-4f85-9227-1d3aa452a4d7",
  "eb69fa0e-d262-4d51-999e-f95225598498",
]);
// Small WebP covers for the grid (about 15KB each) so every card shows at once and offline.
const coverThumb = (id: string) => `/catalogs/thumbs/${id}.webp?v=1`;
const coverSource = (c: { id: string; cover_url: string | null }) =>
  updatedCatalogAssets[c.id]?.cover ?? (correctedCoverIds.has(c.id) ? `/catalogs/${c.id}.jpg?v=3` : c.cover_url);

export const catalogsQuery = queryOptions({
  queryKey: ["catalogs"],
  queryFn: () => fetchWithCatalogSnapshot("catalogs-list", () => listCatalogs()),
});

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "مكتبة الكتالوجات — كل منتجاتنا في مكان واحد" },
      { name: "description", content: "ابحث في جميع كتالوجات منتجاتنا واسأل المساعد الذكي عن أي مواصفة." },
      { property: "og:title", content: "مكتبة الكتالوجات" },
      { property: "og:description", content: "ابحث في جميع كتالوجات منتجاتنا واسأل المساعد الذكي." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(catalogsQuery),
  component: Index,
});

const digits = (s: string) =>
  s.replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660)).replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0));
const norm = (s: string) =>
  digits(s)
    .toLowerCase()
    .replace(/[أإآ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي")
    .replace(/([\u0600-\u06FF])(\d)/g, "$1 $2")
    .replace(/(\d)([\u0600-\u06FF])/g, "$1 $2");

function pairUp<T extends { id: string; title: string; language: string }>(list: T[], keepOrder = false): T[] {
  const sorted = keepOrder ? list : [...list].sort((a, b) => a.title.localeCompare(b.title, "ar"));
  const out: T[] = [];
  const used = new Set<string>();
  for (const c of sorted) {
    if (used.has(c.id)) continue;
    used.add(c.id);
    const twin = sorted.find((x) => !used.has(x.id) && x.title === c.title && x.language !== c.language);
    if (twin) {
      used.add(twin.id);
      out.push(...(c.language === "en" ? [c, twin] : [twin, c]));
    } else out.push(c);
  }
  return out;
}

function Index() {
  const MANUAL = "User Manual";
  const STORAGE = "أنظمة التخزين";
  const LANG_KEY = "catalog-lang";
  const [lang, setLang] = useState<"ar" | "en">("ar");
  useEffect(() => {
    try {
      const v = localStorage.getItem(LANG_KEY);
      if (v === "ar" || v === "en") setLang(v);
    } catch {}
  }, []);
  const cycleLang = () => {
    const next: "ar" | "en" = lang === "ar" ? "en" : "ar";
    setLang(next);
    try {
      localStorage.setItem(LANG_KEY, next);
    } catch {}
  };
  const { data } = useSuspenseQuery(catalogsQuery);
  const search = useServerFn(searchCatalogs);
  const [q, setQ] = useState("");
  const [cat, setCat] = useState<string | null>(null);
  const [docType, setDocType] = useState<DocType>("datasheet");
  const [family, setFamily] = useState<PylontechFamilyId>("rv12");
  const [model, setModel] = useState<PylontechModel>("RV12100CH");
  const selectedFamily = PYLONTECH_FAMILIES.find((f) => f.id === family) ?? PYLONTECH_FAMILIES[0];
  const docsBrand = cat === "Pylontech";
  const { data: brandDocs = [] } = useQuery({ ...brandDocsQuery, enabled: docsBrand });
  const modelDocs = useMemo(() => docsForPylontechModel(brandDocs, model), [brandDocs, model]);
  const visibleDocs = modelDocs.filter((d) => !q.trim() || norm(`${d.title} ${d.product}`).includes(norm(q.trim())));
  const showGrid = !docsBrand || docType === "datasheet";
  const [fuzzy, setFuzzy] = useState<string[]>([]);
  const [openId, setOpenId] = useState<string | null>(null);
  const fetchCatalog = useServerFn(getCatalog);
  const prefetch = (id: string) => prefetchCatalog(id, fetchCatalog);
  const [recentIds, setRecentIds] = useState<string[]>([]);
  useEffect(() => {
    const sync = () => setRecentIds(getRecent());
    sync();
    window.addEventListener("recent-changed", sync);
    return () => window.removeEventListener("recent-changed", sync);
  }, []);
  useEffect(() => {
    // Warm up the PDF viewer engine so the first catalog opens instantly.
    const t = setTimeout(() => { import("pdfjs-dist"); import("pdfjs-dist/build/pdf.worker.min.mjs?url"); }, 800);
    return () => clearTimeout(t);
  }, [data]);
  // Warm every small cover in the background so scrolling never shows empty cards.
  useEffect(() => {
    const t = setTimeout(() => data.catalogs.forEach((c) => { const im = new Image(); im.src = coverThumb(c.id); }), 1200);
    return () => clearTimeout(t);
  }, [data.catalogs]);
  const recent = recentIds.map((id) => data.catalogs.find((c) => c.id === id)).filter((c): c is (typeof data.catalogs)[number] => !!c);
  const openCatalog = data.catalogs.find((c) => c.id === openId);
  const openCover = openCatalog ? coverSource(openCatalog) : null;

  useEffect(() => {
    if (!q.trim()) { setFuzzy([]); return; }
    const t = setTimeout(() => search({ data: { q: norm(q) } }).then(setFuzzy).catch(() => {}), 250);
    return () => clearTimeout(t);
  }, [q, search]);

  const allIds = useMemo(() => data.catalogs.map((c) => c.id), [data.catalogs]);
  const results = useMemo(() => {
    let list = filterManualVisibility(filterByLang(data.catalogs, lang), cat === MANUAL || (docsBrand && docType === "manual"));
    const brand = BRANDS.find((b) => b.name === cat);
    if (cat === STORAGE) {
      const sid = data.categories.find((x) => x.name === "أنظمة تخزين طاقة")?.id;
      list = list.filter((c) => c.category_id === sid);
    } else if (brand) {
      list = list.filter((c) => matchesCatalogBrand(c, brand));
    }
    if (docsBrand) list = list.filter((c) => pylontechModel(c.title) === model);
    if (!q.trim()) return pairUp(list);
    const words = norm(q).split(/\s+/).filter(Boolean);
    const direct = list.filter((c) => {
      const hay = norm(`${c.title} ${c.keywords} ${c.description}`);
      return words.every((w) => hay.includes(w));
    });
    if (direct.length) return pairUp(direct, true);
    const extra = fuzzy.map((id) => list.find((c) => c.id === id)).filter(Boolean);
    return pairUp(extra as typeof list, true);
  }, [data.catalogs, q, cat, fuzzy, lang, docsBrand, docType, model]);

  return (
    <main className="mx-auto min-h-screen max-w-6xl px-4 pb-28 pt-4">
      <header className="relative mb-4 text-center">
        <PublishUrlSettings />
        <button
          onClick={cycleLang}
          aria-label="تبديل لغة الكتالوجات المعروضة بين العربية والإنجليزية"
          title={lang === "ar" ? "تعرض العربية فقط — اضغط لعرض الإنجليزية" : "تعرض الإنجليزية فقط — اضغط لعرض العربية"}
          className="absolute left-10 top-0 flex h-9 items-center gap-1 rounded-full border border-primary bg-primary/10 px-2.5 text-xs font-bold text-primary transition"
        >
          {lang === "ar" ? "عربي" : "EN"}
        </button>
        <img src={logo.url} alt="ACTES" className="mx-auto mb-4 h-14 w-auto object-contain sm:h-16" />
        <h1 className="text-3xl font-bold sm:text-4xl">
          مكتبة <span className="text-[#e85d3a]">الكتالوجات</span>
        </h1>
        <p className="mt-2 text-muted-foreground">ابحث عن كتالوج المنتج</p>
        <div className="mt-3"><OfflineDownload ids={allIds} /></div>
      </header>

      <div className="relative mx-auto mb-5 max-w-2xl">
        <Search className="absolute right-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="ابحث باسم المنتج أو الموديل أو القدرة..."
          className="w-full rounded-2xl border-2 border-foreground bg-card py-4 pl-4 pr-12 text-lg outline-none transition placeholder:text-sm focus:border-emerald-500"
        />
      </div>

      <div className="mb-8 flex gap-2 overflow-x-auto pb-2 sm:flex-wrap sm:justify-center">
        <Chip active={!cat} onClick={() => setCat(null)}>الكل</Chip>
        {BRANDS.map((b) => (
          <Chip key={b.name} active={cat === b.name} onClick={() => { setCat(b.name); setDocType("datasheet"); }}>
            {b.name}
          </Chip>
        ))}
        <Chip active={cat === STORAGE} onClick={() => setCat(STORAGE)}>{STORAGE}</Chip>
        <Chip active={cat === MANUAL} onClick={() => setCat(MANUAL)}>{MANUAL}</Chip>
      </div>
      {docsBrand && (
        <section className="-mt-4 mb-6 space-y-4 border-b border-border pb-5">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-5" aria-label="عائلات Pylontech">
            {PYLONTECH_FAMILIES.map((f) => (
              <Button key={f.id} variant={family === f.id ? "default" : "outline"}
                aria-pressed={family === f.id}
                onClick={() => { setFamily(f.id); setModel(f.models[0]); }}
                className="h-auto min-h-16 flex-col gap-1 whitespace-normal px-2 py-2 text-center">
                <span className="text-xs font-bold">{f.label}</span>
                <span className="text-xs opacity-80">{f.description}</span>
              </Button>
            ))}
          </div>
          <div dir="ltr" className="flex flex-wrap justify-center gap-2" aria-label="موديلات Pylontech">
            {selectedFamily.models.map((m) => (
              <Button key={m} size="sm" variant={model === m ? "secondary" : "ghost"}
                aria-pressed={model === m} onClick={() => setModel(m)} className="border border-border">
                {m}
              </Button>
            ))}
          </div>
          <h2 dir="ltr" className="text-center text-lg font-bold">{model}</h2>
        <div dir="ltr" className="flex flex-wrap justify-center gap-2" aria-label="Pylontech document types">
          {DOC_TYPES.map((t) => (
            <Button
              key={t.id}
              size="sm"
              variant={docType === t.id ? "default" : "outline"}
              onClick={() => setDocType(t.id)}
              aria-pressed={docType === t.id}
              className="text-xs"
            >
              {t.label} ({t.id === "datasheet" && docType === "datasheet" && results.length ? results.length : modelDocs.filter((d) => d.doc_type === t.id).length})
            </Button>
          ))}
        </div>
        </section>
      )}

      {!showGrid || (docsBrand && results.length === 0) ? null : results.length === 0 ? (
        <div className="py-20 text-center text-muted-foreground">
          {data.catalogs.length === 0 ? "لا توجد كتالوجات بعد." : "لا توجد نتائج — جرّب سؤال المساعد الذكي."}
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {(docsBrand && docType === "manual" ? [] : results).map((c, i) => (
            <div
              key={c.id}
              className="group relative overflow-hidden rounded-2xl border border-border bg-card transition hover:-translate-y-1 hover:border-primary hover:shadow-glow"
            >
              <button type="button" onPointerEnter={() => prefetch(c.id)} onPointerDown={() => prefetch(c.id)} onClick={() => setOpenId(c.id)} className="block w-full text-right">
                <div className="relative aspect-[3/4] bg-muted">
                  {c.cover_url ? (
                    <img src={coverThumb(c.id)} onError={(e) => { const el = e.currentTarget; const full = coverSource(c) ?? c.cover_url; if (full && el.dataset["fb"] !== "1") { el.dataset["fb"] = "1"; el.src = full; } else if (c.cover_url && el.getAttribute("src") !== c.cover_url) el.src = c.cover_url; }} alt={c.title} loading={i < 12 ? "eager" : "lazy"} fetchPriority={i < 4 ? "high" : "auto"} decoding="async" className="h-full w-full object-contain" />
                  ) : (
                    <div className="flex h-full items-center justify-center">
                      <FileText className="h-12 w-12 text-muted-foreground" />
                    </div>
                  )}
                  <span className={`absolute right-2 top-2 rounded-full px-2.5 py-0.5 text-xs font-bold ${c.language === "en" ? "bg-blue-600 text-white" : "bg-destructive text-destructive-foreground"}`}>
                    {c.language === "en" ? "English" : "عربي"}
                  </span>
                </div>
                <div className="p-3 pl-12">
                  <h2 className="line-clamp-2 text-xs font-bold leading-snug group-hover:text-primary">{c.title}</h2>
                  {c.category_id && (
                    <p className="mt-1 text-xs text-muted-foreground">
                      {data.categories.find((x) => x.id === c.category_id)?.name}
                    </p>
                  )}
                </div>
              </button>
              <button
                onClick={() => shareCatalog(c.id, c.title)}
                aria-label={`مشاركة ${c.title}`}
                className="absolute bottom-3 left-3 rounded-full border border-border bg-background p-2 text-muted-foreground hover:border-primary hover:text-primary"
              >
                <Share2 className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
      )}
      {docsBrand && !(docType === "datasheet" && results.length > 0) && (
        <BrandDocList key={`${model}-${docType}`} docs={visibleDocs} type={docType} selectedModel={model} />
      )}
      <CatalogViewer id={openId} cover={openCover} onClose={() => setOpenId(null)} />
    </main>
  );
}

async function shareCatalog(id: string, title: string) {
  const url = catalogUrl(id);
  await shareLink(title, url);
}

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      onClick={onClick}
      className={`shrink-0 rounded-full border px-4 py-2 text-sm transition ${
        active ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card hover:border-primary"
      }`}
    >
      {children}
    </button>
  );
}
