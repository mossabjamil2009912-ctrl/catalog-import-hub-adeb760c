// Keeps the language tab rule in one place so it can be tested: the button only
// ever holds "ar" or "en", and each one shows only the catalogs written in that
// language. Anything else falls back to Arabic, the site's default language.
export function filterByLang<T extends { language: string }>(list: T[], lang: string): T[] {
  const wanted = lang === "en" ? "en" : "ar";
  return list.filter((c) => c.language === wanted);
}
