"use client";

/* The practice page is four towers: the messages (Sokha, who owns the shop, the people around it, and Yai, the trainer, who says what to
 * do next), the student's chat with AI, the app, and the app's code. A message comes, the student works in the chat, the app changes. The parts of Claude Code
 * (conversation, prompt box, folder, changes) are in our own name and colours. The answers are prepared, so a whole class can do it at once; only
 * unclear typed answers in the step "qa" go to the live AI, and nobody has to wait for it.
 * `at` is the step (-1 = introduction, STEPS.length = end) and `stage` the place inside the step (stages.ts). */
import { useEffect, useRef, useState } from "react";
import { Check, Code2, FilePen, MessageSquare, Smartphone, Sparkles, X } from "lucide-react";
import type { StudyLang } from "@/lib/exam-plan";
import type { Pair } from "@/lib/exam-training";
import { EndLink, FOCUS, PRIMARY, useStudyLang } from "../shared";
import { LABELS, PEOPLE, type Said, YAI } from "../people-words";
import { Guide, Msg, Seen } from "../people";
import { Ai, calm, Choices, Divider, flash, News, OPTION, PLAIN, Progress, PromptBox, smooth, StepDone, Towers, typeMs, useSteps, wait, Yours } from "../towers";
import { CODE, CoffeeApp, DRINKS, KHQR_CHANGES, Lines } from "./coffee-app";
import { COFFEE, type Kind, type Who } from "./content";
import { grade } from "./grade";
import { type Sale, sameSales, type Stage, stagesOf, STEPS, tally } from "./stages";
import { UI } from "./words";
import { REAL_CLAUDE, YAI_STEPS } from "./yai";

type Pane = "messages" | "chat" | "app" | "code";
type Item = { who: "you" | "ai" | "tool" | "new"; text: Pair; plus?: number; minus?: number };
/** Everything a reload must bring back. `q`: the question AI asks in the step "qa", 5 = "Is it right?", 6 = "which answer?". */
type State = { at: number; stage: number; log: Item[]; app?: Kind; sold: Sale[]; tried: number[]; preset?: Pair; q: number; redo?: boolean; look?: boolean; /** The student asked about the real Claude Code. */ real?: boolean };
const FRESH: State = { at: -1, stage: 0, log: [], sold: [], tried: [], q: -1 };
const QA = COFFEE.steps.find((s) => s.id === "qa")!;
export default function PracticeClient({ no, lang, next, preview }: { no: string; lang: StudyLang; next: string; /** Shown outside the site: nothing is saved on the student's record and no live AI. */ preview?: boolean }) {
  const t = useStudyLang(lang), u = (k: keyof typeof UI, x = "") => t.of(UI[k]).replace("{x}", x);
  const [s, setS] = useState<State>(FRESH), now = useRef(s);
  const set = (c: Partial<State>) => { now.current = { ...now.current, ...c }; setS(now.current); };
  const [pane, setPane] = useState<Pane>("messages"), [side, setSide] = useState<Pane>("chat");
  const [picks, setPicks] = useState<number>(), [who, setWho] = useState<Who[]>([]), [verdict, setVerdict] = useState<boolean[]>([]);
  const [wrong, setWrong] = useState(false), [working, setWorking] = useState(false), [own, setOwn] = useState("");
  const chat = useRef<HTMLDivElement>(null), left = useRef<HTMLDivElement>(null), code = useRef<HTMLDivElement>(null), screen = useRef<HTMLDivElement>(null), old = useRef(0);

  // A reload brings everything back, until the browser closes: schools share computers.
  const store = `practice-coffee-4-${no}`;
  useEffect(() => {
    try {
      const v = JSON.parse((preview ? localStorage : sessionStorage).getItem(store) || "null") as State | null;
      if (v && Array.isArray(v.log) && v.at <= STEPS.length) { old.current = v.log.length; now.current = v; setS(v); }
    } catch { /* starts at the beginning */ }
  }, [store, preview]);
  useEffect(() => { if (s !== FRESH) try { (preview ? localStorage : sessionStorage).setItem(store, JSON.stringify(s)); } catch { /* not remembered */ } }, [s, store, preview]);

  const step = STEPS[s.at], stages = step ? stagesOf(step) : [], stage: Stage | undefined = stages[s.stage];
  const tryDone = stage?.t === "try" && stage.prompts.some((p, i) => p.good && s.tried.includes(i));
  // The student first says that the change in the app is seen, then the step can end.
  const done = !!step && (!stage || tryDone) && !s.look;
  const news = done && !working && s.at + 1 < STEPS.length;
  /** Who writes at the beginning of a step, in order. */
  const mail = (i: number): Said[] => [...(YAI_STEPS[STEPS[i]?.id]?.people || []), { from: "sokha", text: i ? STEPS[i]?.message || COFFEE.start.text : COFFEE.start.text }];
  const first = t.of(PEOPLE[mail(s.at + 1)[0].from].name);
  const clean = () => { setPicks(undefined); setWho([]); setVerdict([]); setWrong(false); };
  const advance = (c: Partial<State> = {}) => {
    clean();
    const n = now.current.stage + 1, coming = STEPS[now.current.at] && stagesOf(STEPS[now.current.at])[n];
    set({ stage: n, preset: undefined, ...(coming?.t === "sales" ? { sold: [] } : {}), ...c });
  };
  const go = (at: number) => {
    clean(); setPane("messages");
    const qa = STEPS[at]?.id === "qa";
    set({ at, stage: 0, preset: qa ? QA.prompt : undefined, q: -1, look: false, tried: [], ...(qa ? { app: undefined, sold: [] } : {}) });
  };

  /* ── the conversation ── */
  const add = (...items: Item[]) => set({ log: [...now.current.log, ...items] });
  const say = async (text: Pair) => { add({ who: "ai", text }); await wait(typeMs(t.of(text))); };
  const make = async (app: Kind, reply: Pair = UI.ready) => {
    await wait(700);
    add({ who: "tool", text: ["coffee-shop.html", "coffee-shop.html"], plus: CODE[app].filter((l) => l[0] === "+").length, minus: CODE[app].filter((l) => l[0] === "-").length });
    await wait(500); set({ app, look: true, ...(app === "fixed" ? {} : { sold: [] }) }); await say(reply);
  };
  const ask = async (q: number) => {
    if (q < 5) await say(QA.questions![q].q); else if (q === 5) { await say(QA.summary!.q); } else await say(UI.which);
    set({ q });
  };

  async function send() {
    if (working) return;
    if (s.preset) {
      const text = s.preset;
      setWorking(true);
      if (stage?.t === "try" || stage?.t === "qa") add({ who: "new", text: UI.session });
      add({ who: "you", text }); set({ preset: undefined });
      if (stage?.t === "try") { const i = stage.prompts.findIndex((p) => p.text[0] === text[0]); await make(stage.prompts[i].app); set({ tried: [...now.current.tried, i] }); }
      else if (stage?.t === "qa") { await wait(600); await ask(0); }
      else if (stage?.t === "prompt") {
        if (stage.app) await make(stage.app, stage.reply); else { await wait(900); await say(stage.reply); }
        advance(stage.app ? {} : { look: false });
      }
      return setWorking(false);
    }
    const text = own.trim(), q = s.q;
    if (stage?.t !== "qa" || q < 0 || q > 4 || text.length < 2) return;
    setOwn(""); setWorking(true); setWrong(false); set({ q: -1 }); add({ who: "you", text: [text, text] });
    let right = grade(q, text);
    if (right === null && !preview) try {
      const d = await (await fetch("/api/exam-students/practice", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ kind: "answer", q, text, lang: t.lang }), signal: AbortSignal.timeout(25000) })).json();
      right = typeof d.right === "boolean" ? d.right : null;
    } catch { /* the student chooses an answer */ }
    else await wait(500);
    await answered(q, right); setWorking(false);
  }
  async function answered(q: number, right: boolean | null) {
    if (right) return ask(now.current.redo || q === 4 ? 5 : q + 1);
    if (right === null) await say(UI.choose); else setWrong(true);
    await ask(q);
  }
  async function choose(i: number) {
    const q = s.q, sum = QA.summary!;
    setWorking(true); setWrong(false); set({ q: -1 });
    add({ who: "you", text: q < 5 ? QA.questions![q].a[i] : q === 5 ? (i ? sum.no : sum.yes) : QA.questions![i].q });
    await wait(500);
    if (q < 5) await answered(q, QA.questions![q].right === i);
    else if (q === 5 && i) await ask(6);
    else if (q === 6) { set({ redo: true }); await ask(i); }
    else { await make(QA.app!); advance({ redo: false }); }
    setWorking(false);
  }
  const choices: Pair[] = working || stage?.t !== "qa" || s.q < 0 ? [] : s.q < 5 ? QA.questions![s.q].a : s.q === 5 ? [QA.summary!.yes, QA.summary!.no] : QA.questions!.map((x) => x.q);

  /** The newest message stays in sight; a list of changes is read from its top. */
  useEffect(() => {
    const box = chat.current, list = box?.querySelector("[data-changes]");
    box?.scrollTo({ top: list ? box.scrollTop + list.getBoundingClientRect().top - box.getBoundingClientRect().top - 70 : box.scrollHeight, behavior: smooth() });
  }, [s.log.length, s.q, s.stage, working, pane, side]);
  /** A small change in the code is scrolled into sight. */
  useEffect(() => {
    const box = code.current, line = s.app === "fixed" || s.app === "khqr" ? box?.querySelector("[data-new-line]") : null;
    if (box) box.scrollTop = line ? box.scrollTop + line.getBoundingClientRect().top - box.getBoundingClientRect().top - 90 : 0;
  }, [s.app, pane, side]);
  useEffect(() => { if (s.look && !working) flash(screen.current); }, [s.look, working, pane, side]);
  const soldRight = stage?.t === "sales" && sameSales(s.sold, stage.want);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { if (soldRight) { const id = setTimeout(() => advance(), 700); return () => clearTimeout(id); } }, [soldRight]);

  /* ── Yai, the trainer: one thing at a time ── */
  const yai = YAI_STEPS[step?.id || ""] as Record<string, Pair> | undefined;
  const last = stage?.t === "try" && s.tried.length ? stage.prompts[s.tried[s.tried.length - 1]] : undefined;
  const notYet = (): Pair => (stage?.t === "sort" ? YAI_STEPS.plan.wrong as Pair : step?.id === "qa" ? yai!.wrong : step?.id === "check" && s.stage === 0 ? yai!.wrongTotal : stage?.t === "prompt" ? yai!.wrongFix || yai!.wrongPrompt : stage?.t === "changes" ? yai!.wrongChange : COFFEE.words.wrong);
  /** What Yai says now, under the exercise; nothing = the words at the beginning of the exercise are enough. */
  const line: Pair | undefined = !step || (working && !wrong) ? undefined : s.look ? YAI.toApp : wrong ? notYet() : (s.preset && stage?.t !== "qa") || stage?.t === "changes" ? YAI.toChat : last ? yai![last.app] : done ? yai?.done || YAI.good : undefined;
  const lead: Pair | undefined = !step ? undefined : s.stage > 0 && !done ? YAI.good : yai?.start;
  useSteps(left, s.at, [s.stage, news, pane, line?.[0]], done, t.km);
  const seen = s.look && !working && <Seen t={t} onSeen={() => set({ look: false })} onAgain={() => { show("app"); flash(screen.current); }} />;

  /* ── the exercise ── */
  const checkBtn = (ready: boolean, right: () => boolean, then: () => void) => <button type="button" disabled={!ready} onClick={() => (right() ? then() : setWrong(true))} className={`${PRIMARY} mt-3`}>{u("check")}</button>;
  const question = (q: Pair, a: Pair[], right: number, then: () => void) => (
    <fieldset><legend className="font-semibold">{t.of(q)}</legend>
      <div className="mt-2 space-y-2">{a.map((x, i) => <label key={x[0]} className={OPTION(picks === i)}><input type="radio" name={q[0]} checked={picks === i} onChange={() => { setPicks(i); setWrong(false); }} className="h-5 w-5 shrink-0 accent-s-main" /><span>{t.of(x)}</span></label>)}</div>
      {checkBtn(picks !== undefined, () => picks === right, then)}
    </fieldset>
  );

  function task() {
    if (!stage) return null;
    switch (stage.t) {
      case "choice": return question(stage.q, stage.a, stage.right, () => advance());
      case "sort": return <>
        <ul className="space-y-2">{stage.cards.map((c, i) => <li key={c.text[0]} className="rounded-xl border border-s-line bg-s-card px-4 py-2.5">
          {t.of(c.text)}
          <span role="group" aria-label={t.of(c.text)} className="mt-1.5 flex flex-wrap gap-2">{(["sokha", "you", "ai"] as Who[]).map((w) => <button key={w} type="button" aria-pressed={who[i] === w} onClick={() => { setWho((v) => { const n = [...v]; n[i] = w; return n; }); setWrong(false); }} className={`min-h-[44px] rounded-full border-2 px-4 text-[16px] font-bold leading-snug ${FOCUS} ${who[i] === w ? "border-s-ink bg-s-ink text-s-on-ink" : "border-s-field bg-s-card hover:border-s-field"}`}>{t.of(stage.who[w])}</button>)}</span>
        </li>)}</ul>
        {checkBtn(stage.cards.every((_, i) => who[i]), () => stage.cards.every((c, i) => who[i] === c.who), () => advance())}</>;
      case "try": return <ol className="space-y-3">{stage.prompts.map((p, i) => { const tried = s.tried.includes(i), inBox = s.preset?.[0] === p.text[0]; return (
        <li key={i} className={`rounded-xl border-2 bg-s-card px-4 py-3 ${inBox ? "border-s-edge" : tried ? (p.good ? "border-s-tick" : "border-s-field") : "border-s-line"}`}>
          <p>{t.of(p.text)}</p>
          {tried ? (p.good ? <Check size={22} aria-label={u("rightOne")} className="mt-1 text-s-good-text" /> : <X size={22} aria-label={u("wrongOne")} className="mt-1 text-s-bad-text" />)
            : inBox ? null
            : <button type="button" disabled={working} onClick={() => set({ preset: p.text, look: false })} className={`mt-2 min-h-[44px] rounded-full border-2 border-s-ink bg-s-card px-5 font-bold hover:bg-s-soft disabled:opacity-50 ${FOCUS}`}>{u("tryIt")}</button>}
        </li>); })}</ol>;
      case "qa": return s.preset ? null : <p className="font-semibold">{t.of(QA.own!)}</p>;
      case "sales": { const have = tally(s.sold), want = tally(stage.want); return <>
        <p>{t.of(stage.text)}</p>
        <ul className="mt-3 space-y-1.5">{[...want].map(([k, n]) => { const [d, by] = k.split(" "), h = have.get(k) || 0; return <li key={k} className={`flex justify-between gap-3 rounded-lg bg-s-card px-4 py-2 font-semibold ${h === n ? "text-s-good-text" : h > n ? "text-s-bad-text" : ""}`}><span>{t.of(DRINKS[+d])}{by && `, ${by === "khqr" ? "KHQR" : t.of(COFFEE.words.cash)}`}</span><span>{t.num(h)} / {t.num(n)}</span></li>; })}</ul>
        {s.sold.length > 0 && !soldRight && <button type="button" onClick={() => set({ sold: [] })} className={`mt-3 min-h-[44px] rounded-full border-2 border-s-field bg-s-card px-5 font-bold hover:border-s-field ${FOCUS}`}>{u("clear")}</button>}</>; }
      case "prompt": return s.preset || working ? null : question(stage.q, stage.a, stage.right, () => { clean(); set({ preset: stage.a[stage.right] }); });
      case "changes": return <p className="font-semibold">{t.of(stage.text)}</p>;
    }
  }

  /* ── the other towers ── */
  const decide = (i: number, v: boolean) => {
    if (stage?.t !== "changes") return;
    const n = [...verdict]; n[i] = v; setVerdict(n); setWrong(false);
    if (stage.list.every((c, j) => n[j] === c.accept)) { setWorking(true); make(stage.app).then(() => { advance(); setWorking(false); }); }
    else if (stage.list.every((_, j) => n[j] !== undefined)) setWrong(true);
  };
  const changes = stage?.t === "changes" && !working && <div data-changes><p className="font-semibold">{t.of(stage.text)}</p>
    <ul className="mt-2 space-y-3">{stage.list.map((c, i) => <li key={c.text[0]} className="rounded-xl border border-s-line p-3"><p className="mb-2 font-semibold">{t.of(c.text)}</p><Lines of={KHQR_CHANGES[i]} />
      <div className="mt-2 flex flex-wrap gap-2">{([true, false] as const).map((v) => <button key={String(v)} type="button" aria-pressed={verdict[i] === v} onClick={() => decide(i, v)} className={`inline-flex min-h-[44px] items-center gap-2 rounded-full border-2 px-4 font-bold ${FOCUS} ${verdict[i] === v ? "border-s-ink bg-s-ink text-s-on-ink" : "border-s-field bg-s-card"}`}>{v ? <Check size={18} aria-hidden="true" /> : <X size={18} aria-hidden="true" />}{t.of(v ? COFFEE.words.accept : COFFEE.words.reject)}</button>)}</div></li>)}</ul></div>;

  /** Where the student has something to do now. */
  const where: Pane = working || s.preset ? "chat" : s.look ? "app" : done || !stage ? "messages" : stage.t === "qa" || stage.t === "changes" ? "chat" : stage.t === "sales" ? "app" : "messages";
  const show = (p: Pane) => { setPane(p); if (p !== "messages") setSide(p); };
  // At a medium width the right side follows the work.
  useEffect(() => { if (where !== "messages") setSide(where); }, [where]);
  const typing = stage?.t === "qa" && s.q >= 0 && s.q < 5 && !working;
  const canSend = !working && (!!s.preset || (typing && own.trim().length > 1));
  const Num = ({ n }: { n: number }) => (s.at < 0 ? <span className="mr-2 inline-grid h-6 w-6 shrink-0 place-items-center rounded-full bg-s-main text-[14px] font-bold leading-none text-s-on-main">{t.num(n)}</span> : null);
  /** Sokha's first message comes with the menu. */
  const letters = (i: number, fresh?: boolean) => mail(i).map((m) => <Msg key={m.text[0]} {...m} t={t} fresh={fresh}>{i === 0 && <ul className="mt-2 border-t border-s-line pt-1.5">{COFFEE.menu.map((x) => <li key={x[0]} className="py-0.5">{t.of(x)}</li>)}</ul>}</Msg>);
  const explained = (look: string) => <ol className={`space-y-2 rounded-xl text-[16px] ${look}`}>{COFFEE.screen.map((x, i) => <li key={x[0]} className="flex"><Num n={i + 1} /><span>{t.of(x)}</span></li>)}</ol>;
  const nextText = where === "chat" ? u("toChat") : where === "app" ? u("toApp") : news ? u("read", first) : u("back");

  const inbox = <>
    {step && <Progress part={t.of(COFFEE.parts[step.part])} steps={STEPS.map((x) => t.of(x.title))} at={s.at} done={done} />}
    <div ref={left} className="min-h-0 flex-1 space-y-3.5 overflow-y-auto px-4 py-4">
          {s.at < 0 && <>
            <Msg from="yai" text={YAI.hello} t={t} />
            <h2 className="text-[20px] font-semibold leading-snug">{t.of(COFFEE.about)}</h2>
            <button type="button" onClick={() => go(0)} className={PRIMARY}>{u("start")}</button>
            <p className="text-[15px]">{t.of(COFFEE.honest)}</p>
            {explained("bg-s-card px-4 py-3 min-[700px]:hidden")}
          </>}
          {STEPS.slice(0, Math.max(0, s.at)).map((x, i) => <StepDone key={x.id} title={t.of(x.title)}>{letters(i)}</StepDone>)}
          {step && <>
            <div data-new><h2 className="text-[20px] font-semibold leading-snug">{t.of(step.title)}</h2>{step.skill && <p lang="en" className="text-[15px] font-semibold text-s-link">{step.skill}</p>}</div>
            {letters(s.at, s.stage === 0 && !done)}
            {step.about && <p>{t.of(step.about)}</p>}
            {stages.slice(0, s.stage).map((x, i) => "after" in x && x.after ? <p key={i} className="font-semibold text-s-good-text">{t.of(x.after)}</p> : null)}
            <div data-now={s.stage}>
              {lead && <div className="mb-3.5"><Msg from="yai" text={lead} t={t} /></div>}
              {task()}
              {line && <div data-say className="mt-3.5"><Msg from="yai" text={line} t={t}>{seen}</Msg></div>}
              {done && <>{step.id === "check" && <p className="mt-3.5 font-semibold">{t.of(step.after!)}</p>}
                {news ? <News text={u("news", first)} button={u("read", first)} onClick={() => go(s.at + 1)} />
                  : <button type="button" disabled={working} onClick={() => go(s.at + 1)} className={`${PRIMARY} mt-4`}>{u("nextStep")}</button>}</>}
            </div>
          </>}
          {s.at >= STEPS.length && <div data-new className="space-y-3.5">
            <h2 className="text-[20px] font-semibold leading-snug">{u("part")}</h2>
            {s.real ? <><p className="ml-auto w-fit max-w-[88%] rounded-2xl rounded-br-md bg-s-card px-4 py-2.5 font-semibold">{t.of(REAL_CLAUDE.ask)}</p>{REAL_CLAUDE.answer.map((x) => <Msg key={x[0]} from="yai" text={x} t={t} />)}</>
              : <button type="button" onClick={() => set({ real: true })} className={`${PLAIN} text-left leading-snug`}>{t.of(REAL_CLAUDE.ask)}</button>}
            <div className="flex flex-wrap gap-3"><EndLink t={t} next={next} />
              <button type="button" onClick={() => { old.current = 0; clean(); now.current = { ...FRESH, log: [] }; setS(now.current); setSide("chat"); }} className={PLAIN}>{u("again")}</button></div>
          </div>}
    </div>
    <p className="border-t border-s-line px-4 py-2 text-[14px] leading-snug text-s-quiet">{t.of(LABELS.practice)}</p></>;
  const talk = <>
    <div ref={chat} aria-live="polite" className="min-h-0 flex-1 space-y-4 overflow-y-auto px-4 pb-5 pt-4">
                {!s.log.length && <p className={`text-s-quiet ${s.at < 0 ? "min-[700px]:hidden" : ""}`}><Num n={1} />{u("noChat")}</p>}
                {s.at < 0 && explained("hidden min-[700px]:block")}
                {s.log.map((m, i) => m.who === "new" ? <Divider key={i}>{t.of(m.text)}</Divider>
                  : m.who === "tool" ? <p key={i} lang="en" className="flex w-fit items-center gap-2 rounded-lg border border-s-line px-3 py-1.5 font-mono text-[14px] leading-snug"><FilePen size={16} aria-hidden="true" />{m.text[0]} <span className="text-s-good-text">+{m.plus}</span>{!!m.minus && <span className="text-s-bad-text">-{m.minus}</span>}</p>
                  : m.who === "you" ? <Yours key={i}>{t.of(m.text)}</Yours>
                  : <Ai key={i} text={t.of(m.text)} live={i >= old.current} />)}
                {stage?.t === "qa" && s.q === 5 && !working && <blockquote className="rounded-xl border-l-4 border-s-link bg-s-soft px-4 py-3">{t.of(QA.summary!.text)}</blockquote>}
                {choices.length > 0 && <Choices t={t} list={choices} onChoose={choose} />}
                {changes}
                {working && <p role="status" className="font-semibold text-s-link">{u("working")}</p>}
    </div>
    {s.preset && !working && <p role="status" className="border-t border-s-line bg-s-warm px-4 py-2 font-semibold">{u("sendIt")}</p>}
    <PromptBox t={t} value={s.preset ? t.of(s.preset) : own} typing={typing} canSend={canSend} folder="coffee-shop" mode={u("mode")} send={u("send")} num={(n) => <Num n={n} />} onChange={setOwn} onSend={send}
      placeholder={typing ? u("answer") : s.at < 0 || s.at >= STEPS.length || stage?.t === "qa" ? "Prompt box" : u("noPrompt")} /></>;
  const app = <div ref={screen} className="min-h-0 flex-1 overflow-y-auto p-4">
          {s.app ? <CoffeeApp key={s.app} kind={s.app} t={t} sold={s.sold} onSold={(x) => set({ sold: x, look: false })} />
            : <div className="mx-auto mt-4 grid h-[340px] max-w-[230px] place-items-center rounded-[28px] border-[3px] border-dashed border-s-field p-5 text-center text-s-quiet"><p><Num n={4} />{u("noApp")}</p></div>}
  </div>;
  const file = <div ref={code} className="min-h-0 flex-1 overflow-y-auto p-4">
          {s.app ? <><p className="text-[15px]">{u("codeNote")}</p><p className="mt-1 text-[15px]">{u("colours")}</p><p lang="en" className="mb-1.5 mt-3 font-mono text-[14px] font-semibold">coffee-shop.html</p><Lines of={CODE[s.app]} /></> : <p className="text-s-quiet"><Num n={5} />{u("noCode")}</p>}
  </div>;
  return <Towers<Pane> t={t} title={t.of(COFFEE.title)} back={preview ? next : "/claude-exam/training#my-studies"} pane={pane} side={side} where={where} active={s.at >= 0 && s.at < STEPS.length} news={news ? u("news", first) : undefined} count={mail(s.at + 1).length} guide={step && (!working || wrong) && <Guide text={news && line === YAI.good ? YAI.newMessage : line || lead!} t={t}>{seen}</Guide>} nextText={nextText} show={show} towers={[
    { id: "messages", name: u("messages"), Icon: MessageSquare, look: "bg-s-soft", body: inbox }, { id: "chat", name: u("chat"), full: t.of(LABELS.chatTitle), Icon: Sparkles, look: "", body: talk },
    { id: "app", name: u("app"), Icon: Smartphone, look: "bg-s-soft", body: app }, { id: "code", name: u("code"), Icon: Code2, look: "bg-s-card", body: file },
  ]} />;
}
