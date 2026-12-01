// Cookie attributes help eligible browsers; they cannot override third-party blocking.
export function iframeResponsePolicy(response: Response): Response {
  const headers = new Headers(response.headers);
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