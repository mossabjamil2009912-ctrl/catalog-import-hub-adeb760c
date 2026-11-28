"""Load reviewed page text into the catalog search index, retaining original PDFs.

Usage: python3 scripts/repair_catalog_text.py /tmp/reviewed-pages.json
The manifest maps catalog UUIDs to [{"page": 1, "content": "..."}].
"""
import json
import os
import sys
import requests


def repair(manifest_path):
    with open(manifest_path, encoding="utf-8") as source:
        catalogs = json.load(source)
    base = os.environ["SUPABASE_URL"] + "/rest/v1/"
    headers = {
        "apikey": os.environ["SUPABASE_SERVICE_ROLE_KEY"],
        "Content-Type": "application/json",
    }
    for catalog_id, pages in catalogs.items():
        if not pages or any(not p["content"].strip() or "\x00" in p["content"] for p in pages):
            raise ValueError("Every reviewed page must have nonempty, null-free text")
        rows = [{"catalog_id": catalog_id, "page": p["page"], "content": p["content"]} for p in pages]
        # Insert first, so a failed upload never destroys the previous index.
        old = requests.get(base + "catalog_chunks", headers=headers,
                           params={"catalog_id": "eq." + catalog_id, "select": "id"}, timeout=60)
        old.raise_for_status()
        uploaded = requests.post(base + "catalog_chunks", headers=headers, json=rows, timeout=60)
        uploaded.raise_for_status()
        old_ids = [r["id"] for r in old.json()]
        if old_ids:
            removed = requests.delete(base + "catalog_chunks", headers=headers,
                                      params={"id": "in.(" + ",".join(old_ids) + ")"}, timeout=60)
            removed.raise_for_status()
        removed_profile = requests.delete(base + "catalog_profiles", headers=headers,
                                          params={"catalog_id": "eq." + catalog_id}, timeout=60)
        removed_profile.raise_for_status()
        print(f"Loaded {len(rows)} reviewed pages for {catalog_id}", flush=True)


if __name__ == "__main__":
    repair(sys.argv[1])