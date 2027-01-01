"use client";

/* Practice 4 in four towers: the messages, the chat with AI, the app and the student's checks. The student explains, tries the page, says what is wrong
 * or accepts it; a flaw that the student has not seen is found by a customer. No "right", "wrong" or points, and everything is prepared: no live AI.
 * `part` 0 = introduction, 1 = the plan, 2 to 4 = the three pages, 5 = the own project, 6 = end. */
import { useEffect, useRef, useState } from "react";
import { Check, ClipboardCheck, ClipboardList, ExternalLink, KanbanSquare, Lock, MessageSquare, MessagesSquare, Plus, Smartphone, UserRound, X } from "lucide-react";
import { PLAN_COURSES, PORTAL, type StudyLang } from "@/lib/exam-plan";
import type { Pair } from "@/lib/exam-training";
import { CAR_WASH, type Person } from "../car-wash/content";
import type { Plan } from "../car-wash/night";
import { Board, type Made, PlanEditor, type Section, YaiAsks } from "../car-wash/plan-editor";
import { EMPTY_PROJECT, type OwnProject, type Plans, readPlans, readPractice, savePractice } from "../car-wash/saved-plans";
import { CHECKS } from "../check-lesson";
import { UI } from "../coffee-shop/words";
import { shuffled } from "../mix";
import { Guide, Msg } from "../people";
import { LABELS, type PersonId, YAI } from "../people-words";
import { EndLink, FOCUS, LINK, PRIMARY, useStudyLang } from "../shared";
import { Ai, OPTION, PLAIN, Progress, smooth, StepDone, Towers, useSteps, Yours } from "../towers";
import { BUILD, type Detail, flaws, type Kind, type Task } from "./content";
import TheApp, { type PageId } from "./the-app";
import { SAY } from "./words";

type Pane = "messages" | "chat" | "app" | "notes";
/** make = put the prompt together, check = try the page, tell = choose the feedback, customer = a customer found something, done = the page is good. */
type Phase = "make" | "check" | "tell" | "customer" | "done";
type Said = { who: "you" | "ai"; text: Pair | string };
type Page = { phase: Phase; picked: string[]; own: string; told: string[]; rounds: number; chat: Said[]; gave: string[]; found: { id: string; customer: boolean }[]; news: string[]; order: string[]; tint: boolean };
type State = { part: number; pages: Record<string, Page>; ticks: string[]; diary: string[]; reflect: string[] };
const NEW_PAGE: Page = { phase: "make", picked: [], own: "", told: [], rounds: 0, chat: [], gave: [], found: [], news: [], order: [], tint: false };
const FRESH: State = { part: 0, pages: {}, ticks: [], diary: ["", "", "", ""], reflect: ["", "", ""] };
const { tasks: TASKS, labels: L, towers: TOWER } = BUILD, OWN = 5, DONE = 6;
const TITLES: Pair[] = [BUILD.plan.title, ...TASKS.map((x) => x.title), BUILD.own.title], KINDS: Kind[] = ["product", "process", "performance"];
const OFFICIAL = `${PORTAL}${PLAN_COURSES.f.slug}/291901`;
/** A plan that brings Rithy through the test night of practice 3, for a student without a saved one. */
export const RITHY: Plan & { goal: string } = {
  goal: "", order: ["book", "valuables", "keyIn", "before", "clean", "after", "lock", "keyBack"], tools: ["phone", "keyBox", "ai", "code"],
  jobs: { bookings: "code", schedule: "together", offer: "agent", keys: "sophal", clean: "piseth", tell: "code", missing: "rithy" },
  screens: { malis: ["myBooking", "myPhotos", "comingDown"], vanna: ["allBookings"], piseth: ["nextCar"], sophal: ["keyList", "allBookings"], rithy: ["allBookings", "income"] },
};
const noAi = (p: Pair): Pair => [p[0].replace(/^AI:\s*/, ""), p[1].replace(/^AI៖\s*/, "")];
const detailsOf = (x: Task) => [...x.details, x.surprise];

export default function BuildClient({ no, lang, next, preview }: { no: string; lang: StudyLang; next: string; /** Shown outside the site. */ preview?: boolean }) {
  const t = useStudyLang(lang), w = (k: keyof typeof SAY) => t.of(SAY[k]), u = (k: keyof typeof UI) => t.of(UI[k]), store = `practice-build-app-${no}`;
  const [s, setS] = useState<State>(FRESH), set = (c: Partial<State>) => setS((x) => ({ ...x, ...c }));
  const [pane, setPane] = useState<Pane>("messages"), [side, setSide] = useState<Pane>("chat");
  const [made, setMade] = useState<Made>({ ...RITHY, asked: [], replies: {}, ups: {}, own: EMPTY_PROJECT, q: 0 }), [mine, setMine] = useState(false), [section, setSection] = useState<Section>(1), [person, setPerson] = useState<Person>("malis");
  const left = useRef<HTMLDivElement>(null), chat = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const p = readPractice<Plans & { rest?: Partial<Made> }>(no);
    if (p) { setMine(true); setMade((x) => ({ ...x, ...p.carWash, own: p.own, asked: p.rest?.asked || [], replies: p.rest?.replies || {} })); }
    try { const v = JSON.parse(localStorage.getItem(store) || "null"); if (typeof v?.part === "number" && v.pages && Array.isArray(v.diary)) setS({ ...FRESH, ...v }); } catch { /* start new */ }
  }, [no, store]);
  useEffect(() => { if (s !== FRESH) try { localStorage.setItem(store, JSON.stringify(s)); } catch { /* not remembered */ } }, [s, store]);
  /** The plan is the one of practice 3; a change goes back there. */
  const changePlan = (c: Partial<Made>) => { const m = { ...made, ...c }; setMade(m); const { order, tools, jobs, screens, goal, ups } = m; savePractice(no, { ...readPlans(no), carWash: { order, tools, jobs, screens, goal, ups }, own: m.own }); };

  const at = s.part - 2, task = TASKS[at] as Task | undefined, page = (task && s.pages[task.id]) || NEW_PAGE, phase = page.phase, bad = task && page.rounds ? flaws(task, page.told) : [];
  const change = (c: Partial<Page>) => task && setS((x) => ({ ...x, pages: { ...x.pages, [task.id]: { ...NEW_PAGE, ...x.pages[task.id], ...c } } }));
  const show = (p: Pane) => { setPane(p); if (p !== "messages") setSide(p); };
  const go = (part: number) => { set({ part }); show("chat"); setPane(part === 1 || part === DONE || (part > 1 && part < OWN) ? "messages" : "chat"); };
  const where: Pane = s.part === 0 || s.part === DONE || (task && (phase === "customer" || phase === "done")) ? "messages" : task && phase === "check" ? "app" : "chat";
  useEffect(() => { if (where !== "messages") setSide(where); }, [where]);

  /* ── explain ── */
  const prompt = (): Pair => { const cards = task!.details.filter((d) => page.picked.includes(d.id)).map((d) => d.card!), own = page.own.trim(); return [0, 1].map((k) => [task!.start[k], ...cards.map((c) => c[k]), own].filter(Boolean).join(" ")) as Pair; };
  const send = () => {
    const lost = task!.id === "photos" && !page.picked.includes("short");
    change({ phase: "check", told: page.picked, rounds: 1, order: shuffled([...detailsOf(task!).map((d) => d.id), "v0", "v1"]), chat: [{ who: "you", text: prompt() }, { who: "ai", text: lost ? SAY.long : noAi(L.ready) }] });
    show("app");
  };
  /* ── give feedback ── */
  const tell = (id: string) => {
    const vague = /^v\d$/.test(id) ? BUILD.vague[Number(id[1])] : undefined, d = detailsOf(task!).find((y) => y.id === id), say = (text: Pair, reply: Pair) => [...page.chat, { who: "you", text }, { who: "ai", text: noAi(reply) }] as Said[], gave = [...page.gave, id];
    if (vague) change({ chat: say(vague.text, vague.reply), gave, rounds: page.rounds + 1, tint: page.tint || id === "v0", news: [...page.news, "vague"], phase: "check" });
    else if (page.told.includes(d!.id)) change({ chat: say(d!.feedback, BUILD.already), gave, news: [...page.news, "already"], phase: "check" });
    else change({ chat: say(d!.feedback, L.changed), gave, told: [...page.told, id], rounds: page.rounds + 1, found: [...page.found, { id, customer: page.news.includes(`c:${id}`) }], news: d!.kind === "surprise" && bad.length === 1 ? [...page.news, "surprise"] : page.news, phase: "check" });
    show("app");
  };
  /* ── decide ── */
  const accept = () => {
    const first: Detail | undefined = bad[0];
    change(first ? { phase: "customer", news: page.news.includes(`c:${first.id}`) ? page.news : [...page.news, `c:${first.id}`] } : { phase: "done" });
    setPane("messages");
  };

  /* ── tower 1: messages ── */
  const from = (p: PersonId, text: Pair, fresh?: boolean) => <Msg from={p} about={p === "vanna" ? CAR_WASH.people.vanna.role : undefined} text={text} t={t} fresh={fresh} />;
  const yai: Pair | undefined = s.part === 1 ? (mine ? BUILD.plan.text : BUILD.plan.none) : s.part === OWN ? BUILD.own.task : !task || phase === "done" ? undefined : phase === "make" ? L.make : phase === "check" ? L.try : phase === "tell" ? L.feedback : BUILD.yai.tooEarly;
  useSteps(left, s.part, [phase, page.news.length, page.rounds], false, t.km);
  const news = (n: string) => n === "vague" ? from("yai", BUILD.vagueYai) : n === "already" ? from("yai", BUILD.yai.noFlawSeen) : n === "surprise" ? from("yai", BUILD.yai.surprise) : (() => { const c = detailsOf(task!).find((d) => `c:${d.id}` === n)!.complaint; return from(c.from, c.text, phase === "customer" && n === page.news.at(-1)); })();
  const happy = task && BUILD.happy.find((h) => h.task === task.id)!;
  const inbox = <>
    {s.part > 0 && s.part < DONE && <Progress part={`${t.num(s.part)} / ${t.num(OWN)}`} steps={TITLES.map((x) => t.of(x))} at={s.part - 1} done={false} />}
    <div ref={left} className="min-h-0 flex-1 space-y-3.5 overflow-y-auto px-4 py-4">
      {s.part === 0 && <>
        {from("yai", YAI.hello)}
        <h2 className="text-[20px] font-semibold leading-snug">{t.of(BUILD.about)}</h2>
        <button type="button" onClick={() => go(1)} className={PRIMARY}>{u("start")}</button>
        <p className="text-[15px]">{t.of(BUILD.prepared)}</p>
        <p><a href={OFFICIAL} target="_blank" rel="noopener noreferrer" className={`inline-flex min-h-[44px] items-center gap-2 font-semibold ${LINK}`}>{t.w("portal")}<ExternalLink size={17} aria-hidden="true" className="shrink-0" /></a></p>
      </>}
      {TITLES.slice(0, Math.max(0, s.part - 1)).map((x) => <StepDone key={x[0]} title={t.of(x)}>{null}</StepDone>)}
      {s.part > 0 && s.part < DONE && <h2 data-new className="text-[20px] font-semibold leading-snug">{t.of(TITLES[s.part - 1])}</h2>}
      {task && from(task.message.from, task.message.text, phase === "make")}
      {task && page.news.map((n, i) => <div key={i} data-event={n}>{news(n)}</div>)}
      {task && phase === "done" && <div data-happy>{from(happy!.from, happy!.text, true)}</div>}
      {yai && <div data-now>{from("yai", yai)}</div>}
      {task && phase === "customer" && <button type="button" data-back onClick={() => { change({ phase: "tell" }); show("chat"); }} className={PRIMARY}>{t.of(L.back)}</button>}
      {task && phase === "done" && <button type="button" data-next onClick={() => go(s.part + 1)} className={PRIMARY}>{t.of(at < TASKS.length - 1 ? L.next : BUILD.own.title)}</button>}
      {s.part === DONE && <div data-new className="space-y-3.5">
        {from(BUILD.end.message.from, BUILD.end.message.text, true)}
        <ul className="space-y-2 rounded-xl bg-s-card px-4 py-3">{BUILD.end.list.map((x) => <li key={x[0]} className="flex gap-2.5"><Check size={20} aria-hidden="true" className="mt-1 shrink-0 text-s-good-text" /><span>{t.of(x)}</span></li>)}</ul>
        <EndLink t={t} next={next} />
      </div>}
    </div>
    <p className="border-t border-s-line px-4 py-2 text-[14px] leading-snug text-s-quiet">{t.of(LABELS.practice)}</p></>;

  /* ── tower 2: the plan, the chat, the own project ── */
  const FOOT = "border-t border-s-line bg-s-card px-4 py-3", wide = `${PRIMARY} w-full justify-center text-center`, H = "text-[17px] font-bold leading-snug", area = `mt-1.5 block w-full resize-y rounded-xl border-2 border-s-field px-3 py-2 font-normal ${FOCUS} ${t.km ? "leading-[1.8]" : ""}`;
  useEffect(() => { chat.current?.scrollTo({ top: phase === "make" ? 0 : chat.current.scrollHeight, behavior: smooth() }); }, [phase, page.chat.length, s.part, pane]);
  const choices = page.order.filter((id) => !page.gave.includes(id)).map((id) => ({ id, text: id[0] === "v" && /^v\d$/.test(id) ? BUILD.vague[Number(id[1])].text : detailsOf(task!).find((d) => d.id === id)!.feedback }));
  const talk = !task ? null : <>
    <div ref={chat} className="min-h-0 flex-1 space-y-4 overflow-y-auto px-4 pb-5 pt-4">
      {phase === "make" ? <>
        <div data-prompt className="rounded-2xl border-2 border-s-edge p-3.5"><p className="whitespace-pre-wrap break-words font-semibold">{t.of(prompt())}</p></div>
        <h3 className={H}>{t.of(L.make)}</h3>
        {KINDS.map((k) => <section key={k}><h4 className="mb-1.5 text-[15px] font-bold leading-snug text-s-link">{t.of(L.kinds[k])}</h4><div className="space-y-2">{task.details.filter((d) => d.kind === k).map((d) => { const on = page.picked.includes(d.id); return <button key={d.id} type="button" data-card={d.id} aria-pressed={on} onClick={() => change({ picked: on ? page.picked.filter((y) => y !== d.id) : [...page.picked, d.id] })} className={`flex min-h-[48px] w-full items-center gap-2.5 rounded-xl border-2 px-3 py-1.5 text-left leading-snug ${FOCUS} ${on ? "border-s-link bg-s-soft font-semibold" : "border-dashed border-s-field bg-s-card hover:border-s-field"}`}>{on ? <Check size={19} aria-hidden="true" className="shrink-0 text-s-link" /> : <Plus size={19} aria-hidden="true" className="shrink-0 text-s-main" />}{t.of(d.card!)}</button>; })}</div></section>)}
        <label className={`block ${H}`}>{t.of(L.own)}<textarea data-own rows={2} maxLength={300} value={page.own} onChange={(e) => change({ own: e.target.value })} className={area} /></label>
      </> : <>
        {page.chat.map((m, i) => { const text = typeof m.text === "string" ? m.text : t.of(m.text); return m.who === "you" ? <Yours key={i}>{text}</Yours> : <Ai key={i} text={text} live={false} />; })}
        {phase === "tell" && <div data-feedback className="rounded-xl border-2 border-s-edge bg-s-warm p-3"><h3 className={`mb-2.5 ${H}`}>{t.of(L.feedback)}</h3><div className="space-y-2">{choices.map((c) => <button key={c.id} type="button" data-tell={c.id} onClick={() => tell(c.id)} className={`${OPTION(false)} leading-snug ${FOCUS}`}>{t.of(c.text)}</button>)}</div></div>}
      </>}
    </div>
    {phase === "make" && <div className={FOOT}><button type="button" data-send onClick={send} className={wide}>{t.of(L.send)}</button></div>}
    {phase === "tell" && <div className={FOOT}><button type="button" data-look onClick={() => { change({ phase: "check" }); show("app"); }} className={`${PLAIN} w-full`}>{w("look")}</button></div>}</>;
  const plan = <>
    <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-6 pt-4">{s.part === 1 ? <PlanEditor t={t} s={made} set={changePlan} upTo={3} known={made.asked.length > 0} section={section} onSection={setSection} person={person} onPerson={setPerson} /> : <p className="text-s-quiet">{u("noChat")}</p>}</div>
    {s.part === 1 && <div className={FOOT}><button type="button" data-next onClick={() => go(2)} className={wide}>{w("toBuild")}</button></div>}</>;
  const write = (list: Pair[], key: "diary" | "reflect") => list.map((x, i) => <label key={x[0]} className="block font-semibold leading-snug">{t.of(x)}<textarea data-write={`${key}${i}`} rows={3} maxLength={800} value={s[key][i] || ""} onChange={(e) => set({ [key]: s[key].map((y, n) => (n === i ? e.target.value : y)) })} className={area} /></label>);
  const project = <>
    <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-4 pb-6 pt-4">
      <p className="flex gap-2 text-[15px] leading-snug text-s-quiet"><Lock size={16} aria-hidden="true" className="mt-0.5 shrink-0" /><span>{t.of(BUILD.own.private)} {w("onDevice")}</span></p>
      {write(BUILD.own.fields, "diary")}
      <h3 className={`pt-2 ${H}`}>{t.of(BUILD.reflect.title)}</h3><p className="text-[15px] text-s-quiet">{w("optional")}</p>{write(BUILD.reflect.list, "reflect")}
    </div>
    {s.part === OWN && <div className={FOOT}><button type="button" data-next onClick={() => go(DONE)} className={wide}>{w("finish")}</button></div>}</>;

  /* ── tower 3: the app ── */
  const pages = TASKS.slice(0, Math.max(0, at + (page.rounds || !task ? 1 : 0))).map((x) => x.id as PageId), building = task && page.rounds ? (task.id as PageId) : undefined;
  const app = <>
    <div className="min-h-0 flex-1 overflow-y-auto p-4"><style>{"@keyframes rise{from{opacity:0;transform:translateY(14px)}}"}</style>
      {building && phase !== "done" && <p data-round className="mb-3 text-center text-[16px] font-bold text-s-link">{t.of(L.round)} {t.num(page.rounds)}</p>}
      {pages.length ? <TheApp key={`${building || "all"} ${t.lang}`} t={t} made={pages} building={building} bad={bad.map((d) => d.id)} tint={page.tint} />
        : <p className="mx-auto mt-6 grid min-h-[220px] max-w-[300px] place-items-center rounded-2xl border-2 border-dashed border-s-field p-6 text-center text-s-quiet">{u("noApp")}</p>}</div>
    {task && phase === "check" && <div className={`${FOOT} space-y-2`}><button type="button" data-found onClick={() => { change({ phase: "tell" }); show("chat"); }} className={wide}>{t.of(L.found)}</button><button type="button" data-accept onClick={accept} className={`${PLAIN} w-full leading-snug`}>{t.of(L.accept)}</button></div>}</>;

  /* ── tower 4: my checks ── */
  const step = phase === "make" ? 0 : phase === "check" ? 1 : phase === "done" ? 3 : 2, tick = (k: string) => set({ ticks: s.ticks.includes(k) ? s.ticks.filter((y) => y !== k) : [...s.ticks, k] });
  const notes = <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-4 py-4">
    <section><h3 className={H}>{t.of(BUILD.loop.title)}</h3><ol className="mt-2 grid grid-cols-2 gap-2">{BUILD.loop.steps.map((x, i) => <li key={x[0]} data-loop={i} aria-current={task && step === i ? "step" : undefined} className={`flex items-center gap-2 rounded-xl border-2 px-2.5 py-2 text-[16px] font-semibold leading-snug ${task && step === i ? "border-s-edge bg-s-warm" : "border-s-line"}`}><b aria-hidden="true" className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-s-ink text-[15px] leading-none text-s-on-ink">{t.num(i + 1)}</b>{t.of(x)}</li>)}</ol></section>
    <section><h3 className={`flex items-start gap-2 ${H}`}><ClipboardCheck size={20} aria-hidden="true" className="shrink-0 text-s-good-text" />{t.of(CHECKS.checklist.title)}</h3><ul className="mt-2 space-y-1">{CHECKS.checklist.list.map((x, i) => { const k = `${task?.id || ""}${i}`; return <li key={x[0]}><label className="flex min-h-[44px] cursor-pointer items-center gap-3 leading-snug"><input type="checkbox" checked={s.ticks.includes(k)} onChange={() => tick(k)} className={`h-5 w-5 shrink-0 accent-s-tick ${FOCUS}`} />{t.of(x)}</label></li>; })}</ul></section>
    <section data-log><h3 className={H}>{t.of(BUILD.log.title)}</h3>
      {!TASKS.some((x) => s.pages[x.id]?.rounds) && <p className="mt-1 text-s-quiet">{w("notYet")}</p>}
      {TASKS.filter((x) => s.pages[x.id]?.rounds).map((x) => { const p = s.pages[x.id]; return <div key={x.id} className="mt-3 rounded-xl bg-s-soft px-3 py-2.5"><p className="font-bold leading-snug text-s-link">{t.of(x.title)}</p><p data-rounds={x.id}>{t.of(BUILD.log.rounds)}: <b>{t.num(p.rounds)}</b></p>
        <ul className="mt-1.5 space-y-2">{p.found.map((f) => <li key={f.id} data-by={f.customer ? "customer" : "me"} className="rounded-lg bg-s-card px-2.5 py-2 text-[16px] leading-snug"><span className={`mb-1 flex items-center gap-1.5 text-[14px] font-bold ${f.customer ? "text-s-main" : "text-s-good-text"}`}>{f.customer ? <UserRound size={15} aria-hidden="true" /> : <Check size={15} aria-hidden="true" />}{t.of(f.customer ? BUILD.log.byCustomer : BUILD.log.byMe)}</span>{t.of(detailsOf(x).find((d) => d.id === f.id)!.flaw)}</li>)}</ul></div>; })}
    </section></div>;
  const own: OwnProject = made.own, board = <div className="min-h-0 flex-1 space-y-3 overflow-y-auto p-4">{own.goal.trim() ? <><p className={H}>{own.goal}</p><Board t={t} own={own} /></> : <YaiAsks t={t} text={SAY.noProject} />}</div>;

  const guide = task && ["vague", "already", "surprise"].includes(page.news.at(-1) || "") && phase === "check" ? { vague: BUILD.vagueYai, already: BUILD.yai.noFlawSeen, surprise: BUILD.yai.surprise }[page.news.at(-1) as "vague"] : yai;
  return <Towers<Pane> t={t} title={t.of(BUILD.title)} back={preview ? next : "/claude-exam/training#my-studies"} pane={pane} side={side} where={where} active={s.part > 0 && s.part < DONE} show={show}
    guide={guide && <Guide text={guide} t={t} />} nextText={where === "app" ? u("toApp") : where === "chat" ? (task ? u("toChat") : t.of(TITLES[Math.max(0, s.part - 1)])) : u("messages")} towers={[
      { id: "messages", name: t.of(TOWER.messages), Icon: MessageSquare, look: "bg-s-soft", body: inbox },
      s.part === 1 ? { id: "chat", name: t.of(CAR_WASH.towers.plan), Icon: ClipboardList, look: "bg-s-card", body: plan } : s.part >= OWN ? { id: "chat", name: t.of(CAR_WASH.own.title).replace(/^.*[:៖]\s*/, ""), Icon: ClipboardList, look: "bg-s-card", body: project } : { id: "chat", name: u("chat"), full: t.of(TOWER.chat), Icon: MessagesSquare, look: "bg-s-card", body: talk || plan },
      { id: "app", name: t.of(TOWER.app), Icon: Smartphone, look: "bg-s-soft", body: app },
      s.part === OWN ? { id: "notes", name: t.of(CAR_WASH.own.board), Icon: KanbanSquare, look: "bg-s-card", body: board } : { id: "notes", name: t.of(TOWER.notes), Icon: ClipboardCheck, look: "bg-s-card", body: notes },
    ]} />;
}
