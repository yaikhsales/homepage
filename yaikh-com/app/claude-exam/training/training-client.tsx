"use client";

import { useEffect, useState } from "react";
import { Check, ExternalLink, PlayCircle } from "lucide-react";
import { BEFORE, CLASSES, courseProgress, datedPlan, isBlock, keysOf, PLAN_COURSES, PORTAL, studyProgress, WEEKS, type Day, type LessonItem, type PlanName, type Step, type Study, type StudyLang } from "@/lib/exam-plan";
import { KM_NAMES } from "@/lib/exam-plan-km";
import { EXAM_GUIDE } from "@/lib/exam-program";
import type { MockSet } from "@/lib/exam-training";
import { WELCOME, type Quiz } from "./our-lessons";
import QuizDialog from "./quiz";
import { FOCUS, LINK, PRIMARY, saveStudy, Shell, useStudyLang, useTicks, wrongKey, type Words } from "./shared";

const SOFT = "text-[#4A5A70]";
const ORANGE = "text-[#C24E00]";
const H2 = "text-[25px] font-semibold leading-snug";
const TABS = [["student-preparation", "tab1"], ["my-studies", "tab2"]] as const;

type Marks = { t: Words; done: (key: string) => boolean; toggle: (key: string, on: boolean) => void; best: Record<MockSet, number>; ours: string[] };

/** Anthropic's own name. In Khmer the Khmer name stands above it, because the portal is in English. */
function Name({ t, name }: { t: Words; name: string }) {
  const km = t.km && KM_NAMES[name];
  return km && km !== name ? <>{km}<span lang="en" className={`block text-[15px] font-normal leading-snug ${SOFT}`}>{name}</span></> : <span lang="en">{name}</span>;
}

function Box({ on, label, onChange }: { on: boolean; label: string; onChange?: (on: boolean) => void }) {
  return (
    <label className={`-ml-2.5 grid h-11 w-11 shrink-0 place-items-center ${onChange ? "cursor-pointer" : ""}`}>
      <input type="checkbox" checked={on} disabled={!onChange} onChange={(e) => onChange?.(e.target.checked)} aria-label={label} className="peer sr-only" />
      <span aria-hidden="true" className={`grid h-6 w-6 place-items-center rounded-md border-2 peer-focus-visible:outline peer-focus-visible:outline-[3px] peer-focus-visible:outline-offset-2 peer-focus-visible:outline-[#C24E00] ${on ? "border-green-700 bg-green-700 text-white" : onChange ? "border-slate-500 bg-white" : "border-dashed border-slate-400"}`}>{on && <Check size={17} strokeWidth={3} />}</span>
    </label>
  );
}

function Lesson({ l, m }: { l: LessonItem; m: Marks }) {
  const { t } = m;
  return (
    <li id={`lesson-${l.id}`} className="flex scroll-mt-40 items-start rounded-xl target:bg-[#FFF1E6] target:ring-2 target:ring-[#FF7A1A]">
      <Box on={m.done(l.key)} label={t.w("tick", l.name)} onChange={(on) => m.toggle(l.key, on)} />
      <span className="min-w-0 py-2">
        {/* A lesson of which we have our own version opens there: reading, video, questions (Gamini, 2026-12-31). */}
        {m.ours.includes(l.id)
          ? <a href={`/claude-exam/training/${l.id}`} className={`-mt-1 inline-flex min-h-[44px] items-center gap-2.5 rounded-xl bg-[#C24E00] px-4 py-2 font-bold leading-snug text-white hover:bg-[#A84300] ${FOCUS}`}><PlayCircle size={21} aria-hidden="true" className="shrink-0" /><span>{t.of([l.name, KM_NAMES[l.name] || l.name])}</span></a>
          : <a href={l.href} target="_blank" rel="noopener noreferrer" className={LINK}><Name t={t} name={l.name} /></a>}
      </span>
    </li>
  );
}

function Own({ s, m }: { s: Step; m: Marks }) {
  const { t } = m;
  return (
    <li className="flex items-start">
      <Box on={m.done(s.key)} label={t.w("tick", t.of(s.text))} onChange={s.mock ? undefined : (on) => m.toggle(s.key, on)} />
      <span className="min-w-0 py-2">
        {s.href ? <a href={s.href} className={`font-semibold ${LINK}`}>{t.of(s.text)}</a> : <b className="font-semibold">{t.of(s.text)}</b>}
        {s.about && <span className={`block text-[16px] ${SOFT}`}>{t.of(s.about)}</span>}
        {s.key.startsWith("p-") && <a href={EXAM_GUIDE} target="_blank" rel="noopener noreferrer" className={`inline-flex items-center gap-1.5 text-[16px] ${LINK}`}>{t.w("guide")}<ExternalLink size={15} aria-hidden="true" /></a>}
        {s.mock && (m.best[s.mock] >= 0 ? <span className={`block font-bold ${ORANGE}`}>{t.w("best", m.best[s.mock])}</span> : <span className={`block text-[16px] ${SOFT}`}>{t.w("mockt")}</span>)}
      </span>
    </li>
  );
}

/** Sections with their lessons. `plain` leaves out the course name, where a heading above says it. */
function Blocks({ day, m, plain }: { day: Day; m: Marks; plain?: boolean }) {
  return day.map((p, i) => {
    if (!isBlock(p)) return null;
    const before = day[i - 1];
    return (
      <div key={p.section + i} className="mb-3">
        {!plain && !(before && isBlock(before) && before.course === p.course) && <p lang="en" className={`text-[15px] font-semibold leading-snug ${SOFT}`}>{PLAN_COURSES[p.course].name}</p>}
        <h4 className="text-[19px] font-semibold leading-snug"><Name t={m.t} name={p.section} /></h4>
        <ul className="mt-1 grid gap-x-6 sm:grid-cols-2 lg:grid-cols-3">{p.lessons.map((l) => <Lesson key={l.id} l={l} m={m} />)}</ul>
      </div>
    );
  });
}

function DayRow({ title, notes, now, day, m, foot }: { title: string; notes: string[]; now: boolean; day: Day; m: Marks; foot?: string }) {
  const own = day.filter((p): p is Step => !isBlock(p));
  return (
    <section id={now ? "now" : undefined} aria-current={now ? "step" : undefined} className={`grid scroll-mt-6 gap-x-6 gap-y-1 px-4 py-4 md:grid-cols-[150px_minmax(0,1fr)] ${now ? "rounded-2xl bg-[#FFF1E6] ring-2 ring-[#FF7A1A]" : "border-t border-[#D7E1EA]"}`}>
      <h3 className="font-bold">{title}{notes.map((n) => <span key={n} className={`block text-[15px] ${now ? ORANGE : SOFT}`}>{n}</span>)}</h3>
      <div>
        <Blocks day={day} m={m} />
        {own.length > 0 && <ul className="grid gap-x-6 lg:grid-cols-2">{own.map((s) => <Own key={s.key} s={s} m={m} />)}</ul>}
        {foot && <p className={`mt-1 font-semibold ${ORANGE}`}>{foot}</p>}
      </div>
    </section>
  );
}

function Chooser({ t, plan, today, onSaved, onCancel }: { t: Words; plan?: Study; today: string; onSaved: (d: { training: string[]; study: Study }) => void; onCancel?: () => void }) {
  const [name, setName] = useState<PlanName>(plan?.plan || "full");
  const [start, setStart] = useState(plan?.start || today);
  const [state, setState] = useState("");
  const days = /^20\d\d-\d\d-\d\d$/.test(start) ? datedPlan({ plan: name, start }) : [];
  const save = async (e: React.FormEvent) => {
    e.preventDefault(); setState("wait");
    try { onSaved(await saveStudy({ study: { plan: name, start } })); } catch (x) { setState(wrongKey(x)); }
  };
  return (
    <form onSubmit={save} className="max-w-3xl">
      <h2 className="text-[26px] font-semibold leading-snug">{t.w("choose")}</h2>
      <div className="mt-4 grid gap-4 md:grid-cols-2">
        {(["full", "short"] as const).map((p) => (
          <label key={p} className={`flex cursor-pointer gap-3 rounded-2xl border-2 p-5 ${name === p ? "border-[#FF7A1A] bg-[#FFF1E6]" : "border-[#D7E1EA]"}`}>
            <input type="radio" name="plan" checked={name === p} onChange={() => setName(p)} className="mt-1 h-5 w-5 shrink-0 accent-[#C24E00]" />
            <span><b className="block text-[19px] font-semibold">{t.w(p)}</b><span className={`mt-1 block text-[16px] ${SOFT}`}>{t.w(`${p}t`)}</span></span>
          </label>
        ))}
      </div>
      <label className="mt-6 block font-semibold">{t.w("start")}
        <input type="date" required min="2026-01-01" max="2030-12-31" value={start} onChange={(e) => setStart(e.target.value)} className={`mt-1 block min-h-[48px] rounded-xl border border-slate-400 bg-white px-4 text-[17px] ${FOCUS}`} />
      </label>
      {days.length > 0 && <p className="mt-3 font-semibold">{t.w(name === "short" ? "examOn" : "ends", t.date(days[days.length - 1].date))}</p>}
      <p role="alert" className="mt-2 font-semibold text-red-700">{state.startsWith("x.") && t.w(state)}</p>
      <div className="mt-3 flex flex-wrap items-center gap-5">
        <button type="submit" disabled={state === "wait"} className={PRIMARY}>{t.w(state === "wait" ? "wait" : "save")}</button>
        {onCancel && <button type="button" onClick={onCancel} className={`min-h-[44px] ${LINK}`}>{t.w("cancel")}</button>}
      </div>
    </form>
  );
}

const Big = ({ n, text }: { n: string; text: string }) => <div><span className="block font-serif text-[32px] font-semibold leading-tight [&:lang(km)]:mb-1.5 [&:lang(km)]:text-[28px] [&:lang(km)]:leading-[1.5]">{n}</span>{text}</div>;

export default function TrainingClient({ name, email, start, plan: saved, lang, best, ours, quizzes, today }: { name: string; email: string; start: string[]; plan?: Study; lang: StudyLang; best: Record<MockSet, number>; ours: string[]; quizzes: Record<string, Quiz[]>; today: string }) {
  const t = useStudyLang(lang);
  const { ticks, setTicks, toggle, answered, wrong } = useTicks(start);
  const [plan, setPlan] = useState(saved);
  const [choosing, setChoosing] = useState(false);
  // The tab is in the address, so Back works and a tab can be sent as a link. Without one: preparation for a new student,
  // the studies for someone who has started.
  const started = start.length > 0;
  const [mine, setMine] = useState(started);
  useEffect(() => {
    const read = () => { const h = window.location.hash; setMine(h === "#student-preparation" ? false : h === "#my-studies" || h.startsWith("#lesson-") || started); };
    const change = () => { read(); if (!window.location.hash.startsWith("#lesson-")) window.scrollTo({ top: 0, behavior: "instant" }); };
    read(); window.addEventListener("hashchange", change);
    return () => window.removeEventListener("hashchange", change);
  }, [started]);
  useEffect(() => {
    // From "Next lesson". The site scrolls smoothly, and that stops halfway while the page is still loading.
    const at = mine && window.location.hash.startsWith("#lesson-") && document.getElementById(window.location.hash.slice(1));
    if (!at) return;
    const folded = at.closest("details");
    if (folded) folded.open = true;
    at.scrollIntoView({ block: "center", behavior: "instant" });
  }, [mine]);

  const mockOf: Record<string, MockSet> = { "mock-1": 1, "mock-2": 2 };
  const done = (key: string) => (mockOf[key] ? best[mockOf[key]] >= 0 : ticks.includes(key));
  const whole = (day: Day) => keysOf(day).every(done);
  // A lesson with a question is ticked by its right answer.
  const [asking, setAsking] = useState("");
  const tick = (key: string, on: boolean) => { const id = key.slice(1); return on && quizzes[id] && !ticks.includes(`q${id}`) ? setAsking(id) : void toggle(key, on); };
  const m: Marks = { t, done, toggle: tick, best, ours };

  const days = WEEKS.flat();
  const short = plan?.plan === "short";
  // Without a plan the same days, only without dates.
  const dated: { date: string; day: Day }[] = plan ? datedPlan(plan) : days.map((day) => ({ date: "", day }));
  const current = dated.findIndex((d) => !whole(d.day));
  const last = dated[dated.length - 1]?.date;
  const left = last ? Math.round((Date.parse(last) - Date.parse(today)) / 864e5) : 0;
  const parts = studyProgress(ticks, plan);

  const go = <button type="button" onClick={() => document.getElementById("now")?.scrollIntoView({ block: "center" })} className={PRIMARY}>{t.w("go")}</button>;
  const signOut = async () => {
    await fetch("/api/exam-students/session", { method: "DELETE" }).catch(() => undefined);
    window.location.assign("/claude-exam"); // a full load: nothing of this student stays in the page
  };

  return (
    <Shell t={t}
      top={<div className="flex flex-wrap items-center gap-x-6 text-[16px]">
        <span className="text-[18px]">{t.w("signed")} <b>{name}</b>, <span className="break-all">{email}</span></span>
        <a href="/claude-exam/my" className={`inline-flex min-h-[40px] items-center ${LINK}`}>{t.w("steps")}</a>
        <button type="button" onClick={signOut} className={`min-h-[40px] ${LINK}`}>{t.w("signout")}</button>
      </div>}
      head={<>
        <h1 lang="en" className="font-serif text-[32px] font-semibold leading-tight sm:text-[42px]">Claude Certified Architect – Foundations</h1>
        <p className="mt-1 text-[24px] font-semibold leading-snug">{t.w("sub")}</p>
        <div className="mt-5 flex min-h-[74px] flex-wrap-reverse items-start justify-between gap-x-12 gap-y-5">
          <nav className="flex gap-1.5">
            {TABS.map(([id, k], i) => <a key={id} href={`#${id}`} aria-current={mine === (i === 1) ? "page" : undefined} className={`inline-flex min-h-[50px] items-center rounded-t-xl px-6 text-[18px] font-bold leading-snug ${FOCUS} ${mine === (i === 1) ? "bg-white" : "hover:bg-white/50"}`}>{t.w(k)}</a>)}
          </nav>
          <div className="flex gap-10 pb-3 leading-snug">
            {mine && <>
              {short && left >= 0 && <Big n={left === 0 ? t.w("examToday") : left === 1 ? t.w("dayLeft") : t.w("daysLeft", left)} text={t.w(left === 0 ? "isExam" : "untilExam")} />}
              <Big n={t.w("count", parts.done, parts.total)} text={t.w("parts")} />
            </>}
          </div>
        </div>
      </>}
    >
      <div role="alert" className="sticky top-3 z-10">{wrong && <p className="mb-4 rounded-xl bg-red-50 px-5 py-3 font-semibold text-red-800 shadow">{t.w(wrong)}</p>}</div>

      {asking && <QuizDialog t={t} quiz={quizzes[asking]} onRight={() => answered(asking)} onClose={() => setAsking("")} onNext={() => {
        const lessons = days.flat().flatMap((p) => (isBlock(p) ? p.lessons : [])), next = lessons[lessons.findIndex((l) => l.id === asking) + 1];
        if (next && ours.includes(next.id)) window.location.assign(`/claude-exam/training/${next.id}`); else setAsking("");
      }} />}

      {/* Preparation only: no days and no lessons here (Gamini, 2026-12-31). */}
      {!mine && <>
        <details className="mb-9 rounded-2xl bg-[#FFF1E6] px-6 py-4">
          <summary className={`cursor-pointer text-[20px] font-semibold leading-snug ${FOCUS}`}>{t.of(WELCOME.title)}</summary>
          <div className="max-w-4xl space-y-3 pb-2 pt-3">{WELCOME.text.map((x) => <p key={x[0]}>{t.of(x)}</p>)}</div>
        </details>
        <div className="grid gap-x-14 gap-y-10 lg:grid-cols-2">
          <section>
            <h2 className={H2}>{t.w("before")}</h2>
            <ol className="mt-3 space-y-2.5">
              {([["b1", true], ["b2", true], ["b3"], ["b4"], ["b5"]] as [string, boolean?][]).map(([k, ok], i) => (
                <li key={k} className="flex gap-3">
                  <span className={`mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full text-[15px] font-bold leading-none ${ok ? "bg-green-700 text-white" : "bg-[#BFE3F7]"}`}>{ok ? <Check size={17} strokeWidth={3} role="img" aria-label={t.w("done")} /> : t.num(i + 1)}</span>
                  <span>{k === "b4" ? <a href={PORTAL} target="_blank" rel="noopener noreferrer" className={LINK}>{t.w(k)}</a> : t.w(k)}{k === "b5" && <b className="block font-semibold">{t.w("booking")}</b>}</span>
                </li>
              ))}
            </ol>
          </section>
          <div className="space-y-10">
            <section>
              <h2 className={H2}>{t.w("h1")}</h2>
              <p className="mt-2">{t.w("h1t")}</p>
              <div className="mt-4 flex min-h-[56px] overflow-hidden rounded-xl text-center text-[16px] font-bold leading-snug">
                <span className="grid w-[72%] place-items-center bg-[#BFE3F7] p-2">{t.w("bar1")}</span><span className="grid flex-1 place-items-center bg-[#FF7A1A] p-2">{t.w("bar2")}</span>
              </div>
            </section>
            <section>
              <h2 className={H2}>{t.w("path")}</h2>
              <ul className="mt-2">
                {courseProgress(ticks, plan).map((c) => <li key={c.name} className="flex justify-between gap-4 border-b border-[#D7E1EA] py-2.5"><span lang="en">{c.name}</span><b className="shrink-0">{t.w("count", c.done, c.total)}</b></li>)}
              </ul>
            </section>
          </div>
        </div>
        <a href="#my-studies" className={`${PRIMARY} mt-10`}>{t.w("toStudies")}</a>
      </>}

      {mine && (choosing
        ? <Chooser t={t} plan={plan} today={today} onCancel={() => setChoosing(false)} onSaved={(d) => { setTicks(d.training); setPlan(d.study); setChoosing(false); }} />
        : <>
          <div className="mb-2 flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
            <p className="text-[19px] font-semibold">{plan ? `${t.w(plan.plan)} · ${t.w(short ? "examOn" : "ends", t.date(last))}` : t.w("noPlan")}</p>
            <span className="flex flex-wrap items-center gap-x-6 gap-y-2"><button type="button" onClick={() => setChoosing(true)} className={plan ? `min-h-[44px] ${LINK}` : PRIMARY}>{t.w(plan ? "change" : "choose")}</button>{current > 0 && go}</span>
          </div>
          <p className={`mb-6 max-w-4xl ${SOFT}`}>{t.w("patht")}</p>
          {short && <>
            <section className="mb-4 border-t border-[#D7E1EA] px-4 pt-5">
              <h2 lang="en" className={`mb-3 ${H2}`}>{PLAN_COURSES.f.name}</h2>
              <Blocks day={BEFORE.f} m={m} plain />
            </section>
            <details className="mb-8 border-t border-[#D7E1EA] px-4 pt-4">
              <summary className={`min-h-[44px] cursor-pointer text-[19px] font-semibold leading-snug ${FOCUS}`}>{t.w("earlier", PLAN_COURSES.a.name)}</summary>
              <div className="pt-3"><Blocks day={BEFORE.a} m={m} plain /></div>
            </details>
          </>}
          {dated.map(({ date, day }, i) => (
            <div key={i}>
              {!short && i % 5 === 0 && <h2 className="mb-2 mt-8 text-[23px] font-semibold first:mt-0">{t.w("week", i / 5 + 1)}</h2>}
              <DayRow title={date ? t.date(date) : t.w("day", i + 1)} notes={[...(date === today ? [t.w("today")] : []), ...(whole(day) ? [t.w("done")] : i === current ? [t.w("now")] : [])]} now={i === current} day={day} m={m}
                foot={!short && i % 5 === 4 ? t.w("class").replace("{x}", "") + t.of(CLASSES[(i - 4) / 5]) : undefined} />
            </div>
          ))}
          <p className={`mt-8 max-w-4xl text-[16px] ${SOFT}`}>{t.w("left")}</p>
        </>)}
    </Shell>
  );
}
