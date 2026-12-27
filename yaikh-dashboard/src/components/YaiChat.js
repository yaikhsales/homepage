import React, { useEffect, useRef, useState } from "react";
import "./YaiChat.css";

/* The one Yai chat, the same as on yaikh.com: the page /yai-chat (yaikh-com/components/chat-bubble.tsx) in a frame.
   The conversation carries over from the homepage, because both use this tab's sessionStorage. The department PAs keep
   their own panels: they answer from the factory's records. `lang`: the demo's language code. */
// Refreshing the demo starts the chat again from its greeting, as on yaikh.com.
try { if (performance.getEntriesByType("navigation")[0]?.type === "reload") sessionStorage.removeItem("yai-site-chat-4"); } catch (e) { /* no storage */ }

const CODE = { km: "km", zh: "zh", vi: "vi" }; // the chat has no Filipino or Malay screen: there it follows the computer

export default function YaiChat({ lang, hidden }) {
  const [open, setOpen] = useState(false);
  const [loaded, setLoaded] = useState(false); // stays in the page after the first open, so nothing is lost on close
  const button = useRef(null);
  const code = CODE[lang];
  const src = `/yai-chat${code ? `?lang=${code}` : ""}`;

  useEffect(() => {
    const onMessage = (e) => {
      if (e.origin !== window.location.origin || e.data?.type !== "yai-chat:close") return;
      setOpen(false);
      setTimeout(() => button.current?.focus(), 0);
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, []);
  // Big Brain or the Agent Collective takes the screen: the chat steps aside.
  useEffect(() => { if (hidden) setOpen(false); }, [hidden]);

  if (hidden && !loaded) return null;
  return (
    <>
      {!open && !hidden && (
        <button ref={button} type="button" className="yai-chat-button" onClick={() => { setLoaded(true); setOpen(true); }} aria-label="Yai chat" title="Yai">
          <img src="/images/yai-mark.svg" alt="" draggable={false} />
        </button>
      )}
      {loaded && <iframe key={src} src={src} title="Yai chat" className={`yai-chat-frame${open ? " is-open" : ""}`} />}
    </>
  );
}
