"""Download Pylontech official PDFs, validate, render a WebP cover, extract text.
Output: /tmp/bd/pdf/<id>.pdf, public/brand-docs/thumbs/<id>.webp, /tmp/bd/text/<id>.txt, /tmp/bd/status.json"""
from urllib.parse import unquote
import json, os, sys, concurrent.futures as cf, requests, pypdfium2 as pdfium
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
docs = json.load(open(f"{ROOT}/public/brand-docs/pylontech.json"))
os.makedirs("/tmp/bd/pdf", exist_ok=True); os.makedirs("/tmp/bd/text", exist_ok=True)
thumbs = f"{ROOT}/public/brand-docs/thumbs"; os.makedirs(thumbs, exist_ok=True)
def work(d):
    p = f"/tmp/bd/pdf/{d['id']}.pdf"
    try:
        if not (os.path.exists(p) and open(p, "rb").read(5) == b"%PDF-"):
            for u in (d["url"], unquote(d["url"])):
                r = requests.get(u, timeout=120)
                if r.ok: break
            r.raise_for_status()
            if not r.content.startswith(b"%PDF-"): return d["id"], "not-pdf"
            open(p, "wb").write(r.content)
        return d["id"], "downloaded"
    except Exception as e:
        return d["id"], f"error: {e}"[:200]

def render(d):
    p = f"/tmp/bd/pdf/{d['id']}.pdf"
    try:
        try: pdf = pdfium.PdfDocument(p)
        except Exception: return d["id"], "ok-nocover"
        try:
            img = pdf[0].render(scale=0.6).to_pil().convert("RGB"); img.thumbnail((320, 440))
            img.save(f"{thumbs}/{d['id']}.webp", "WEBP", quality=70)
        except Exception: pass
        try: txt = "\n\f".join(pdf[i].get_textpage().get_text_range() for i in range(min(len(pdf), 30)))
        except Exception: txt = ""
        open(f"/tmp/bd/text/{d['id']}.txt", "w").write(txt)
        return d["id"], "ok"
    except Exception as e:
        return d["id"], f"error: {e}"[:200]
with cf.ThreadPoolExecutor(8) as ex: res = dict(ex.map(work, docs))
for d in docs:  # PDFium is not thread-safe
    if res[d["id"]] == "downloaded": res[d["id"]] = render(d)[1]
json.dump(res, open("/tmp/bd/status.json", "w"), indent=1)
print({k: sum(1 for v in res.values() if v.startswith("ok") == (k == "ok")) for k in ("ok", "fail")})
