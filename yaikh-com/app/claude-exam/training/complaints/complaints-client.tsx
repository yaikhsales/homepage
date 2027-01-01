"use client";

/* Practice 2 in four towers: the messages (complaints, and Yai, the trainer), the student's chat with AI, the app with its AI helper for
 * the customers, and why it happened. A complaint comes, the student looks at what the helper said and could see, finds the reason,
 * sends the prompt that fixes it, and the same question gets a good answer.
 * `at` is the step (-1 = introduction, STEPS.length = end), `stage` the place inside it: "why" → "fix" → "send" → "look" → "extra" → "done"
 * (the live step: "ask" → "judge" → "done"). */
import { useEffect, useRef, useState } from "react";
import { Bot, Check, FilePen, FileText, Lightbulb, MessageSquare, MonitorSmartphone, Send, Sparkles, UserRound } from "lucide-react";
import type { StudyLang } from "@/lib/exam-plan";
import type { Pair } from "@/lib/exam-training";
import { CoffeeApp } from "../coffee-shop/coffee-app";
import type { Sale } from "../coffee-shop/stages";
import { UI } from "../coffee-shop/words";
import { Guide, Msg, Seen } from "../people";
import { LABELS, PEOPLE, type Said, YAI } from "../people-words";
import { EndLink, FOCUS, PRIMARY, useStudyLang } from "../shared";
import { Ai, calm, Choices, Divider, flash, News, PLAIN, Progress, PromptBox, smooth, StepDone, Towers, Typed, typeMs, useSteps, wait, Yours } from "../towers";
import { type Ask, COMPLAINTS, type Line, type Step } from "./content";
import { SAY, SHOP_PAGE } from "./words";

type Pane = "messages" | "chat" | "app" | "why";
type Item = { who: "you" | "ai" | "tool" | "new"; text: Pair };
type Stage = "why" | "fix" | "send" | "look" | "extra" | "ask" | "judge" | "done";
/** Everything a reload must bring back. `asked`: the live step, the student's question and the helper's answer ("" = a prepared example). */
type State = { at: number; stage: Stage; wrong: number[]; log: Item[]; asked?: { text: string; answer: string } };
const FRESH: State = { at: -1, stage: "why", wrong: [], log: [] };
const { steps: STEPS, towers: [MESSAGES, CHAT, APP, WHY] } = COMPLAINTS;
const LAND = "@keyframes land{from{opacity:0;transform:translateY(-60px) rotate(-6deg)}}";
const people = (s?: Step): Said[] => (s?.messages || []).filter((m) => m.from !== "yai");

export default function ComplaintsClient({ no, lang, next, preview }: { no: string; lang: StudyLang; next: string; /** Shown outside the site: no live AI. */ preview?: boolean }) {
  const t = useStudyLang(lang), w = (k: keyof typeof SAY) => t.of(SAY[k]), u = (k: keyof typeof UI, x = "") => t.of(UI[k]).replace("{x}", x);
  const [s, setS] = useState<State>(FRESH), now = useRef(s);
  const set = (c: Partial<State>) => { now.current = { ...now.current, ...c }; setS(now.current); };
  const [pane, setPane] = useState<Pane>("messages"), [side, setSide] = useState<Pane>("app"), [working, setWorking] = useState(false), [own, setOwn] = useState(""), [sold, setSold] = useState<Sale[]>([]);
  /** On a phone the student first opens the app to see what went wrong; wider screens show it already. */
  const [peek, setPeek] = useState(false);
  const chat = useRef<HTMLDivElement>(null), left = useRef<HTMLDivElement>(null), screen = useRef<HTMLDivElement>(null), old = useRef(0);

  // A reload brings everything back, until the browser closes: schools share computers.
  const store = `practice-complaints-1-${no}`;
  useEffect(() => {
    try {
      const v = JSON.parse((preview ? localStorage : sessionStorage).getItem(store) || "null") as State | null;
      if (v && Array.isArray(v.log) && v.at <= STEPS.length) { old.current = v.log.length; now.current = v; setS(v); }
    } catch { /* starts at the beginning */ }
  }, [store, preview]);
  useEffect(() => { if (s !== FRESH) try { (preview ? localStorage : sessionStorage).setItem(store, JSON.stringify(s)); } catch { /* not remembered */ } }, [s, store, preview]);

  const step: Step | undefined = STEPS[s.at], done = !!step && s.stage === "done";
  const ask: Ask | undefined = s.stage === "why" ? step?.why : s.stage === "fix" ? step?.fix : s.stage === "extra" ? step?.extra : undefined;
  const preset = step && s.stage === "send" && !working ? step.prompt || step.fix!.a[step.fix!.right] : undefined;
  const fixed = s.stage === "look" || s.stage === "extra" || s.stage === "done";
  const news = done && people(STEPS[s.at + 1]).length > 0, first = news ? t.of(PEOPLE[people(STEPS[s.at + 1])[0].from].name) : "";

  const show = (p: Pane) => { setPane(p); if (p !== "messages") setSide(p); };
  const add = (...items: Item[]) => set({ log: [...now.current.log, ...items] });
  const go = (at: number) => {
    const n = STEPS[at]; setPane("messages"); setSide("app"); setOwn("");
    setPeek(!!(n?.before || n?.screen) && !matchMedia("(min-width: 700px)").matches);
    set({ at, stage: n?.live ? "ask" : "why", wrong: [] });
    if (n && !n.live) add({ who: "new", text: n.title });
  };
  const choose = (i: number) => {
    if (!ask) return;
    if (i !== ask.right) return set({ wrong: [...s.wrong.filter((x) => x !== i), i] });
    set({ stage: s.stage === "why" ? (step!.prompt ? "send" : "fix") : s.stage === "fix" ? "send" : "done", wrong: [] });
  };
  async function send() {
    if (!preset) return;
    setWorking(true); add({ who: "you", text: preset }); await wait(900);
    add({ who: "tool", text: ["coffee-shop.html", "coffee-shop.html"] }); await wait(500);
    set({ stage: "look" }); setSide("app"); add({ who: "ai", text: SAY.changed }); await wait(typeMs(t.of(SAY.changed))); setWorking(false);
  }
  async function askHelper() {
    const text = own.trim();
    if (working || s.stage !== "ask" || text.length < 5) return;
    setWorking(true); setOwn(""); set({ asked: { text, answer: "" } });
    let answer = "";
    if (!preview) try {
      const d = await (await fetch("/api/exam-students/practice", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ kind: "ask", text, lang: t.lang }), signal: AbortSignal.timeout(40000) })).json();
      answer = typeof d.text === "string" ? d.text : "";
    } catch { /* the prepared example comes */ }
    else await wait(900);
    set({ asked: { text, answer }, stage: "judge" }); setWorking(false);
  }

  // The newest message stays in sight.
  useEffect(() => { chat.current?.scrollTo({ top: chat.current.scrollHeight, behavior: smooth() }); }, [s.log.length, s.stage, s.wrong.length, working, pane, side]);
  useEffect(() => { if (s.stage === "look" && !working) flash(screen.current); }, [s.stage, working, pane, side]);
  useEffect(() => { if (pane === "app") setPeek(false); }, [pane]);

  const where: Pane = !step ? "messages" : s.stage === "ask" || s.stage === "look" || peek ? "app" : working || s.stage === "fix" || s.stage === "send" ? "chat" : "messages";
  useEffect(() => { if (where !== "messages") setSide(where); }, [where]);

  /* ── Yai, the trainer: one thing at a time ── */
  const lead: Pair | undefined = step?.task || (step?.screen ? SAY.screenFirst : step?.before ? SAY.lookFirst : step?.messages?.find((m) => m.from === "yai")?.text);
  const line: Pair | undefined = !step || (working && s.stage !== "look") ? undefined : s.wrong.length ? ask?.hint : s.stage === "fix" || s.stage === "send" ? YAI.toChat : s.stage === "look" ? YAI.toApp : done && !step.live ? step.done || COMPLAINTS.fixed : undefined;
  const seen = s.stage === "look" && !working && <Seen t={t} onSeen={() => set({ stage: step!.extra ? "extra" : "done" })} onAgain={() => { show("app"); flash(screen.current); }} />;
  useSteps(left, s.at, [s.stage, pane, line?.[0], working], done, t.km);

  const question = (a: Ask) => <><p className="mb-2 font-semibold">{t.of(a.q)}</p><Choices t={t} list={a.a} wrong={s.wrong} onChoose={choose} /></>;
  const list = (ms: Said[] | undefined, fresh?: boolean) => ms?.map((m) => <Msg key={m.text[0]} {...m} t={t} fresh={fresh && m.from !== "yai"} />);
  const inbox = <>
    {step && <Progress part={`${t.num(s.at + 1)} / ${t.num(STEPS.length)}`} steps={STEPS.map((x) => t.of(x.title))} at={s.at} done={done} />}
    <div ref={left} className="min-h-0 flex-1 space-y-3.5 overflow-y-auto px-4 py-4">
      {s.at < 0 && <>
        <Msg from="yai" text={YAI.hello} t={t} />
        <h2 className="text-[20px] font-semibold leading-snug">{t.of(COMPLAINTS.about)}</h2>
        <button type="button" onClick={() => go(0)} className={PRIMARY}>{u("start")}</button>
        <p className="text-[15px]">{w("prepared")}</p>
      </>}
      {STEPS.slice(0, Math.max(0, s.at)).map((x) => <StepDone key={x.id} title={t.of(x.title)}>{list(people(x))}{x.happy && list([x.happy])}</StepDone>)}
      {step && <>
        <h2 data-new className="text-[20px] font-semibold leading-snug">{t.of(step.title)}</h2>
        {list(people(step), s.stage === "why")}
        {lead && <Msg from="yai" text={lead} t={t} />}
        <div data-now={s.stage}>
          {s.stage === "why" && question(step.why!)}
          {s.stage === "extra" && question(step.extra!)}
          {s.stage === "judge" && <><p className="mb-2 font-semibold">{t.of(step.judge!.q)}</p><Choices t={t} list={step.judge!.a} onChoose={() => set({ stage: "done" })} /></>}
        </div>
        {done && step.happy && list([step.happy], true)}
        {line && <div data-say><Msg from="yai" text={line} t={t}>{seen}</Msg></div>}
        {done && (news ? <News text={u("news", first)} button={u("read", first)} onClick={() => go(s.at + 1)} /> : <button data-news type="button" onClick={() => go(s.at + 1)} className={PRIMARY}>{u("nextStep")}</button>)}
      </>}
      {s.at >= STEPS.length && <div data-new className="space-y-3.5">
        <Msg {...COMPLAINTS.end.message} t={t} fresh />
        <h2 className="text-[20px] font-semibold leading-snug">{t.of(COMPLAINTS.end.title)}</h2>
        <ul className="space-y-2 rounded-xl bg-s-card px-4 py-3">{COMPLAINTS.end.list.map((x) => <li key={x[0]} className="flex gap-2.5"><Check size={20} aria-hidden="true" className="mt-1 shrink-0 text-s-good-text" /><span>{t.of(x)}</span></li>)}</ul>
        <div className="flex flex-wrap gap-3"><EndLink t={t} next={next} /><button type="button" onClick={() => { old.current = 0; now.current = { ...FRESH, log: [] }; setS(now.current); setSold([]); setSide("app"); }} className={PLAIN}>{u("again")}</button></div>
      </div>}
    </div>
    <p className="border-t border-s-line px-4 py-2 text-[14px] leading-snug text-s-quiet">{t.of(LABELS.practice)}</p></>;

  const talk = <>
    <div ref={chat} aria-live="polite" className="min-h-0 flex-1 space-y-4 overflow-y-auto px-4 pb-5 pt-4">
      {!s.log.some((m) => m.who !== "new") && !ask?.a && <p className="text-s-quiet">{w("noChat")}</p>}
      {s.log.map((m, i) => m.who === "new" ? <Divider key={i}>{t.of(m.text)}</Divider>
        : m.who === "tool" ? <p key={i} lang="en" className="flex w-fit items-center gap-2 rounded-lg border border-s-line px-3 py-1.5 font-mono text-[14px] leading-snug"><FilePen size={16} aria-hidden="true" />{m.text[0]}</p>
        : m.who === "you" ? <Yours key={i}>{t.of(m.text)}</Yours> : <Ai key={i} text={t.of(m.text)} live={i >= old.current} />)}
      {s.stage === "fix" && question(step!.fix!)}
      {working && s.stage !== "ask" && <p role="status" className="font-semibold text-s-link">{u("working")}</p>}
    </div>
    {preset && <p role="status" className="border-t border-s-line bg-s-warm px-4 py-2 font-semibold">{u("sendIt")}</p>}
    <PromptBox t={t} value={preset ? t.of(preset) : ""} typing={false} canSend={!!preset} folder="coffee-shop" send={u("send")} onChange={() => undefined} onSend={send} placeholder="Prompt box" /></>;

  /* ── the app ── */
  const view = step || (s.at >= STEPS.length ? STEPS[STEPS.length - 1] : undefined), shop = !view || (view.id === "helper" && !fixed);
  const box = (key: string, title: string, lines: React.ReactNode, fresh?: boolean) => (
    <section key={key} data-changed={fresh || undefined} className="overflow-hidden rounded-2xl border border-s-field bg-s-card">
      <h3 className="flex items-center gap-2 bg-s-ink px-3.5 py-2 text-[15px] font-bold leading-snug text-s-on-ink"><Bot size={18} aria-hidden="true" className="shrink-0" />{title}</h3><div className="space-y-2.5 p-3">{lines}</div></section>
  );
  const said = (lines: Line[], live?: boolean) => lines.map((l, i) => l.gap ? <Divider key={i}>{t.of(l.gap)}</Divider>
    : l.customer ? <p key={i} className="ml-auto w-fit max-w-[88%] break-words rounded-2xl rounded-br-md bg-s-soft px-3.5 py-2">{t.of(l.customer)}</p>
    : <p key={i} data-helper className="flex w-fit max-w-[94%] gap-2 break-words rounded-2xl rounded-bl-md bg-s-soft px-3.5 py-2"><Bot size={18} aria-hidden="true" className="mt-1 shrink-0 text-s-link" /><span className="min-w-0"><Typed text={t.of(l.helper!)} live={!!live} /></span></p>);
  const papers = view?.live ? [SAY.page] : [...(view?.sees || []), ...(fixed && view?.deskAdd ? [view.deskAdd] : [])], gone = !fixed ? view?.gone : undefined;
  const after = view?.after && (view.after.some((l) => l.customer) ? view.after : [...(view.before || []).filter((l) => !l.helper), ...view.after]);
  const pair = (text: string): Pair => [text, text];
  const app = <div ref={screen} className="min-h-0 flex-1 overflow-y-auto p-4">
    {shop ? <CoffeeApp kind="khqr" t={t} sold={sold} onSold={setSold} /> : view!.screen ? (
      <section data-changed className="rounded-2xl border border-s-field bg-s-card p-4"><h3 className="flex items-center gap-2 text-[15px] font-bold text-s-link"><UserRound size={18} aria-hidden="true" />{w("screen")}</h3>
        <p className="mt-3 border-t border-s-line pt-3 font-semibold">{w("order")}</p>
        {fixed ? <p className="mt-2 flex w-fit items-center gap-2 rounded-full bg-s-good px-4 py-1.5 font-bold text-s-good-text"><Check size={19} aria-hidden="true" />{t.of(view!.screen.after)}</p>
          : <><p className="mt-2 text-[15px]">{w("card")}</p><p data-card className="w-fit rounded-lg bg-s-bad px-3 py-1.5 font-mono text-[18px] font-bold text-s-bad-text">{view!.screen.card}</p><p className="mt-2 text-[15px] text-s-quiet">{w("notReal")}</p><p className="mt-3 font-semibold">{t.of(view!.screen.before)}</p></>}
      </section>
    ) : <div className="space-y-4">
      <style>{LAND}</style>
      {view!.live ? box("live", w("yourChat"), <>
        {!s.asked && said([{ helper: STEPS[0].after![0].helper }])}
        {s.asked && said([{ customer: pair(s.asked.text) }])}
        {s.asked && (working ? <p role="status" className="font-semibold text-s-link">{u("working")}</p> : s.asked.answer ? said([{ helper: pair(s.asked.answer) }], true) : <><p className="rounded-xl bg-s-warm px-3.5 py-2 font-semibold">{w(preview ? "trial" : "busy")}</p>{said([{ customer: view!.fallback!.customer }, { helper: view!.fallback!.helper }], true)}</>)}
        {s.stage === "ask" && !working && <form onSubmit={(e) => { e.preventDefault(); askHelper(); }} className="flex items-end gap-2 rounded-2xl border-2 border-s-edge p-2"><textarea aria-label={w("write")} placeholder={w("write")} rows={2} maxLength={300} value={own} onChange={(e) => setOwn(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); askHelper(); } }} className="min-w-0 flex-1 resize-none bg-transparent px-1.5 text-[17px] outline-none placeholder:text-s-quiet" />
          <button type="submit" disabled={own.trim().length < 5} aria-label={u("send")} className={`grid h-11 w-11 shrink-0 place-items-center rounded-full bg-s-main text-s-on-main hover:bg-s-main-over disabled:bg-s-off disabled:text-s-off-text ${FOCUS}`}><Send size={18} aria-hidden="true" /></button></form>}
        <p className="text-[15px] text-s-quiet">{t.of(view!.notClaude!)}</p></>)
        : fixed ? box(`${view!.id} after`, view!.id === "sum" ? w("sokhaChat") : t.of(APP.customerChat!), said(after!, s.stage === "look"), true)
        : view!.before2 ? <div className="grid gap-3 min-[1700px]:grid-cols-2">{box("1", w("one"), said(view!.before!))}{box("2", w("two"), said(view!.before2))}</div>
        : box(`${view!.id} before`, view!.id === "sum" ? w("sokhaChat") : t.of(APP.customerChat!), said(view!.before!))}
      <section data-sees className="rounded-2xl border-2 border-dashed border-s-field bg-s-soft p-3.5"><h3 className="text-[15px] font-bold text-s-link">{t.of(APP.sees!)}</h3>
        {!papers.length && <p className="mt-1.5 font-semibold">{t.of(STEPS[0].seesNothing!)}</p>}
        <ul className="mt-2.5 flex flex-wrap gap-3">{papers.map((p) => { const added = fixed && p === view!.deskAdd, many = p[0] === "Many messages"; return (
          <li key={p[0]} data-changed={added || undefined} className={`flex max-w-full gap-2 rounded-md bg-s-card px-3 py-2.5 text-[16px] font-semibold leading-snug shadow-[0_1px_4px_rgba(10,31,71,.3)] ${added ? "motion-safe:animate-[land_.7s_ease-out]" : many ? "mb-2 mr-2 shadow-[4px_4px_0_var(--s-card),5px_5px_0_1px_var(--s-field),9px_9px_0_var(--s-card),10px_10px_0_1px_var(--s-field)]" : ""}`}><FileText size={19} aria-hidden="true" className="mt-0.5 shrink-0 text-s-link" /><span>{t.of(p)}{view!.live && <span className="mt-1 block font-normal">{SHOP_PAGE.map((x) => <span key={x[0]} className="block py-0.5">{t.of(x)}</span>)}</span>}</span></li>); })}</ul>
      </section>
      {gone && <div data-gone><p className="text-[15px] font-semibold text-s-quiet">{w("fell")}</p><p className="ml-5 mt-2 flex w-fit rotate-[5deg] gap-2 rounded-md border border-dashed border-s-field bg-s-card px-3 py-2.5 text-[16px] font-semibold leading-snug text-s-quiet"><FileText size={19} aria-hidden="true" className="mt-0.5 shrink-0" />{t.of(gone)}</p></div>}
    </div>}
  </div>;

  const open = STEPS.slice(0, done ? s.at + 1 : Math.max(0, s.at)).filter((x) => x.behind).reverse();
  const why = <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4">
    {(!open.length || (step && !step.live && !done)) && <p className="rounded-xl border-2 border-dashed border-s-field px-4 py-3 text-s-quiet">{w("later")}</p>}
    {open.map((x, i) => <article key={x.id} data-behind className={`rounded-xl border px-4 py-3 ${i === 0 && done ? "border-s-link bg-s-soft" : "border-s-line"}`}><h3 className="text-[15px] font-bold text-s-link">{t.of(x.title)}</h3><p className="mt-0.5">{t.of(x.behind!)}</p>
      <h4 className="mt-3 flex items-center gap-2 border-t border-s-line pt-2.5 text-[15px] font-bold text-s-link"><Lightbulb size={18} aria-hidden="true" className="shrink-0" />{t.of(COMPLAINTS.claudeTitle)}</h4><p className="mt-0.5">{t.of(x.claude!)}</p></article>)}
  </div>;

  return <Towers<Pane> screens t={t} title={t.of(COMPLAINTS.title)} back={preview ? next : "/claude-exam/training#my-studies"} pane={pane} side={side} where={where} active={!!step} show={show}
    news={news ? u("news", first) : undefined} count={people(STEPS[s.at + 1]).length} guide={step && (line || lead) && (!working || s.wrong.length > 0) && <Guide text={line || lead!} t={t}>{seen}</Guide>}
    nextText={where === "chat" ? u("toChat") : where === "app" ? u("toApp") : news ? u("read", first) : u("back")} towers={[
      { id: "messages", name: t.of(MESSAGES.title), Icon: MessageSquare, look: "bg-s-soft", body: inbox }, { id: "chat", name: u("chat"), full: t.of(CHAT.title), Icon: Sparkles, look: "", body: talk },
      { id: "app", name: t.of(APP.title), Icon: MonitorSmartphone, look: "bg-s-soft", body: app }, { id: "why", name: t.of(WHY.title), Icon: Lightbulb, look: "bg-s-card", body: why },
    ]} />;
}
