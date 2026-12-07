import { describe, expect, it } from "vitest";
import { classifyPylontechDoc, pylontechProduct, sortDocs } from "@/lib/brand-docs";

describe("Pylontech documents", () => {
  it("maps official categories to document buttons", () => {
    expect(classifyPylontechDoc("134", "US 5000 Spec")).toBe("datasheet");
    expect(classifyPylontechDoc("136", "Compatibility List Ver.2.46")).toBe("compatibility");
    expect(classifyPylontechDoc("135", "Force-H1-UL1973")).toBe("certificate");
    expect(classifyPylontechDoc("128", "RESS-Installation Manual-US5000")).toBe("guide");
    expect(classifyPylontechDoc("128", "US3000 Operation Manual (V2.3)")).toBe("manual");
  });
  it("groups by product", () => {
    expect(pylontechProduct("Force_H3X_HY_1P_Series_User_Manual")).toBe("Force H3X");
    expect(pylontechProduct("EN-SD-250519-Force H3-Spec")).toBe("Force H3");
  });
  it("lists English documents first", () => {
    const out = sortDocs([
      { language: "es", product: "A", title: "a" },
      { language: "en", product: "B", title: "b" },
    ]);
    expect(out[0]?.language).toBe("en");
  });
});

import { DOC_TYPES, docsFor, productsFor } from "@/lib/brand-docs";
import { pickBrandDocs } from "@/lib/catalog-send";
const sample = [
  { id: "a", doc_type: "certificate", product: "US5000", title: "US5000 IEC 62619", language: "en", url: "u", asset_url: "/x/a.pdf" },
  { id: "b", doc_type: "guide", product: "US5000", title: "US5000 Installation", language: "en", url: "u" },
  { id: "c", doc_type: "certificate", product: "General", title: "CE", language: "en", url: "u" },
];
describe("Pylontech buttons", () => {
  it("has exactly the five document buttons and no All", () => {
    expect(DOC_TYPES.map((t) => t.id)).toEqual(["datasheet", "manual", "guide", "compatibility", "certificate"]);
  });
  it("filters by type and product, General last", () => {
    expect(docsFor(sample, "certificate", "US5000").map((d) => d.id)).toEqual(["a"]);
    expect(productsFor(sample, "certificate")).toEqual(["US5000", "General"]);
  });
  it("assistant sends the requested official document", () => {
    expect(pickBrandDocs(sample, "ارسل شهادة us5000")[0]?.pdf).toBe("/x/a.pdf");
    expect(pickBrandDocs(sample, "ارسل دليل تركيب US 5000")[0]?.id).toBe("b");
    expect(pickBrandDocs(sample, "ارسل كتالوج سوليس")).toEqual([]);
  });
});
