import { createFileRoute } from "@tanstack/react-router";
import { AssistantWidget } from "@/components/AssistantWidget";

// Full-screen assistant for embedding in partner apps (iframe with allow="microphone").
export const Route = createFileRoute("/embed/assistant")({
  head: () => ({ meta: [
    { title: "مساعد مكتبة الكتالوجات — نافذة المحادثة" },
    { name: "description", content: "اسأل مساعد مكتبة الكتالوجات عن منتجاتك واطلب ملفاتها ووثائقها." },
    { property: "og:title", content: "مساعد مكتبة الكتالوجات — نافذة المحادثة" },
    { property: "og:description", content: "محادثة مباشرة للاستفسار عن المنتجات وطلب كتالوجاتها ووثائقها." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
    { name: "robots", content: "noindex" },
  ] }),
  component: EmbedAssistant,
});

function EmbedAssistant() {
  return <AssistantWidget embedded />;
}
