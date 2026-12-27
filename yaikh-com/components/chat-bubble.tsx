"use client";

/* The Yai assistant on yaikh.com: ONE glowing Yai at the bottom right. "Chat with us" in the menu opens the same panel.
 *
 * - Opens in the language of the visitor's computer or phone; a flag on the site or the picker in the panel changes it.
 * - The start cards (product, agents, prices, partners, demo, person) answer at once from lib/yai-catalog.ts.
 * - Typed questions go to the M4 through /api/site-chat, with the page and the part of it on screen, so "how much is
 *   this?" means what the visitor is looking at. An answer can carry a card (components/yai-chat/blocks.tsx).
 * - "Talk to a person" sends a message to the team's Telegram group (/api/contact-chat) when the visitor presses Send.
 * The conversation lives in this browser tab only (sessionStorage). */
import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowUp, Bot, ChevronRight, Handshake, Layers, Maximize2, MessageCircle, Minimize2, PlayCircle, SquarePen, Tag, X, type LucideIcon } from "lucide-react";
import { LangProvider, useLang } from "@/app/i18n";
import { CHAT_LANGS, agentById, tr, type Block, type ChatUiLang } from "@/lib/yai-catalog";
import { LANG_LABEL, deviceLang, sayIn } from "./yai-chat/copy";
import { BlockView } from "./yai-chat/blocks";
import YaiMark from "./yai-chat/mark";

type Msg = { from: "user" | "yai"; text: string; block?: Block; link?: { href: string; label: string } };
const STORE = "yai-site-chat-2";
const STORE_LANG = "yai-site-chat-lang";
const SECTIONS = ["product", "journey", "partners", "pricing", "impact", "contact", "join"];

const MENU: Array<[string, LucideIcon, Block]> = [
  ["products", Layers, { type: "products" }], ["agents", Bot, { type: "agents" }], ["prices", Tag, { type: "prices" }],
  ["partners", Handshake, { type: "partners" }], ["demo", PlayCircle, { type: "demo" }], ["person", MessageCircle, { type: "person" }],
];
/* What people ask next, by what the last answer was about. A question that is a start card opens that card. */
const NEXT: Record<string, string[]> = {
  products: ["start", "agents", "price"], agents: ["screens", "demo", "price"], agent: ["demo", "price"], prices: ["pay", "data", "demo"], partners: ["who", "demo"],
  demo: ["agents", "price"], apps: ["agents", "demo"], pricing: ["pay", "demo"], subscribe: ["price", "data"], about: ["partners", "demo"], jobs: [], events: ["demo"], "": ["agents", "price", "demo"],
};
const QUICK: Record<string, Block> = { price: { type: "prices" }, agents: { type: "agents" }, demo: { type: "demo" }, partners: { type: "partners" }, screens: { type: "apps" } };

/** The homepage part in the middle of the screen ("" at the top, and on other pages). */
function sectionOnScreen(): string {
  const mid = window.innerHeight / 2;
  for (const id of SECTIONS) {
    const box = document.getElementById(id)?.getBoundingClientRect();
    if (box && box.top <= mid && box.bottom >= mid) return id;
  }
  return "";
}

/* ───────── answer text: short paragraphs, "- " lists, **bold**, links ───────── */
function Inline({ text }: { text: string }) {
  const parts = text.split(/(\*\*[^*]+\*\*|(?:https?:\/\/)?(?:www\.)?(?:main\.)?(?:yaikh\.com|t\.me)(?:\/[\w\-/?=#@]*)?|[\w.]+@yaikh\.com)/g);
  return (
    <>
      {parts.map((p, i) => {
        if (!(i % 2)) return p;
        if (p.startsWith("**")) return <strong key={i} className="font-semibold">{p.slice(2, -2)}</strong>;
        return <a key={i} href={p.includes("@yaikh.com") ? `mailto:${p}` : p.startsWith("http") ? p : `https://${p}`} target="_blank" rel="noopener noreferrer" className="font-semibold text-yai-blue underline underline-offset-2">{p}</a>;
      })}
    </>
  );
}
function Answer({ text }: { text: string }) {
  const groups: Array<string | string[]> = [];
  for (const line of text.split("\n").map((l) => l.trim()).filter(Boolean)) {
    const item = line.match(/^(?:[-•*]|\d+[.)])\s+(.+)/)?.[1];
    const last = groups[groups.length - 1];
    if (item) { if (Array.isArray(last)) last.push(item); else groups.push([item]); } else groups.push(line);
  }
  return (
    <div className="space-y-2 break-words text-[15px] leading-relaxed text-yai-navy">
      {groups.map((g, i) => Array.isArray(g)
        ? <ul key={i} className="space-y-1 pl-4">{g.map((x, j) => <li key={j} className="list-disc marker:text-yai-orange"><Inline text={x} /></li>)}</ul>
        : <p key={i}><Inline text={g} /></p>)}
    </div>
  );
}

/** `embed`: the panel fills its own page (/yai-chat), which the demo shows in a frame: one Yai chat everywhere. */
export default function ChatBubble({ side = "right", embed = false }: { side?: "left" | "right"; embed?: boolean }) {
  const { lang: siteLang } = useLang();
  const [lang, setLang] = useState<ChatUiLang>("en");
  const [open, setOpen] = useState(embed);
  const [big, setBig] = useState(false);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [draft, setDraft] = useState("");
  const [typing, setTyping] = useState(false);
  const [long, setLong] = useState(false);
  const [note, setNote] = useState("");
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const launcherRef = useRef<HTMLButtonElement>(null);
  const [ahead, setAhead] = useState<Block>(); // the card, shown while the answer is being written
  const run = useRef(0); // a new chat drops the answer still on its way
  const say = sayIn(lang);

  /* Language: the visitor's own pick, else the computer's; a flag pressed on the site wins from then on. */
  const site = useRef(siteLang);
  useEffect(() => {
    let kept = "";
    try {
      kept = sessionStorage.getItem(STORE_LANG) || "";
      const saved = JSON.parse(sessionStorage.getItem(STORE) || "[]");
      if (Array.isArray(saved)) setMsgs(saved.slice(-40));
    } catch {}
    const asked = new URLSearchParams(window.location.search).get("lang") || "";
    setLang([asked, kept].find((l) => (CHAT_LANGS as readonly string[]).includes(l)) as ChatUiLang | undefined ?? deviceLang());
  }, []);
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
    // Not on a phone: the keyboard would cover the start cards.
    if (window.matchMedia("(pointer: fine)").matches) inputRef.current?.focus();
    return () => window.removeEventListener("keydown", onKey);
  }, [open, shut]);

  /* The newest question goes to the top of the view, so a long answer is read from its start. */
  useEffect(() => {
    const box = listRef.current;
    if (!box) return;
    const asked = box.querySelectorAll<HTMLElement>("[data-ask]");
    const last = asked[asked.length - 1];
    box.scrollTop = last ? last.offsetTop - 12 : 0;
  }, [msgs, typing, open, big]);
  useEffect(() => {
    if (!typing) { setLong(false); return; }
    const id = setTimeout(() => setLong(true), 5000);
    return () => clearTimeout(id);
  }, [typing]);

  /** A start card or a known question: answered at once from the catalogue. */
  function card(question: string, block: Block) {
    if (typing) return;
    const text = block.type === "agent" ? say("a.agent", tr(agentById(block.id)!.name, lang)) : say(`a.${block.type}`);
    setNote("");
    setMsgs((all) => [...all, { from: "user", text: question }, { from: "yai", text, block }]);
  }
  const askAgent = (id: string) => card(tr(agentById(id)!.name, lang), { type: "agent", id });
  const askKey = (k: string) => (QUICK[k] ? card(say(`q.${k}`), QUICK[k]) : ask(say(`q.${k}`)));

  async function ask(text: string) {
    const mine = text.trim();
    if (!mine || typing) return;
    const before = msgs;
    const next: Msg[] = [...msgs, { from: "user", text: mine }];
    const me = ++run.current;
    setMsgs(next); setDraft(""); setNote(""); setAhead(undefined); setTyping(true);
    const started = Date.now();
    try {
      const path = embed ? "/experience" : window.location.pathname;
      const seen = (b?: Block) => !!b && b.type !== "person" && before.some((m) => m.block && JSON.stringify(m.block) === JSON.stringify(b));
      const send = (quick: boolean) => fetch("/api/site-chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: AbortSignal.timeout(58000),
        body: JSON.stringify({ messages: next.slice(-12).map(({ from, text }) => ({ from, text })), path, section: path === "/" ? sectionOnScreen() : "", lang, ...(quick ? { quick } : {}) }),
      });
      send(true).then((q) => q.json()).then((q) => { if (me === run.current && q?.block && !seen(q.block)) setAhead(q.block); }).catch(() => {});
      const r = await send(false);
      if (me !== run.current) return;
      if (r.status === 429) { setNote(say("limit")); return; }
      const body = await r.json().catch(() => null);
      if (!r.ok || !body?.reply) throw new Error("no reply");
      await new Promise((done) => setTimeout(done, Math.max(0, 500 - (Date.now() - started))));
      if (me !== run.current) return;
      const block = body.block as Block | undefined;
      // The M4 did not make it in time: the card still answers, with its own sentence.
      const text = body.slow && block ? (block.type === "agent" ? say("a.agent", tr(agentById(block.id)?.name ?? ["Yai"], lang)) : say(`a.${block.type}`)) : String(body.reply);
      setMsgs((all) => [...all, { from: "yai", text, block: seen(block) && !body.slow ? undefined : block, link: body.link }]);
    } catch {
      if (me !== run.current) return;
      setNote(say("offline")); setMsgs(before); setDraft(mine);
    } finally {
      if (me === run.current) { setTyping(false); setAhead(undefined); }
    }
  }
  function fresh() {
    run.current++;
    setMsgs([]); setTyping(false); setAhead(undefined); setNote(""); setDraft("");
    inputRef.current?.focus();
  }

  const last = msgs[msgs.length - 1];
  const next = last?.from === "yai" && !typing && last.block?.type !== "person" ? NEXT[last.block?.type ?? last.link?.label ?? ""] ?? NEXT[""] : [];
  const edge = side === "left" ? "left-5" : "right-5";
  const tool = "flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 transition hover:bg-yai-bg hover:text-yai-navy";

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
            big ? "sm:h-[calc(100dvh-6.5rem)] sm:w-[min(46rem,calc(100vw-2.5rem))]" : "sm:h-[min(43rem,calc(100dvh-6.5rem))] sm:w-[27rem]"}`}
        >
          <div className="flex items-center gap-2.5 border-b border-yai-border py-2.5 pl-4 pr-2.5">
            <YaiMark size={36} still />
            <div className="min-w-0 flex-1 leading-tight">
              <div className="text-[15px] font-semibold text-yai-navy">Yai</div>
              <div className="truncate text-[12px] text-slate-500">{say("ai")}</div>
            </div>
            <select value={lang} onChange={(e) => pick(e.target.value as ChatUiLang)} aria-label={say("lang")} className="h-9 max-w-[7.5rem] cursor-pointer rounded-lg border border-yai-border bg-white px-2 text-[13px] font-medium text-yai-navy outline-none focus:border-yai-blue">
              {CHAT_LANGS.map((l) => <option key={l} value={l}>{LANG_LABEL[l]}</option>)}
            </select>
            {msgs.length > 0 && <button type="button" onClick={fresh} aria-label={say("new")} title={say("new")} className={tool}><SquarePen size={17} /></button>}
            {!embed && <button type="button" onClick={() => setBig((b) => !b)} aria-label={say(big ? "small" : "big")} title={say(big ? "small" : "big")} className={`${tool} hidden sm:flex`}>{big ? <Minimize2 size={16} /> : <Maximize2 size={16} />}</button>}
            <button type="button" onClick={shut} aria-label={say("close")} title={say("close")} className={tool}><X size={19} /></button>
          </div>

          <div ref={listRef} className="relative flex-1 overflow-y-auto overscroll-contain" aria-live="polite">
            {msgs.length === 0 ? (
              <div className="mx-auto flex min-h-full max-w-[34rem] flex-col justify-center px-5 py-6">
                <YaiMark size={72} />
                <h2 className="mt-5 text-balance text-[24px] font-semibold leading-snug tracking-tight text-yai-navy">{say("hi")}</h2>
                <p className="mt-1.5 text-[14.5px] leading-relaxed text-slate-600">{say("hiSub")}</p>
                <div className="mt-5 grid grid-cols-2 gap-2.5">
                  {MENU.map(([k, I, block]) => (
                    <button key={k} type="button" onClick={() => card(say(`m.${k}`), block)} className="group flex flex-col rounded-2xl border border-yai-border bg-white p-3.5 text-left transition hover:border-yai-orange hover:shadow-md">
                      <I size={20} className="text-yai-orange" aria-hidden="true" />
                      <span className="mt-2 text-[14px] font-semibold leading-snug text-yai-navy">{say(`m.${k}`)}</span>
                      <span className="mt-0.5 text-[12.5px] leading-snug text-slate-600">{say(`m.${k}Sub`)}</span>
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="mx-auto max-w-[40rem] space-y-5 px-4 py-5">
                {msgs.map((m, i) => m.from === "user" ? (
                  <div key={i} data-ask className="ml-auto w-fit max-w-[85%] whitespace-pre-wrap break-words rounded-2xl bg-yai-navy px-4 py-2.5 text-[15px] leading-relaxed text-white">{m.text}</div>
                ) : (
                  <div key={i} className="yai-in flex gap-3">
                    <YaiMark size={28} still />
                    <div className="min-w-0 flex-1 space-y-3 pt-0.5">
                      <Answer text={m.text} />
                      {m.block && <BlockView block={m.block} say={say} lang={lang} embed={embed} lines={msgs.slice(0, i)} onAgent={askAgent} onAgents={() => card(say("m.agents"), { type: "agents" })} />}
                      {m.link && i === msgs.length - 1 && (
                        <a href={m.link.href} target={embed ? "_top" : undefined} onClick={() => { if (m.link?.href.startsWith("/#") && window.innerWidth < 640) setOpen(false); }} className="inline-flex min-h-[36px] items-center gap-1 rounded-xl bg-yai-navy px-3.5 py-1.5 text-[13.5px] font-semibold text-white transition hover:bg-yai-blue">
                          {say(`go.${m.link.label}`)}<ChevronRight size={15} aria-hidden="true" />
                        </a>
                      )}
                    </div>
                  </div>
                ))}
                {typing && (
                  <div className="flex gap-3">
                    <YaiMark size={28} busy />
                    <div className="min-w-0 flex-1 space-y-3 pt-0.5">
                      <span className="yai-shimmer inline-block text-[14.5px] font-medium" role="status">{say(long ? "think2" : "think")}</span>
                      {ahead && <div className="yai-in"><BlockView block={ahead} say={say} lang={lang} embed={embed} lines={msgs} onAgent={askAgent} onAgents={() => {}} /></div>}
                    </div>
                  </div>
                )}
                {next.length > 0 && (
                  <div className="flex flex-wrap gap-2 pl-10">
                    {next.map((k) => (
                      <button key={k} type="button" onClick={() => askKey(k)} className="min-h-[36px] rounded-xl border border-yai-border bg-white px-3 py-1.5 text-left text-[13.5px] font-medium text-yai-navy transition hover:border-yai-orange hover:text-yai-orange-dark">{say(`q.${k}`)}</button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="px-3.5 pb-2.5 pt-2">
            {note && <p className="px-2 pb-2 text-[13px] font-semibold text-red-600" role="alert">{note}</p>}
            <form onSubmit={(e) => { e.preventDefault(); ask(draft); }} className="flex items-end gap-2 rounded-2xl border border-slate-300 bg-white p-1.5 pl-3.5 shadow-sm transition focus-within:border-yai-blue focus-within:ring-2 focus-within:ring-yai-blue/15">
              <textarea
                ref={inputRef} value={draft} rows={1} maxLength={800}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); ask(draft); } }}
                placeholder={say("type")} aria-label={say("type")}
                className="max-h-32 min-h-[38px] flex-1 resize-none bg-transparent py-2 text-[16px] leading-snug text-yai-navy outline-none [field-sizing:content] placeholder:text-slate-500 sm:text-[15px]"
              />
              <button type="submit" disabled={!draft.trim() || typing} aria-label={say("send")} className="flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-xl bg-yai-orange text-white transition hover:bg-yai-orange-dark disabled:bg-slate-200 disabled:text-slate-400"><ArrowUp size={19} strokeWidth={2.5} /></button>
            </form>
            <div className="mt-2 flex flex-wrap items-center justify-center gap-x-2 text-[12px] text-slate-500">
              <span>{say("note")}</span>
              {msgs.length > 0 && last?.block?.type !== "person" && <button type="button" onClick={() => card(say("m.person"), { type: "person" })} className="font-semibold text-yai-blue hover:underline">{say("person")}</button>}
            </div>
          </div>
        </div>
      )}
    </>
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
