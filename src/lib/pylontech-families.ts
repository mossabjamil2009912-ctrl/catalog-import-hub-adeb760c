import type { BrandDoc } from "@/lib/brand-docs";

export const PYLONTECH_FAMILIES = [
  { id: "rv12", label: "RV12", description: "بطاريات 12V", models: ["RV12100CH", "RV12200", "RV12314"] },
  { id: "residential", label: "البطاريات السكنية", description: "Fidus · UF5000", models: ["UF5000", "Fidus 5.12kWh", "Fidus Plus 16kWh"] },
  { id: "reefmagic", label: "ReefMagic", description: "التخزين المعياري", models: ["ReefMagic"] },
  { id: "powercube", label: "PowerCube", description: "أنظمة الجهد العالي", models: ["M1C", "M1D", "M5A-64", "M5A-180"] },
  { id: "hybrid", label: "الأنظمة الهجينة", description: "أنظمة متكاملة", models: ["A300-HY", "L260-HY"] },
] as const;

export type PylontechFamilyId = (typeof PYLONTECH_FAMILIES)[number]["id"];
export type PylontechModel = (typeof PYLONTECH_FAMILIES)[number]["models"][number];

function normalize(text: string) {
  return text.toLowerCase().replace(/فيدوس/g, "fidus").replace(/بلس/g, "plus").replace(/[^a-z0-9]+/g, " ").trim();
}

/** Exact stocked-model aliases only; neighboring models are not interchangeable. */
export function pylontechModel(text: string): PylontechModel | null {
  const value = normalize(text);
  const patterns: [RegExp, PylontechModel][] = [
    [/\brv\s*12100\s*ch\b/, "RV12100CH"], [/\brv\s*12200\b/, "RV12200"], [/\brv\s*12314\b/, "RV12314"],
    [/\buf\s*5000\b/, "UF5000"],
    [/\bfidus\s*plus\b|\bfb\s*l\s*16\b/, "Fidus Plus 16kWh"],
    [/\bfidus\b(?!\s*(?:pro|plus|max))|\bfb\s*l\s*5\s*12\b/, "Fidus 5.12kWh"],
    [/\breefmagic\b/, "ReefMagic"], [/\bm\s*1\s*c\b/, "M1C"], [/\bm\s*1\s*d\b/, "M1D"],
    [/\bm\s*5\s*a\s*64\b/, "M5A-64"], [/\bm\s*5\s*a\s*180\b/, "M5A-180"],
    [/\ba\s*300\s*hy\b/, "A300-HY"], [/\bl\s*260\s*hy\b/, "L260-HY"],
  ];
  return patterns.find(([pattern]) => pattern.test(value))?.[1] ?? null;
}

export function docsForPylontechModel(docs: BrandDoc[], model: PylontechModel): BrandDoc[] {
  return docs.filter((doc) => {
    if (doc.supported_models?.length) return doc.supported_models.some((name) => pylontechModel(name) === model);
    // Inspect the actual title, not broad manufacturer importer classifications.
    return pylontechModel(doc.title) === model;
  }).map((doc) => ({ ...doc, product: model }));
}