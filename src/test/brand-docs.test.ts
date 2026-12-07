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
