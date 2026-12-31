"use client";

/* "Claude certification" tab — students who enrolled on yaikh.com/claude-exam, newest first, in four towers (StudentTowers.tsx).
 * An accepted student gets a username and password here, which the team hands over itself (Gamini, 2026-12-31); the student
 * uses them on /claude-exam/login. */

import { useCallback, useEffect, useMemo, useState } from "react";
import { Access, OwnPassword, type Person, SignIn } from "./StudentListAccess";
import { Contact, day, Everyone, exampleStudents, type Stage, stageOf, STAGES, type Student, StudentTowers } from "./StudentTowers";

type OldRequest = { no: string; name?: string; email?: string; telegram?: string; exam?: string; createdAt?: string };
const ORDER = Object.keys(STAGES) as Stage[];

export function ClaudeStudentsPanel() {
  const [real, setList] = useState<Student[]>([]);
  // Three made-up students show how the board looks while there are only a few real ones. They are never saved.
  const [examples, setExamples] = useState<Student[]>(exampleStudents), [show, setShow] = useState<boolean>();
  const [view, setView] = useState<"board" | "all">("board"), [open, setOpen] = useState("");
  const withExamples = show ?? real.length < 4, list = useMemo(() => (withExamples ? [...real, ...examples] : real), [real, examples, withExamples]);
  const [old, setOld] = useState<OldRequest[]>([]);
  const [state, setState] = useState<"loading" | "ok" | "sign in" | "first" | "err">("loading");
  const [me, setMe] = useState("");
  const [people, setPeople] = useState<Person[]>();
  const [only, setOnly] = useState<Stage | "all">("all");
  const [query, setQuery] = useState("");

  const load = useCallback(async () => {
    setState("loading");
    try {
      const r = await fetch("/api/exam-students", { cache: "no-store" });
      const d = await r.json();
      if (!d.ok) return setState(d.error === "sign in" || d.error === "first" ? d.error : "err");
      setList(d.students); setOld(d.requests); setMe(d.me); setPeople(d.people); setState("ok");
    } catch { setState("err"); }
  }, []);
  useEffect(() => { load(); }, [load]);

  const count = useMemo(() => Object.fromEntries(ORDER.map((s) => [s, list.filter((x) => stageOf(x) === s).length])) as Record<Stage, number>, [list]);
  const q = query.trim().toLowerCase(), found = (s: Student) => !q || [s.no, s.name, s.email, s.telegram, s.school, s.subject, s.partnerEmail].some((v) => (v || "").toLowerCase().includes(q));
  const shown = list.filter((s) => (only === "all" || stageOf(s) === only) && found(s));

  if (state === "sign in") return <SignIn onOpen={load} />;
  if (state === "first") return <OwnPassword first onDone={load} />;
  return (
    <section className="rounded-lg border border-[#d9d3c1] bg-[#eceadf] p-2.5 sm:p-3">
      <header className="mb-2.5 flex flex-wrap items-center gap-1.5">
        <div role="group" aria-label="View" className="mr-2 flex rounded-lg bg-white p-1">{([["board", "Control board"], ["all", "Everyone's progress"]] as const).map(([v, text]) => <button key={v} type="button" aria-pressed={view === v} onClick={() => setView(v)} className={`min-h-[34px] rounded-md px-3.5 text-[14px] font-bold ${view === v ? "bg-yai-navy text-white" : "text-yai-navy hover:bg-gray-50"}`}>{text}</button>)}</div>
        {view === "board" && (["all", ...ORDER.filter((s) => count[s] || s === only)] as const).map((s) => (
          <button key={s} type="button" aria-pressed={only === s} onClick={() => setOnly(s)}
            className={`min-h-[34px] rounded-full px-3.5 text-[14px] font-bold ${only === s ? "bg-yai-navy text-white" : "bg-white text-yai-navy hover:bg-gray-50"}`}>
            {s === "all" ? "All" : STAGES[s]} {s === "all" ? list.length : count[s]}
          </button>
        ))}
        <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search name, school, Telegram" aria-label="Search students"
          className="min-h-[36px] w-full rounded border border-gray-300 bg-white px-3 text-[14px] outline-none focus:border-yai-orange sm:ml-auto sm:w-64" />
        <button type="button" onClick={() => setShow(!withExamples)} className="min-h-[36px] px-2 text-[14px] font-semibold text-gray-700 underline">{withExamples ? "Hide examples" : "Show 3 examples"}</button>
        <button type="button" onClick={load} className="min-h-[36px] px-2 text-[14px] font-semibold text-gray-700 underline">Refresh</button>
      </header>
      {state === "loading" && <p className="text-[15px] text-gray-600">Loading…</p>}
      {state === "err" && <p className="text-[15px] font-semibold text-rose-700">Could not load the students. Please refresh.</p>}
      {state === "ok" && (view === "all" ? <Everyone list={list.filter(found)} onOpen={(no) => { setView("board"); setOnly("all"); setOpen(no); }} />
        : <StudentTowers shown={shown} total={list.length} open={open} setOpen={setOpen} onChange={(n) => (n.example ? setExamples : setList)((v) => v.map((x) => (x.no === n.no ? n : x)))} />)}

      {state === "ok" && old.length > 0 && view === "board" && only === "all" && !query && (
        <>
          <h3 className="mb-2 mt-7 text-[16px] font-bold text-yai-navy">Contact requests from the first page, {old.length}</h3>
          <ul className="space-y-2">
            {old.map((r) => (
              <li key={r.no} className="rounded-lg border border-gray-200 bg-white p-3">
                <p className="text-[15px] font-bold text-yai-navy">{r.name} <span className="font-normal text-gray-600">· {r.exam || "Wants advice"} · {day(r.createdAt)}</span></p>
                <Contact email={r.email} telegram={r.telegram} />
              </li>
            ))}
          </ul>
        </>
      )}
      {state === "ok" && <Access me={me} people={people} onPeople={setPeople} />}
    </section>
  );
}
