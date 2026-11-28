import { createFileRoute } from "@tanstack/react-router";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "content-type",
};
const MAX = 8 * 1024 * 1024;

// Public: turns a short voice recording into text for the catalog assistant.
export const Route = createFileRoute("/api/public/transcribe")({
  server: {
    handlers: {
      OPTIONS: async () => new Response(null, { headers: cors }),
      POST: async ({ request }) => {
        const buf = await request.arrayBuffer();
        if (!buf.byteLength || buf.byteLength > MAX)
          return Response.json({ error: "bad audio" }, { status: 400, headers: cors });
        const type = request.headers.get("content-type") || "audio/webm";
        try {
          const { transcribeAudio } = await import("@lovable.dev/ai-gateway");
          const ext = type.includes("mp4") ? "m4a" : type.includes("ogg") ? "ogg" : type.includes("wav") ? "wav" : "webm";
          const file = new File([buf], `voice.${ext}`, { type });
          const res = await transcribeAudio({ model: "openai/gpt-transcribe", file, language: "ar", response_format: "json" });
          const text = typeof res === "string" ? res : (res as { text?: string }).text ?? "";
          const raw = text.trim();
          if (!raw) return Response.json({ text: "" }, { headers: cors });
          let clean = raw;
          try {
            const { generateChatCompletion } = await import("@lovable.dev/ai-gateway");
            const r = await generateChatCompletion({
              model: "google/gemini-3-flash-preview",
              reasoning_effort: "minimal",
              messages: [
                {
                  role: "system",
                  content:
                    "You rewrite a voice transcript (often Arabic dialect, noisy) into the clean question the speaker MEANS, for a solar-products catalog assistant (inverters, batteries, panels; brands: Deye, Solis, Pylontech, Suntech, HiTHIUM, Li Power, FIDUS). Remove fillers, greetings and repetition; fix misheard brands, model numbers and technical terms (e.g. 'ام بي بي تي' -> MPPT, 'كيلو' -> kW/kWh as context implies). Keep the speaker's language. Do NOT answer the question. Output only the rewritten question.",
                },
                { role: "user", content: raw },
              ],
            });
            const out = (r as { choices?: { message?: { content?: string } }[] }).choices?.[0]?.message?.content?.trim();
            if (out) clean = out;
          } catch (e) {
            console.error("transcribe-clean", e);
          }
          return Response.json({ text: clean }, { headers: cors });
        } catch (e) {
          console.error("transcribe", e);
          return Response.json({ error: "failed" }, { status: 500, headers: cors });
        }
      },
    },
  },
});
