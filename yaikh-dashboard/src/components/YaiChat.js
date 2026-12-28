import React, { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";
import { closeCover, openCover } from "./ExperienceCover";
import "./YaiChat.css";

/* The one Yai chat, the same as on yaikh.com: the page /yai-chat (yaikh-com/components/chat-bubble.tsx) in a frame, on
   every page of the demo. Open or closed, and the conversation, carry over from the homepage and back, because both use
   this tab's sessionStorage. The department PAs keep their own panels: they answer from the factory's records.
   `lang`: the demo's language code. `left`: the right side is taken by a PA.
   Yai guides: the frame posts { type: "yai-chat:go", href } and this moves the demo there. */
const OPEN = "yai-site-chat-open"; // same key as chat-bubble.tsx
const read = (key) => { try { return sessionStorage.getItem(key); } catch (e) { return null; } };
// Refreshing the demo starts the chat again from its greeting, as on yaikh.com.
try { if (performance.getEntriesByType("navigation")[0]?.type === "reload") sessionStorage.removeItem("yai-site-chat-4"); } catch (e) { /* no storage */ }

const CODE = { km: "km", zh: "zh", vi: "vi" }; // the chat has no Filipino or Malay screen: there it follows the computer

export default function YaiChat({ lang, left }) {
  const navigate = useNavigate();
  const [open, setOpen] = useState(() => read(OPEN) === "1");
  const [loaded, setLoaded] = useState(open); // stays in the page after the first open, so nothing is lost on close
  const [sheet, setSheet] = useState(open); // phones only (CSS)
  const button = useRef(null);
  const code = CODE[lang];
  const src = `/yai-chat${code ? `?lang=${code}` : ""}`;

  useEffect(() => { try { sessionStorage.setItem(OPEN, open ? "1" : "0"); } catch (e) { /* no storage */ } }, [open]);

  useEffect(() => {
    const go = (href) => {
      if (!/^\/(?!\/)/.test(href)) return; // pages of this site only
      if (!href.startsWith("/experience")) { window.location.assign(href); return; }
      const url = new URL(href, window.location.origin);
      if (url.searchParams.get("cover") === "1") { openCover(); return; }
      closeCover();
      navigate(url.pathname.replace(/^\/experience\/?/, "/"));
      if (url.hash === "#devices") setTimeout(() => document.querySelector(".apps-devices")?.scrollIntoView({ behavior: "smooth" }), 500);
    };
    const onMessage = (e) => {
      if (e.origin !== window.location.origin) return;
      const type = e.data?.type;
      if (type === "yai-chat:close") { setOpen(false); setSheet(false); setTimeout(() => button.current?.focus(), 0); }
      if (type === "yai-chat:go") { setSheet(true); go(String(e.data.href || "")); }
      if (type === "yai-chat:back") navigate(-1);
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [navigate]);

  if (window.self !== window.top) return null; // the demo itself shown in a frame
  const side = left ? " is-left" : "";
  // On <body>, like the presentation (ExperienceCover.js): inside the page nothing can sit in front of that.
  return createPortal(
    <>
      {!open && (
        <button ref={button} type="button" className={`yai-chat-button${side}`} onClick={() => { setLoaded(true); setOpen(true); }} aria-label="Yai chat" title="Yai">
          <img src="/images/yai-mark.svg" alt="" draggable={false} />
        </button>
      )}
      {loaded && <iframe key={src} src={src} title="Yai chat" className={`yai-chat-frame${side}${open ? " is-open" : ""}${sheet ? " is-sheet" : ""}`} />}
    </>,
    document.body,
  );
}
