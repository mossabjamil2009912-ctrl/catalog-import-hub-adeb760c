import { createFileRoute } from "@tanstack/react-router";
import { AssistantWidget } from "@/components/AssistantWidget";

// Full-screen assistant for embedding in partner apps (iframe with allow="microphone").
export const Route = createFileRoute("/embed/assistant")({
  head: () => ({ meta: [{ title: "المساعد الذكي" }, { name: "robots", content: "noindex" }] }),
  component: EmbedAssistant,
});

function EmbedAssistant() {
  return <AssistantWidget embedded />;
}
