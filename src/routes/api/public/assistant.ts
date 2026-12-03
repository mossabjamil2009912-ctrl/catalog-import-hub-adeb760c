import { createFileRoute } from "@tanstack/react-router";
import { cleanMsgs, runAssistant } from "@/lib/catalog.functions";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "content-type",
};

// In-memory per-IP rate limit (best effort per worker) to protect AI credits.
const hits = new Map<string, number[]>();
function limited(ip: string) {
  const now = Date.now();
  const list = (hits.get(ip) ?? []).filter((t) => now - t < 60_000);
  list.push(now);
  hits.set(ip, list);
  if (hits.size > 5000) hits.clear();
  return list.length > 20;
}

// Public endpoint so copies of the app hosted elsewhere can use the assistant.
// Only answers questions from public catalog content; returns no private data.
export const Route = createFileRoute("/api/public/assistant")({
  server: {
    handlers: {
      OPTIONS: async () => new Response(null, { headers: cors }),
      POST: async ({ request }) => {
        const ip = request.headers.get("cf-connecting-ip") ?? request.headers.get("x-forwarded-for") ?? "anon";
        if (limited(ip)) return Response.json({ error: "too many requests" }, { status: 429, headers: cors });
        let body: unknown;
        try {
          body = await request.json();
        } catch {
          return Response.json({ error: "bad request" }, { status: 400, headers: cors });
        }
        const data = cleanMsgs(body as { messages?: { role: "user" | "assistant"; content: string }[] });
        if (!data.messages.length) return Response.json({ error: "empty" }, { status: 400, headers: cors });
        const res = await runAssistant(data, new URL(request.url).origin);
        return Response.json(res, { headers: cors });
      },
    },
  },
});
