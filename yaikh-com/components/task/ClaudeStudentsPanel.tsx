"use client";

/* "Claude certification" tab — students who enrolled on yaikh.com/claude-exam, newest first, in four towers (StudentTowers.tsx).
 * An accepted student gets a username and password here, which the team hands over itself (Gamini, 2026-12-31); the student
 * uses them on /claude-exam/login. */

import { useCallback, useEffect, useMemo, useState } from "react";
import type { Status } from "@/lib/exam-program";
import { Access, OwnPassword, type Person, SignIn } from "./StudentListAccess";
import { Contact, day, LABEL, type Student, StudentTowers } from "./StudentTowers";

type OldRequest = { no: string; name?: string; email?: string; telegram?: string; exam?: string; createdAt?: string };
const ORDER: Status[] = ["new", "contacted", "accepted", "declined", "started"];

export function ClaudeStudentsPanel() {
  const [list, setList] = useState<Student[]>([]);
  const [old, setOld] = useState<OldRequest[]>([]);
  const [state, setState] = useState<"loading" | "ok" | "sign in" | "first" | "err">("loading");
  const [me, setMe] = useState("");
  const [people, setPeople] = useState<Person[]>();
  const [only, setOnly] = useState<Status | "all">("all");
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

  const count = useMemo(() => Object.fromEntries(ORDER.map((s) => [s, list.filter((x) => x.status === s).length])) as Record<Status, number>, [list]);
  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return list.filter((s) => (only === "all" || s.status === only) && (!q || [s.no, s.name, s.email, s.telegram, s.school, s.subject].some((v) => (v || "").toLowerCase().includes(q))));
  }, [list, only, query]);

  if (state === "sign in") return <SignIn onOpen={load} />;
  if (state === "first") return <OwnPassword first onDone={load} />;
  return (
    <section className="rounded-lg border border-[#d9d3c1] bg-[#eceadf] p-3 sm:p-4">
      <header className="mb-3 flex flex-wrap items-center gap-2">
        {(["all", ...ORDER] as const).map((s) => (
          <button key={s} type="button" aria-pressed={only === s} onClick={() => setOnly(s)}
            className={`min-h-[40px] rounded-full px-4 text-[14px] font-bold ${only === s ? "bg-yai-navy text-white" : "bg-white text-yai-navy hover:bg-gray-50"}`}>
            {s === "all" ? "All" : LABEL[s]} {s === "all" ? list.length : count[s]}
          </button>
        ))}
        <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search name, school, Telegram" aria-label="Search students"
          className="min-h-[40px] w-full rounded border border-gray-300 bg-white px-3 text-[14px] outline-none focus:border-yai-orange sm:ml-auto sm:w-64" />
        <button type="button" onClick={load} className="min-h-[40px] px-2 text-[14px] font-semibold text-gray-700 underline">Refresh</button>
      </header>
      {state === "loading" && <p className="text-[15px] text-gray-600">Loading…</p>}
      {state === "err" && <p className="text-[15px] font-semibold text-rose-700">Could not load the students. Please refresh.</p>}
      {state === "ok" && <StudentTowers list={list} shown={shown} onChange={(n) => setList((v) => v.map((x) => (x.no === n.no ? n : x)))} />}

      {state === "ok" && old.length > 0 && only === "all" && !query && (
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
