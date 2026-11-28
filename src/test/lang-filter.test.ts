import { describe, expect, it } from "vitest";

import { filterByLang } from "@/lib/lang-filter";

const rows = [
  { id: "1", title: "دليل انفرتر", language: "ar" },
  { id: "2", title: "Inverter manual", language: "en" },
  { id: "3", title: "كتالوج بطارية", language: "ar" },
  { id: "4", title: "Battery catalog", language: "en" },
];

describe("language tab", () => {
  it("shows only Arabic catalogs when Arabic is selected", () => {
    expect(filterByLang(rows, "ar").map((r) => r.id)).toEqual(["1", "3"]);
  });

  it("shows only English catalogs when English is selected", () => {
    expect(filterByLang(rows, "en").map((r) => r.id)).toEqual(["2", "4"]);
  });

  it("falls back to Arabic instead of showing both languages", () => {
    expect(filterByLang(rows, "fr").map((r) => r.id)).toEqual(["1", "3"]);
    expect(filterByLang(rows, "").map((r) => r.id)).toEqual(["1", "3"]);
  });
});
