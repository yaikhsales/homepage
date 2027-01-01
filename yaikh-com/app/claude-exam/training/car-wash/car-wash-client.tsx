"use client";

/* Practice 3 in four towers: the messages, the student's plan, the app and the test night. Six parts: 1 understand the problem, 2 tools,
 * 3 who does what, 4 the test night, 5 let the app grow, 6 the student's own small project. The student makes the plan; nobody says "right" or
 * "wrong", Yai only asks and never uses live AI. One thing is live: the answer to an own question to Rithy (lib/practice-coach.ts).
 * `part` 0 = introduction, 7 = end. `shown` = how many events of the night have happened. `fix` = the student changes the plan after it. */
import { useEffect, useRef, useState } from "react";
import { Bot, Check, ClipboardList, ExternalLink, KanbanSquare, Moon, MoonStar, MessageSquare, Send, Smartphone, Sun } from "lucide-react";
import { PLAN_COURSES, PORTAL, type StudyLang } from "@/lib/exam-plan";
import type { Pair } from "@/lib/exam-training";
import { UI } from "../coffee-shop/words";
import { Guide, Msg } from "../people";
import { LABELS, YAI } from "../people-words";
import { EndLink, FOCUS, LINK, PRIMARY, useStudyLang } from "../shared";
import { calm, PLAIN, Progress, smooth, StepDone, Towers, useSteps, Yours } from "../towers";
import { CarWashApp, FIRST_BOOKINGS } from "./car-wash-app";
import { CAR_WASH, type Person } from "./content";
import { allGood, type Happened, PERSONS, type Plan, testNight, upgradeKey } from "./night";
import { Board, grownUp, type Made, nameOf, Outcome, PlanEditor, planned, type Section, YaiAsks } from "./plan-editor";
import { EMPTY_PROJECT, type Plans, readPractice, savePractice } from "./saved-plans";
import { SAY } from "./words";

type Pane = "messages" | "plan" | "app" | "night";
/** Saved as { carWash, own, … }, so that later practices can open the two plans (saved-plans.ts). */
type State = Made & { part: number; night: Happened[]; shown: number; fix: boolean; booked: string[] };
const FRESH: State = { part: 0, asked: [], goal: "", order: [], tools: [], jobs: {}, screens: {}, ups: {}, replies: {}, own: EMPTY_PROJECT, q: 0, night: [], shown: 0, fix: false, booked: FIRST_BOOKINGS };
const { towers: TOWER, part1: P1, part2: P2, part3: P3, part4: P4, part5: P5, own: OWN, end: END } = CAR_WASH;
const TITLES = [P1.title, P2.title, P3.title, P4.title, P5.title, OWN.title], CLOCK: Record<string, string> = { free: "8:00", sick: "9:00", double: "9:30", alarm: "11:00", phone: "11:20", down: "2:00", sunglasses: "7:00" };
const TEMPO = 2600, LAST = 6, DONE = 7, OFFICIAL = `${PORTAL}${PLAN_COURSES.f.slug}/291886`;
type Saved = Plans & { rest: Omit<State, keyof Plan | "goal" | "ups" | "own"> };
const Empty = ({ text }: { text: string }) => <p className="text-s-quiet">{text}</p>;

export default function CarWashClient({ no, lang, next, preview }: { no: string; lang: StudyLang; next: string; /** Shown outside the site. */ preview?: boolean }) {
  const t = useStudyLang(lang), w = (k: keyof typeof SAY) => t.of(SAY[k]), u = (k: keyof typeof UI) => t.of(UI[k]);
  const [s, setS] = useState<State>(FRESH), set = (c: Partial<State>) => setS((x) => ({ ...x, ...c }));
  const [pane, setPane] = useState<Pane>("messages"), [side, setSide] = useState<Pane>("plan"), [section, setSection] = useState<Section>(1), [person, setPerson] = useState<Person>("malis"), [own, setOwn] = useState(""), [writing, setWriting] = useState("");
  const left = useRef<HTMLDivElement>(null), plan = useRef<HTMLDivElement>(null), sky = useRef<HTMLDivElement>(null);

  // The plan stays in this browser, so that the student can go on another day. It is never sent to us.
  useEffect(() => {
    const v = readPractice<Saved>(no);
    if (!v?.rest || !Array.isArray(v.rest.night)) return;
    const x: State = { ...FRESH, ...v.rest, ...v.carWash, own: v.own };
    setS(x); setSection((x.part >= LAST ? 6 : x.part === 4 ? 3 : x.part || 1) as Section); if (x.part === 4 && !x.fix) setSide("night");
  }, [no]);
  useEffect(() => {
    if (s === FRESH) return;
    const { order, tools, jobs, screens, goal, ups, own: project, ...rest } = s;
    savePractice(no, { carWash: { order, tools, jobs, screens, goal, ups }, own: project, saved: s.part === DONE, rest } as Saved);
  }, [s, no]);

  const running = s.part >= 4 && s.shown > 0 && s.shown < s.night.length, over = s.night.length > 0 && s.shown >= s.night.length, good = over && allGood(s.night);
  const missing = P1.order.mustHave.filter((x) => !s.order.includes(x)), happened = s.night.slice(0, s.shown);
  const asks = happened.filter((x) => x.result !== "good").map((x) => P4.events.find((e) => e.id === x.id)!.yai);
  const persons = s.part >= 3 ? PERSONS : [], hasApp = s.part >= 3 || s.order.includes("book"), questions = P1.questions.map((q, i) => ({ ...q, i }));
  const grown = s.part >= 5 && person === "malis" ? P5.upgrades.flatMap((x) => { const up = s.ups[x.id], r = up?.when === 0 && up.who ? x.results[upgradeKey(up.who)] : undefined; return r ? [{ title: t.of(x.job), text: t.of(r[1]) }] : []; }) : [];

  // One event after another, from the evening to the morning.
  useEffect(() => { if (!running) return; const id = setTimeout(() => setS((x) => ({ ...x, shown: x.shown + 1 })), calm() ? 700 : TEMPO); return () => clearTimeout(id); }, [running, s.shown]);
  useEffect(() => { if (s.shown) sky.current?.scrollTo({ top: sky.current.scrollHeight, behavior: smooth() }); }, [s.shown, over]);

  const show = (p: Pane) => { setPane(p); if (p !== "messages") setSide(p); };
  const open = (n: Section) => { setSection(n); plan.current?.scrollTo({ top: 0 }); };
  const go = (part: number) => { set({ part, fix: false }); if (part === 4) return show("night"); if (part < DONE) { open(part as Section); show("plan"); } if (part <= 1 || part === DONE) setPane("messages"); };
  const start = () => { if (missing.length) return; set({ night: testNight(s), shown: 1, fix: false }); show("night"); };
  const change = () => { set({ fix: true }); if (section >= 5) open(1); show("plan"); };
  /** A prepared question has its reply here. An own one goes to the free AI; without an answer Rithy must think about it. */
  async function ask(x: number | string) {
    if (s.asked.includes(x) || writing) return;
    set({ asked: [...s.asked, x] });
    if (typeof x === "number" || preview) return;
    setWriting(x);
    try {
      const d = await (await fetch("/api/exam-students/practice", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ kind: "rithy", text: x, lang: t.lang }), signal: AbortSignal.timeout(40000) })).json();
      if (d.ok && d.text) setS((v) => ({ ...v, replies: { ...v.replies, [x]: d.text } }));
    } catch { /* the prepared reply stands there */ } finally { setWriting(""); }
  }

  const where: Pane = s.part === 0 || s.part === DONE || (s.part === 1 && !s.asked.length) ? "messages" : s.part === 4 && !s.fix ? "night" : "plan";
  useEffect(() => { if (where !== "messages") setSide(where); }, [where]);

  /* ── Yai says what the part is about, and asks ── */
  const task: Pair[] = s.part === 1 ? [P1.task] : s.part === 2 ? [P2.task] : s.part === 3 ? [P3.task, P3.screens.task] : s.part === 4 ? (good ? [P4.allGood] : s.fix && asks.length ? asks : [SAY.testIt]) : s.part === 5 ? [P5.about] : s.part === LAST ? [OWN.task] : [];
  useSteps(left, s.part, [s.asked.length, s.fix, over], false, t.km);

  const talk = <>
    <Msg from="rithy" text={P1.idea[0]} t={t} fresh={s.part === 1 && !s.asked.length} /><Msg from="rithy" text={P1.idea[1]} t={t} fresh={s.part === 1 && !s.asked.length} /></>;
  const replies = s.asked.map((a, i) => <div key={a} data-say={i === s.asked.length - 1 && s.part === 1 ? "" : undefined} className="space-y-2.5"><Yours>{typeof a === "number" ? t.of(P1.questions[a].q) : a}</Yours>{writing === a ? <p role="status" className="font-semibold text-s-link">{w("writing")}</p> : <Msg from="rithy" text={typeof a === "number" ? P1.questions[a].rithy : s.replies[a] || P1.ownReply} t={t}>{typeof a === "string" && s.replies[a] && <p data-live className="mt-1.5 flex gap-1.5 text-[14px] leading-snug text-s-quiet"><Bot size={16} aria-hidden="true" className="mt-0.5 shrink-0" />{w("fromAi")}</p>}</Msg>}</div>);
  const inbox = <>
    {s.part > 0 && s.part < DONE && <Progress part={`${t.num(s.part)} / ${t.num(LAST)}`} steps={TITLES.map((x) => t.of(x))} at={s.part - 1} done={false} />}
    <div ref={left} className="min-h-0 flex-1 space-y-3.5 overflow-y-auto px-4 py-4">
      {s.part === 0 && <>
        <Msg from="yai" text={YAI.hello} t={t} />
        <h2 className="text-[20px] font-semibold leading-snug">{t.of(CAR_WASH.intro)}</h2>
        <p>{t.of(CAR_WASH.about)}</p>
        <button type="button" onClick={() => go(1)} className={PRIMARY}>{u("start")}</button>
        <p className="text-[15px]">{preview ? t.of(CAR_WASH.prepared) : w("live")}</p>
        <p><a href={OFFICIAL} target="_blank" rel="noopener noreferrer" className={`inline-flex min-h-[44px] items-center gap-2 font-semibold ${LINK}`}>{t.w("portal")}<ExternalLink size={17} aria-hidden="true" className="shrink-0" /></a></p>
      </>}
      {s.part > 1 && <StepDone title={t.of(P1.title)}>{talk}{replies}</StepDone>}
      {[2, 3, 4, 5, 6].filter((n) => n < s.part).map((n) => <StepDone key={n} title={t.of(TITLES[n - 1])}>{null}</StepDone>)}
      {s.part > 0 && s.part < DONE && <h2 data-new className="text-[20px] font-semibold leading-snug">{t.of(TITLES[s.part - 1])}</h2>}
      {s.part === 1 && talk}
      {task.map((x, i) => <div key={x[0]} data-say={s.part === 4 && !i ? "" : undefined}><Msg from="yai" text={x} t={t} /></div>)}
      {s.part === 1 && <>
        {replies}
        <div data-now className="space-y-2">
          {s.asked.filter((a) => typeof a === "number").length < questions.length && <p className="font-semibold">{w("ask")}</p>}
          {questions.filter((q) => !s.asked.includes(q.i)).map((q) => <button key={q.i} type="button" data-ask={q.i} onClick={() => ask(q.i)} className={`block min-h-[44px] w-full rounded-xl border-2 border-s-line bg-s-card px-3.5 py-1.5 text-left leading-snug hover:border-s-field ${FOCUS}`}>{t.of(q.q)}</button>)}
          <form onSubmit={(e) => { e.preventDefault(); if (own.trim()) { ask(own.trim()); setOwn(""); } }} className="flex items-end gap-2 pt-1"><label className="min-w-0 flex-1 text-[15px] font-semibold">{t.of(P1.own)}<input value={own} maxLength={200} onChange={(e) => setOwn(e.target.value)} className={`mt-1 block h-12 w-full rounded-xl border-2 border-s-field bg-s-card px-3 text-[17px] font-normal ${FOCUS}`} /></label>
            <button type="submit" aria-label={u("send")} disabled={!own.trim() || !!writing} className={`grid h-12 w-12 shrink-0 place-items-center rounded-full bg-s-main text-s-on-main disabled:bg-s-off disabled:text-s-off-text ${FOCUS}`}><Send size={19} aria-hidden="true" /></button></form>
        </div></>}
      {s.part === DONE && <div data-new className="space-y-3.5">
        <p data-saved className="flex gap-2.5 rounded-xl bg-s-good px-4 py-3 font-bold text-s-good-text"><Check size={20} aria-hidden="true" className="mt-1 shrink-0" />{t.of(OWN.saved)}</p>
        <Msg from="yai" text={END.plan} t={t} />
        <h2 className="text-[20px] font-semibold leading-snug">{t.of(END.title)}</h2>
        <ul className="space-y-2 rounded-xl bg-s-card px-4 py-3">{END.list.map((x) => <li key={x[0]} className="flex gap-2.5"><Check size={20} aria-hidden="true" className="mt-1 shrink-0 text-s-good-text" /><span>{t.of(x)}</span></li>)}</ul>
        <EndLink t={t} next={next} />
      </div>}
    </div>
    <p className="border-t border-s-line px-4 py-2 text-[14px] leading-snug text-s-quiet">{t.of(LABELS.practice)}</p></>;

  const needs = missing.length ? <div data-needs className="mb-3 rounded-xl border-2 border-s-edge bg-s-warm px-3.5 py-2 text-s-text"><p className="font-semibold leading-snug">{w("needs")}</p><ul className="mt-1 list-disc pl-5">{missing.map((x) => <li key={x}>{t.of(P1.order.steps.find((y) => y.id === x)!.text)}</li>)}</ul></div> : null;
  const FOOT = "border-t border-s-line bg-s-card px-4 py-3", wide = `${PRIMARY} w-full justify-center text-center`;
  const editor = <>
    <div ref={plan} className="min-h-0 flex-1 overflow-y-auto px-4 pb-6 pt-4">{s.part ? <PlanEditor t={t} s={s} set={set} upTo={s.part} section={section} onSection={open} person={person} onPerson={setPerson} /> : <Empty text={t.of(CAR_WASH.about)} />}</div>
    {s.part > 0 && s.part < DONE && (s.part !== 4 || s.fix || good) && <div className={FOOT}>{s.part < 4 ? <>{s.part === 2 && !s.tools.length && <p className="mb-2 text-center font-semibold leading-snug">{w("oneTool")}</p>}<button type="button" data-next disabled={s.part === 2 && !s.tools.length} onClick={() => go(s.part + 1)} className={wide}>{t.of(TITLES[s.part])}</button></>
      : s.part === 4 ? (s.fix ? <>{needs}<button type="button" data-next disabled={!!missing.length} onClick={start} className={wide}>{t.of(P4.again)}</button></> : <button type="button" data-next onClick={() => go(5)} className={wide}>{t.of(P5.title)}</button>)
      : s.part === 5 ? <button type="button" data-next disabled={!grownUp(s)} onClick={() => go(6)} className={wide}>{t.of(OWN.title)}</button>
      : <button type="button" data-next disabled={!planned(s)} onClick={() => go(DONE)} className={wide}>{t.of(OWN.save)}</button>}</div>}</>;

  const app = <div className="min-h-0 flex-1 overflow-y-auto p-4"><style>{"@keyframes rise{from{opacity:0;transform:translateY(14px)}}"}</style>{hasApp && s.part
    ? <CarWashApp t={t} booked={s.booked} onBook={(x) => setS((v) => ({ ...v, booked: [...v.booked, x] }))} person={s.part >= 3 ? person : undefined} persons={persons} info={s.screens[person] || []} onPerson={setPerson} keeper={PERSONS.includes(s.jobs.keys as Person) ? nameOf(t, s.jobs.keys) : undefined} grown={grown} />
    : <p className="mx-auto mt-6 grid min-h-[220px] max-w-[300px] place-items-center rounded-2xl border-2 border-dashed border-s-field p-6 text-center text-s-quiet">{u("noApp")}</p>}</div>;

  const time = happened.length ? CLOCK[happened[happened.length - 1].id] : "", morning = happened.at(-1)?.id === "sunglasses";
  const night = <>
    {happened.length > 0 && <p className={`flex items-center gap-3 px-4 py-2.5 text-[22px] font-bold leading-snug text-s-on-ink motion-safe:transition-colors motion-safe:duration-1000 ${morning ? "bg-s-ink" : "bg-s-night"}`}>{morning ? <Sun size={24} aria-hidden="true" className="text-[#FFD27A]" /> : <Moon size={24} aria-hidden="true" className="text-[#F5E9B8]" />}{t.num(time)}</p>}
    <div ref={sky} aria-live="polite" className="min-h-0 flex-1 overflow-y-auto px-4 py-4">
      {s.part < 4 ? <Empty text={w("nightHere")} /> : !happened.length ? <div className="mx-auto mt-6 max-w-[320px] rounded-2xl bg-s-night px-6 py-8 text-center text-s-on-ink"><MoonStar size={48} aria-hidden="true" className="mx-auto text-[#F5E9B8]" /><p className="mt-4 font-semibold">{w("testIt")}</p></div>
        : <ol className="space-y-5">{happened.map((x) => { const e = P4.events.find((y) => y.id === x.id)!; return (
          <li key={x.id} data-event={x.id} data-result={x.result} className="space-y-2 motion-safe:animate-[rise_.5s_ease-out]"><p className="flex gap-3"><b className="w-11 shrink-0 text-s-link">{t.num(CLOCK[x.id])}</b><b className="min-w-0 leading-snug">{t.of(e.event)}</b></p><Outcome t={t} result={x.result} text={t.of(e.texts[x.text]).replace("{x}", nameOf(t, x.who) || "")} />{x.result !== "good" && <YaiAsks t={t} text={e.yai} />}</li>); })}</ol>}
      {good && s.part >= 4 && <p data-good className="mt-5 rounded-xl bg-s-good px-4 py-3 text-[19px] font-bold leading-snug text-s-good-text">{t.of(P4.allGood)}</p>}
    </div>
    {s.part >= 4 && !running && !s.fix && <div className={FOOT}>{needs}{!happened.length ? <><button type="button" data-start disabled={!!missing.length} onClick={start} className={wide}>{t.of(P4.start)}</button>{missing.length > 0 && <button type="button" data-change onClick={change} className={`${PLAIN} mt-2 w-full`}>{t.of(P4.change)}</button>}</>
      : good && s.part === 4 ? <button type="button" data-next onClick={() => go(5)} className={wide}>{t.of(P5.title)}</button>
      : <div className="space-y-2">{!good && s.part === 4 && <button type="button" data-change onClick={change} className={wide}>{t.of(P4.change)}</button>}<button type="button" data-start disabled={!!missing.length} onClick={start} className={`${PLAIN} w-full`}>{t.of(P4.again)}</button></div>}</div>}</>;

  return <Towers<Pane> t={t} title={t.of(CAR_WASH.title)} back={preview ? next : "/claude-exam/training#my-studies"} pane={pane} side={side} where={where} active={s.part > 0 && s.part < DONE} show={show}
    guide={task.length > 0 && !running && <Guide text={task[0]} t={t} />} nextText={where === "plan" ? w("toPlan") : where === "night" ? w("toNight") : u("back")} towers={[
      { id: "messages", name: t.of(TOWER.messages), Icon: MessageSquare, look: "bg-s-soft", body: inbox }, { id: "plan", name: t.of(TOWER.plan), Icon: ClipboardList, look: "bg-s-card", body: editor },
      { id: "app", name: t.of(TOWER.app), Icon: Smartphone, look: "bg-s-soft", body: app }, s.part >= LAST && section === 6 ? { id: "night", name: t.of(OWN.board), Icon: KanbanSquare, look: "bg-s-card", body: <div className="min-h-0 flex-1 overflow-y-auto p-4"><Board t={t} own={s.own} /></div> } : { id: "night", name: t.of(TOWER.night), Icon: MoonStar, look: "bg-s-card", body: night },
    ]} />;
}
