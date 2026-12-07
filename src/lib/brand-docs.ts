export const DOC_TYPES = [
  { id: "datasheet", label: "Datasheets" },
  { id: "manual", label: "User Manuals" },
  { id: "guide", label: "Installation Guides" },
  { id: "compatibility", label: "Compatibility Lists" },
  { id: "certificate", label: "Certificates" },
] as const;
// Pylontech publishes no separate warranty or firmware files, so they have no button.
export type DocType = (typeof DOC_TYPES)[number]["id"] | "warranty" | "firmware";

export type BrandDoc = { id: string; doc_type: string; product: string; title: string; language: string; url: string; asset_url?: string; cover?: string | null; verified_full_manual?: boolean; supported_models?: string[]; page_count?: number; source_page?: string };

/** Once reviewed manuals exist, do not mix in unrelated company models or quick guides. */
export function reviewedManualsOnly(docs: BrandDoc[]): BrandDoc[] {
  if (!docs.some((d) => d.verified_full_manual)) return docs;
  return docs.filter((d) => d.doc_type !== "manual" || d.verified_full_manual === true);
}

/** In-app copy first; the manufacturer link is the fallback. */
export const docFile = (d: BrandDoc) => d.asset_url ?? d.url;

/** Docs of one type, optionally one product. */
export function docsFor(docs: BrandDoc[], type: string, product: string | null): BrandDoc[] {
  return sortDocs(docs.filter((d) => d.doc_type === type && (!product || d.product === product)));
}

/** Products that have docs of this type; "General" last. */
export function productsFor(docs: BrandDoc[], type: string): string[] {
  return [...new Set(docs.filter((d) => d.doc_type === type).map((d) => d.product))].sort(
    (a, b) => Number(a === "General") - Number(b === "General") || a.localeCompare(b),
  );
}

// Pylontech download-center categories: 134 Product Portfolio, 128 Operation Manual, 136 Compatible Product, 135 Safety Certification.
export function classifyPylontechDoc(typeId: string, title: string): DocType {
  if (typeId === "136" || /compatib/i.test(title)) return "compatibility";
  if (typeId === "134") return "datasheet";
  if (typeId === "135") return /warranty|sds|msds/i.test(title) ? "warranty" : "certificate";
  if (/firmware|software/i.test(title)) return "firmware";
  return /install|quick|menual|manul/i.test(title) ? "guide" : "manual";
}

const PRODUCTS: [RegExp, string][] = [
  [/force[\s_-]*h3x/i, "Force H3X"], [/force[\s_-]*h3/i, "Force H3"], [/force[\s_-]*h1/i, "Force H1"],
  [/force[\s_-]*h2/i, "Force H2"], [/force[\s_-]*l1|force[\s_-]*l2/i, "Force L1/L2"], [/p-combiner/i, "Force P-Combiner"],
  [/fidus.*max/i, "Fidus Max"], [/fidus.*pro/i, "Fidus Pro"], [/fidus.*plus/i, "Fidus Plus"], [/fidus/i, "Fidus"],
  [/reefmagic/i, "ReefMagic"], [/us\s?5000/i, "US5000"], [/us\s?3000/i, "US3000"], [/us\s?2000/i, "US2000"],
  [/up\s?5000/i, "UP5000"], [/up\s?2500/i, "UP2500"], [/uf\s?5000/i, "UF5000"], [/pelio/i, "Pelio"],
  [/lv[\s-]*hub/i, "LV-Hub"], [/li[\s-]*power/i, "Li Power"], [/phantom/i, "Phantom-S"],
  [/m1c/i, "PowerCube M1C"], [/m3a\s?180|m2a\s?180/i, "PowerCube M3A180"], [/m3a\s?100|m3a/i, "PowerCube M3A100"],
  [/m2a/i, "PowerCube M2A"], [/powercube[\s-]*m5|-m5\b|\bm5\b/i, "PowerCube M5"], [/m1/i, "PowerCube M1"],
  [/h1\s?h2|h1|h2/i, "PowerCube H1/H2"], [/x1\s?x2|x1|xh/i, "PowerCube X1/X2"], [/mbms|m-bms/i, "PowerCube BMS"],
  [/a100-hy-plus/i, "A100-HY-PLUS"], [/a100-hy/i, "A100-HY"], [/a100-omni/i, "A100-OMNI"], [/a300/i, "A300-HY"],
  [/a329/i, "A329-BAT"], [/l260/i, "L260-OMNI"], [/l417/i, "L417-BAT"], [/l520/i, "L520-OMNI"],
  [/a1000/i, "A1000-OMNI"], [/a2000/i, "A2000-OMNI"], [/a2900/i, "A2900-OMNI"], [/l2200/i, "L2200-OMNI"],
  [/l3300-omni/i, "L3300-OMNI"], [/l3300/i, "L3300-BAT"], [/l5000/i, "L5000-BAT"], [/\bm9\b|-m9-/i, "PyOcean M9"],
  [/rv12100|rt12100/i, "RV/RT12100"], [/ar500/i, "AR500 Plus"], [/ma500/i, "MA500"], [/battery module/i, "Battery Module"],
];
export function pylontechProduct(title: string): string {
  return PRODUCTS.find(([re]) => re.test(title))?.[1] ?? "General";
}

/** English first, then by product and title. */
export function sortDocs<T extends { language: string; product: string; title: string }>(docs: T[]): T[] {
  return [...docs].sort(
    (a, b) => Number(a.language !== "en") - Number(b.language !== "en") || a.product.localeCompare(b.product) || a.title.localeCompare(b.title),
  );
}
