"use client";

/* The Yai assistant on yaikh.com and in the demo: ONE glowing Yai at the bottom right. "Chat with us" opens the same panel.
 *
 * - A conversation, no menu: Yai greets and asks, the visitor writes, every answer is written out live (yai-chat/answer.tsx).
 *   Links to the demo, the price table and the form appear only inside an answer that is about them.
 * - Opens in the language of the visitor's computer or phone; a flag on the site or the picker in the panel changes it.
 * - Known questions are answered at once from lib/yai-catalog.ts. Everything else goes to the M4 through /api/site-chat,
 *   with the page and the part of it on screen, so "how much is this?" means what the visitor is looking at.
 * - "Talk to a person" sends a message to the team's Telegram group (/api/contact-chat) when the visitor presses Send.
 * - Yai guides: the server says where an answer belongs (`go`). In the same app the page moves there at once, while the
 *   answer is still being written; from the website into the demo (or back) only when the visitor asks for it or says yes.
 *   In the demo the page around the frame does the moving (yaikh-dashboard/src/components/YaiChat.js).
 * - Open stays open from page to page, and a question asked just before leaving a page is asked again on the next one.
 * The conversation lives in this browser tab only (sessionStorage): it follows the visitor from page to page. "New chat",
 * and refreshing the page, start again from the greeting. */
import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowRight, ArrowUp, Check, ChevronDown, Copy, CornerUpLeft, MapPin, Maximize2, Minimize2, Square, SquarePen, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { CHAT_LANGS, agentById, tr, type Block, type ChatUiLang } from "@/lib/yai-catalog";
import { LANG_LABEL, deviceLang, sayIn, type Say } from "./yai-chat/copy";
import { BlockView, blockName, blockText } from "./yai-chat/blocks";
import Answer from "./yai-chat/answer";
import YaiMark from "./yai-chat/mark";

type Msg = { from: "user" | "yai"; text: string; block?: Block; go?: Go; /** the page was moved for this answer */ moved?: boolean };
type Go = { href: string; label: string; now?: boolean };
const STORE = "yai-site-chat-4";
const STORE_OPEN = "yai-site-chat-open"; // also read by the demo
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

/** What a place is called, in the visitor's language. */
function placeName(label: string, say: Say, lang: string): string {
  if (label.startsWith("agent:")) return tr(agentById(label.slice(6))?.name ?? ["Yai"], lang);
  return say(({ pricing: "m.prices", product: "m.products", partners: "m.partners", meet: "d1", devices: "d4" } as Record<string, string>)[label] ?? `at.${label}`);
}
const inDemo = (href: string) => href.startsWith("/experience");
const isPhone = () => window.innerWidth < 640;

/** `embed`: the panel fills its own page (/yai-chat), which the demo shows in a frame: one Yai chat everywhere. */
export default function ChatBubble({ side = "right", embed = false }: { side?: "left" | "right"; embed?: boolean }) {
  const router = useRouter();
  const [lang, setLang] = useState<ChatUiLang>("en");
  const [open, setOpen] = useState(embed);
  const [big, setBig] = useState(false);
  const [sheet, setSheet] = useState(false); // phone: the lower part of the screen, so the page above it can be seen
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
  const movedFor = useRef(0); // the question (run) the page was already moved for
  const wayBack = useRef<{ path: string; y: number } | null>(null);
  const [again, setAgain] = useState("");
  const run = useRef(0); // Stop and New chat drop the answer still on its way
  const say = sayIn(lang);
  const busy = typing || writing >= 0;

  /* Language: the visitor's own pick, else the computer's; a flag pressed on the site wins from then on. */
  useEffect(() => {
    let kept = "";
    try {
      kept = sessionStorage.getItem(STORE_LANG) || "";
      const nav = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
      if (!embed && !reloadSeen && nav?.type === "reload") sessionStorage.removeItem(STORE); // the demo does this itself (YaiChat.js)
      reloadSeen = true;
      const saved = JSON.parse(sessionStorage.getItem(STORE) || "[]");
      if (Array.isArray(saved)) {
        const asked = saved[saved.length - 1]?.from === "user" ? saved.pop().text : ""; // they changed page before the answer came
        setMsgs(saved.slice(-40));
        if (asked) setAgain(asked);
      }
      if (!embed && sessionStorage.getItem(STORE_OPEN) === "1") { setOpen(true); setSheet(isPhone()); }
    } catch {}
    const asked = new URLSearchParams(window.location.search).get("lang") || "";
    setLang([asked, kept].find((l) => (CHAT_LANGS as readonly string[]).includes(l)) as ChatUiLang | undefined ?? deviceLang());
  }, [embed]);
  const pick = useCallback((l: ChatUiLang) => {
    setLang(l);
    try { sessionStorage.setItem(STORE_LANG, l); } catch {}
  }, []);
  useEffect(() => {
    const onFlag = (e: Event) => pick((e as CustomEvent).detail);
    window.addEventListener("yai:lang", onFlag);
    return () => window.removeEventListener("yai:lang", onFlag);
  }, [pick]);
  const known = useRef(false);
  useEffect(() => {
    if (embed) return;
    if (!known.current) { known.current = true; return; } // the first pass is before the kept state is read
    try { sessionStorage.setItem(STORE_OPEN, open ? "1" : "0"); } catch {}
  }, [open, embed]);

  const loaded = useRef(false);
  useEffect(() => {
    if (!loaded.current) { loaded.current = true; return; }
    try { sessionStorage.setItem(STORE, JSON.stringify(msgs.slice(-40))); } catch {}
  }, [msgs]);

  const shut = useCallback(() => {
    if (embed) { window.parent?.postMessage({ type: "yai-chat:close" }, window.location.origin); return; }
    setOpen(false); setSheet(false);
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
    if (window.matchMedia("(pointer: fine)").matches) inputRef.current?.focus({ preventScroll: true });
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

  /* ───────── taking the visitor to a place ───────── */
  const here = () => { try { return embed ? window.parent.location.pathname : window.location.pathname; } catch { return "/experience"; } };
  function moveTo(go: Go) {
    if (embed) { window.parent?.postMessage({ type: "yai-chat:go", href: go.href }, window.location.origin); return; }
    if (inDemo(go.href)) {
      try { sessionStorage.setItem(STORE_OPEN, "1"); } catch {}
      window.location.assign(go.href);
      return;
    }
    wayBack.current = { path: window.location.pathname, y: window.scrollY };
    if (isPhone()) setSheet(true);
    const [path, id] = go.href.split("#");
    if (path !== window.location.pathname) { router.push(go.href); return; }
    const part = id ? document.getElementById(id) : null;
    if (!part) { window.scrollTo({ top: 0, behavior: "smooth" }); return; }
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    part.scrollIntoView({ behavior: calm ? "auto" : "smooth", block: "start" });
    part.classList.remove("yai-here"); void part.offsetWidth; part.classList.add("yai-here");
    setTimeout(() => part.classList.remove("yai-here"), 2600);
  }
  /** In the app they are in, right away. Into the other app only when asked for, after the answer is written. */
  const atOnce = (go?: Go) => !!go && inDemo(go.href) === embed;
  function guide(go: Go | undefined, me: number): boolean {
    if (!go || !atOnce(go)) return false;
    if (movedFor.current !== me) { movedFor.current = me; moveTo(go); }
    return true;
  }
  function goBack() {
    if (embed) { window.parent?.postMessage({ type: "yai-chat:back" }, window.location.origin); return; }
    const to = wayBack.current;
    if (!to) return;
    wayBack.current = null;
    if (to.path === window.location.pathname) window.scrollTo({ top: to.y, behavior: "smooth" });
    else { router.push(to.path, { scroll: false }); setTimeout(() => window.scrollTo({ top: to.y }), 500); }
  }
  function written(i: number) {
    setWriting((w) => (w === i ? -1 : w));
    const m = msgs[i];
    if (m?.go?.now && !atOnce(m.go)) { const me = run.current, go = m.go; setTimeout(() => { if (me === run.current) moveTo(go); }, 900); }
  }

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

  useEffect(() => {
    if (!again || busy) return;
    setAgain(""); ask(again);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [again]);
  async function ask(text: string) {
    const mine = text.trim();
    if (!mine || busy) return;
    const before = msgs;
    const next: Msg[] = [...msgs, { from: "user", text: mine }];
    const me = ++run.current;
    follow.current = true;
    setGreet("done"); setMsgs(next); setDraft(""); setNote(""); setAbout(""); setTyping(true);
    try {
      const path = here();
      const seen = (b?: Block) => !!b && b.type !== "person" && before.some((m) => m.block && JSON.stringify(m.block) === JSON.stringify(b));
      const send = (quick: boolean) => fetch("/api/site-chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: AbortSignal.timeout(58000),
        body: JSON.stringify({ messages: [{ from: "yai", text: say("greet") }, ...next].slice(-12).map(({ from, text }) => ({ from, text })), path, section: path === "/" ? sectionOnScreen() : "", lang, ...(quick ? { quick } : {}) }),
      });
      send(true).then((q) => q.json()).then((q) => { 
        if (me !== run.current) return;
        if (q?.block) setAbout(blockName(q.block, say, lang));
        guide(q?.go, me);
      }).catch(() => {});
      const r = await send(false);
      if (me !== run.current) return;
      if (r.status === 429) { setNote(say("limit")); return; }
      const body = await r.json().catch(() => null);
      if (!r.ok || !body?.reply) throw new Error("no reply");
      const block = body.block as Block | undefined;
      // `known`: the server says the ready answer is the whole answer. `slow`: the M4 did not make it; the facts still answer.
      const l = String(body.lang || lang);
      const go = body.go as Go | undefined, sayL = sayIn(l);
      const text = block && (body.slow || body.known) ? blockText(block, sayL, l) : body.known && go ? sayL("a.go", placeName(go.label, sayL, l)) : String(body.reply);
      const moved = guide(go, me);
      setWriting(next.length);
      setMsgs((all) => [...all, { from: "yai", text, block: seen(block) ? undefined : block, go, moved }]);
    } catch {
      if (me !== run.current) return;
      setNote(say("offline")); setMsgs(before); setDraft(mine);
    } finally {
      if (me === run.current) setTyping(false);
    }
  }
  function stop() { run.current++; setTyping(false); setWriting(-1); inputRef.current?.focus(); }
  function fresh() { run.current++; setSheet(false); follow.current = true; setMsgs([]); setGreet(""); setTyping(false); setWriting(-1); setNote(""); setDraft(""); inputRef.current?.focus(); }
  function copy(i: number, text: string) {
    navigator.clipboard?.writeText(text.replace(/\*\*/g, "")).then(() => { setCopied(i); setTimeout(() => setCopied(-1), 1600); }).catch(() => {});
  }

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
          className={embed ? "fixed inset-0 flex flex-col overflow-hidden bg-white" : `yai-panel fixed z-[70] flex flex-col overflow-hidden bg-white shadow-2xl ${sheet ? "inset-x-0 bottom-0 h-[56dvh] rounded-t-3xl border-t border-yai-border" : "inset-0"} sm:inset-auto sm:bottom-5 sm:rounded-3xl sm:border sm:border-yai-border ${side === "left" ? "sm:left-5" : "sm:right-5"} ${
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
            <span className="relative shrink-0">
              <select value={lang} onChange={(e) => pick(e.target.value as ChatUiLang)} aria-label={say("lang")} className="h-9 cursor-pointer appearance-none rounded-full border border-slate-300 bg-white pl-3.5 pr-8 text-[13px] font-semibold text-yai-navy outline-none transition [field-sizing:content] hover:border-yai-orange focus-visible:border-yai-orange focus-visible:ring-2 focus-visible:ring-yai-orange/30">
                {CHAT_LANGS.map((l) => <option key={l} value={l}>{LANG_LABEL[l]}</option>)}
              </select>
              <ChevronDown size={15} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-500" aria-hidden="true" />
            </span>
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
                    <Answer text={m.text} lang={lang} live={writing === i} onDone={() => written(i)} />
                    {writing !== i && (
                      <div className={i === msgs.length - 1 ? "yai-in" : ""}>
                        {m.block && <div className="mt-4 empty:hidden"><BlockView block={m.block} say={say} lang={lang} embed={embed} lines={msgs.slice(0, i)} /></div>}
                        {m.go && i === msgs.length - 1 && (m.moved ? (
                          <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-slate-500">
                            <span className="inline-flex items-center gap-1.5"><MapPin size={14} className="text-yai-orange" aria-hidden="true" />{say("shown", placeName(m.go.label, say, lang))}</span>
                            <button type="button" onClick={goBack} className="inline-flex min-h-[32px] items-center gap-1 font-semibold text-yai-blue hover:underline"><CornerUpLeft size={13} aria-hidden="true" />{say("back")}</button>
                          </div>
                        ) : !m.go.now && !["demo", "agent"].includes(m.block?.type ?? "") && (
                          <button type="button" onClick={() => moveTo(m.go!)} className="mt-3 inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-yai-orange px-4 text-left text-[14px] font-semibold text-yai-orange-dark transition hover:bg-yai-orange hover:text-white">{say("take", placeName(m.go.label, say, lang))}<ArrowRight size={15} aria-hidden="true" /></button>
                        ))}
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
            <form onSubmit={(e) => { e.preventDefault(); ask(draft); }} className="mx-auto max-w-[42rem] rounded-[22px] border border-slate-300 bg-white p-2 shadow-[0_4px_18px_rgba(10,31,71,0.08)] transition focus-within:border-yai-orange">
              <textarea
                ref={inputRef} value={draft} maxLength={800}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); ask(draft); } }}
                placeholder={say("type")} aria-label={say("type")}
                className={`block max-h-52 w-full resize-none bg-transparent px-2.5 pt-1.5 text-[16px] leading-relaxed text-yai-navy outline-none [field-sizing:content] placeholder:text-slate-500 sm:text-[15.5px] ${sheet ? "min-h-[34px]" : "min-h-[64px] sm:min-h-[112px]"}`}
              />
              <div className="flex items-center justify-between gap-2 pt-1">
                <button type="button" onClick={person} disabled={busy} className="inline-flex min-h-[38px] items-center rounded-full border border-slate-300 px-3.5 text-[13px] font-semibold text-yai-navy transition hover:border-yai-orange hover:text-yai-orange-dark disabled:opacity-50">{say("person")}</button>
                {busy
                  ? <button type="button" onClick={stop} aria-label={say("stop")} title={say("stop")} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-yai-navy text-white transition hover:bg-yai-blue"><Square size={14} fill="currentColor" /></button>
                  : <button type="submit" disabled={!draft.trim()} aria-label={say("send")} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-yai-orange text-white transition shadow-[0_2px_8px_rgba(242,101,34,0.35)] hover:bg-yai-orange-dark disabled:opacity-60 disabled:shadow-none"><ArrowUp size={20} strokeWidth={2.5} /></button>}
              </div>
            </form>
            {!sheet && <p className="mt-2 text-center text-[12px] text-slate-500">{say("note")}</p>}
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
