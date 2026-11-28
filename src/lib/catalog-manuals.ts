type ManualCatalog = { title: string; keywords: string };

export const isManual = (catalog: ManualCatalog) =>
  /دليل|manual/i.test(`${catalog.title} ${catalog.keywords}`);

export function filterManualVisibility<T extends ManualCatalog>(catalogs: T[], manualTab: boolean): T[] {
  return catalogs.filter((catalog) => isManual(catalog) === manualTab);
}