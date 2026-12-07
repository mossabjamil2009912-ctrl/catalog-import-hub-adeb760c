import { classifyPylontechDoc, pylontechProduct } from "../src/lib/brand-docs";
const res = await fetch("https://en.pylontech.com.cn/prod-api/api/service/downloadInfo?pageNum=1&pageSize=1000&fileName&id=all", {
  headers: { languages: "en", referer: "https://en.pylontech.com.cn/service/downloads", "user-agent": "Mozilla/5.0" },
});
const rows: { fileName: string; file: string; downloadTypeId: string }[] = (await res.json()).data.rows;
const docs = rows.map((r, i) => {
  const title = r.fileName.replace(/_\d{13}$/, "").trim();
  return {
    id: `pylontech-${i}`,
    doc_type: classifyPylontechDoc(r.downloadTypeId, title),
    product: pylontechProduct(title),
    title,
    language: /^ES-/i.test(title) ? "es" : "en",
    url: "https://global-site.oss-eu-central-1.aliyuncs.com" + encodeURI(r.file.replace(/^\/profile/, "")),
  };
});
await Bun.write("public/brand-docs/pylontech.json", JSON.stringify(docs));
console.log("saved", docs.length);
