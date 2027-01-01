"use client";

/* The warm-up in four towers: the manager's question, the chat with AI, the desk of the AI (its context window) and what happens
 * behind the scenes. The student judges each answer, puts the missing paper on the desk, and only then a better answer comes.
 * Nothing shows that an answer is wrong before the student has judged it: one of them is good on purpose.
 * `at` is the step (-1 = introduction, STEPS.length = end), `round` the place inside it, `sent` how often its prompt was sent. */
import { useEffect, useRef, useState } from "react";
import { BookOpen, Calculator, Check, Eye, FileText, Globe, Lightbulb, Link2, MessageSquare, Sparkles, TableProperties, UserRound } from "lucide-react";
import type { StudyLang } from "@/lib/exam-plan";
import type { Pair } from "@/lib/exam-training";
import { COFFEE } from "../coffee-shop/content";
import { UI } from "../coffee-shop/words";
import { EndLink, FOCUS, PRIMARY, useStudyLang } from "../shared";
import { Ai, calm, Choices, Divider, Message, News, PLAIN, Progress, PromptBox, smooth, StepDone, Towers, typeMs, useSteps, wait, Yours } from "../towers";
import { CHECK, type Step } from "./content";
import { SAY } from "./words";

type Pane = "manager" | "chat" | "desk" | "behind";
type Item = { who: "you" | "ai" | "new" | "note" | "desk" | "solved" | "claude"; text: Pair; q?: Pair; found?: boolean; link?: Pair };
/** Everything a reload must bring back. In the live step, `round` 0 = the question, 1 = `judge`, 2 = `better`. */
type State = { at: number; round: number; sent: number; wrong: number[]; solved: boolean; desk: Pair[]; log: Item[] };
const FRESH: State = { at: -1, round: 0, sent: 0, wrong: [], solved: false, desk: [], log: [] };
const { steps: STEPS, towers: [MANAGER, CHAT, DESK, BEHIND] } = CHECK;
const ICONS: Record<string, typeof FileText> = { needle: BookOpen, news: Globe, days: Calculator, line4: TableProperties };
const MOVES = "@keyframes land{from{opacity:0;transform:translateY(-70px) rotate(-8deg)}}@keyframes fall{from{opacity:.2;transform:translateY(-120px) rotate(-2deg)}}";

export default function CheckClient({ no, lang, next, preview }: { no: string; lang: StudyLang; next: string; /** Shown outside the site: no live AI. */ preview?: boolean }) {
  const t = useStudyLang(lang), w = (k: keyof typeof SAY) => t.of(SAY[k]), u = (k: keyof typeof UI) => t.of(UI[k]);
  const [s, setS] = useState<State>(FRESH), now = useRef(s);
  const set = (c: Partial<State>) => { now.current = { ...now.current, ...c }; setS(now.current); };
  const [pane, setPane] = useState<Pane>("manager"), [side, setSide] = useState<Pane>("desk"), [working, setWorking] = useState(false), [own, setOwn] = useState("");
  const chat = useRef<HTMLDivElement>(null), left = useRef<HTMLDivElement>(null), old = useRef(0);

  // A reload brings everything back, until the browser closes: schools share computers.
  const store = `practice-check-1-${no}`;
  useEffect(() => {
    try {
      const v = JSON.parse((preview ? localStorage : sessionStorage).getItem(store) || "null") as State | null;
      if (v && Array.isArray(v.log) && v.at <= STEPS.length) { old.current = v.log.length; now.current = v; setS(v); if (v.at >= 0) setSide("chat"); }
    } catch { /* starts at the beginning */ }
  }, [store, preview]);
  useEffect(() => { if (s !== FRESH) try { (preview ? localStorage : sessionStorage).setItem(store, JSON.stringify(s)); } catch { /* not remembered */ } }, [s, store, preview]);

  const step: Step | undefined = STEPS[s.at], round = step?.rounds?.[s.round];
  const times = round?.prompt ? round.times || 1 : 0, preset = round && s.sent < times && !s.solved ? round.prompt : undefined;
  const ask = working || s.solved || !step ? undefined : step.live ? (s.round === 1 ? step.judge : s.round === 2 ? step.better : undefined) : s.sent >= times ? round : undefined;
  const typing = !!step?.live && s.round === 0 && !working;

  const add = (...items: Item[]) => set({ log: [...now.current.log, ...items] });
  const say = async (text: Pair, link?: Pair) => { add({ who: "ai", text, link }); await wait(typeMs(t.of(text))); };
  const go = (at: number) => {
    const n = STEPS[at]; setPane("manager"); setSide("chat");
    set({ at, round: 0, sent: 0, wrong: [], solved: false, desk: n?.desk || [] });
    if (n) add({ who: "new", text: n.title });
  };
  /** A paper lands on the desk; at a medium width the desk comes into sight for a moment. */
  const land = async (paper: Pair) => {
    setSide("desk"); await wait(calm() ? 0 : 350);
    set({ desk: step!.gone ? [paper] : [...now.current.desk, paper] }); add({ who: "desk", text: paper });
    await wait(1500); setSide("chat");
  };

  async function send() {
    if (working || !step) return;
    if (preset) {
      setWorking(true); add({ who: "you", text: preset }); await wait(800);
      await say(round!.replies ? round!.replies[s.sent] : round!.reply!);
      set({ sent: now.current.sent + 1 }); return setWorking(false);
    }
    const text = own.trim();
    if (!typing || text.length < 5) return;
    setOwn(""); setWorking(true); add({ who: "you", text: [text, text] }); set({ desk: [SAY.mine] });
    let answer = "";
    if (!preview) try {
      const d = await (await fetch("/api/exam-students/practice", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ kind: "open", text, lang: t.lang }), signal: AbortSignal.timeout(40000) })).json();
      answer = typeof d.text === "string" ? d.text : "";
    } catch { /* the prepared example comes */ }
    else await wait(800);
    if (answer) await say([answer, answer]);
    else { add({ who: "note", text: SAY.busy }, { who: "you", text: step.fallback!.prompt }); await wait(600); await say(step.fallback!.reply); }
    set({ round: 1 }); setWorking(false);
  }
  async function choose(i: number) {
    if (!ask || !step) return;
    if (step.live) {
      setWorking(true); add({ who: "solved", q: ask.q, text: ask.a[i] });
      if (s.round === 1) set({ round: 2 }); else { await land(ask.a[i]); set({ solved: true }); }
      return setWorking(false);
    }
    const r = round!;
    if (i !== r.right) return set({ wrong: [...s.wrong, i] });
    setWorking(true); add({ who: "solved", q: r.q || step.message, text: r.a[i], found: r.tone === "wrong" || r.tone === "made-up" });
    await wait(700);
    if (step.gone && r.deskAdd) add({ who: "new", text: UI.session });
    if (r.deskAdd) await land(r.deskAdd);
    if (r.good) await say(r.good, step.id === "news" ? r.deskAdd : undefined);
    if (step.rounds![s.round + 1]) set({ round: s.round + 1, sent: 0, wrong: [] });
    else { add({ who: "claude", text: step.claude! }); set({ solved: true }); }
    setWorking(false);
  }

  // The newest message stays in sight.
  useEffect(() => { chat.current?.scrollTo({ top: chat.current.scrollHeight, behavior: smooth() }); }, [s.log.length, s.round, s.sent, s.wrong.length, working, pane, side]);
  const task = step?.live ? step.task : step?.rounds?.find((r, i) => r.task && (i < s.round || (i === s.round && s.sent >= times)))?.task;
  const news = s.solved && !working && !!STEPS[s.at + 1]?.message;
  useSteps(left, s.at, [s.solved, !!task, pane, working], s.solved, t.km);
  const where: Pane = step && (working || !s.solved) ? "chat" : "manager";
  const show = (p: Pane) => { setPane(p); if (p !== "manager") setSide(p); };

  const manager = <>
    {step && <Progress part={t.of(CHECK.parts[step.part - 1])} steps={STEPS.map((x) => t.of(x.title))} at={s.at} done={s.solved} />}
    <div ref={left} className="min-h-0 flex-1 space-y-3.5 overflow-y-auto px-4 py-4">
      {s.at < 0 && <>
        <h2 className="text-[20px] font-semibold leading-snug">{t.of(CHECK.about)}</h2>
        <p className="rounded-xl bg-s-warm px-4 py-3 font-semibold">{t.of(CHECK.honest)}</p>
        <button type="button" onClick={() => go(0)} className={PRIMARY}>{u("start")}</button>
        <p className="text-[15px]">{w("live")}</p>
      </>}
      {STEPS.slice(0, Math.max(0, s.at)).map((x) => <StepDone key={x.id} title={t.of(x.title)}>{x.message && <Message from={w("from")} text={t.of(x.message)} />}</StepDone>)}
      {step && <>
        <h2 data-new className="text-[20px] font-semibold leading-snug">{t.of(step.title)}</h2>
        {step.message && <Message from={w("from")} text={t.of(step.message)} fresh={!s.solved} />}
        <div data-now>
          {task && <p className="rounded-xl bg-s-card px-4 py-3 font-semibold">{t.of(task)}</p>}
          {step.live && <p className="mt-3 text-[15px]">{w("live")}</p>}
          {s.solved && !working && (news ? <News text={w("news")} button={w("read")} onClick={() => go(s.at + 1)} /> : <button data-news type="button" onClick={() => go(s.at + 1)} className={`${PRIMARY} mt-4`}>{u("nextStep")}</button>)}
        </div>
      </>}
      {s.at >= STEPS.length && <div data-new className="space-y-3.5">
        <h2 className="text-[20px] font-semibold leading-snug">{t.of(CHECK.end.title)}</h2>
        <ol className="space-y-2 rounded-xl bg-s-card px-4 py-3 font-semibold">{CHECK.end.list.map((x, i) => <li key={x[0]} className="flex gap-3"><span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-s-ink text-[15px] font-bold leading-none text-s-on-ink">{t.num(i + 1)}</span><span>{t.of(x)}</span></li>)}</ol>
        <div className="flex flex-wrap gap-3"><EndLink t={t} next={next} /><button type="button" onClick={() => { old.current = 0; now.current = { ...FRESH, log: [] }; setS(now.current); setSide("desk"); }} className={PLAIN}>{u("again")}</button></div>
      </div>}
    </div></>;

  const hint = !!ask && !step?.live && s.wrong.length > 0 && round!.hint;
  const talk = <>
    <div ref={chat} aria-live="polite" className="min-h-0 flex-1 space-y-4 overflow-y-auto px-4 pb-5 pt-4">
      {!s.log.length && <p className="text-s-quiet">{u("noChat")}</p>}
      {s.log.map((m, i) => { const text = t.of(m.text); switch (m.who) {
        case "new": return <Divider key={i}>{text}</Divider>;
        case "you": return <Yours key={i}>{text}</Yours>;
        case "note": return <p key={i} className="rounded-xl bg-s-warm px-4 py-2.5 font-semibold">{text}</p>;
        case "desk": return <p key={i} className="flex w-fit items-center gap-2 rounded-lg border border-s-field bg-s-card px-3 py-1.5 text-[15px]"><FileText size={17} aria-hidden="true" className="shrink-0" /><span>{w("landed")}: <b>{text}</b></span></p>;
        case "solved": return <div key={i} className="rounded-xl border-l-4 border-s-tick bg-s-good px-4 py-2.5">{m.q && <p className="text-[15px]">{t.of(m.q)}</p>}<p className="flex gap-2 font-semibold text-s-good-text"><Check size={20} aria-hidden="true" className="mt-1 shrink-0" />{text}</p>{m.found && <p role="status" className="mt-1 font-bold text-s-good-text">{t.of(CHECK.found)}</p>}</div>;
        case "claude": return <aside key={i} className="rounded-xl border-2 border-s-link bg-s-soft px-4 py-3"><h3 className="flex items-center gap-2 text-[15px] font-bold text-s-link"><Lightbulb size={18} aria-hidden="true" />{t.of(CHECK.claudeTitle)}</h3><p className="mt-0.5">{text}</p></aside>;
        default: return <Ai key={i} text={text} live={i >= old.current}>{m.link && <p className="mt-2 flex w-fit items-center gap-2 rounded-lg border-2 border-dashed border-s-field px-3 py-1.5 text-[15px]"><Link2 size={17} aria-hidden="true" className="shrink-0" /><span><b>{t.of(m.link)}</b><br /><span className="text-s-quiet">{w("link")}</span></span></p>}</Ai>;
      } })}
      {ask && <div data-ask>
        {task && !step?.live && <p className="mb-2 rounded-xl bg-s-soft px-4 py-2.5 min-[700px]:hidden">{t.of(task)}</p>}
        <p className="mb-2 font-semibold">{t.of(ask.q || step!.message!)}</p>
        <Choices t={t} list={ask.a} wrong={s.wrong} onChoose={choose} />
        {hint && <div role="alert" className="mt-3 rounded-xl bg-s-bad px-4 py-2.5"><p className="font-semibold text-s-bad-text">{t.of(COFFEE.words.wrong)}</p><p>{t.of(hint)}</p>
          {/desk/i.test(hint[0]) && <button type="button" onClick={() => show("desk")} className={`mt-1.5 min-h-[44px] font-bold text-s-link underline xl:hidden ${FOCUS}`}>{w("look")}</button>}</div>}
      </div>}
      {working && <p role="status" className="font-semibold text-s-link">{u("working")}</p>}
    </div>
    <PromptBox t={t} value={preset && !working ? t.of(preset) : own} typing={typing} max={300} canSend={!working && (!!preset || (typing && own.trim().length > 4))} send={u("send")} onChange={setOwn} onSend={send}
      placeholder={typing ? w("write") : !step || working || s.solved ? "Prompt box" : w("first")} /></>;

  const gone = step?.gone && !s.desk.some((p) => p[0] === step.gone![0]) ? step.gone : undefined;
  const desk = <div className="min-h-0 flex-1 overflow-y-auto p-4">
    <style>{MOVES}</style>
    <p className="text-[15px]">{t.of(DESK.about!)}</p>
    <div data-desk className="mt-4 rounded-xl border-b-[14px] border-s-edge bg-s-area p-4"><ul className="flex min-h-[190px] flex-wrap content-start gap-3">
      {s.desk.map((p, i) => { const added = i >= (step?.gone ? 0 : step?.desk?.length ?? 1) && (!step?.gone || p[0] === step.gone[0]), Icon = added && step ? ICONS[step.id] || FileText : i === 0 && !step?.live ? MessageSquare : FileText; return (
        <li key={`${s.at} ${p[0]}`} className={`w-fit min-w-[120px] max-w-full rounded-sm bg-s-card px-3.5 py-3 text-[16px] font-semibold leading-snug shadow-[0_2px_5px_rgba(60,35,10,.35)] ${added ? "rotate-1 border-t-4 border-s-edge motion-safe:animate-[land_.7s_ease-out]" : p[0] === "Many messages" ? "-rotate-1 shadow-[4px_4px_0_var(--s-card),5px_5px_0_1px_var(--s-field),9px_9px_0_var(--s-card),10px_10px_0_1px_var(--s-field),14px_14px_0_var(--s-card),15px_15px_0_1px_var(--s-field)]" : "-rotate-1"}`}><Icon size={19} aria-hidden="true" className="mb-1 text-s-link" />{t.of(p)}</li>); })}
    </ul></div>
    {step && s.desk.length === 1 && s.desk[0][0] === "Question from Dara" && <p className="mt-3 font-semibold">{t.of(DESK.empty!)}</p>}
    {gone && <div data-gone className="mt-6"><p className="text-[15px] font-semibold text-s-quiet">{w("fell")}</p><p className="ml-6 mt-2 w-fit rotate-[7deg] rounded-sm border border-dashed border-s-field bg-s-card px-3.5 py-3 text-[16px] font-semibold leading-snug text-s-quiet motion-safe:animate-[fall_1.1s_ease-in]"><FileText size={19} aria-hidden="true" className="mb-1" />{t.of(gone)}</p></div>}
  </div>;

  const open = STEPS.slice(0, s.solved ? s.at + 1 : Math.max(0, s.at)).filter((x) => x.behind).reverse();
  const behind = <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4">
    <p className="text-[15px]">{t.of(BEHIND.about!)}</p>
    {(!open.length || (step && !step.live && !s.solved)) && <p className="rounded-xl border-2 border-dashed border-s-field px-4 py-3 text-s-quiet">{w("later")}</p>}
    {open.map((x, i) => <div key={x.id} data-behind className={`rounded-xl border px-4 py-3 ${i === 0 && s.solved ? "border-s-link bg-s-soft" : "border-s-line"}`}><h3 className="text-[15px] font-bold text-s-link">{t.of(x.title)}</h3><p className="mt-0.5">{t.of(x.behind!)}</p></div>)}
  </div>;

  return <Towers<Pane> t={t} title={t.of(CHECK.title)} back={preview ? next : "/claude-exam/training#my-studies"} pane={pane} side={side} where={where} active={!!step} news={news ? w("news") : undefined} show={show}
    nextText={where === "chat" ? u("toChat") : news ? w("read") : u("nextStep")} towers={[
      { id: "manager", name: t.of(MANAGER.title), Icon: UserRound, look: "bg-s-soft", body: manager }, { id: "chat", name: t.of(CHAT.title), Icon: Sparkles, look: "", body: talk },
      { id: "desk", name: t.of(DESK.title), Icon: Eye, look: "bg-s-soft", body: desk }, { id: "behind", name: t.of(BEHIND.title), Icon: Lightbulb, look: "bg-s-card", body: behind },
    ]} />;
}
