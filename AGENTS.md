<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

- Imported from GitHub repo catalog-whisperer-starlight-shelf; bundled catalog PDFs/covers live in public/catalogs and DB rows point at them with "/catalogs/..." paths; why: works offline and keeps the original files.
- Assistant retrieval is hybrid: AI question-understanding + pgvector embeddings (catalog_chunks.embedding, catalog_profiles) + trigram search + model-number match, fused with RRF (src/lib/rank.ts); why: users ask in any dialect/language and by function or specs. Re-run `scripts/index_catalogs.py chunks|profiles` to fill missing vectors/profiles.
- Serve Android Digital Asset Links as static JSON at public/.well-known/assetlinks.json; why: TWA verification needs a same-origin public file.
- Version corrected bundled cover URLs in the catalog presentation and use the same URL in the viewer; why: previously saved lists and browser caches must not display superseded covers.
- Keep brand aliases and matching in src/lib/catalog-brands.ts; why: the UI and regression tests must use identical multilingual matching rules.
- The language button is a strict two-state toggle (Arabic <-> English) with Arabic as the default; why: the user asked for only the two languages, never a combined "all" view.
- Apply manual visibility through src/lib/catalog-manuals.ts before tab and search filters; why: one shared predicate keeps manual exclusivity consistent and testable.
- Keep replacement PDF/cover asset pointers in src/lib/catalog-updates.ts and key replacement PDF caches by immutable asset URL; why: saved catalog lists, bundled originals and offline caches must not override newer official files.
- PDF downloads validate PDF bytes and fall back to bundled files only when the preferred URL fails; cache fallback files separately and count only confirmed cache writes, so missing imported assets cannot stall or falsely complete bulk saving.
- Import reviewed OCR page text with scripts/repair_catalog_text.py and rebuild missing embeddings/profiles afterward; why: scanned manuals need searchable content without altering their original PDF appearance.
- Grid covers use small WebP thumbnails at public/catalogs/thumbs/<id>.webp (precached by the service worker); regenerate a thumbnail whenever a catalog cover is added or replaced; why: covers must appear instantly and offline.
- Keep iframe/sw=off persistence decisions in embed-context.ts and catalog-snapshot.ts; why: all catalog reads must bypass saved snapshots and PDF caches in embedded contexts.
- Keep app-shell registration disabled and ship public/sw.js as the old worker's one-release kill switch; why: returning visitors must evict stale HTML without deleting messaging caches or standalone saved PDFs.
- Apply cookie attributes and dynamic no-store headers in response-policy.ts at the server boundary; why: embedded public reads stay cookie-independent while existing authenticated functions retain validated Bearer middleware.
- Partner apps embed the assistant via /embed/assistant (frame-ancestors set in response-policy.ts) or POST /api/public/assistant; "send catalog" intent and attachment picking live in src/lib/catalog-send.ts; why: one tested rule set for in-app, embedded and API answers.
- Official brand documents (Pylontech): list in public/brand-docs/<brand>.json (refresh with `bun scripts/import_pylontech_docs.ts`, then `python scripts/fetch_pylontech_files.py` + lovable-assets batch upload); each doc has asset_url (in-app copy, pointer in src/assets/brand-docs/<brand>/) and cover (public/brand-docs/thumbs); the manufacturer url is the fallback. Type/product rules in src/lib/brand-docs.ts, assistant picking in catalog-send.ts pickBrandDocs; why: files must open and save in-app like catalogs.
- Preserve reviewed manual entries and their supported_models when refreshing manufacturer imports; reviewedManualsOnly selects the verified full-manual set for the manual view, so broad manufacturer classifications cannot substitute a different model's guide.
- PDF pages use one tab-lifetime Blob URL from the bundled worker source; reopening a saved document must not depend on fetching a fresh worker over the network.
- Keep stocked-family model aliases and exact document association in src/lib/pylontech-families.ts; why: family/model selection must use the same tested matching rules for catalogs and documents without substituting neighboring models.
