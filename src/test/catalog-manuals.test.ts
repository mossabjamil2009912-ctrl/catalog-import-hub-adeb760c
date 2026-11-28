import { describe, expect, it } from "vitest";
import { filterManualVisibility, isManual } from "@/lib/catalog-manuals";
import { CATALOG_BRANDS, matchesCatalogBrand } from "@/lib/catalog-brands";
import catalogs from "./fixtures/catalog-brand-rows.json";

describe("manual tab exclusivity", () => {
  it("keeps all 8 manuals exclusively in User Manual", () => {
    const manuals = filterManualVisibility(catalogs, true);
    expect(manuals).toHaveLength(8);
    expect(manuals.every(isManual)).toBe(true);
  });

  it("excludes every manual from All and every brand tab", () => {
    const products = filterManualVisibility(catalogs, false);
    expect(products).toHaveLength(57);
    expect(products.some(isManual)).toBe(false);
    for (const brand of CATALOG_BRANDS) {
      expect(products.filter((catalog) => matchesCatalogBrand(catalog, brand)).some(isManual)).toBe(false);
    }
  });
});