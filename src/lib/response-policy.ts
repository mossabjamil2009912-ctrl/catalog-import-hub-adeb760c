// Cookie attributes help eligible browsers; they cannot override third-party blocking.
export const EMBED_PARENTS = ["https://conversation-compass-customer-trails.lovable.app"];

export function iframeResponsePolicy(response: Response, pathname = ""): Response {
  const headers = new Headers(response.headers);
  if (pathname.startsWith("/embed/")) {
    headers.set("content-security-policy", `frame-ancestors 'self' ${EMBED_PARENTS.join(" ")} https://*.lovable.app https://*.lovableproject.com`);
    headers.delete("x-frame-options");
  }
  const cookies = headers.getSetCookie();
  if (cookies.length) {
    headers.delete("set-cookie");
    for (const cookie of cookies) {
      const parts = cookie.split(";").map((part) => part.trim());
      const kept = parts.filter((part, index) => index === 0 || !/^(?:samesite|secure|path)(?:=|$)/i.test(part));
      headers.append("set-cookie", [...kept, "SameSite=None", "Secure", "Path=/"].join("; "));
    }
  }
  const type = headers.get("content-type") ?? "";
  if (cookies.length || type.includes("text/html") || type.includes("application/json") || type.includes("text/x-tss")) {
    headers.set("cache-control", "no-store");
  }
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
}