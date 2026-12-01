import { describe, expect, it } from "vitest";
import { iframeResponsePolicy } from "../lib/response-policy";

describe("iframe response policy", () => {
  it("sets SameSite=None, Secure and Path=/ on each cookie while retaining HttpOnly", () => {
    const headers = new Headers();
    headers.append("set-cookie", "session=example; HttpOnly; SameSite=Lax; Path=/auth");
    headers.append("set-cookie", "other=value; SameSite=Strict; Max-Age=3600");
    const response = iframeResponsePolicy(new Response("ok", { headers }));
    expect(response.headers.getSetCookie()).toEqual([
      "session=example; HttpOnly; SameSite=None; Secure; Path=/",
      "other=value; Max-Age=3600; SameSite=None; Secure; Path=/",
    ]);
    expect(response.headers.get("cache-control")).toBe("no-store");
  });

  it("prevents cached public HTML and JSON without introducing any session cookie", () => {
    for (const type of ["text/html", "application/json", "text/x-tss"]) {
      const response = iframeResponsePolicy(new Response("public", { headers: { "content-type": type, "cache-control": "public, max-age=3600" } }));
      expect(response.headers.get("cache-control")).toBe("no-store");
      expect(response.headers.getSetCookie()).toEqual([]);
    }
  });
});