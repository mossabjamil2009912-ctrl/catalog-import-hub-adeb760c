import { describe, expect, it } from "vitest";
import { pickAttachments, wantsCatalog } from "@/lib/catalog-send";

const cats = [
  { id: "a", title: "Pylontech M1C" },
  { id: "b", title: "Pylontech M1-C Manual" },
  { id: "c", title: "Solis 50K" },
];

describe("catalog sending", () => {
  it("detects send requests", () => {
    expect(wantsCatalog("ارسل لي دليل M1C")).toBe(true);
    expect(wantsCatalog("send me the Solis catalog")).toBe(true);
    expect(wantsCatalog("mppt سوليس 50")).toBe(false);
  });
  it("prefers the manual when a manual is requested", () => {
    expect(pickAttachments(["a", "b"], cats, "ارسل دليل M1C").map((x) => x.id)).toEqual(["b"]);
  });
  it("prefers the datasheet when a catalog is requested", () => {
    const r = pickAttachments(["b", "a"], cats, "ارسل كتالوج M1C", "https://x.app");
    expect(r[0]?.id).toBe("a");
    expect(r[0]?.pdf).toBe("https://x.app/api/public/file/a");
  });
});
