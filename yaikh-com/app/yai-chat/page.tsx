import type { Metadata } from "next";
import { LangProvider } from "@/app/i18n";
import ChatBubble from "@/components/chat-bubble";

/* The Yai chat on a page of its own. The demo (/experience) shows it in a frame, so the site and the demo have one
 * assistant. Closing it posts { type: "yai-chat:close" } to the page around it. ?lang=km picks the language. */
export const metadata: Metadata = { title: "Yai chat", robots: { index: false, follow: false } };

export default function YaiChatPage() {
  return (
    <LangProvider>
      <ChatBubble embed />
    </LangProvider>
  );
}
