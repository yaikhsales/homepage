"use client";

/* "Claude certification" tab — students who enrolled on yaikh.com/claude-exam, newest first.
 *
 * The check itself is done by hand: open the student's Telegram from here, talk to them, then record the answer
 * (contacted, accepted, not accepted). An accepted student gets a username and password here, which the team hands over
 * itself (Gamini, 2026-12-31); the student uses them on /claude-exam/login. After that the team records the passed exam
 * and the internship. */

import { useCallback, useEffect, useMemo, useState } from "react";
import type { Status, Track } from "@/lib/exam-program";
import { studyProgress, type Study } from "@/lib/exam-plan";
import { percent, type MockResult } from "@/lib/exam-training";
import { Access, INPUT, makePassword, NAVY, OwnPassword, type Person, PLAIN, SignIn } from "./StudentListAccess";

type Student = {
  no: string; track: Track; status: Status; email: string; telegram: string; name?: string; birthDate?: string; school?: string;
  subject?: string; country?: string; path?: string; note?: string; createdAt: string; submittedAt?: string;
  agreed?: { partnerEmailUsd: number; trainingUsd: number };
  log?: { at: string; by: string; status: Status }[];
  partnerEmail?: string; loginAt?: string; loginBy?: string; training?: string[]; study?: Study; mocks?: MockResult[]; passedAt?: string; internAt?: string;
};
type Change = { status?: Status; note?: string; login?: { username: string; password: string } | null; passed?: boolean; intern?: boolean };
type OldRequest = { no: string; name?: string; email?: string; telegram?: string; exam?: string; createdAt?: string };

const LABEL: Record<Status, string> = { new: "New request", contacted: "Contacted", accepted: "Accepted", declined: "Not accepted", started: "Form not finished" };
const TONE: Record<Status, string> = {
  new: "bg-orange-100 text-orange-900", contacted: "bg-blue-100 text-blue-900", accepted: "bg-green-100 text-green-900",
  declined: "bg-rose-100 text-rose-900", started: "bg-gray-200 text-gray-700",
};
const ORDER: Status[] = ["new", "contacted", "accepted", "declined", "started"];

const day = (iso?: string) => (iso ? new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Phnom_Penh" }) : "");
const at = (t: string) => (t.startsWith("+") ? t : `@${t}`);

function Contact({ email, telegram }: { email?: string; telegram?: string }) {
  return (
    <p className="flex flex-wrap gap-x-5 gap-y-1 text-[14px] font-semibold text-yai-blue">
      {telegram && <a href={`https://t.me/${telegram}`} target="_blank" rel="noopener noreferrer" className="underline">Telegram {at(telegram)}</a>}
      {email && <a href={`mailto:${email}`} className="break-all underline">{email}</a>}
    </p>
  );
}

const LOGIN_URL = "yaikh.com/claude-exam/login";
const LOGIN_WRONG: Record<string, string> = {
  username: "Please check the username. Use a-z, 0-9, dot and hyphen only.", taken: "Another student has this username. Please choose a different one.",
  password: "The password needs 8 characters or more, without a space at the start or end.",
};

/** The username and password of an accepted student: give, replace, close. */
function Login({ s, busy, save }: { s: Student; busy: boolean; save: (c: Change) => Promise<string> }) {
  const has = !!s.loginAt;
  const [open, setOpen] = useState(!has);
  const [user, setUser] = useState((s.partnerEmail || (s.name || "").normalize("NFD").toLowerCase().replace(/[^a-z ]/g, "").trim().replace(/ +/g, ".")).replace(/@yaikh\.com$/, ""));
  const [password, setPassword] = useState("");
  const [given, setGiven] = useState<{ username: string; password: string } | null>(null);
  const [wrong, setWrong] = useState("");
  const [copied, setCopied] = useState("");
  const [closing, setClosing] = useState(false);

  async function give(e: React.FormEvent) {
    e.preventDefault();
    const login = { username: `${user.trim().toLowerCase().replace(/@yaikh\.com$/, "")}@yaikh.com`, password };
    const error = await save({ login });
    setWrong(error && (LOGIN_WRONG[error] || "Could not save. Please try again."));
    if (!error) { setGiven(login); setPassword(""); setCopied(""); setOpen(false); }
  }
  const text = given && `Claude certification, student login\nPage: ${LOGIN_URL}\nUsername: ${given.username}\nPassword: ${given.password}`;
  return (
    <div className="mt-4 rounded-lg border-2 border-yai-navy/15 bg-white p-4">
      <h4 className="text-[17px] font-bold text-yai-navy">Student login</h4>
      {has && !given && <p className="mt-1 text-[15px] text-gray-700">Username <b className="break-all text-yai-navy">{s.partnerEmail}</b>, given by {s.loginBy} on {day(s.loginAt)}.</p>}
      {!has && <p className="mt-1 text-[15px] text-gray-700">This student cannot sign in yet. Make a username and password, then give them to the student.</p>}

      {given && (
        <div role="status" className="mt-3 rounded-lg bg-green-50 p-4 text-yai-navy">
          <p className="text-[15px] font-bold text-green-900">Login is ready. Copy it now: the password is not shown again.</p>
          <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-[17px]">
            <dt className="text-gray-700">Page</dt><dd className="break-all font-semibold">{LOGIN_URL}</dd>
            <dt className="text-gray-700">Username</dt><dd className="break-all font-semibold">{given.username}</dd>
            <dt className="text-gray-700">Password</dt><dd className="break-all font-mono font-semibold">{given.password}</dd>
          </dl>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <button type="button" className={NAVY} onClick={() => navigator.clipboard.writeText(text!).then(() => setCopied("Copied"), () => setCopied("Could not copy. Please write it down."))}>Copy login</button>
            <button type="button" className={PLAIN} onClick={() => setGiven(null)}>Done</button>
            <span role="status" className="text-[15px] font-semibold">{copied}</span>
          </div>
        </div>
      )}

      {open && !given && (
        <form onSubmit={give} className="mt-3 grid gap-3 sm:grid-cols-2">
          <label className="text-[14px] font-semibold text-gray-700">Username
            <span className="mt-1 flex items-center gap-2"><input required value={user} onChange={(e) => setUser(e.target.value)} autoComplete="off" autoCapitalize="none" spellCheck={false} className={INPUT} /><span className="text-[16px]">@yaikh.com</span></span>
          </label>
          <label className="text-[14px] font-semibold text-gray-700">{has ? "New password" : "Password"}
            <span className="mt-1 flex items-center gap-2"><input required minLength={8} maxLength={72} value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="off" autoCapitalize="none" spellCheck={false} className={`${INPUT} font-mono`} /><button type="button" onClick={() => setPassword(makePassword())} className={`${PLAIN} shrink-0`}>Make one</button></span>
          </label>
          <div className="flex flex-wrap items-center gap-2 sm:col-span-2">
            <button type="submit" disabled={busy} className={NAVY}>{has ? "Save new password" : "Save login"}</button>
            {has && <button type="button" className={PLAIN} onClick={() => { setOpen(false); setWrong(""); }}>Cancel</button>}
          </div>
        </form>
      )}
      {has && !open && !given && (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <button type="button" className={PLAIN} onClick={() => setOpen(true)}>New password</button>
          {!closing ? <button type="button" className={PLAIN} onClick={() => setClosing(true)}>Close login</button> : <>
            <span className="text-[15px] font-semibold text-yai-navy">Stop this student from signing in?</span>
            <button type="button" disabled={busy} className="min-h-[44px] rounded bg-rose-700 px-5 text-[15px] font-bold text-white disabled:opacity-40" onClick={async () => { const error = await save({ login: null }); setWrong(error && "Could not save. Please try again."); setClosing(false); if (!error) setOpen(true); }}>Yes, close it</button>
            <button type="button" className={PLAIN} onClick={() => setClosing(false)}>No</button>
          </>}
        </div>
      )}
      {wrong && <p role="alert" className="mt-2 text-[15px] font-semibold text-rose-700">{wrong}</p>}
    </div>
  );
}

/** Where an accepted student is on the way to the exam. */
function Progress({ s, busy, save }: { s: Student; busy: boolean; save: (c: Change) => void }) {
  const study = studyProgress(s.training, s.study);
  const mocks = [1, 2].map((set) => {
    const all = (s.mocks || []).filter((m) => m.set === set).map(percent);
    return `Mock ${set}: ${all.length ? `${Math.max(...all)}%` : "not yet"}`;
  });
  const mark = (on: boolean, text: string, change: Change) => (
    <button type="button" aria-pressed={on} disabled={busy} onClick={() => save(change)}
      className={`min-h-[40px] rounded-full px-4 text-[14px] font-bold disabled:opacity-40 ${on ? "bg-green-700 text-white" : "border border-gray-300 bg-white text-gray-800 hover:bg-gray-50"}`}>{on ? "✓ " : ""}{text}</button>
  );
  return (
    <div className="mt-4 rounded-lg bg-[#f5f3ea] p-3">
      <p className="text-[14px] font-semibold text-yai-navy">Training {study.done} of {study.total}{s.study ? `, from ${day(s.study.start)}` : ""} · {mocks.join(" · ")}</p>
      <div className="mt-3 flex flex-wrap gap-2">
        {mark(!!s.passedAt, "Passed the exam", { passed: !s.passedAt })}
        {mark(!!s.internAt, "Started internship", { intern: !s.internAt })}
      </div>
    </div>
  );
}

function Card({ s, onChange }: { s: Student; onChange: (s: Student) => void }) {
  const [note, setNote] = useState(s.note || "");
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  /** Resolves to the error, or "" when saved. */
  const send = async (body: Change): Promise<string> => {
    setBusy(true);
    let error = "server";
    try {
      const d = await (await fetch(`/api/exam-students/${s.no}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) })).json();
      if (d.ok) onChange(d.student);
      error = d.ok ? "" : d.error || "server";
    } catch { /* stays "server" */ }
    setBusy(false);
    return error;
  };
  const save = async (body: Change) => { setFailed(false); setFailed(!!(await send(body))); };
  const facts: [string, string | undefined][] = [
    ["Born", s.birthDate?.split("-").reverse().join("/")], ["School", s.school], ["Subject", s.subject], ["Country", s.country], ["Path", s.path],
    ["Agreed to", s.agreed && `$${s.agreed.partnerEmailUsd} partner email${s.agreed.trainingUsd ? ` + $${s.agreed.trainingUsd} a year training` : ", free training"}`],
  ];
  const last = s.log?.[s.log.length - 1];
  return (
    <li className="rounded-lg border border-gray-200 bg-white p-4">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <span className="font-mono text-[14px] font-bold text-yai-orange-dark">{s.no}</span>
        <span className="text-[17px] font-bold text-yai-navy">{s.name || "No name yet"}</span>
        <span className={`rounded-full px-3 py-0.5 text-[13px] font-bold ${TONE[s.status]}`}>{LABEL[s.status]}</span>
        <span className="text-[13px] text-gray-600">{s.track === "cambodia" ? "Cambodian, free training" : "International"} · {day(s.submittedAt || s.createdAt)}</span>
      </div>
      <div className="mt-2"><Contact email={s.email} telegram={s.telegram} /></div>
      {s.status !== "started" && (
        <>
          <dl className="mt-3 grid grid-cols-2 gap-x-5 gap-y-2 sm:grid-cols-3 lg:grid-cols-6">
            {facts.map(([k, v]) => v && <div key={k}><dt className="text-[12px] text-gray-600">{k}</dt><dd className="break-words text-[14px] font-semibold text-yai-navy">{v}</dd></div>)}
          </dl>
          <div className="mt-4 flex flex-wrap items-center gap-2">
            {(["contacted", "accepted", "declined"] as Status[]).map((v) => (
              <button key={v} type="button" disabled={busy || s.status === v} onClick={() => save({ status: v })}
                className={`min-h-[40px] rounded-full px-4 text-[14px] font-bold disabled:opacity-40 ${v === "accepted" ? "bg-green-700 text-white hover:bg-green-800" : "border border-gray-300 text-gray-800 hover:bg-gray-50"}`}>
                {v === "contacted" ? "I contacted them" : v === "accepted" ? "Accept" : "Do not accept"}
              </button>
            ))}
            {last && <span className="text-[13px] text-gray-600">{LABEL[last.status]} by {last.by}, {day(last.at)}</span>}
          </div>
          {s.status === "accepted" && <><Login s={s} busy={busy} save={send} /><Progress s={s} busy={busy} save={save} /></>}
        </>
      )}
      <form className="mt-3 flex gap-2" onSubmit={(e) => { e.preventDefault(); save({ note }); }}>
        <input value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} placeholder="Team note (the student does not see it)" aria-label={`Team note for ${s.no}`}
          className="min-w-0 flex-1 rounded border border-gray-300 px-3 py-2 text-[14px] outline-none focus:border-yai-orange" />
        {note.trim() !== (s.note || "") && <button type="submit" disabled={busy} className="rounded bg-yai-navy px-4 text-[14px] font-bold text-white disabled:opacity-50">Save</button>}
      </form>
      {failed && <p role="alert" className="mt-2 text-[14px] font-semibold text-rose-700">Could not save. Please try again.</p>}
    </li>
  );
}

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
    <section className="rounded-lg border border-[#d9d3c1] bg-[#eceadf] p-4 sm:p-5">
      <header className="mb-4 flex flex-wrap items-center gap-2">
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
      {state === "ok" && !shown.length && <p className="text-[15px] text-gray-600">{list.length ? "No student matches." : "No student has enrolled yet."}</p>}
      {state === "ok" && <ul className="space-y-3">{shown.map((s) => <Card key={s.no} s={s} onChange={(n) => setList((v) => v.map((x) => (x.no === n.no ? n : x)))} />)}</ul>}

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
