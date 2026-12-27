"use client";

/* The Yai assistant on yaikh.com and in the demo: ONE glowing Yai at the bottom right. "Chat with us" opens the same panel.
 *
 * - A conversation, no menu: Yai greets and asks, the visitor writes, every answer is written out live (yai-chat/answer.tsx).
 *   Links to the demo, the price table and the form appear only inside an answer that is about them.
 * - Opens in the language of the visitor's computer or phone; a flag on the site or the picker in the panel changes it.
 * - Known questions are answered at once from lib/yai-catalog.ts. Everything else goes to the M4 through /api/site-chat,
 *   with the page and the part of it on screen, so "how much is this?" means what the visitor is looking at.
 * - "Talk to a person" sends a message to the team's Telegram group (/api/contact-chat) when the visitor presses Send.
 * The conversation lives in this browser tab only (sessionStorage): it follows the visitor from page to page. "New chat",
 * and refreshing the page, start again from the greeting. */
import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowRight, ArrowUp, Check, Copy, Maximize2, Minimize2, Square, SquarePen, X } from "lucide-react";
import { LangProvider, useLang } from "@/app/i18n";
import { CHAT_LANGS, type Block, type ChatUiLang } from "@/lib/yai-catalog";
import { LANG_LABEL, deviceLang, sayIn } from "./yai-chat/copy";
import { BlockView, blockName, blockText } from "./yai-chat/blocks";
import Answer from "./yai-chat/answer";
import YaiMark from "./yai-chat/mark";

type Msg = { from: "user" | "yai"; text: string; block?: Block; link?: { href: string; label: string } };
const STORE = "yai-site-chat-4";
const STORE_LANG = "yai-site-chat-lang";
const SECTIONS = ["product", "journey", "partners", "pricing", "impact", "contact", "join"];

let reloadSeen = false; // a refresh clears the conversation once, not again on every page opened after it

/** The homepage part in the middle of the screen ("" at the top, and on other pages). */
function sectionOnScreen(): string {
  const mid = window.innerHeight / 2;
  for (const id of SECTIONS) {
    const box = document.getElementById(id)?.getBoundingClientRect();
    if (box && box.top <= mid && box.bottom >= mid) return id;
  }
  return "";
}

/** `embed`: the panel fills its own page (/yai-chat), which the demo shows in a frame: one Yai chat everywhere. */
export default function ChatBubble({ side = "right", embed = false }: { side?: "left" | "right"; embed?: boolean }) {
  const { lang: siteLang } = useLang();
  const [lang, setLang] = useState<ChatUiLang>("en");
  const [open, setOpen] = useState(embed);
  const [big, setBig] = useState(false);
  const [greet, setGreet] = useState<"" | "wait" | "write" | "done">("");
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [draft, setDraft] = useState("");
  const [typing, setTyping] = useState(false);
  const [about, setAbout] = useState(""); // what Yai is looking at
  const [long, setLong] = useState(false);
  const [writing, setWriting] = useState(-1); // the answer being written out
  const [copied, setCopied] = useState(-1);
  const [note, setNote] = useState("");
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const launcherRef = useRef<HTMLButtonElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const follow = useRef(true); // off as soon as the visitor scrolls by hand
  const run = useRef(0); // Stop and New chat drop the answer still on its way
  const say = sayIn(lang);
  const busy = typing || writing >= 0;

  /* Language: the visitor's own pick, else the computer's; a flag pressed on the site wins from then on. */
  const site = useRef(siteLang);
  useEffect(() => {
    let kept = "";
    try {
      kept = sessionStorage.getItem(STORE_LANG) || "";
      const nav = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
      if (!embed && !reloadSeen && nav?.type === "reload") sessionStorage.removeItem(STORE); // the demo does this itself (YaiChat.js)
      reloadSeen = true;
      const saved = JSON.parse(sessionStorage.getItem(STORE) || "[]");
      if (Array.isArray(saved)) setMsgs(saved.slice(-40));
    } catch {}
    const asked = new URLSearchParams(window.location.search).get("lang") || "";
    setLang([asked, kept].find((l) => (CHAT_LANGS as readonly string[]).includes(l)) as ChatUiLang | undefined ?? deviceLang());
  }, [embed]);
  const pick = useCallback((l: ChatUiLang) => {
    setLang(l);
    try { sessionStorage.setItem(STORE_LANG, l); } catch {}
  }, []);
  useEffect(() => {
    if (site.current !== siteLang) { site.current = siteLang; pick(siteLang); }
  }, [siteLang, pick]);

  const loaded = useRef(false);
  useEffect(() => {
    if (!loaded.current) { loaded.current = true; return; }
    try { sessionStorage.setItem(STORE, JSON.stringify(msgs.slice(-40))); } catch {}
  }, [msgs]);

  const shut = useCallback(() => {
    if (embed) { window.parent?.postMessage({ type: "yai-chat:close" }, window.location.origin); return; }
    setOpen(false);
    setTimeout(() => launcherRef.current?.focus(), 0);
  }, [embed]);
  useEffect(() => {
    const onOpen = () => setOpen(true);
    window.addEventListener("yai-chat:open", onOpen);
    return () => window.removeEventListener("yai-chat:open", onOpen);
  }, []);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") shut(); };
    window.addEventListener("keydown", onKey);
    // Not on a phone: the keyboard would cover the questions.
    if (window.matchMedia("(pointer: fine)").matches) inputRef.current?.focus();
    return () => window.removeEventListener("keydown", onKey);
  }, [open, shut]);

  /* Yai speaks first. */
  const count = useRef(0);
  count.current = msgs.length;
  useEffect(() => {
    if (!open || greet) return;
    if (count.current) { setGreet("done"); return; }
    setGreet("wait");
  }, [open, greet]);
  useEffect(() => {
    if (greet !== "wait") return;
    const id = setTimeout(() => setGreet(count.current ? "done" : "write"), 700);
    return () => clearTimeout(id);
  }, [greet]);

  /* The view follows the answer while it is written, but never past the question it answers. */
  useEffect(() => {
    const box = listRef.current, content = contentRef.current;
    if (!open || !box || !content) return;
    const move = () => {
      if (!follow.current) return;
      const asked = content.querySelectorAll<HTMLElement>("[data-ask]");
      const last = asked[asked.length - 1];
      box.scrollTop = Math.min(box.scrollHeight - box.clientHeight, last ? last.offsetTop - 14 : 0);
    };
    const free = () => { follow.current = false; };
    const watch = new ResizeObserver(move);
    watch.observe(content); watch.observe(box);
    box.addEventListener("wheel", free, { passive: true });
    box.addEventListener("touchmove", free, { passive: true });
    return () => { watch.disconnect(); box.removeEventListener("wheel", free); box.removeEventListener("touchmove", free); };
  }, [open]);
  useEffect(() => {
    if (!typing) { setLong(false); return; }
    const id = setTimeout(() => setLong(true), 4000);
    return () => clearTimeout(id);
  }, [typing]);

  /** "Talk to a person": the form, at once. */
  function person() {
    if (busy) return;
    const me = ++run.current, at = msgs.length + 1, block: Block = { type: "person" };
    follow.current = true;
    setGreet("done"); setNote(""); setAbout(""); setTyping(true);
    setMsgs((all) => [...all, { from: "user", text: say("person") }]);
    setTimeout(() => {
      if (me !== run.current) return;
      setTyping(false); setWriting(at);
      setMsgs((all) => [...all, { from: "yai", text: blockText(block, say, lang), block }]);
    }, 500);
  }

  async function ask(text: string) {
    const mine = text.trim();
    if (!mine || busy) return;
    const before = msgs;
    const next: Msg[] = [...msgs, { from: "user", text: mine }];
    const me = ++run.current;
    follow.current = true;
    setGreet("done"); setMsgs(next); setDraft(""); setNote(""); setAbout(""); setTyping(true);
    try {
      const path = embed ? "/experience" : window.location.pathname;
      const seen = (b?: Block) => !!b && b.type !== "person" && before.some((m) => m.block && JSON.stringify(m.block) === JSON.stringify(b));
      const send = (quick: boolean) => fetch("/api/site-chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: AbortSignal.timeout(58000),
        body: JSON.stringify({ messages: [{ from: "yai", text: say("greet") }, ...next].slice(-12).map(({ from, text }) => ({ from, text })), path, section: path === "/" ? sectionOnScreen() : "", lang, ...(quick ? { quick } : {}) }),
      });
      send(true).then((q) => q.json()).then((q) => { if (me === run.current && q?.block) setAbout(blockName(q.block, say, lang)); }).catch(() => {});
      const r = await send(false);
      if (me !== run.current) return;
      if (r.status === 429) { setNote(say("limit")); return; }
      const body = await r.json().catch(() => null);
      if (!r.ok || !body?.reply) throw new Error("no reply");
      const block = body.block as Block | undefined;
      // `known`: the server says the ready answer is the whole answer. `slow`: the M4 did not make it; the facts still answer.
      const l = String(body.lang || lang);
      const text = block && (body.slow || body.known) ? blockText(block, sayIn(l as ChatUiLang), l) : String(body.reply);
      setWriting(next.length);
      setMsgs((all) => [...all, { from: "yai", text, block: seen(block) ? undefined : block, link: body.link }]);
    } catch {
      if (me !== run.current) return;
      setNote(say("offline")); setMsgs(before); setDraft(mine);
    } finally {
      if (me === run.current) setTyping(false);
    }
  }
  function stop() { run.current++; setTyping(false); setWriting(-1); inputRef.current?.focus(); }
  function fresh() { run.current++; follow.current = true; setMsgs([]); setGreet(""); setTyping(false); setWriting(-1); setNote(""); setDraft(""); inputRef.current?.focus(); }
  function copy(i: number, text: string) {
    navigator.clipboard?.writeText(text.replace(/\*\*/g, "")).then(() => { setCopied(i); setTimeout(() => setCopied(-1), 1600); }).catch(() => {});
  }

  const last = msgs[msgs.length - 1];
  const edge = side === "left" ? "left-5" : "right-5";
  const tool = "flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-slate-500 transition hover:bg-slate-100 hover:text-yai-navy";

  return (
    <>
      {!open && (
        <button ref={launcherRef} type="button" onClick={() => setOpen(true)} aria-label={say("open")} title={say("open")} className={`yai-launch fixed bottom-5 ${edge} z-50 rounded-full transition hover:scale-105 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-yai-orange`}>
          <YaiMark size={64} />
        </button>
      )}
      {open && (
        <div
          role="dialog" aria-label={say("open")} lang={lang}
          className={embed ? "fixed inset-0 flex flex-col overflow-hidden bg-white" : `yai-panel fixed inset-0 z-[70] flex flex-col overflow-hidden bg-white shadow-2xl sm:inset-auto sm:bottom-5 sm:rounded-3xl sm:border sm:border-yai-border ${side === "left" ? "sm:left-5" : "sm:right-5"} ${
            big ? "sm:h-[calc(100dvh-6.5rem)] sm:w-[min(52rem,calc(100vw-2.5rem))]" : "sm:h-[min(46rem,calc(100dvh-6.5rem))] sm:w-[29rem]"}`}
        >
          <div className="flex items-center gap-1.5 py-2.5 pl-3 pr-2.5">
            <span className="flex min-w-0 flex-1 items-center gap-2.5 pl-1">
              <YaiMark size={36} still={!busy} busy={busy} />
              <span className="min-w-0 leading-tight"><span className="block text-[15px] font-semibold text-yai-navy">Yai</span><span className={`truncate text-[12px] text-slate-500 ${msgs.length ? "hidden sm:block" : "block"}`}>{say("ai")}</span></span>
            </span>
            {msgs.length > 0 && (
              <button type="button" onClick={fresh} className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full px-3 text-[13px] font-semibold text-yai-navy transition hover:bg-slate-100"><SquarePen size={15} aria-hidden="true" />{say("new")}</button>
            )}
            <select value={lang} onChange={(e) => pick(e.target.value as ChatUiLang)} aria-label={say("lang")} className="h-9 max-w-[7.5rem] cursor-pointer rounded-full bg-transparent px-2 text-[13px] font-medium text-slate-600 outline-none transition hover:bg-slate-100 focus-visible:ring-2 focus-visible:ring-yai-blue/40">
              {CHAT_LANGS.map((l) => <option key={l} value={l}>{LANG_LABEL[l]}</option>)}
            </select>
            {!embed && <button type="button" onClick={() => setBig((b) => !b)} aria-label={say(big ? "small" : "big")} title={say(big ? "small" : "big")} className={`${tool} hidden sm:flex`}>{big ? <Minimize2 size={16} /> : <Maximize2 size={16} />}</button>}
            <button type="button" onClick={shut} aria-label={say("close")} title={say("close")} className={tool}><X size={19} /></button>
          </div>

          <div ref={listRef} className="relative flex-1 overflow-y-auto overscroll-contain">
              <div ref={contentRef} className="mx-auto max-w-[42rem] px-5 pb-6 pt-3">
                {greet === "wait" ? <Dots /> : greet && <Answer key={lang} text={say("greet")} lang={lang} live={greet === "write"} onDone={() => setGreet("done")} />}
                {msgs.map((m, i) => m.from === "user" ? (
                  <div key={i} data-ask className="mb-5 ml-auto mt-6 w-fit max-w-[85%] whitespace-pre-wrap break-words rounded-3xl bg-slate-100 px-4 py-2.5 text-[15.5px] leading-relaxed text-yai-navy">{m.text}</div>
                ) : (
                  <div key={i} aria-live={i === msgs.length - 1 ? "polite" : undefined} aria-busy={writing === i}>
                    <Answer text={m.text} lang={lang} live={writing === i} onDone={() => setWriting((w) => (w === i ? -1 : w))} />
                    {writing !== i && (
                      <div className={i === msgs.length - 1 ? "yai-in" : ""}>
                        {m.block && <div className="mt-4 empty:hidden"><BlockView block={m.block} say={say} lang={lang} embed={embed} lines={msgs.slice(0, i)} /></div>}
                        {m.link && i === msgs.length - 1 && (
                          <a href={m.link.href} target={embed ? "_top" : undefined} onClick={() => { if (m.link?.href.startsWith("/#") && window.innerWidth < 640) setOpen(false); }} className="mt-3 inline-flex items-center gap-1 text-[14.5px] font-semibold text-yai-blue hover:underline">
                            {say(`go.${m.link.label}`)}<ArrowRight size={15} aria-hidden="true" />
                          </a>
                        )}
                        {m.block?.type !== "person" && (
                          <button type="button" onClick={() => copy(i, m.text)} className="-ml-2 mt-2 flex h-8 items-center gap-1.5 rounded-full px-2 text-[12.5px] text-slate-500 transition hover:bg-slate-100 hover:text-yai-navy">
                            {copied === i ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}{say(copied === i ? "copied" : "copy")}
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                ))}
                {typing && (
                  <div className="flex items-center gap-3" role="status">
                    <YaiMark size={28} busy />
                    <span className="yai-shimmer text-[15px] font-medium">{long ? say("think2") : about ? say("look", about) : say("think")}</span>
                  </div>
                )}
              </div>
          </div>

          <div className="px-4 pb-3 pt-1.5">
            {note && <p className="px-2 pb-2 text-[13px] font-semibold text-red-600" role="alert">{note}</p>}
            <form onSubmit={(e) => { e.preventDefault(); ask(draft); }} className="mx-auto flex max-w-[42rem] items-end gap-2 rounded-[26px] border border-slate-300 bg-white p-1.5 pl-4 shadow-[0_4px_18px_rgba(10,31,71,0.08)] transition focus-within:border-slate-400">
              <textarea
                ref={inputRef} value={draft} rows={1} maxLength={800}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); ask(draft); } }}
                placeholder={say("type")} aria-label={say("type")}
                className="max-h-36 min-h-[40px] flex-1 resize-none bg-transparent py-2 text-[16px] leading-relaxed text-yai-navy outline-none [field-sizing:content] placeholder:text-slate-500 sm:text-[15.5px]"
              />
              {busy
                ? <button type="button" onClick={stop} aria-label={say("stop")} title={say("stop")} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-yai-navy text-white transition hover:bg-yai-blue"><Square size={14} fill="currentColor" /></button>
                : <button type="submit" disabled={!draft.trim()} aria-label={say("send")} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-yai-orange text-white transition hover:bg-yai-orange-dark disabled:bg-slate-200 disabled:text-slate-400"><ArrowUp size={20} strokeWidth={2.5} /></button>}
            </form>
            <div className="mt-2 flex flex-wrap items-center justify-center gap-x-2 text-[12px] text-slate-500">
              <span>{say("note")}</span>
              {last?.block?.type !== "person" && <button type="button" onClick={person} className="font-semibold text-yai-blue hover:underline">{say("person")}</button>}
            </div>
          </div>
        </div>
      )}
    </>
  );
}

/** Yai is about to speak. */
function Dots() {
  return <div className="yai-dots flex h-7 items-center gap-1.5" aria-hidden="true"><i /><i /><i /></div>;
}

/** For pages outside the homepage's language provider (About, Subscription, Events, Ai feed). */
export function SiteChat({ side }: { side?: "left" | "right" }) {
  return (
    <LangProvider>
      <ChatBubble side={side} />
    </LangProvider>
  );
}
