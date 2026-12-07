# Pylontech: all official documents under the brand button (English first)

## Goal
When the user taps **Pylontech**, a row of small sub-buttons appears under it, one per document type. Each sub-button shows that type's documents for every Pylontech product. English documents come first; Arabic copies appear as a secondary option.

## Sub-buttons (shown only when that type has documents; no "All" button)
1. Datasheets (selected by default)
2. User Manuals
3. Installation / Quick Guides
4. Compatibility Lists (inverters)
5. Certificates (IEC, CE, UL, UN38.3)
6. Warranty & Safety (SDS)
7. Firmware / Software notes (if Pylontech publishes them)

## Steps
1. **Inventory**: list every Pylontech product on the official download center (en.pylontech.com.cn/service/downloads) and every document per product, English versions first. Output a table: product, document type, title, language, official link.
2. **Compare with what we have**: match the table against our existing Pylontech items and mark: already present, missing, outdated.
3. **Collect files**: download the missing English PDFs from the official site, check each is a real PDF, store them with the app, and create a small cover thumbnail for each.
4. **Add document type to each item** (datasheet, manual, guide, compatibility, certificate, warranty/SDS, firmware) and link each document to its product model.
5. **Brand sub-buttons**: tapping Pylontech shows the sub-buttons; tapping one filters to that type, grouped by product, English first, with a small "عربي" option where an Arabic copy exists.
6. **Search and assistant**: index the new documents' text so the assistant can answer from them and send them (e.g. "send me the US5000 compatibility list").
7. **Offline saving**: include the new documents in "save all catalogs".
8. **Check**: open each sub-button on mobile, open a document from each type, ask the assistant for one document of each type.

## Technical details
- New column `doc_type` on `catalogs` (text, default `datasheet`) plus `model` for grouping; backfill existing Pylontech rows (Manual titles → `manual`).
- Sub-button row component under the brand bar; filter = brand match (src/lib/catalog-brands.ts) + `doc_type`; state kept in the URL search params.
- Language order: `en` before `ar` within each product group; this is ordering, not hiding (the main language toggle stays as it is).
- New PDFs go to public/catalogs/<id>.pdf with thumbs in public/catalogs/thumbs/<id>.webp; then run scripts/index_catalogs.py chunks|profiles for new rows.
- Tests: filter by brand + type, English-first ordering.

## After Pylontech
Repeat the same steps for Deye, Solis, HiTHIUM, Li Power and Suntech.
