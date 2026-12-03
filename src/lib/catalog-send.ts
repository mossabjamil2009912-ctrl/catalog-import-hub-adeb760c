// Detects "send me the catalog/manual" requests and picks which catalogs to attach.
export type CatalogAttachment = { id: string; title: string; cover: string; pdf: string; view: string };

const SEND = /(?:ارسل|أرسل|إرسل|ارسال|إرسال|ابعث|ابعت|ابغى|ابغي|أبغى|اريد|أريد|عطني|اعطني|أعطني|هات|نزل|نزّل|حمل|حمّل|send|share|give|download)/i;
const DOC = /(?:كتالوج|كاتلوج|كتلوج|دليل|مانيوال|ملف|pdf|داتا ?شيت|catalog(?:ue)?|manual|datasheet|brochure|file)/i;

export function wantsCatalog(text: string): boolean {
  return DOC.test(text) && (SEND.test(text) || /^\s*(?:كتالوج|دليل|catalog|manual)\b/i.test(text));
}

export function wantsManual(text: string): boolean {
  return /(?:دليل|مانيوال|manual|تركيب|استخدام|تشغيل)/i.test(text);
}

/** Picks up to 3 catalogs from ranked ids, preferring manuals when the user asked for one. */
export function pickAttachments(
  rankedIds: string[],
  cats: { id: string; title: string }[],
  text: string,
  origin = "",
): CatalogAttachment[] {
  const byId = new Map(cats.map((c) => [c.id, c]));
  const ranked = rankedIds.map((id) => byId.get(id)).filter((c): c is { id: string; title: string } => !!c);
  const isManual = (t: string) => /manual|دليل/i.test(t);
  const want = wantsManual(text);
  const preferred = ranked.filter((c) => isManual(c.title) === want);
  const list = (preferred.length ? preferred : ranked).slice(0, 3);
  return list.map((c) => ({
    id: c.id,
    title: c.title,
    cover: `${origin}/catalogs/thumbs/${c.id}.webp`,
    pdf: `${origin}/api/public/file/${c.id}`,
    view: `${origin}/catalog/${c.id}`,
  }));
}
