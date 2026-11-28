export const CATALOG_BRANDS = [
  { name: "Suntech", terms: ["suntech", "سانتك"] },
  { name: "Li Power", terms: ["li power", "lipower", "لي باور", "ليو باور", "ليباور", "لايباور", "ليبور", "bz4024"] },
  { name: "Deye", terms: ["deye", "داي"] },
  { name: "Solis", terms: ["solis", "سوليس"] },
  { name: "Pylontech", terms: ["pylontech", "بايلونتك", "powercube"] },
  { name: "HiTHIUM", terms: ["hithium", "هايثيوم", "heroee", "هيرو إي"] },
];

export function matchesCatalogBrand(
  catalog: { title: string; keywords: string },
  brand: { terms: string[] },
) {
  const hay = `${catalog.title} ${catalog.keywords}`.toLowerCase();
  return brand.terms.some((term) => hay.includes(term));
}