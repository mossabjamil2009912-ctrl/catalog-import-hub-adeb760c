import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { CheckCircle2, Download, FileText, Loader2, X } from "lucide-react";
import { toast } from "sonner";
import { docFile, docsFor, productsFor, reviewedManualsOnly, type BrandDoc } from "@/lib/brand-docs";
import { PdfPages } from "@/components/PdfPages";
import { isPdfSaved, loadPdfBytes } from "@/lib/pdf-cache";
import { Button } from "@/components/ui/button";

export const brandDocsQuery = {
  queryKey: ["brand-docs", "pylontech", 3],
  queryFn: async (): Promise<BrandDoc[]> => {
    const response = await fetch("/brand-docs/pylontech.json?v=3", { cache: "no-store" });
    if (!response.ok) throw new Error("تعذر تحميل الوثائق");
    return reviewedManualsOnly(await response.json());
  },
  staleTime: Infinity,
};

function SaveButton({ doc }: { doc: BrandDoc }) {
  const [state, setState] = useState<"idle" | "busy" | "saved">("idle");
  useEffect(() => { isPdfSaved(doc.id).then((s) => s && setState("saved")).catch(() => {}); }, [doc.id]);
  const save = async () => {
    setState("busy");
    try { await loadPdfBytes(doc.id, docFile(doc)); setState((await isPdfSaved(doc.id)) ? "saved" : "idle"); }
    catch { setState("idle"); toast.error("تعذر حفظ الملف"); }
  };
  return (
    <button onClick={save} disabled={state !== "idle"} aria-label={`حفظ ${doc.title}`} className="rounded-full border border-border bg-background p-2 text-muted-foreground hover:border-primary hover:text-primary disabled:opacity-80">
      {state === "busy" ? <Loader2 className="h-4 w-4 animate-spin" /> : state === "saved" ? <CheckCircle2 className="h-4 w-4 text-primary" /> : <Download className="h-4 w-4" />}
    </button>
  );
}

function DocViewer({ doc, onClose }: { doc: BrandDoc; onClose: () => void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", onKey); document.body.style.overflow = ""; };
  }, [onClose]);
  return (
    <div className="viewer-fade fixed inset-0 z-50 flex items-center justify-center bg-foreground/60 p-2 sm:p-6" onClick={onClose}>
      <div className="flex h-full max-h-[95vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-border bg-card" onClick={(e) => e.stopPropagation()}>
        <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2 border-b border-border p-2">
          <a href={docFile(doc)} download className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2 font-semibold text-primary-foreground"><Download className="h-4 w-4" /> تحميل</a>
          <h2 dir="ltr" className="min-w-0 truncate text-sm font-bold">{doc.title}</h2>
          <button onClick={onClose} aria-label="إغلاق" className="rounded-full p-2 hover:bg-muted"><X className="h-5 w-5" /></button>
        </div>
        <div className="min-h-0 flex-1 overflow-auto"><PdfPages id={doc.id} url={docFile(doc)} cover={doc.cover ?? null} /></div>
      </div>
    </div>
  );
}

/** Separate from "save all catalogs" because the official files are large; counts only confirmed saves. */
function SaveAllDocs({ docs }: { docs: BrandDoc[] }) {
  const [p, setP] = useState<{ saved: number; done: number; failed: number } | null>(null);
  const run = async () => {
    let saved = 0, failed = 0, done = 0;
    for (const d of docs) {
      try { if (!(await isPdfSaved(d.id))) await loadPdfBytes(d.id, docFile(d)); if (await isPdfSaved(d.id)) saved++; else failed++; }
      catch { failed++; }
      setP({ saved, done: ++done, failed });
    }
  };
  const busy = !!p && p.done < docs.length;
  return (
    <button onClick={run} disabled={busy} className="inline-flex items-center gap-2 rounded-xl border border-border bg-card px-3 py-2 text-xs hover:border-primary">
      {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
      {p ? `محفوظ ${p.saved} من ${docs.length}${p.failed ? ` — تعذر ${p.failed}` : ""}` : `حفظ الوثائق المعروضة على الجهاز (${docs.length})`}
    </button>
  );
}

export function BrandDocList({ docs, type, selectedModel }: { docs: BrandDoc[]; type: string; selectedModel?: string }) {
  const [product, setProduct] = useState<string | null>(null);
  const [open, setOpen] = useState<BrandDoc | null>(null);
  useEffect(() => setProduct(null), [type]);
  const products = productsFor(docs, type);
  const list = docsFor(docs, type, product);
  if (!list.length) return selectedModel ? (
    <p className="py-12 text-center text-sm text-muted-foreground">لا توجد وثائق مطابقة لهذا الموديل في هذا القسم حالياً.</p>
  ) : null;
  const groups = products.filter((p) => !product || p === product).map((p) => [p, list.filter((d) => d.product === p)] as const).filter(([, l]) => l.length);
  return (
    <section dir="ltr" className="mt-8 space-y-6">
      <h2 className="text-right text-sm font-bold text-muted-foreground">الوثائق الرسمية من Pylontech ({list.length})</h2>
      <div className="flex justify-end"><SaveAllDocs key={`${type}-${selectedModel ?? product ?? "all"}`} docs={list} /></div>
      {!selectedModel && products.length > 1 && (
        <div className="flex gap-2 overflow-x-auto pb-2 sm:flex-wrap" aria-label="Models">
          {products.map((p) => (
            <Button key={p} size="sm" variant={product === p ? "default" : "outline"} onClick={() => setProduct(product === p ? null : p)} aria-pressed={product === p}>{p}</Button>
          ))}
        </div>
      )}
      {groups.map(([p, items]) => (
        <div key={p}>
          <h3 className="mb-3 text-sm font-bold text-primary">{p} <span className="font-normal text-muted-foreground">({items.length})</span></h3>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {items.map((d) => (
              <div key={d.id} className="group relative overflow-hidden rounded-2xl border border-border bg-card transition hover:border-primary">
                <button type="button" onClick={() => setOpen(d)} className="block w-full text-left">
                  <div className="relative aspect-[3/4] bg-muted">
                    {d.cover ? <img src={d.cover} alt={d.title} loading="lazy" decoding="async" className="h-full w-full object-contain" />
                      : <div className="flex h-full items-center justify-center"><FileText className="h-12 w-12 text-muted-foreground" /></div>}
                    <span className="absolute left-2 top-2 rounded-full bg-blue-600 px-2.5 py-0.5 text-xs font-bold text-white">{d.language.toUpperCase()}</span>
                  </div>
                  <div className="p-3 pr-12"><h4 className="line-clamp-3 break-all text-xs font-bold leading-snug group-hover:text-primary">{d.title}</h4></div>
                </button>
                <div className="absolute bottom-3 right-3"><SaveButton doc={d} /></div>
              </div>
            ))}
          </div>
        </div>
      ))}
      {open && <DocViewer doc={open} onClose={() => setOpen(null)} />}
    </section>
  );
}

export function useBrandDocs(enabled: boolean) {
  return useQuery({ ...brandDocsQuery, enabled });
}
