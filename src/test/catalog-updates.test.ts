import { describe, expect, it } from "vitest";
import { updatedCatalogAssets } from "../lib/catalog-updates";
import { filterManualVisibility } from "../lib/catalog-manuals";

describe("official Deye replacements", () => {
  it("replaces exactly the five verified English catalogs, retaining the P model", () => {
    const deye = Object.keys(updatedCatalogAssets).filter((id) => updatedCatalogAssets[id]?.file.includes("/sun-"));
    expect(deye.sort()).toEqual([
      "78857193-e96a-4f60-998d-bc54fded3746",
      "9b16140d-355c-46be-b648-761d89affa5c",
      "7ad01c3a-c7a2-4128-8520-68bc1e89940f",
      "7c638d62-4b67-4356-9eb9-4d6f4523b7c6",
      "9f8b204a-989c-46f0-913e-06a9e7c9dde3",
    ].sort());
    expect(updatedCatalogAssets["7ad01c3a-c7a2-4128-8520-68bc1e89940f"]?.file).toContain("sg02lp1-p-2026.pdf");
  });
  it("leaves all Arabic variants and the already-current English catalogs unchanged", () => {
    for (const id of [
      "723d3bc6-c72c-496e-8d4f-a34edac9d718", "018aaeb8-6416-43eb-8e79-29685b5c487c",
      "edec51d8-3ea8-4507-ae98-d37a6bc344bb", "5a154633-9459-4f68-8ecf-52eee9f3bb2a",
      "01909196-a1e6-464b-82d0-91b45f2d75c9", "6cbe8762-b0f9-4588-9a57-8dc9d79188fe",
      "5cb95848-9bb4-4b31-a5da-483e72bdcc39",
    ]) expect(updatedCatalogAssets[id]).toBeUndefined();
  });
});
describe("official Solis replacements", () => {
  it("replaces all seven Solis catalogs, including both garbled Arabic flyers", () => {
    const solis = Object.values(updatedCatalogAssets).filter((a) => a.file.includes("/s6-"));
    expect(solis).toHaveLength(7);
    expect(updatedCatalogAssets["cccfc6d5-2f1e-482c-85f2-5461aecb4c5f"]?.file).toContain("lb-ar");
    expect(updatedCatalogAssets["84d82139-0ec8-4ef1-beeb-48889b0f5588"]?.file).toContain("lb-ar");
  });
});
describe("official Pylontech replacements", () => {
  it("replaces only the four verified English catalogs, leaving L260-HY and RV12200 as they are", () => {
    const pyl = Object.keys(updatedCatalogAssets).filter((id) => /a300-hy-portfolio|fidus-|uf5000-/.test(updatedCatalogAssets[id]?.file ?? ""));
    expect(pyl.sort()).toEqual(["bab31501-4a68-4e39-8b35-cfbf9d5a8fb0", "62e07397-1ccf-4326-8177-a94653339cff", "4c03ccf8-8362-438f-9960-7acad6a786fe", "4f3dfa42-d0ee-47c5-b0d7-6f7880133ee9"].sort());
    expect(updatedCatalogAssets["697b991a-4f4b-4473-8dd7-25ff476ba366"]).toBeUndefined();
    expect(updatedCatalogAssets["adf98cf5-f4e2-4647-922a-f1c1b0d3770a"]).toBeUndefined();
  });
});
describe("verified HiTHIUM replacement", () => {
  it("uses the official HeroEE 16 file without substituting an unverified NeoPower generation", () => {
    expect(updatedCatalogAssets["d1528d70-22b1-48a9-a908-c6bf3636be6f"]?.file).toContain("heroee16-official-2026.pdf");
    expect(updatedCatalogAssets["e83b044d-435d-4a3e-902a-5384d9dd16c6"]).toBeUndefined();
    expect(updatedCatalogAssets["9d7561de-6eb3-48b2-9840-a1f2784f9289"]).toBeUndefined();
  });
});
describe("verified Suntech updates", () => {
  it("updates the English D66 sheet to 715-735W without replacing Arabic sheets or C72", () => {
    expect(updatedCatalogAssets["ac6af250-c20a-4f85-9227-1d3aa452a4d7"]?.file).toContain("d66-715-735w.pdf");
    for (const id of ["d08b733e-22a8-4fa6-8315-b60ec81b7cf0", "eb69fa0e-d262-4d51-999e-f95225598498", "a6f2a2f1-0870-4c01-b52a-3db11d22251b"]) {
      expect(updatedCatalogAssets[id]).toBeUndefined();
    }
  });
  it("keeps the new global installation manual exclusively in User Manual", () => {
    const manual = { id: "20185a76-07b9-4cb9-aef0-4cd1bc8c0f04", title: "Suntech Global Installation Manual — V2026_EN A0", keywords: "Suntech, installation manual, دليل تركيب" };
    expect(updatedCatalogAssets[manual.id]?.file).toContain("global-installation-manual-2026.pdf");
    expect(filterManualVisibility([manual], true)).toEqual([manual]);
    expect(filterManualVisibility([manual], false)).toEqual([]);
  });
});
