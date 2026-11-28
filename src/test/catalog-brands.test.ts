import { describe, expect, it } from "vitest";
import { CATALOG_BRANDS, matchesCatalogBrand } from "@/lib/catalog-brands";
import catalogs from "./fixtures/catalog-brand-rows.json";

describe("catalog brand distribution", () => {
  it("includes all 7 Li Power catalogs: 2 Arabic and 5 English", () => {
    const brand = CATALOG_BRANDS.find((item) => item.name === "Li Power");
    if (!brand) throw new Error("Missing Li Power brand");
    const rows = catalogs.filter((row) => matchesCatalogBrand(row, brand));
    expect(rows).toHaveLength(7);
    expect(rows.filter((row) => row.language === "ar")).toHaveLength(2);
    expect(rows.filter((row) => row.language === "en")).toHaveLength(5);
  });

  it("includes all 9 HiTHIUM catalogs: 5 Arabic and 4 English", () => {
    const brand = CATALOG_BRANDS.find((item) => item.name === "HiTHIUM");
    if (!brand) throw new Error("Missing HiTHIUM brand");
    const rows = catalogs.filter((row) => matchesCatalogBrand(row, brand));
    expect(rows).toHaveLength(9);
    expect(rows.filter((row) => row.language === "ar")).toHaveLength(5);
    expect(rows.filter((row) => row.language === "en")).toHaveLength(4);
    expect(rows.some((row) => row.title === "بطارية هيرو إي NeoPower 4 G2 الذكية" && row.language === "en")).toBe(true);
  });
});