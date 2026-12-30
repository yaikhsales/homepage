"use client";

/* The one Yai of the website. It sits in app/layout.tsx, above the pages, so going from menu to menu never closes it.
 * Not on the access-code portals, during a mock exam, on pages made for printing or a factory pad, or inside a frame (the demo's
 * presentation shows some pages in one). The demo has the same chat: yaikh-dashboard/src/components/YaiChat.js. */
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import ChatBubble from "./chat-bubble";

const WITHOUT = /^\/(admin|plan|strategy|yai-chat|yqms-pad|jobposter|claudecasestudy|claude-exam\/mock)(\/|$)/;

export default function SiteChat() {
  const path = usePathname() || "/";
  const [framed, setFramed] = useState(true);
  useEffect(() => setFramed(window.self !== window.top), []);
  if (framed || WITHOUT.test(path)) return null;
  return <ChatBubble side={path.startsWith("/ai-feed") ? "left" : "right"} />; // the podcast player is on the right there
}
