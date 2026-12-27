"use client";

/* Chat with us — the glowing Yai logo, bottom right, and the same logo under
 * the menu link.
 *
 * The visitor talks to Yai's Ai assistant, answered by the M4 through
 * /api/site-chat. Each message carries the page, the part of it on screen and
 * the site language, so "how much is this?" means what they are looking at.
 * "Talk to a person" keeps the old way: name + message to /api/contact-chat
 * (the Texlink Telegram group), or straight into Telegram.
 *
 * The conversation lives in this browser tab only (sessionStorage).
 */

import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowLeft, Send, UserRound, X } from "lucide-react";
import { LangProvider, useLang } from "@/app/i18n";

type SendState = "idle" | "sending" | "sent" | "error";
type ChatLink = { href: string; label: string };
type Msg = { from: "user" | "yai"; text: string; link?: ChatLink };

/* The public Yai channel — same handle the footer links to. A https://t.me
   link hands straight to the installed Telegram app on phone and desktop,
   and falls back to the web client when there is none. */
const TELEGRAM_URL = "https://t.me/yaikh1";
const STORE = "yai-site-chat";
const SECTIONS = ["product", "journey", "partners", "pricing", "impact", "contact", "join"];

/* Three first questions, by what is on screen. */
const ASK: Record<string, string[]> = {
  pricing: ["price", "pay", "demo"],
  partners: ["partners", "who", "demo"],
  contact: ["who", "demo", "price"],
  "/about": ["who", "partners", "demo"],
  "/subscribe": ["pay", "price", "demo"],
  "/events": ["events", "demo", "who"],
};
const ASK_DEFAULT = ["price", "demo", "start"];

function TelegramGlyph() {
  return (
    <svg viewBox="0 0 496 512" fill="currentColor" className="h-3.5 w-3.5" aria-hidden="true">
      <path d="M248 8C111 8 0 119 0 256s111 248 248 248 248-111 248-248S385 8 248 8zm114 169-41 193c-3 14-12 17-24 11l-62-46-30 29c-3 3-6 6-13 6l5-63 115-104c5-4-1-7-8-3l-142 90-61-20c-13-4-14-13 3-20l239-92c11-4 21 3 17 19z" />
    </svg>
  );
}

function Logo({ size }: { size: number }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src="/images/yai-chat.webp" alt="" width={size} height={size} className="shrink-0 rounded-full object-cover" style={{ width: size, height: size }} draggable={false} />
  );
}

/** The homepage part in the middle of the screen ("" at the top, and on other pages). */
function sectionOnScreen(): string {
  const mid = window.innerHeight / 2;
  for (const id of SECTIONS) {
    const box = document.getElementById(id)?.getBoundingClientRect();
    if (box && box.top <= mid && box.bottom >= mid) return id;
  }
  return "";
}

/** Links and addresses in a reply can be tapped. */
function Text({ text }: { text: string }) {
  const parts = text.split(/((?:https?:\/\/)?(?:www\.)?(?:main\.)?(?:yaikh\.com|t\.me)(?:\/[\w\-/?=#@]*)?|[\w.]+@yaikh\.com)/g);
  return (
    <>
      {parts.map((p, i) =>
        i % 2 ? (
          <a key={i} href={p.includes("@yaikh.com") ? `mailto:${p}` : p.startsWith("http") ? p : `https://${p}`} target="_blank" rel="noopener noreferrer" className="font-semibold text-yai-blue underline underline-offset-2">
            {p}
          </a>
        ) : (
          p
        ),
      )}
    </>
  );
}

export default function ChatBubble({ side = "right" }: { side?: "left" | "right" }) {
  const { t, lang } = useLang();
  const [open, setOpen] = useState(false);
  /* "nav" hangs the panel under the Chat with us link in the header;
     "float" keeps it above the round button at the bottom. */
  const [anchor, setAnchor] = useState<"float" | "nav">("float");
  const [view, setView] = useState<"chat" | "person">("chat");
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [draft, setDraft] = useState("");
  const [typing, setTyping] = useState(false);
  const [note, setNote] = useState("");
  const [asks, setAsks] = useState<string[]>(ASK_DEFAULT);
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const show = useCallback((where: "float" | "nav") => {
    const place = window.location.pathname === "/" ? sectionOnScreen() : window.location.pathname;
    setAsks(ASK[place] ?? ASK_DEFAULT);
    setAnchor(where);
    setView("chat");
    setOpen(true);
  }, []);

  useEffect(() => {
    try {
      const saved = JSON.parse(sessionStorage.getItem(STORE) || "[]");
      if (Array.isArray(saved)) setMsgs(saved.slice(-40));
    } catch {}
  }, []);
  useEffect(() => {
    if (msgs.length) try { sessionStorage.setItem(STORE, JSON.stringify(msgs.slice(-40))); } catch {}
  }, [msgs]);

  /* The header and the mobile menu open this same panel. */
  useEffect(() => {
    const onOpen = (event: Event) => show((event as CustomEvent<{ anchor?: "float" | "nav" }>).detail?.anchor === "nav" ? "nav" : "float");
    window.addEventListener("yai-chat:open", onOpen);
    return () => window.removeEventListener("yai-chat:open", onOpen);
  }, [show]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") setOpen(false); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  useEffect(() => {
    // Not on a phone: the keyboard would cover the greeting and the questions.
    if (open && view === "chat" && window.matchMedia("(pointer: fine)").matches) inputRef.current?.focus();
  }, [open, view]);
  useEffect(() => {
    const box = listRef.current;
    if (box) box.scrollTop = box.scrollHeight;
  }, [msgs, typing, open, view, note]);

  async function say(text: string) {
    const mine = text.trim();
    if (!mine || typing) return;
    const next: Msg[] = [...msgs, { from: "user", text: mine }];
    setMsgs(next);
    setDraft("");
    setNote("");
    setTyping(true);
    const started = Date.now();
    try {
      const path = window.location.pathname;
      const response = await fetch("/api/site-chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: AbortSignal.timeout(58000),
        body: JSON.stringify({ messages: next.slice(-12).map(({ from, text }) => ({ from, text })), path, section: path === "/" ? sectionOnScreen() : "", lang }),
      });
      if (response.status === 429) { setNote(t("chat.limit")); return; }
      const body = await response.json().catch(() => null);
      if (!response.ok || !body?.reply) throw new Error("no reply");
      // An answer that is already known still gets a moment of typing.
      await new Promise((done) => setTimeout(done, Math.max(0, 900 - (Date.now() - started))));
      setMsgs((all) => [...all, { from: "yai", text: String(body.reply), link: body.link }]);
    } catch {
      setNote(t("chat.offline"));
      setMsgs(msgs);
      setDraft(mine);
    } finally {
      setTyping(false);
    }
  }

  const edge = side === "left" ? "left-5" : "right-5";
  return (
    <>
      <button
        type="button"
        onClick={() => (open ? setOpen(false) : show("float"))}
        aria-expanded={open}
        aria-controls="yai-chat-panel"
        aria-label={open ? t("chat.close") : t("chat.open")}
        className={`yai-glow fixed bottom-5 ${edge} z-50 flex h-16 w-16 items-center justify-center overflow-hidden rounded-full bg-yai-orange text-white transition hover:scale-105 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-yai-orange`}
      >
        {open ? <X size={26} /> : <Logo size={64} />}
      </button>

      {open && (
        <div
          id="yai-chat-panel"
          role="dialog"
          aria-label={t("chat.title")}
          className={`fixed z-[60] flex w-[min(24rem,calc(100vw-1.5rem))] flex-col overflow-hidden rounded-2xl border border-white/20 bg-white shadow-2xl ${
            anchor === "nav" ? "right-3 top-[4.5rem] h-[min(34rem,calc(100dvh-6rem))] sm:right-5" : `bottom-24 h-[min(34rem,calc(100dvh-8rem))] ${side === "left" ? "left-3 sm:left-5" : "right-3 sm:right-5"}`
          }`}
        >
          <div className="flex items-center gap-3 bg-yai-navy px-4 py-3 text-white">
            {view === "person" ? (
              <button type="button" onClick={() => setView("chat")} aria-label={t("chat.back")} className="flex h-10 w-10 items-center justify-center rounded-full hover:bg-white/15"><ArrowLeft size={20} /></button>
            ) : (
              <span className="yai-glow rounded-full"><Logo size={40} /></span>
            )}
            <div className="min-w-0 flex-1 leading-tight">
              <div className="font-serif text-lg font-semibold">{view === "person" ? t("chat.person") : "Yai"}</div>
              {view === "chat" && (
                <div className="mt-0.5 flex items-center gap-1.5 text-[12px] text-white/75"><span className="h-2 w-2 rounded-full bg-emerald-400" aria-hidden="true" />{t("chat.ai")}</div>
              )}
            </div>
            <button type="button" onClick={() => setOpen(false)} aria-label={t("chat.close")} className="flex h-9 w-9 items-center justify-center rounded-full text-white/80 transition hover:bg-white/15 hover:text-white"><X size={18} /></button>
          </div>

          {view === "person" ? (
            <PersonForm msgs={msgs} />
          ) : (
            <>
              <div ref={listRef} className="flex-1 space-y-2.5 overflow-y-auto overscroll-contain bg-yai-bg px-3 py-4" aria-live="polite">
                <Bubble from="yai"><Text text={t("chat.hello")} /></Bubble>
                {msgs.length === 0 && !typing && (
                  <div className="flex flex-col items-start gap-2 pl-10 pt-1">
                    {asks.map((q) => (
                      <button key={q} type="button" onClick={() => say(t(`chat.q.${q}`))} className="rounded-full border border-yai-orange/50 bg-white px-3.5 py-2 text-left text-[13.5px] font-semibold text-yai-orange-dark transition hover:bg-yai-orange hover:text-white">
                        {t(`chat.q.${q}`)}
                      </button>
                    ))}
                  </div>
                )}
                {msgs.map((m, i) => (
                  <Bubble key={i} from={m.from}>
                    {m.from === "yai" ? <Text text={m.text} /> : m.text}
                    {/* One way onward, under the newest answer only. */}
                    {m.link && i === msgs.length - 1 && (
                      <a href={m.link.href} onClick={() => { if (m.link?.href.startsWith("/#") && window.innerWidth < 640) setOpen(false); }} className="mt-2 block w-fit rounded-full bg-yai-navy px-3 py-1.5 text-[12.5px] font-bold text-white transition hover:bg-yai-blue">
                        {t(`chat.go.${m.link.label}`)} →
                      </a>
                    )}
                  </Bubble>
                ))}
                {typing && (
                  <Bubble from="yai">
                    <span className="flex h-5 items-center gap-1" role="status" aria-label={t("chat.typing")}>
                      {[0, 1, 2].map((d) => <span key={d} className="yai-dot h-2 w-2 rounded-full bg-yai-navy/60" style={{ animationDelay: `${d * 0.18}s` }} />)}
                    </span>
                  </Bubble>
                )}
                {note && <p className="px-2 text-center text-[12.5px] font-semibold text-red-600" role="alert">{note}</p>}
              </div>

              <form onSubmit={(e) => { e.preventDefault(); say(draft); }} className="flex items-end gap-2 border-t border-yai-border bg-white px-3 pt-2.5">
                <textarea
                  ref={inputRef}
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); say(draft); } }}
                  placeholder={t("chat.type")}
                  aria-label={t("chat.type")}
                  maxLength={800}
                  rows={1}
                  className="max-h-28 min-h-[44px] flex-1 resize-none rounded-2xl border border-yai-border px-3.5 py-2.5 text-[16px] leading-snug text-yai-navy outline-none [field-sizing:content] focus:border-yai-orange sm:text-[14.5px]"
                />
                <button type="submit" disabled={!draft.trim() || typing} aria-label={t("chat.send")} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-yai-orange text-white transition hover:bg-yai-orange/90 disabled:opacity-40"><Send size={18} /></button>
              </form>
              <button type="button" onClick={() => setView("person")} className="flex items-center justify-center gap-1.5 bg-white py-2.5 text-[12.5px] font-semibold text-yai-navy/70 transition hover:text-yai-orange">
                <UserRound size={14} /> {t("chat.person")}
              </button>
            </>
          )}
        </div>
      )}
    </>
  );
}

function Bubble({ from, children }: { from: "user" | "yai"; children: React.ReactNode }) {
  return from === "user" ? (
    <div className="ml-auto w-fit max-w-[82%] whitespace-pre-wrap break-words rounded-2xl rounded-br-md bg-yai-blue px-3.5 py-2 text-[14.5px] leading-relaxed text-white">{children}</div>
  ) : (
    <div className="flex items-end gap-2">
      <Logo size={30} />
      <div className="w-fit max-w-[82%] whitespace-pre-wrap break-words rounded-2xl rounded-bl-md bg-white px-3.5 py-2 text-[14.5px] leading-relaxed text-yai-navy shadow-sm">{children}</div>
    </div>
  );
}

/** Name + message to the team's Telegram group, or open Telegram. */
function PersonForm({ msgs }: { msgs: Msg[] }) {
  const { t } = useLang();
  const [state, setState] = useState<SendState>("idle");
  const [error, setError] = useState("");
  const [attach, setAttach] = useState(true);
  const [form, setForm] = useState({ name: "", message: "", website: "" });
  const set = (key: keyof typeof form) => (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setForm((current) => ({ ...current, [key]: event.target.value }));

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (state === "sending") return;
    setState("sending");
    setError("");
    // The route keeps 2000 characters: the message first, then the newest part of the chat.
    let message = form.message;
    if (attach && msgs.length) {
      const chat = msgs.map((m) => `${m.from === "user" ? "Visitor" : "Yai"}: ${m.text}`).join(" | ");
      message += ` — CHAT WITH YAI: ${chat.slice(-Math.max(0, 1950 - form.message.length))}`;
    }
    try {
      const response = await fetch("/api/contact-chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, message, page: window.location.pathname }),
      });
      const body = await response.json().catch(() => null);
      if (!response.ok || !body?.ok) throw new Error(body?.error || t("chat.failed"));
      setState("sent");
      setForm({ name: "", message: "", website: "" });
    } catch (caught) {
      setState("error");
      setError(caught instanceof Error ? caught.message : t("chat.failed"));
    }
  }

  if (state === "sent") {
    return (
      <div className="flex-1 overflow-y-auto px-5 py-8 text-center">
        <p className="font-semibold text-yai-navy">{t("chat.sentTitle")}</p>
        <p className="mt-2 text-[13px] leading-relaxed text-gray-600">{t("chat.sentBody")}</p>
        <button type="button" onClick={() => setState("idle")} className="mt-4 rounded-full border border-yai-border px-4 py-2 text-[12px] font-bold uppercase tracking-wider text-yai-navy">{t("chat.again")}</button>
      </div>
    );
  }
  return (
    <form onSubmit={submit} className="flex flex-1 flex-col gap-2.5 overflow-y-auto px-5 py-4 text-yai-navy">
      <p className="text-[13px] leading-snug text-gray-600">{t("chat.sub")}</p>
      <input value={form.name} onChange={set("name")} placeholder={t("chat.name")} aria-label={t("chat.name")} maxLength={80} required className="rounded-lg border border-yai-border px-3 py-2 text-[16px] outline-none focus:border-yai-blue sm:text-sm" />
      <textarea value={form.message} onChange={set("message")} placeholder={t("chat.message")} aria-label={t("chat.message")} maxLength={1200} rows={4} required className="resize-none rounded-lg border border-yai-border px-3 py-2 text-[16px] outline-none focus:border-yai-blue sm:text-sm" />
      {msgs.length > 0 && (
        <label className="flex cursor-pointer items-center gap-2 text-[13px] text-gray-700">
          <input type="checkbox" checked={attach} onChange={(e) => setAttach(e.target.checked)} className="h-4 w-4 accent-yai-orange" /> {t("chat.attach")}
        </label>
      )}
      {/* Honeypot — off-screen, never shown to a person. */}
      <input value={form.website} onChange={set("website")} tabIndex={-1} autoComplete="off" aria-hidden="true" className="absolute left-[-9999px] h-0 w-0 opacity-0" />
      {state === "error" && <p className="text-[12px] font-semibold text-red-600">{error}</p>}
      <button type="submit" disabled={state === "sending"} className="mt-1 inline-flex items-center justify-center gap-2 rounded-full bg-yai-orange px-5 py-2.5 text-sm font-bold text-white shadow transition hover:bg-yai-orange/90 disabled:opacity-60">
        {state === "sending" ? t("chat.sending") : <>{t("chat.send")} <Send size={15} /></>}
      </button>
      {/* Straight into the Telegram app for anyone who would rather talk there. */}
      <div className="mt-1 flex items-center gap-2" aria-hidden="true">
        <span className="h-px flex-1 bg-yai-border" />
        <span className="text-[10px] uppercase tracking-[0.2em] text-gray-400">{t("chat.or")}</span>
        <span className="h-px flex-1 bg-yai-border" />
      </div>
      <a href={TELEGRAM_URL} target="_blank" rel="noopener noreferrer" className="inline-flex items-center justify-center gap-2 rounded-full border-2 border-[#2AABEE] px-5 py-2 text-sm font-bold text-[#2AABEE] transition hover:bg-[#2AABEE] hover:text-white">
        <TelegramGlyph /> {t("chat.telegram")}
      </a>
    </form>
  );
}

/** For pages outside the homepage's language provider (About, Subscription, Events, Ai feed). */
export function SiteChat({ side }: { side?: "left" | "right" }) {
  return (
    <LangProvider>
      <ChatBubble side={side} />
    </LangProvider>
  );
}
