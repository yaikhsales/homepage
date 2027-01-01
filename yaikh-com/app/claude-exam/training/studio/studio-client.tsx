"use client";

/* "My studies" (Gamini, 2027-01-01: "this need to be tower method"): days, topics and lessons are three towers, and the lesson opens beside them on
 * a stage, without leaving the page. Made for laptops: one thin bar on top, every tower scrolls by itself, the page does not. A practice has towers of
 * its own, so it takes the whole stage, and a Back button leads out of it; nothing ever lies over it (Gamini, 2027-01-01: "cut here and there"). Below 1024 px one level shows at a time, with a way back. */
import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, BookOpen, CalendarClock, CalendarDays, Check, ChevronDown, ChevronRight, ClipboardCheck, ExternalLink, Hammer, type LucideIcon, PanelLeftClose, PencilLine, Timer, UserRound } from "lucide-react";
import { studyProgress, type Study, type StudyLang } from "@/lib/exam-plan";
import { EXAM_GUIDE } from "@/lib/exam-program";
import type { MockSet, Pair } from "@/lib/exam-training";
import type { Quiz } from "../our-lessons";
import QuizDialog from "../quiz";
import { FOCUS, LangSwitch, LINK, Look, PRIMARY, Stage, useStudyLang, useTicks, type Words } from "../shared";
import { Chooser, Preparation } from "../training-client";
import { counted, itemsOf, studyDays, type Item, type Kind, type StudyDay } from "./path";

const PRACTICES: Record<string, React.LazyExoticComponent<React.ComponentType<{ no: string; lang: StudyLang; next: string; preview?: boolean }>>> = {
  "coffee-shop": lazy(() => import("../coffee-shop/practice-client")), "ai-check": lazy(() => import("../ai-check/check-client")), complaints: lazy(() => import("../complaints/complaints-client")),
  "car-wash": lazy(() => import("../car-wash/car-wash-client")), "build-app": lazy(() => import("../build-app/build-client")),
};
const SimulatorLesson = lazy(() => import("../simulator"));
const LessonStage = lazy(() => import("./lesson-stage"));
const ICON: Record<Kind, LucideIcon> = { lesson: BookOpen, practice: Hammer, portal: ExternalLink, step: PencilLine, mock: Timer, later: CalendarClock };
const PREP = "student-preparation";
type Level = 0 | 1 | 2 | 3;

/** How much of a day is done, as a small ring. */
function Ring({ done, all, children }: { done: number; all: number; children: React.ReactNode }) {
  const r = 15, round = 2 * Math.PI * r;
  return (
    <span className="relative grid h-9 w-9 shrink-0 place-items-center text-[14px] font-bold leading-none">
      <svg viewBox="0 0 36 36" aria-hidden="true" className="absolute inset-0 -rotate-90"><circle cx="18" cy="18" r={r} fill="none" strokeWidth="3" style={{ stroke: "var(--s-line)" }} /><circle cx="18" cy="18" r={r} fill="none" strokeWidth={done ? 3 : 0} strokeLinecap="round" strokeDasharray={`${all ? (done / all) * round : 0} ${round}`} style={{ stroke: "var(--s-tick)" }} className="motion-safe:transition-[stroke-dasharray] motion-safe:duration-500" /></svg>
      {done === all && all ? <Check size={16} strokeWidth={3} aria-hidden="true" className="text-s-tick" /> : children}
    </span>
  );
}

/** Arrows go up and down in a tower, and to the tower beside it. Enter opens, as on every button. */
function onArrows(e: React.KeyboardEvent<HTMLElement>) {
  const step = { ArrowDown: 1, ArrowUp: -1 }[e.key], side = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
  if (!step && !side) return;
  const tower = e.currentTarget, rows = [...tower.querySelectorAll<HTMLElement>("[data-go]")];
  if (step) rows[Math.max(0, Math.min(rows.length - 1, rows.indexOf(document.activeElement as HTMLElement) + step))]?.focus();
  else { const all = [...document.querySelectorAll<HTMLElement>("[data-tower]")].filter((x) => x.offsetParent), to = all[all.indexOf(tower) + side!]; (to?.querySelector<HTMLElement>("[data-go][aria-current]") || to?.querySelector<HTMLElement>("[data-go]"))?.focus(); }
  e.preventDefault();
}

const ROW = (on: boolean) => `flex w-full min-w-0 items-center gap-2.5 rounded-xl px-2.5 py-2 text-left leading-snug motion-safe:transition-colors motion-safe:duration-200 ${FOCUS} ${on ? "bg-s-card shadow-[inset_3px_0_0_var(--s-main),0_1px_4px_rgba(20,25,35,.14)]" : "hover:bg-s-card"}`;

function Tower({ n, name, icon: Icon, level, width, look, top, children }: { n: 0 | 1 | 2; name: string; icon: LucideIcon; level: Level; width: string; look: string; top?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section data-tower={n} aria-label={name} onKeyDown={onArrows} className={`min-h-0 w-full flex-col border-r border-s-line ${look} ${width} ${level === n ? "flex" : "hidden"} lg:flex`}>
      <h2 className="flex h-11 shrink-0 items-center gap-2 px-3.5 text-[15px] font-bold text-s-quiet"><Icon size={17} aria-hidden="true" />{name}</h2>
      {top}
      <div className="relative min-h-0 flex-1 space-y-0.5 overflow-y-auto overscroll-contain px-1.5 pb-6">{children}</div>
    </section>
  );
}

/** A lesson that we do not have yet, a project, a mock exam, or a practice from outside. */
function Card({ t, item, part, course, done, best, tick, next, onOpen }: { t: Words; item: Item; part?: Readonly<Pair>; course?: string; done: boolean; best: number; tick: () => void; next: () => void; /** For a practice that the student left. */ onOpen?: () => void }) {
  const Icon = ICON[item.kind];
  return (
    <div className="grid min-h-full place-items-center px-5 py-10">
      <div className="w-full max-w-[560px] rounded-3xl border border-s-line bg-s-card p-7 text-[18px] sm:p-9">
        <span className="grid h-14 w-14 place-items-center rounded-2xl bg-s-soft text-s-link"><Icon size={28} aria-hidden="true" /></span>
        {course && <p className="mt-5 text-[16px] font-semibold text-s-quiet">{part && `${t.of(part)}: `}<span lang="en">{course}</span></p>}
        <h1 className="mt-1 text-[28px] font-semibold leading-snug">{t.of(item.name)}</h1>
        {t.km && item.name[0] !== item.name[1] && item.kind === "portal" && <p lang="en" className="text-s-quiet">{item.name[0]}</p>}
        {item.about && <p className="mt-3">{t.of(item.about)}</p>}
        {item.kind === "portal" && <><p className="mt-3">{t.w("atAnthropic")}</p><a href={item.href} target="_blank" rel="noopener noreferrer" className={`${PRIMARY} mt-5 gap-2`}>{t.w("openThere")}<ExternalLink size={18} aria-hidden="true" /></a></>}
        {item.kind === "later" && <a href={item.href} target="_blank" rel="noopener noreferrer" className={`${PRIMARY} mt-5 gap-2`}>{t.w("openCourse")}<ExternalLink size={18} aria-hidden="true" /></a>}
        {onOpen && <button type="button" data-open onClick={onOpen} className={`${PRIMARY} mt-5 gap-2`}>{t.w("openPractice")}<ArrowRight size={18} aria-hidden="true" /></button>}
        {item.key.startsWith("p-") && <p className="mt-4"><a href={EXAM_GUIDE} target="_blank" rel="noopener noreferrer" className={`inline-flex min-h-[44px] items-center gap-1.5 font-semibold ${LINK}`}>{t.w("guide")}<ExternalLink size={17} aria-hidden="true" /></a></p>}
        {item.kind === "mock" ? <><p className="mt-3">{best >= 0 ? <b>{t.w("best", best)}</b> : t.w("mockt")}</p><a href={item.href} className={`${PRIMARY} mt-5`}>{t.w("openMock")}</a></>
          : item.kind !== "later" && <label className="mt-6 flex min-h-[48px] cursor-pointer items-center gap-3 font-semibold"><input type="checkbox" checked={done} onChange={tick} className="h-6 w-6 accent-s-tick" />{t.w("finishedPart")}</label>}
        <button type="button" data-next onClick={next} className={`mt-4 inline-flex min-h-[48px] items-center gap-2 rounded-full border-2 border-s-ink px-6 font-bold ${FOCUS}`}>{t.w("next")}<ArrowRight size={18} aria-hidden="true" /></button>
      </div>
    </div>
  );
}

export default function StudioClient({ no, name, email, start, plan: saved, lang, best, ours, quizzes, today, preview }: {
  no: string; name: string; email: string; start: string[]; plan?: Study; lang: StudyLang; best: Record<MockSet, number>; ours: string[]; quizzes: Record<string, Quiz[]>; today: string; /** Shown outside the site. */ preview?: boolean;
}) {
  const t = useStudyLang(lang), ticks = useTicks(start);
  const [plan, setPlan] = useState(saved), [choosing, setChoosing] = useState(false), [asking, setAsking] = useState("");
  const days = useMemo(() => studyDays(plan, ours), [plan, ours]), all = useMemo(() => days.flatMap(itemsOf), [days]);
  const done = useCallback((x: Item) => (x.kind === "later" ? true : x.mock ? best[x.mock] >= 0 : ticks.ticks.includes(x.key)), [best, ticks.ticks]);
  const first = Math.max(0, all.findIndex((x) => !done(x)));
  const [now, setNow] = useState(first), item = all[Math.min(now, all.length - 1)];
  const [day, setDay] = useState(item.at[0]), [topic, setTopic] = useState(item.at[1]), [level, setLevel] = useState<Level>(3), [prep, setPrep] = useState(false);
  const [wide, setWide] = useState(true), [out, setOut] = useState(false); // wide = the towers stand beside the stage; out = the student went back from a practice, which waits unseen
  const stage = useRef<HTMLDivElement>(null), store = `yai-studies-${no}`, room = item.kind === "practice" && !choosing && !prep && !out, shown = !room && wide;

  /* ── where the student is: in the address, so that Back works, and on this device ── */
  const show = useCallback((i: number) => { setNow(i); setDay(all[i].at[0]); setTopic(all[i].at[1]); setLevel(3); setPrep(false); setChoosing(false); setOut(false); }, [all]);
  const open = useCallback((i: number) => { show(i); try { localStorage.setItem(store, all[i].id); } catch { /* not remembered */ } if (window.location.hash !== `#${all[i].id}`) try { window.history.pushState(null, "", `#${all[i].id}`); } catch { /* a frame without an address */ } }, [all, show, store]);
  const next = useCallback(() => open(Math.min(all.length - 1, all.indexOf(item) + 1)), [all, item, open]);
  useEffect(() => {
    const read = (begin: boolean) => {
      const h = decodeURIComponent(window.location.hash.slice(1)).replace(/^lesson-/, ""), i = all.findIndex((x) => x.id === h || x.slug === h);
      if (h === PREP) return setPrep(true);
      if (i >= 0) return show(i);
      setPrep(false);
      if (!begin) return;
      let kept = -1; try { kept = all.findIndex((x) => x.id === localStorage.getItem(store)); } catch { /* start with the next open one */ }
      if (kept >= 0 && !done(all[kept])) show(kept);
      else if (!start.length && !h) setPrep(true); // a new student starts with the preparation
    };
    read(true);
    const back = () => read(false);
    window.addEventListener("popstate", back); window.addEventListener("hashchange", back);
    return () => { window.removeEventListener("popstate", back); window.removeEventListener("hashchange", back); };
    // Only the address decides after the first time.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [all]);
  useEffect(() => { stage.current?.scrollTo({ top: 0 }); }, [now, prep, choosing]);
  useEffect(() => { document.documentElement.dataset.stage = room ? "practice" : "lesson"; return () => { delete document.documentElement.dataset.stage; }; }, [room]);
  useEffect(() => { document.querySelectorAll("[data-go][aria-current]").forEach((x) => x.scrollIntoView({ block: "nearest" })); }, [day, topic, now, shown]);

  const tick = (x: Item) => { const on = !done(x); if (on && x.slug && quizzes[x.slug] && !ticks.ticks.includes(`q${x.slug}`)) setAsking(x.slug); else ticks.toggle(x.key, on); };
  const goTopic = (i: number) => { setTopic(i); const list = days[day].topics[i].items, to = list.find((x) => !done(x)) || list[0]; if (window.innerWidth < 1024 && list.length > 1) setLevel(2); else open(all.indexOf(to)); };
  const tools = useMemo(() => ({ lang: t.lang, pick: t.pick, ...ticks, next }), [t.lang, t.pick, ticks, next]);
  const parts = studyProgress(ticks.ticks, plan), lastDay = days[days.length - 1].date, left = plan?.plan === "short" && lastDay ? Math.round((Date.parse(lastDay) - Date.parse(today)) / 864e5) : -1;
  const open2 = days[day] || days[0], list = open2.topics[topic] || open2.topics[0];
  const dayName = (d: StudyDay) => (d.title ? t.of(d.title) : t.w("day", d.n!));
  const signOut = async () => { await fetch("/api/exam-students/session", { method: "DELETE" }).catch(() => undefined); window.location.assign("/claude-exam"); };
  /* Links inside a lesson or a practice that lead to another lesson stay on the stage. */
  const stay = (e: React.MouseEvent) => {
    const a = (e.target as HTMLElement).closest<HTMLAnchorElement>('a[href^="/claude-exam/training"]');
    if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return;
    const to = a.getAttribute("href")!.split(/[#/]/).pop()!.replace(/^lesson-/, ""), i = all.findIndex((x) => x.id === to || x.slug === to);
    e.preventDefault(); if (i >= 0) open(i); else next();
  };

  /* ── the towers ── */
  const back = (to: Level, text: string) => <button type="button" onClick={() => setLevel(to)} className={`mx-2 mb-1 flex min-h-[44px] items-center gap-2 rounded-lg px-2 font-semibold lg:hidden ${LINK}`}><ArrowLeft size={18} aria-hidden="true" />{text}</button>;
  const towers = <>
    <Tower n={0} name={t.w("towerDays")} icon={CalendarDays} level={level} width="lg:w-[clamp(122px,9.2vw,175px)]" look="bg-s-head" top={<button type="button" data-plan onClick={() => { setChoosing(true); setPrep(false); setLevel(3); }} className={`mx-3.5 mb-2 w-fit text-left text-[15px] leading-snug ${LINK}`}>{t.w(plan ? "change" : "choose")}</button>}>
      {days.map((d, i) => { const list = counted(itemsOf(d)), ok = list.filter(done).length, here = item.at[0] === i; return <div key={i}>
        {d.part && <p data-part className="mt-3 border-t border-s-line px-2.5 pt-2.5 leading-snug first:mt-0"><b className="block text-[15px] text-s-main">{t.of(d.part)}</b>{d.course && <span lang="en" className="block text-[13px] text-s-quiet">{d.course}</span>}</p>}
        {d.week && <p className="px-2.5 pb-1 pt-3 text-[14px] font-bold text-s-quiet">{t.w("week", d.week)}</p>}
        <button type="button" data-go={`day-${i}`} aria-current={day === i ? "true" : undefined} onClick={() => { setDay(i); setTopic(here ? item.at[1] : 0); setLevel(1); }} className={`${ROW(day === i)} !gap-2 !px-2`}>
          <Ring done={ok} all={list.length}>{d.n ? t.num(d.n) : list.length ? "" : <CalendarClock size={17} aria-hidden="true" className="text-s-quiet" />}</Ring>
          <span className="min-w-0"><span className={`block font-semibold ${d.title ? "text-[14px]" : "whitespace-nowrap text-[16px]"}`}>{dayName(d)}</span>{d.date && <span className="block text-[13px] text-s-quiet">{d.date === today ? <b className="text-s-main">{t.w("today")}</b> : t.short(d.date)}</span>}{here && !d.date && <span className="block text-[13px] font-semibold text-s-main">{t.w("dayNow")}</span>}{list.length > 0 && <span className="sr-only">{t.w("count", ok, list.length)}</span>}</span>
        </button></div>; })}
    </Tower>
    <Tower n={1} name={t.w("towerTopics")} icon={ClipboardCheck} level={level} width="lg:w-[clamp(172px,13vw,245px)]" look="bg-s-soft" top={back(0, t.w("towerDays"))}>
      <p className="px-2.5 pb-1 text-[16px] font-bold">{dayName(open2)}</p>
      {open2.topics.map((x, i) => { const sum = counted(x.items).length, ok = x.items.filter(done).length, course = x.course !== open2.topics[i - 1]?.course && x.course; return <div key={i}>
        {course && <p data-course className="px-2.5 pb-0.5 pt-3 text-[13px] font-semibold leading-snug text-s-quiet"><b className="text-s-main">{t.of(x.part!)}:</b> <span lang="en">{course}</span></p>}
        <button type="button" data-go={`topic-${i}`} aria-current={topic === i ? "true" : undefined} onClick={() => goTopic(i)} className={ROW(topic === i)}>
          <span className="min-w-0 flex-1"><span className="block break-words text-[16px] font-semibold">{t.of(x.title)}</span>{t.km && x.title[0] !== x.title[1] && <span lang="en" className="block text-[13px] text-s-quiet">{x.title[0]}</span>}{sum > 0 && <span className="mt-1 flex items-center gap-2 text-[13px] text-s-quiet"><span aria-hidden="true" className="h-1.5 w-12 overflow-hidden rounded-full bg-s-line"><span className="block h-full rounded-full bg-s-tick motion-safe:transition-[width] motion-safe:duration-500" style={{ width: `${(ok / x.items.length) * 100}%` }} /></span>{t.w("count", ok, x.items.length)}</span>}</span>
          <ChevronRight size={17} aria-hidden="true" className={topic === i ? "shrink-0 text-s-main" : "shrink-0 text-s-quiet"} />
        </button></div>; })}
      {open2.class && <p className="mx-1 mt-4 rounded-xl bg-s-area px-3 py-2.5 text-[15px] leading-snug">{t.w("class", "").trim()} {t.of(open2.class)}</p>}
    </Tower>
    <Tower n={2} name={t.w("towerLessons")} icon={BookOpen} level={level} width="lg:w-[clamp(232px,17.7vw,320px)]" look="bg-s-page" top={back(1, t.w("towerTopics"))}>
      <p className="px-2.5 pb-1 text-[16px] font-bold leading-snug">{t.of(list.title)}</p>
      {list.items.map((x) => { const i = all.indexOf(x), on = !prep && !choosing && i === now, Icon = ICON[x.kind], ok = done(x); return (
        <div key={x.id} className="flex items-start">
          <button type="button" data-go={x.id} data-kind={x.kind} aria-current={on ? "true" : undefined} onClick={() => open(i)} className={ROW(on)}>
            <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg ${x.kind === "portal" ? "bg-s-soft text-s-quiet" : "bg-s-warm text-s-main"}`}><Icon size={18} aria-hidden="true" /></span>
            <span className="min-w-0 flex-1"><span className="block break-words text-[16px] font-semibold">{t.of(x.name)}</span>{t.km && x.name[0] !== x.name[1] && x.kind === "portal" && <span lang="en" className="block text-[13px] text-s-quiet">{x.name[0]}</span>}{x.under && <span className="block text-[13px] text-s-quiet">{t.of(x.under)}</span>}
              {(x.kind === "lesson" || x.kind === "practice" || x.kind === "portal") && <span className={`mt-0.5 block text-[13px] leading-snug ${x.kind === "portal" ? "text-s-quiet" : "text-s-good-text"}`}>{t.w(x.kind === "portal" ? "markPortal" : "markOurs")}</span>}</span>
          </button>
          {x.kind !== "later" && <label className={`mt-1 grid h-11 w-10 shrink-0 place-items-center ${x.mock ? "" : "cursor-pointer"}`}><input type="checkbox" checked={ok} disabled={!!x.mock} onChange={() => tick(x)} aria-label={t.w("tick", t.of(x.name))} className="peer sr-only" />
            <span aria-hidden="true" className={`grid h-6 w-6 place-items-center rounded-md border-2 peer-focus-visible:outline peer-focus-visible:outline-[3px] peer-focus-visible:outline-offset-2 peer-focus-visible:outline-s-main ${ok ? "border-s-tick bg-s-tick text-s-on-tick" : x.mock ? "border-dashed border-s-field" : "border-s-field bg-s-card"}`}>{ok && <Check size={17} strokeWidth={3} />}</span></label>}
        </div>); })}
    </Tower></>;

  /* ── the stage ── */
  const Practice = item.kind === "practice" && item.slug ? PRACTICES[item.slug] : undefined, sim = item.kind === "practice" && !Practice ? item.slug : undefined, upper = days[item.at[0]].topics[item.at[1]];
  const wait = <p role="status" className="p-8 text-s-quiet">{t.w("wait")}</p>;
  const content = prep ? <div className="px-5 py-7 sm:px-8"><div className="mx-auto max-w-[1120px]"><Preparation t={t} ticks={ticks.ticks} plan={plan} onStudies={() => { setPrep(false); open(all.indexOf(item)); }} /></div></div>
    : choosing ? <div className="px-5 py-7 sm:px-8"><Chooser t={t} plan={plan} today={today} onCancel={() => setChoosing(false)} onSaved={(d) => { const days = studyDays(d.study, ours), list = days.flatMap(itemsOf), i = Math.max(0, list.findIndex((x) => x.id === item.id)); ticks.setTicks(d.training); setPlan(d.study); setNow(i); setDay(list[i].at[0]); setTopic(list[i].at[1]); setChoosing(false); }} /></div>
    : Practice || sim ? <><div className={room ? "h-full" : "hidden"}><Suspense fallback={wait}>{Practice ? <Practice no={no} lang={t.lang} next="/claude-exam/training" preview={preview} /> : <SimulatorLesson id={sim!} no={no} lang={t.lang} />}</Suspense></div>{!room && <Card t={t} item={item} done={done(item)} best={-1} tick={() => tick(item)} next={next} onOpen={() => show(now)} />}</>
    : item.kind === "lesson" ? <Suspense fallback={wait}><LessonStage slug={item.slug!} no={no} lang={t.lang} /></Suspense>
    : <Card t={t} item={item} part={upper.part} course={upper.course} done={done(item)} best={item.mock ? best[item.mock] : -1} tick={() => tick(item)} next={next} />;
  const fold = <button type="button" data-fold aria-label={t.w("foldTowers")} title={t.w("foldTowers")} onClick={() => setWide(false)} className={`hidden h-10 w-10 shrink-0 place-items-center rounded-lg text-s-link hover:bg-s-soft lg:grid ${FOCUS}`}><PanelLeftClose size={21} aria-hidden="true" /></button>;
  /* Out of a practice, or out of a lesson that has the whole width: the towers stand there again. On a phone: to the lessons of this topic. */
  const leave = () => { setWide(true); if (room) setOut(true); setLevel(2); };
  const TAB = (on: boolean) => `inline-flex h-10 items-center whitespace-nowrap rounded-full px-3.5 text-[16px] font-bold leading-none ${FOCUS} ${on ? "bg-s-card text-s-text" : "text-s-quiet hover:text-s-text"}`;
  return (
    <main lang={t.lang} className={`study flex h-[100dvh] flex-col overflow-clip bg-s-page text-[17px] text-s-text ${t.km ? "leading-[1.75]" : "leading-normal"}`}>
      <header data-bar className="z-20 flex h-[52px] shrink-0 items-center gap-2.5 border-b border-s-line bg-s-head px-3">
        <h1 lang="en" className="hidden min-w-0 truncate font-serif text-[19px] font-semibold leading-none min-[1360px]:block">Claude Certified Architect – Foundations</h1>
        <nav className="flex shrink-0 min-[1360px]:ml-2"><a href={`#${PREP}`} aria-current={prep ? "page" : undefined} className={TAB(prep)}><span className="hidden sm:inline">{t.w("tab1")}</span><span className="sm:hidden">{t.w("tab1s")}</span></a><a href={`#${item.id}`} onClick={(e) => { if (room) { e.preventDefault(); leave(); } }} aria-current={prep ? undefined : "page"} className={TAB(!prep)}>{t.w("tab2")}</a></nav>
        <div className="ml-auto hidden shrink-0 items-center gap-2.5 whitespace-nowrap text-[15px] font-semibold md:flex" title={t.w("parts")}>
          {left >= 0 && <span className="text-s-main">{t.w(left === 0 ? "examToday" : left === 1 ? "dayLeft" : "daysLeft", left)} {t.w(left === 0 ? "isExam" : "untilExam")}</span>}
          <span aria-hidden="true" className="h-2 w-20 overflow-hidden rounded-full bg-s-card"><span className="block h-full rounded-full bg-s-tick motion-safe:transition-[width] motion-safe:duration-700" style={{ width: `${(parts.done / parts.total) * 100}%` }} /></span><span data-count>{t.w("count", parts.done, parts.total)}<span className="sr-only"> {t.w("parts")}</span></span></div>
        <div className="ml-auto flex shrink-0 items-center gap-1.5 md:ml-1"><span className="hidden items-center gap-1.5 sm:flex"><Look t={t} small /><LangSwitch t={t} small /></span>
          <details className="group relative"><summary aria-label={`${t.w("signed")} ${name}`} className={`flex h-10 cursor-pointer list-none items-center gap-1.5 rounded-full bg-s-card px-2.5 text-[15px] font-semibold [&::-webkit-details-marker]:hidden ${FOCUS}`}><UserRound size={18} aria-hidden="true" /><span className="hidden max-w-[280px] truncate min-[1440px]:inline">{name}</span><ChevronDown size={16} aria-hidden="true" className="group-open:rotate-180" /></summary>
            <div className="absolute right-0 top-12 z-30 w-[270px] rounded-2xl border border-s-line bg-s-card p-4 shadow-[0_10px_30px_rgba(20,25,35,.25)]"><span className="mb-3 flex flex-wrap items-center gap-2 [&>div]:!ml-0 sm:hidden [&>div]:!bg-s-soft"><Look t={t} /><LangSwitch t={t} /></span><p className="font-bold">{name}</p><p className="break-all text-[15px] text-s-quiet">{email}</p><a href="/claude-exam/my" className={`mt-2 flex min-h-[44px] items-center ${LINK}`}>{t.w("steps")}</a><button type="button" onClick={signOut} className={`flex min-h-[44px] items-center ${LINK}`}>{t.w("signout")}</button></div></details></div>
      </header>
      {ticks.wrong && <p role="alert" className="bg-s-bad px-4 py-2 font-semibold text-s-bad-text">{t.w(ticks.wrong)}</p>}
      <div className="relative flex min-h-0 flex-1 overflow-clip">
        {!prep && <div data-towers className={`min-h-0 w-full lg:w-auto lg:shrink-0 ${level < 3 ? "flex" : "hidden"} ${shown ? "lg:flex" : "lg:hidden"}`}>{towers}</div>}
        <section data-stage aria-label={prep ? t.w("tab1") : t.of(item.name)} className={`min-h-0 min-w-0 flex-1 flex-col bg-s-page ${level === 3 || prep ? "flex" : "hidden"} lg:flex`}>
          {!prep && <div className="flex min-h-[44px] shrink-0 items-center gap-2 border-b border-s-line bg-s-card px-2.5 text-[15px]">
            {shown && fold}
            <button type="button" data-back onClick={leave} className={`inline-flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-full border-2 border-s-ink px-3.5 font-bold leading-none hover:bg-s-soft ${shown ? "lg:hidden" : ""} ${FOCUS}`}><ArrowLeft size={17} aria-hidden="true" /><span className="max-sm:sr-only">{t.w("backStudies")}</span><span aria-hidden="true" className="sm:hidden">{t.w("backShort")}</span></button>
            <p data-crumb className="min-w-0 truncate text-s-quiet max-lg:hidden">{choosing ? t.w("choose") : <>{t.of(upper.title)} <span aria-hidden="true">›</span> <b className="text-s-text">{t.of(item.name)}</b></>}</p>
            {room && <span className="ml-auto flex shrink-0 items-center gap-3"><label className="flex min-h-[40px] cursor-pointer items-center gap-2 font-semibold"><input type="checkbox" checked={done(item)} onChange={() => tick(item)} className="h-5 w-5 accent-s-tick" /><span className="max-sm:sr-only">{t.w("finishedPart")}</span></label><button type="button" data-next onClick={next} className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-full border-2 border-s-ink px-3.5 font-bold leading-none ${FOCUS}`}>{t.w("next")}<ArrowRight size={16} aria-hidden="true" /></button></span>}
          </div>}
          <div ref={stage} onClickCapture={stay} className={`stage relative min-h-0 flex-1 ${room ? "overflow-hidden" : "overflow-y-auto overscroll-contain"}`}>
            <div key={prep ? PREP : choosing ? "choose" : item.id} className={`${room ? "h-full" : "min-h-full"} motion-safe:animate-[stage_.35s_ease-out]`}><Stage.Provider value={tools}>{content}</Stage.Provider></div>
          </div>
        </section>
      </div>
      {asking && <QuizDialog t={t} quiz={quizzes[asking]} onRight={() => ticks.answered(asking)} onClose={() => setAsking("")} onNext={() => { const i = all.findIndex((x) => x.slug === asking); setAsking(""); open(Math.min(all.length - 1, i + 1)); }} />}
    </main>
  );
}
