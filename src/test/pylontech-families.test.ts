import { describe, expect, it } from "vitest";
import { docsForPylontechModel, PYLONTECH_FAMILIES, pylontechModel } from "@/lib/pylontech-families";
import manifest from "../../public/brand-docs/pylontech.json";

describe("stocked Pylontech families", () => {
  it("places RV12 batteries together", () => {
    expect(PYLONTECH_FAMILIES.find((f) => f.id === "rv12")?.models).toEqual(["RV12100CH", "RV12200", "RV12314"]);
  });
  it("places the three residential batteries together", () => {
    expect(PYLONTECH_FAMILIES.find((f) => f.id === "residential")?.models).toEqual(["UF5000", "Fidus 5.12kWh", "Fidus Plus 16kWh"]);
  });
  it("keeps ReefMagic separate", () => {
    expect(PYLONTECH_FAMILIES.find((f) => f.id === "reefmagic")?.models).toEqual(["ReefMagic"]);
  });
  it("places the four PowerCube models together", () => {
    expect(PYLONTECH_FAMILIES.find((f) => f.id === "powercube")?.models).toEqual(["M1C", "M1D", "M5A-64", "M5A-180"]);
  });
  it("places the two hybrid systems together", () => {
    expect(PYLONTECH_FAMILIES.find((f) => f.id === "hybrid")?.models).toEqual(["A300-HY", "L260-HY"]);
  });
  it("covers exactly 13 models once across five families", () => {
    const models = PYLONTECH_FAMILIES.flatMap((f) => [...f.models]);
    expect(PYLONTECH_FAMILIES).toHaveLength(5);
    expect(models).toHaveLength(13);
    expect(new Set(models).size).toBe(13);
  });
  it("matches multilingual catalog titles and exact model aliases", () => {
    expect(pylontechModel("بايلونتك فيدوس بلس 16kWh")).toBe("Fidus Plus 16kWh");
    expect(pylontechModel("Pylontech M1-C Manual")).toBe("M1C");
    expect(pylontechModel("PowerCube-M5A-180")).toBe("M5A-180");
  });
  it("never substitutes nearby company products", () => {
    for (const text of ["L260-OMNI", "RV12100", "Fidus Pro", "Fidus Max", "PowerCube M1", "PowerCube M3A180", "US5000"]) {
      expect(pylontechModel(text)).toBeNull();
    }
    expect(docsForPylontechModel([{ id: "wrong", title: "L260-OMNI manual", product: "L260-HY", doc_type: "manual", language: "en", url: "file.pdf" }], "L260-HY")).toEqual([]);
  });
  it("associates reviewed Fidus manuals through verified supported models", () => {
    expect(docsForPylontechModel(manifest, "Fidus 5.12kWh").filter((d) => d.verified_full_manual).map((d) => d.supported_models)).toEqual([["FB-L-5.12", "FB-L-5.12-B"]]);
    expect(docsForPylontechModel(manifest, "Fidus Plus 16kWh").filter((d) => d.verified_full_manual).map((d) => d.supported_models)).toEqual([["FB-L-16", "FB-L-16-Pro"]]);
  });
});