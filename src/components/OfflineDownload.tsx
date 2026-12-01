import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { CheckCircle2, CloudDownload, Loader2 } from "lucide-react";
import { getCatalog } from "@/lib/catalog.functions";
import { downloadAll, isPdfSaved } from "@/lib/pdf-cache";
import { Button } from "@/components/ui/button";
import { persistentCacheAllowed } from "@/lib/embed-context";

// One-time download of every catalog to the device so all of them open instantly, even offline.
export function OfflineDownload({ ids }: { ids: string[] }) {
  const fetchCatalog = useServerFn(getCatalog);
  const [saved, setSaved] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [processed, setProcessed] = useState(0);
  const [failed, setFailed] = useState(0);
  const [canSave, setCanSave] = useState(false);

  useEffect(() => {
    let off = false;
    const allowed = persistentCacheAllowed();
    setCanSave(allowed);
    if (!allowed) return;
    Promise.all(ids.map((id) => isPdfSaved(id).catch(() => false))).then((r) => {
      if (!off) setSaved(r.filter(Boolean).length);
    });
    return () => { off = true; };
  }, [ids]);

  const start = async () => {
    setBusy(true);
    setFailed(0);
    setProcessed(0);
    try {
      const result = await downloadAll(ids, fetchCatalog, (progress) => {
        setProcessed(progress.processed);
        setFailed(progress.failed.length);
      });
      if (result) setFailed(result.failed.length);
    } finally {
      const r = await Promise.all(ids.map((id) => isPdfSaved(id).catch(() => false)));
      setSaved(r.filter(Boolean).length);
      setBusy(false);
    }
  };

  if (!canSave || saved === null) return null;
  const all = saved >= ids.length;
  return (
    <div className="mb-4 text-center" aria-live="polite">
    <Button variant="outline"
      onClick={start}
      disabled={all || busy}
      className="mx-auto h-auto max-w-full whitespace-normal rounded-full bg-card px-4 py-2 text-sm font-semibold"
    >
      {all ? (
        <><CheckCircle2 className="h-4 w-4 text-primary" /> كل الكتالوجات محفوظة — تفتح فوراً بدون نت</>
      ) : busy ? (
        <><Loader2 className="h-4 w-4 animate-spin text-primary" /> جارٍ الحفظ {processed} / {ids.length}</>
      ) : (
        <><CloudDownload className="h-4 w-4 text-primary" /> حفظ كل الكتالوجات على الجهاز ({saved} / {ids.length})</>
      )}
    </Button>
    {!busy && failed > 0 && <p className="mt-2 text-sm text-muted-foreground">تم حفظ {saved} من {ids.length} — تعذّر حفظ {failed} ملفات؛ اضغط لإعادة المحاولة.</p>}
    </div>
  );
}
