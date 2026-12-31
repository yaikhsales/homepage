"use client";

/* The student list as four towers side by side, like the CE Operation Library (Gamini, 2026-12-31):
 * 1 the requests · 2 accepting and the fee · 3 username and password · 4 the lesson plan. The first tower chooses the student,
 * the others show that student. The fourth can also show everyone, closest to the exam first.
 * The check itself is done by hand: open the student's Telegram from here, talk to them, then record the answer. */

import { useEffect, useRef, useState } from "react";
import { Check } from "lucide-react";
import { PARTNER_EMAIL_USD, type Status, type Track } from "@/lib/exam-program";
import { studyPath, studyProgress, type Study } from "@/lib/exam-plan";
import { percent, type MockResult } from "@/lib/exam-training";
import { INPUT, makePassword, NAVY, PLAIN } from "./StudentListAccess";

export type Student = {
  no: string; track: Track; status: Status; email: string; telegram: string; name?: string; birthDate?: string; school?: string;
  subject?: string; country?: string; path?: string; note?: string; createdAt: string; submittedAt?: string;
  agreed?: { partnerEmailUsd: number; trainingUsd: number };
  log?: { at: string; by: string; status: Status }[]; paidAt?: string; paidBy?: string;
  partnerEmail?: string; loginAt?: string; loginBy?: string; training?: string[]; study?: Study; mocks?: MockResult[]; passedAt?: string; internAt?: string;
};
type Change = { status?: Status; note?: string; paid?: boolean; login?: { username: string; password: string } | null; passed?: boolean; intern?: boolean };

export const LABEL: Record<Status, string> = { new: "New request", contacted: "Contacted", accepted: "Accepted", declined: "Not accepted", started: "Form not finished" };
export const day = (iso?: string) => (iso ? new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Phnom_Penh" }) : "");

export function Contact({ email, telegram }: { email?: string; telegram?: string }) {
  return (
    <p className="flex flex-wrap gap-x-5 gap-y-1 text-[14px] font-semibold text-yai-blue">
      {telegram && <a href={`https://t.me/${telegram}`} target="_blank" rel="noopener noreferrer" className="underline">Telegram {telegram.startsWith("+") ? telegram : `@${telegram}`}</a>}
      {email && <a href={`mailto:${email}`} className="break-all underline">{email}</a>}
    </p>
  );
}

const fee = (s: Student) => (s.agreed?.partnerEmailUsd ?? PARTNER_EMAIL_USD) + (s.agreed?.trainingUsd || 0);
/** How far a student is in their own plan. `now` is the first part they have not finished. */
function wayOf(s: Student) {
  const mock = (set?: number) => (s.mocks || []).filter((m) => m.set === set).map(percent);
  const path = studyPath(s.study).map((x) => { const best = x.mock ? mock(x.mock) : []; return { ...x, done: x.mock ? best.length > 0 : !!s.training?.includes(x.key), best: best.length ? Math.max(...best) : undefined }; });
  const { done, total } = studyProgress(s.training, s.study);
  return { path, done, total, part: total ? done / total : 0, started: done > 0 || !!s.mocks?.length, now: path.find((x) => !x.done) };
}
/** Where a student is, in a few words. */
function stageOf(s: Student): [string, string] {
  if (s.status !== "accepted") return [LABEL[s.status], { new: "bg-orange-100 text-orange-900", contacted: "bg-blue-100 text-blue-900", declined: "bg-rose-100 text-rose-900", started: "bg-gray-200 text-gray-700" }[s.status]];
  if (s.passedAt) return ["Passed the exam", "bg-green-700 text-white"];
  if (!s.paidAt) return [`Waiting for $${fee(s)}`, "bg-amber-100 text-amber-900"];
  if (!s.loginAt) return ["Needs a login", "bg-amber-100 text-amber-900"];
  const w = wayOf(s);
  return w.started ? [`${w.done} of ${w.total} lessons`, "bg-green-100 text-green-900"] : ["Lessons not started", "bg-gray-200 text-gray-800"];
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
    <div>
      {has && !given && <p className="mt-1 text-[15px] text-gray-700">Username <b className="break-all text-yai-navy">{s.partnerEmail}</b>, given by {s.loginBy} on {day(s.loginAt)}.</p>}
      {!has && <p className="mt-1 text-[15px] text-gray-700">Make a username and password, then give them to the student.</p>}

      {given && (
        <div role="status" className="mt-3 rounded-lg bg-green-50 p-4 text-yai-navy">
          <p className="text-[15px] font-bold text-green-900">Login is ready. Copy it now: the password is not shown again.</p>
          <dl className="mt-2 grid gap-y-0.5 text-[16px]">
            <dt className="text-[14px] text-gray-700">Page</dt><dd className="text-[14px] font-semibold tracking-tight">{LOGIN_URL}</dd>
            <dt className="text-[14px] text-gray-700">Username</dt><dd className="break-all font-semibold">{given.username}</dd>
            <dt className="text-[14px] text-gray-700">Password</dt><dd className="break-all font-mono font-semibold">{given.password}</dd>
          </dl>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <button type="button" className={NAVY} onClick={() => navigator.clipboard.writeText(text!).then(() => setCopied("Copied"), () => setCopied("Could not copy. Please write it down."))}>Copy login</button>
            <button type="button" className={PLAIN} onClick={() => setGiven(null)}>Done</button>
            <span role="status" className="text-[15px] font-semibold">{copied}</span>
          </div>
          {s.telegram.startsWith("+") && <p className="mt-2 text-[15px]">Send it by SMS to <b className="whitespace-nowrap">{s.telegram}</b></p>}
        </div>
      )}

      {open && !given && (
        <form onSubmit={give} className="mt-3 grid gap-3">
          <label className="text-[14px] font-semibold text-gray-700">Username
            <span className="mt-1 flex items-center gap-2"><input required value={user} onChange={(e) => setUser(e.target.value)} autoComplete="off" autoCapitalize="none" spellCheck={false} className={INPUT} /><span className="text-[16px]">@yaikh.com</span></span>
          </label>
          <label className="text-[14px] font-semibold text-gray-700">{has ? "New password" : "Password"}
            <span className="mt-1 flex items-center gap-2"><input required minLength={8} maxLength={72} value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="off" autoCapitalize="none" spellCheck={false} className={`${INPUT} font-mono`} /><button type="button" onClick={() => setPassword(makePassword())} className={`${PLAIN} shrink-0`}>Make one</button></span>
          </label>
          <div className="flex flex-wrap items-center gap-2">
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

const Tower = ({ n, title, side, children }: { n: number; title: string; side?: React.ReactNode; children: React.ReactNode }) => (
  <section aria-label={title} data-tower={n} className="flex min-w-0 flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm lg:h-[max(520px,calc(100dvh-236px))]">
    <header className="border-b border-gray-100 px-4 pb-2.5 pt-3">
      <h3 className="flex items-center gap-2 text-[16px] font-bold leading-snug text-yai-navy"><span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-yai-navy text-[13px] text-white">{n}</span>{title}</h3>{side}
    </header>
    {children}
  </section>
);
const Empty = ({ children }: { children: React.ReactNode }) => <p className="p-4 text-[15px] leading-relaxed text-gray-700">{children}</p>;
const BAND = "bg-blue-50 ring-1 ring-inset ring-blue-300";

/** One line of the second tower: done, with who and when, or what to do now. */
const Line = ({ done, title, small, children }: { done: boolean; title: string; small?: string; children?: React.ReactNode }) => (
  <li className="relative pb-6 pl-10 before:absolute before:bottom-0 before:left-[13px] before:top-7 before:w-0.5 before:bg-gray-200 last:pb-0 last:before:hidden">
    <span aria-hidden="true" className={`absolute left-0 top-0 grid h-7 w-7 place-items-center rounded-full ${done ? "bg-green-700 text-white" : "border-2 border-gray-300 bg-white"}`}>{done && <Check size={17} strokeWidth={3} />}</span>
    <p className="text-[16px] font-bold leading-7 text-yai-navy">{title}{done && <span className="sr-only">, done</span>}</p>
    {small && <p className="break-words text-[14px] text-gray-600">{small}</p>}
    {children && <div className="mt-2 flex flex-wrap gap-2">{children}</div>}
  </li>
);

function Accepting({ s, busy, save }: { s: Student; busy: boolean; save: (c: Change) => void }) {
  const [note, setNote] = useState(s.note || "");
  const last = (v: Status) => { const l = s.log?.filter((x) => x.status === v).pop(); return l && `${day(l.at)}, ${l.by}`; };
  const contacted = !!last("contacted") || s.status === "contacted", accepted = s.status === "accepted";
  const usd = fee(s), training = s.agreed?.trainingUsd;
  const green = "min-h-[44px] rounded bg-green-700 px-5 text-[15px] font-bold text-white hover:bg-green-800 disabled:opacity-40";
  return (
    <div className="flex-1 overflow-y-auto p-4">
      <ol>
        <Line done={s.status !== "started"} title="Request sent" small={s.status === "started" ? "The form is not finished. You can still contact them." : day(s.submittedAt || s.createdAt)} />
        <Line done={contacted} title="Contacted" small={last("contacted")}>
          {!contacted && s.status === "new" && <button type="button" disabled={busy} className={PLAIN} onClick={() => save({ status: "contacted" })}>I contacted them</button>}
        </Line>
        <Line done={accepted} title={s.status === "declined" ? "Not accepted" : "Accepted"} small={accepted ? last("accepted") : s.status === "declined" ? last("declined") : undefined}>
          {!accepted && s.status !== "started" && <button type="button" disabled={busy} className={green} onClick={() => save({ status: "accepted" })}>Accept</button>}
          {s.status !== "declined" && s.status !== "started" && !s.loginAt && <button type="button" disabled={busy} className={PLAIN} onClick={() => save({ status: "declined" })}>Do not accept</button>}
        </Line>
        <Line done={!!s.paidAt} title={`$${usd} payment received`} small={s.paidAt ? `${day(s.paidAt)}, ${s.paidBy}` : training ? `$${usd - training} yaikh.com email, $${training} training for one year` : "For the yaikh.com email"}>
          {accepted && (s.paidAt ? <button type="button" disabled={busy} className="min-h-[44px] text-[14px] font-semibold text-gray-700 underline" onClick={() => save({ paid: false })}>Not received, take it back</button>
            : <button type="button" disabled={busy} className={green} onClick={() => save({ paid: true })}>Payment received</button>)}
        </Line>
      </ol>
      <form className="mt-6 border-t border-gray-100 pt-4" onSubmit={(e) => { e.preventDefault(); save({ note }); }}>
        <label className="text-[14px] font-semibold text-gray-700">Team note (the student does not see it)
          <textarea value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} rows={3} className={`${INPUT} mt-1 py-2 font-normal`} /></label>
        {note.trim() !== (s.note || "") && <button type="submit" disabled={busy} className={`${NAVY} mt-2`}>Save note</button>}
      </form>
    </div>
  );
}

const Bar = ({ part }: { part: number }) => <span aria-hidden="true" className="block h-2 overflow-hidden rounded-full bg-gray-200"><span className="block h-full rounded-full bg-green-700" style={{ width: `${Math.round(part * 100)}%` }} /></span>;

/** One student's lessons, 1, 2, 3 …, with the place where they are now. */
function Lessons({ s, busy, save }: { s: Student; busy: boolean; save: (c: Change) => void }) {
  const w = wayOf(s), box = useRef<HTMLDivElement>(null);
  // Turns the list to the lesson the student is at, without moving the page.
  useEffect(() => { const b = box.current, on = b?.querySelector<HTMLElement>("[aria-current]"); if (b && on) b.scrollTop = Math.max(0, on.offsetTop - 90); }, [s.no, w.now?.key]);
  const mark = (on: boolean, text: string, change: Change) => (
    <button type="button" aria-pressed={on} disabled={busy} onClick={() => save(change)}
      className={`min-h-[44px] rounded-full px-4 text-[14px] font-bold disabled:opacity-40 ${on ? "bg-green-700 text-white" : "border border-gray-300 bg-white text-gray-800 hover:bg-gray-50"}`}>{on ? "✓ " : ""}{text}</button>
  );
  let n = 0;
  return <>
    <div className="border-b border-gray-100 px-4 py-3">
      <p className="mb-1.5 flex items-baseline justify-between gap-3 text-[15px]"><b className="text-yai-navy">{w.done} of {w.total} lessons finished</b><span className="font-bold tabular-nums">{Math.round(w.part * 100)}%</span></p>
      <Bar part={w.part} />
      <p className="mt-1.5 text-[14px] text-gray-700">{s.study ? `${s.study.plan === "short" ? "Short plan" : "Full plan"}, from ${day(s.study.start)}` : "No plan chosen yet"}</p>
    </div>
    <div ref={box} className="relative max-h-[480px] flex-1 overflow-y-auto px-2 py-2 lg:max-h-none">
      <ol>{w.path.map((x, i) => { const now = x.key === w.now?.key, head = x.group !== w.path[i - 1]?.group; if (!x.mock) n++; return (
        <li key={x.key} aria-current={now ? "step" : undefined}>
          {head && <h4 className="px-2 pb-1 pt-3 text-[13px] font-bold text-gray-600">{x.group}</h4>}
          <p className={`flex min-h-[36px] items-center gap-2.5 rounded-lg px-2 py-1 text-[15px] leading-snug ${now ? `${BAND} font-bold text-yai-navy` : x.done ? "text-gray-900" : "text-gray-600"}`}>
            <span className={`grid h-6 min-w-[28px] shrink-0 place-items-center rounded-full px-1 text-[12px] font-bold tabular-nums ${x.done ? "bg-green-700 text-white" : now ? "bg-yai-navy text-white" : "bg-gray-100 text-gray-700"}`}>{x.done ? <Check size={14} strokeWidth={3} aria-label="Finished" /> : x.mock ? "★" : n}</span>
            <span className="min-w-0 flex-1">{x.name}</span>
            {x.best !== undefined && <b className="tabular-nums">{x.best}%</b>}{now && <span className="shrink-0 rounded-full bg-yai-navy px-2 py-0.5 text-[12px] font-bold text-white">Now here</span>}
          </p>
        </li>); })}</ol>
    </div>
    <div className="flex flex-wrap gap-2 border-t border-gray-100 p-3">
      {mark(!!s.passedAt, "Passed the exam", { passed: !s.passedAt })}
      {mark(!!s.internAt, "Started internship", { intern: !s.internAt })}
    </div>
  </>;
}

/** Everyone who is accepted: closest to the exam first, then who has not started, then who has passed. */
function Everyone({ list, chosen, choose }: { list: Student[]; chosen?: string; choose: (no: string) => void }) {
  const all = list.filter((s) => s.status === "accepted").map((s) => ({ s, w: wayOf(s) }));
  const best = (s: Student) => Math.max(0, ...(s.mocks || []).map(percent));
  const groups = [
    { title: "Learning, closest to the exam first", rows: all.filter((x) => !x.s.passedAt && x.w.started).sort((a, b) => b.w.part - a.w.part || best(b.s) - best(a.s)) },
    { title: "Not started", rows: all.filter((x) => !x.s.passedAt && !x.w.started) },
    { title: "Passed the exam", rows: all.filter((x) => x.s.passedAt) },
  ];
  if (!all.length) return <Empty>No student is accepted yet.</Empty>;
  return <div className="max-h-[480px] flex-1 overflow-y-auto px-2 py-2 lg:max-h-none">{groups.map((g) => g.rows.length > 0 && <div key={g.title}>
    <h4 className="px-2 pb-1 pt-3 text-[14px] font-bold text-gray-700">{g.title}, {g.rows.length}</h4>
    <ol>{g.rows.map(({ s, w }, i) => <li key={s.no}><button type="button" onClick={() => choose(s.no)} className={`w-full rounded-lg px-2 py-2 text-left hover:bg-gray-50 ${s.no === chosen ? BAND : ""}`}>
      <span className="flex items-baseline justify-between gap-3 text-[15px]"><b className="min-w-0 text-yai-navy">{g === groups[0] && `${i + 1}. `}{s.name || s.no}</b><span className="shrink-0 font-bold tabular-nums">{s.passedAt ? "✓" : `${w.done} of ${w.total}`}</span></span>
      {w.started && !s.passedAt && <><span className="mb-1 mt-1.5 block"><Bar part={w.part} /></span><span className="block text-[14px] text-gray-700">{w.now ? `Now: ${w.now.name}` : "All lessons finished, ready for the exam"}</span></>}
      {!w.started && !s.passedAt && <span className="block text-[14px] text-gray-700">{stageOf(s)[0]}</span>}
    </button></li>)}</ol>
  </div>)}</div>;
}

/** `shown` = the students of the first tower (search and filter), `list` = all of them. */
export function StudentTowers({ list, shown, onChange }: { list: Student[]; shown: Student[]; onChange: (s: Student) => void }) {
  const [no, setNo] = useState<string>(), [view, setView] = useState<"one" | "all">("one"), [busy, setBusy] = useState(false), [failed, setFailed] = useState(false);
  const s = list.find((x) => x.no === no) || shown[0];
  /** Resolves to the error, or "" when saved. */
  const send = async (body: Change): Promise<string> => {
    setBusy(true);
    let error = "server";
    try {
      const d = await (await fetch(`/api/exam-students/${s!.no}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) })).json();
      if (d.ok) { onChange(d.student); setNo(d.student.no); }
      error = d.ok ? "" : d.error || "server";
    } catch { /* stays "server" */ }
    setBusy(false);
    return error;
  };
  const save = async (body: Change) => { setFailed(false); setFailed(!!(await send(body))); };
  const choose = (n: string) => { setNo(n); setFailed(false); };
  const facts = (x: Student): [string, string | undefined][] => [["Born", x.birthDate?.split("-").reverse().join("/")], ["School", x.school], ["Subject", x.subject], ["Country", x.country], ["Path", x.path], ["Student", x.track === "cambodia" ? "Cambodian, free training" : "International"]];
  return <>
    {failed && <p role="alert" className="mb-3 rounded bg-rose-50 px-4 py-2 text-[15px] font-semibold text-rose-700">Could not save. Please try again.</p>}
    <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)_minmax(0,1fr)_minmax(0,1.35fr)]">
      <Tower n={1} title="Request">
        {!shown.length ? <Empty>{list.length ? "No student matches." : "No student has enrolled yet."}</Empty> : <ul className="max-h-[480px] flex-1 overflow-y-auto p-2 lg:max-h-none">{shown.map((x) => { const on = x.no === s?.no, [text, tone] = stageOf(x); return (
          <li key={x.no} className={`rounded-lg ${on ? BAND : ""}`}>
            <button type="button" aria-expanded={on} onClick={() => choose(x.no)} className={`w-full rounded-lg px-3 py-2.5 text-left ${on ? "" : "hover:bg-gray-50"}`}>
              <span className="block text-[16px] font-bold leading-snug text-yai-navy">{x.name || "No name yet"}</span>
              <span className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1"><span className={`rounded-full px-2.5 py-0.5 text-[13px] font-bold ${tone}`}>{text}</span><span className="font-mono text-[13px] text-gray-600">{x.no}</span></span>
            </button>
            {on && <div className="px-3 pb-3"><Contact email={x.email} telegram={x.telegram} />
              <dl className="mt-2 space-y-1.5">{[...facts(x), ["Asked on", day(x.submittedAt || x.createdAt)] as [string, string]].map(([k, v]) => v && <div key={k}><dt className="text-[13px] text-gray-600">{k}</dt><dd className="break-words text-[15px] font-semibold leading-snug text-yai-navy">{v}</dd></div>)}</dl></div>}
          </li>); })}</ul>}
      </Tower>
      <Tower n={2} title="Accept and payment" side={s && <Who s={s} />}>{s ? <Accepting key={s.no} s={s} busy={busy} save={save} /> : <Empty>Choose a student.</Empty>}</Tower>
      <Tower n={3} title="Username and password" side={s && <Who s={s} />}>
        {!s ? <Empty>Choose a student.</Empty> : s.status !== "accepted" ? <Empty>First accept the student in tower 2. Then you make the login here.</Empty>
          : <div className="flex-1 overflow-y-auto p-4">{!s.paidAt && !s.loginAt && <p className="mb-3 rounded-lg bg-amber-50 px-3 py-2 text-[15px] font-semibold text-amber-900">The ${fee(s)} is not marked as received yet.</p>}<Login key={s.no} s={s} busy={busy} save={send} /></div>}
      </Tower>
      <Tower n={4} title="Lesson plan" side={<div role="group" aria-label="Lesson plan of" className="mt-2 grid grid-cols-2 rounded-lg bg-gray-100 p-1">{([["one", s?.name || "This student"], ["all", "All students"]] as const).map(([v, text]) => <button key={v} type="button" aria-pressed={view === v} onClick={() => setView(v)} className={`min-h-[40px] truncate rounded-md px-2 text-[14px] font-bold ${view === v ? "bg-white text-yai-navy shadow-sm" : "text-gray-700"}`}>{text}</button>)}</div>}>
        {view === "all" ? <Everyone list={list} chosen={s?.no} choose={(n) => { choose(n); setView("one"); }} /> : !s ? <Empty>Choose a student.</Empty>
          : s.status !== "accepted" ? <Empty>The lessons start after the student is accepted.</Empty> : <Lessons s={s} busy={busy} save={save} />}
      </Tower>
    </div>
  </>;
}
const Who = ({ s }: { s: Student }) => <p className="mt-0.5 truncate pl-8 text-[14px] text-gray-700">{s.name || s.no}</p>;
