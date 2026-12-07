import { useQuery } from "@tanstack/react-query";
import { ExternalLink, FileText } from "lucide-react";
import { sortDocs, type BrandDoc } from "@/lib/brand-docs";

export const brandDocsQuery = {
  queryKey: ["brand-docs", "pylontech"],
  queryFn: async (): Promise<BrandDoc[]> => (await fetch("/brand-docs/pylontech.json")).json(),
  staleTime: Infinity,
};

export function BrandDocList({ docs }: { docs: BrandDoc[] }) {
  if (!docs.length) return null;
  const groups = new Map<string, BrandDoc[]>();
  for (const d of sortDocs(docs)) groups.set(d.product, [...(groups.get(d.product) ?? []), d]);
  const ordered = [...groups.entries()].sort(([a], [b]) => Number(a === "General") - Number(b === "General") || a.localeCompare(b));
  return (
    <section dir="ltr" className="mt-8 space-y-5">
      <h2 className="text-right text-sm font-bold text-muted-foreground">الوثائق الرسمية من موقع الشركة ({docs.length})</h2>
      {ordered.map(([product, list]) => (
        <div key={product}>
          <h3 className="mb-2 text-sm font-bold text-primary">{product}</h3>
          <ul className="grid gap-2 sm:grid-cols-2">
            {list.map((d) => (
              <li key={d.id}>
                <a href={d.url} target="_blank" rel="noreferrer" className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2 rounded-xl border border-border bg-card px-3 py-2.5 text-sm hover:border-primary">
                  <FileText className="h-4 w-4 shrink-0 text-muted-foreground" />
                  <span className="min-w-0 truncate" title={d.title}>{d.title}</span>
                  <span className="flex shrink-0 items-center gap-1 text-xs text-muted-foreground">
                    {d.language.toUpperCase()} <ExternalLink className="h-3.5 w-3.5" />
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </section>
  );
}
