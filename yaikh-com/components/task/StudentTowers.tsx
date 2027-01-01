"use client";

/* The student list as a control board of four towers, like the CE Operation Library:
 * 1 the request · 2 accepting, the fee and the exam · 3 training access · 4 the lesson plan. Made for 100 students: each is one
 * line through all four towers, and a click opens that student under the line. Everyone's progress is a list of its own.
 * All marks are made by hand: the student writes on Telegram, the team ticks. */

import { useState } from "react";
import { Check, ChevronRight } from "lucide-react";
import { type ExamMark, type ExamTry, markExam, PARTNER_EMAIL_USD, type Status, type Track } from "@/lib/exam-program";
import { studyPath, studyProgress, type Study } from "@/lib/exam-plan";
import { percent, type MockResult } from "@/lib/exam-training";
import { MAX, MIN, RULE, STARS } from "@/lib/password-rule";
import { type Domain, DOMAINS, splitUser } from "@/lib/student-domains";
import { INPUT, makePassword, NAVY, PLAIN } from "./StudentListAccess";

export type Student = {
  no: string; track: Track; status: Status; email: string; telegram: string; name?: string; birthDate?: string; school?: string;
  subject?: string; country?: string; path?: string; note?: string; createdAt: string; submittedAt?: string;
  agreed?: { partnerEmailUsd: number; trainingUsd: number };
  log?: { at: string; by: string; status: Status }[]; paidAt?: string; paidBy?: string; exams?: ExamTry[];
  partnerEmail?: string; loginAt?: string; loginBy?: string; training?: string[]; study?: Study; mocks?: MockResult[]; passedAt?: string; internAt?: string;
  /** Made up on this page to show the board: never saved. */
  example?: true;
};
type Change = { status?: Status; note?: string; paid?: boolean; login?: { username: string; password?: string } | null; exam?: ExamMark; intern?: boolean };
type Send = (c: Change) => Promise<string>;

/** What the server does with a change, for the made-up students. */
function onExample(s: Student, c: Change): Student {
  const now = new Date().toISOString(), by = "example", n = { ...s };
  if (c.status) { n.status = c.status; n.log = [...(s.log || []), { at: now, by, status: c.status }]; }
  if (c.note !== undefined) n.note = c.note;
  if (c.paid !== undefined) { n.paidAt = c.paid ? now : undefined; n.paidBy = by; }
  if (c.intern !== undefined) n.internAt = c.intern ? now : undefined;
  if (c.login) { n.partnerEmail = c.login.username; n.loginAt = now; n.loginBy = by; } else if (c.login === null) n.loginAt = undefined;
  if (c.exam) { n.exams = markExam(s.exams, c.exam, by, now) || s.exams; n.passedAt = n.exams?.some((x) => x.result === "pass") ? now : undefined; }
  return n;
}
export function exampleStudents(): Student[] {
  const ago = (d: number) => new Date(Date.now() - d * 864e5).toISOString(), by = "example", keys = studyPath().filter((x) => !x.mock).map((x) => x.key);
  const make = (n: number, name: string, d: number, more: Partial<Student>): Student => ({ example: true, no: `EXAMPLE-${n}`, track: "cambodia", status: "new", name, email: `student${n}@example.com`, telegram: "", birthDate: "2003-05-06", school: "Example University", subject: "Information Technology", country: "Cambodia", path: "Architect Foundations", createdAt: ago(d), ...more });
  const accepted = (d: number, user: string): Partial<Student> => ({ status: "accepted", log: [{ at: ago(d), by, status: "contacted" }, { at: ago(d), by, status: "accepted" }], paidAt: ago(d), paidBy: by, partnerEmail: `${user}@yaikh.com`, loginAt: ago(d), loginBy: by, study: { plan: "full", start: ago(d).slice(0, 10) } });
  const mock = (set: 1 | 2, right: number): MockResult => ({ set, right, total: 60, at: ago(3), topics: {} });
  return [
    make(1, "Example Dara", 1, { status: "contacted", log: [{ at: ago(1), by, status: "contacted" }] }),
    make(2, "Example Sophea", 14, { ...accepted(12, "example.sophea"), training: keys.slice(0, 31) }),
    make(3, "Example Bopha", 60, { ...accepted(58, "example.bopha"), training: keys, mocks: [mock(1, 43), mock(2, 49)], exams: [{ paidAt: ago(12), paidBy: by, result: "fail", at: ago(5), by }] }),
  ];
}

export const day = (iso?: string | Date) => (iso ? new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Phnom_Penh" }) : "");
const short = (iso?: string | Date) => (iso ? new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "Asia/Phnom_Penh" }) : "");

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
/** Where a student is. The keys are also the filters above the towers. */
export const STAGES = {
  new: "New request", contacted: "Contacted", pay: "Waiting for payment", login: "Needs access", idle: "Not started", learning: "Learning", exam: "Exam paid", retake: "Failed, retake", passed: "Passed",
  declined: "Not accepted", started: "Form not finished",
} as const;
export type Stage = keyof typeof STAGES;
export function stageOf(s: Student): Stage {
  if (s.status !== "accepted") return s.status;
  const last = s.exams?.[s.exams.length - 1];
  return s.passedAt ? "passed" : last ? (last.result === "fail" ? "retake" : "exam") : !s.paidAt ? "pay" : !s.loginAt ? "login" : wayOf(s).started ? "learning" : "idle";
}
const TONE: Record<Stage, string> = {
  new: "bg-orange-100 text-orange-900", contacted: "bg-blue-100 text-blue-900", pay: "bg-amber-100 text-amber-900", login: "bg-amber-100 text-amber-900", idle: "bg-gray-200 text-gray-800",
  learning: "bg-green-100 text-green-900", exam: "bg-blue-100 text-blue-900", retake: "bg-rose-100 text-rose-900", passed: "bg-green-700 text-white", declined: "bg-rose-100 text-rose-900", started: "bg-gray-200 text-gray-700",
};
/** Contacted, unless the request was put back to new after that. */
function contactedOf(s: Student) {
  const log = s.log || [], back = log.map((l) => l.status).lastIndexOf("new");
  return s.status === "contacted" || log.slice(back + 1).some((l) => l.status === "contacted");
}
/** The last thing that was marked, and how to take it back. */
function lastMark(s: Student): [string, Change] | null {
  const last = s.exams?.[s.exams.length - 1], before: Change = { status: s.status !== "contacted" && contactedOf(s) ? "contacted" : "new" };
  if (last) return [last.result === "pass" ? "Passed" : last.result ? "Failed" : "Exam paid", { exam: "undo" }];
  if (s.paidAt) return [`$${fee(s)} received`, { paid: false }];
  if (s.status === "accepted") return s.loginAt ? null : ["Accepted", before];
  return s.status === "declined" ? ["Not accepted", before] : s.status === "contacted" ? ["Contacted", before] : null;
}

const LOGIN_URL = "yaikh.com/claude-exam/login";
const LOGIN_WRONG: Record<string, string> = {
  username: "Please check the username. Use a-z, 0-9, dot and hyphen only.", taken: "Another student has this username. Please choose a different one.",
  password: `The password needs ${RULE}, without a space at the start or end.`, public: "There is a calendar code in this password, and those can be read on the internet. Please choose another one.",
};
/** The username and password of a student: give, change, close. `edit` = opened with "Change". */
function Access({ s, busy, send, edit }: { s: Student; busy: boolean; send: Send; edit: boolean }) {
  const has = !!s.loginAt;
  const [open, setOpen] = useState(!has || edit), [password, setPassword] = useState(""), [wrong, setWrong] = useState(""), [copied, setCopied] = useState(""), [closing, setClosing] = useState(false);
  const [user, setUser] = useState((s.partnerEmail || (s.name || "").normalize("NFD").toLowerCase().replace(/[^a-z ]/g, "").trim().replace(/ +/g, ".")).replace(/@.*$/, ""));
  const [domain, setDomain] = useState<Domain>(splitUser(s.partnerEmail || "").domain || DOMAINS[0]);
  const [given, setGiven] = useState<{ username: string; password: string } | null>(null);
  async function give(e: React.FormEvent) {
    e.preventDefault();
    const username = `${user.trim().toLowerCase()}@${domain}`;
    const error = await send({ ...(s.status === "accepted" ? {} : { status: "accepted" }), login: { username, ...(password ? { password } : {}) } });
    setWrong(error && (LOGIN_WRONG[error] || "Could not save. Please try again."));
    if (!error) { setGiven(password ? { username, password } : null); setPassword(""); setCopied(""); setOpen(false); }
  }
  const text = given && `Claude certification, student login\nPage: ${LOGIN_URL}\nUsername: ${given.username}\nPassword: ${given.password}`;
  if (given) return (
    <div role="status" className="rounded-lg border border-green-700 bg-green-50 p-3 text-yai-navy">
      <p className="text-[14px] font-bold text-green-900">Ready. Copy it now: the password is not shown again.</p>
      <p className="mt-1 text-[14px] font-semibold tracking-tight">{LOGIN_URL}</p><p className="break-all text-[15px] font-semibold">{given.username}</p><p className="break-all font-mono text-[16px] font-bold">{given.password}</p>
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <button type="button" className={NAVY} onClick={() => navigator.clipboard.writeText(text!).then(() => setCopied("Copied"), () => setCopied("Could not copy. Please write it down."))}>Copy</button>
        <button type="button" className={PLAIN} onClick={() => setGiven(null)}>Done</button><span role="status" className="text-[14px] font-semibold">{copied}</span>
      </div>
      {s.telegram.startsWith("+") && <p className="mt-2 text-[14px]">Send it by SMS to <b className="whitespace-nowrap">{s.telegram}</b></p>}
    </div>
  );
  return <>
    {open ? (
      <form onSubmit={give} className="grid gap-2">
        <label className="text-[13px] font-semibold text-gray-700">Username<span className="mt-0.5 flex items-center gap-1.5"><input required value={user} onChange={(e) => { const x = splitUser(e.target.value); setUser(x.name); if (x.domain) setDomain(x.domain); }} autoComplete="off" autoCapitalize="none" spellCheck={false} className={`${INPUT} !min-h-[38px] min-w-0 !px-2 !text-[15px]`} /><select aria-label="Domain" value={domain} onChange={(e) => setDomain(e.target.value as Domain)} className="min-h-[38px] shrink-0 rounded border border-gray-300 bg-white px-1 text-[14px] font-normal outline-none focus:border-yai-orange">{DOMAINS.map((d) => <option key={d} value={d}>@{d}</option>)}</select></span></label>
        <label className="text-[13px] font-semibold text-gray-700">{has ? "New password" : "Password"}<span className="mt-0.5 flex items-center gap-1.5"><input required={!has} minLength={MIN} maxLength={MAX} title={RULE} placeholder={has ? "Empty: the old one stays" : STARS} value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="off" autoCapitalize="none" spellCheck={false} className={`${INPUT} !min-h-[38px] min-w-0 !px-2 font-mono !text-[15px] placeholder:font-sans placeholder:text-[13px]`} /><button type="button" onClick={() => setPassword(makePassword())} className={`${PLAIN} !min-h-[38px] shrink-0 !px-3`}>Make one</button></span></label>
        <div className="flex flex-wrap items-center gap-2"><button type="submit" disabled={busy} className={`${NAVY} !min-h-[38px]`}>{s.status === "accepted" ? "Save" : "Accept and save"}</button>{has && <button type="button" className={LINK} onClick={() => { setOpen(false); setWrong(""); }}>Cancel</button>}</div>
      </form>
    ) : <>
      <p className="text-[14px] text-gray-700"><b className="break-all text-yai-navy">{s.partnerEmail}</b><br />Password given {short(s.loginAt)}. It is stored secretly and cannot be shown, but you can give a new one.</p>
      <div className="mt-1.5 flex flex-wrap items-center gap-2"><button type="button" className={`${PLAIN} !min-h-[38px]`} onClick={() => setOpen(true)}>Change username or password</button>
        {!closing ? <button type="button" className={LINK} onClick={() => setClosing(true)}>Close access</button> : <span className="flex flex-wrap items-center gap-2 text-[14px] font-semibold">Stop this student from signing in?
          <button type="button" disabled={busy} className="min-h-[38px] rounded bg-rose-700 px-4 font-bold text-white disabled:opacity-40" onClick={async () => { const error = await send({ login: null }); setWrong(error && "Could not save. Please try again."); setClosing(false); if (!error) setOpen(true); }}>Yes, close it</button><button type="button" className={LINK} onClick={() => setClosing(false)}>No</button></span>}</div>
    </>}
    {wrong && <p role="alert" className="mt-1.5 text-[14px] font-semibold text-rose-700">{wrong}</p>}
  </>;
}

/* The four towers are the four columns, with one line per student through all of them. */
const COLS = "lg:grid lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.35fr)_minmax(0,0.95fr)_minmax(0,1.3fr)] lg:gap-x-2.5";
const CELL = "min-w-0 border-gray-200 lg:border-x";
const TITLES = ["Request", "Accept, payment and exam", "Training access", "Lesson plan"];
const LINK = "min-h-[34px] text-[14px] font-semibold text-gray-700 underline disabled:opacity-40";
const SMALL = "inline-flex min-h-[26px] items-center whitespace-nowrap rounded-full px-2.5 text-[13px] font-bold disabled:opacity-40";
const TODO = "border-2 border-[#C24E00] bg-white text-yai-navy hover:bg-[#FFF1E6]";
const TICKS = "grid grid-cols-[0.9fr_0.9fr_0.8fr_1fr_1.35fr] items-center justify-items-center gap-x-1";
const STEPS = ["Contacted", "Accepted", "Fee", "Exam paid", "Result"];
const Bar = ({ part }: { part: number }) => <span aria-hidden="true" className="block h-2 overflow-hidden rounded-full bg-gray-200"><span className="block h-full rounded-full bg-green-700" style={{ width: `${Math.round(part * 100)}%` }} /></span>;

/** The second tower: a green tick is done, an orange box is the next thing to mark, a dot has to wait. In the order of STEPS. */
function ticks(s: Student, busy: boolean, save: (c: Change) => void): React.ReactNode[] {
  const accepted = s.status === "accepted", tries = s.exams || [], last = tries[tries.length - 1], usd = fee(s);
  const tick = (label: string) => <span role="img" aria-label={label} title={label} className="grid h-6 w-6 place-items-center rounded-full bg-green-700 text-white"><Check size={15} strokeWidth={3} aria-hidden="true" /></span>;
  const wait = <span aria-label="Not yet" className="h-1.5 w-1.5 rounded-full bg-gray-300" />;
  const box = (label: string, change: Change, text?: string) => <button type="button" disabled={busy} aria-label={label} title={label} onClick={() => save(change)} className={text ? `${SMALL} ${TODO}` : `h-[26px] w-[26px] rounded-md disabled:opacity-40 ${TODO}`}>{text}</button>;
  return [
    contactedOf(s) ? tick("Contacted") : accepted ? wait : box("I contacted this student", { status: "contacted" }),
    accepted ? tick("Accepted") : box("Accept this student", { status: "accepted" }),
    s.paidAt ? tick(`$${usd} received`) : accepted ? box(`$${usd} received`, { paid: true }, `$${usd}`) : wait,
    last && last.result !== "fail" ? tick("Exam paid") : !accepted ? wait : last ? box("Paid again for a new try", { exam: "paid" }, "Retake") : box("The student has paid the exam", { exam: "paid" }),
    !last ? wait : last.result === "pass" ? <span className={`${SMALL} ${TONE.passed}`}>Passed</span> : last.result ? <span className={`${SMALL} ${TONE.retake}`}>Failed{tries.length > 1 && ` ${tries.length}×`}</span>
      : <span className="flex gap-1">{box("Passed the exam", { exam: "pass" }, "Pass")}{box("Failed the exam", { exam: "fail" }, "Fail")}</span>,
  ];
}
/** All lessons of the plan as small numbers: green is finished, dark blue is where the student is now. */
function LessonMap({ way }: { way: ReturnType<typeof wayOf> }) {
  const groups: { name: string; items: (typeof way.path[number] & { n: string })[] }[] = [];
  let n = 0;
  for (const x of way.path) {
    let g = groups.find((y) => y.name === x.group);
    if (!g) groups.push((g = { name: x.group, items: [] }));
    g.items.push({ ...x, n: x.mock ? `M${x.mock}` : String(++n) });
  }
  return <div className="space-y-1.5">{groups.map((g) => <div key={g.name}><h4 className="text-[13px] text-gray-600">{g.name}</h4>
    <ol className="mt-0.5 flex flex-wrap gap-[3px]">{g.items.map((x) => { const now = x.key === way.now?.key, text = `${x.n}. ${x.name}${x.best === undefined ? "" : `, ${x.best}%`}${x.done ? ", finished" : now ? ", now here" : ""}`; return (
      <li key={x.key} title={text} aria-label={text} aria-current={now ? "step" : undefined} className={`grid h-[21px] min-w-[23px] place-items-center rounded px-0.5 text-[11px] font-bold tabular-nums ${x.done ? "bg-green-700 text-white" : now ? "bg-yai-navy text-white ring-2 ring-[#FF7A1A]" : "bg-gray-100 text-gray-700"}`}>{x.n}</li>); })}</ol></div>)}</div>;
}

/** What opens under the line of the chosen student, tower by tower. */
function Details({ s, busy, save, send, edit }: { s: Student; busy: boolean; save: (c: Change) => void; send: Send; edit: boolean }) {
  const [note, setNote] = useState(s.note || "");
  const way = wayOf(s), accepted = s.status === "accepted", open = s.status !== "started" && s.status !== "declined", usd = fee(s), training = s.agreed?.trainingUsd, undo = lastMark(s);
  const facts: [string, string | undefined][] = [["Number", s.no], ["Asked on", day(s.submittedAt || s.createdAt)], ["Born", s.birthDate?.split("-").reverse().join("/")], ["Country", s.country], ["School", s.school], ["Subject", s.subject], ["Path", s.path], ["Student", s.track === "cambodia" ? "Cambodian, free training" : "International"]];
  const did: [string, string | Date, string][] = [...(s.log || []).slice(-4).map((l): [string, string, string] => [l.status === "accepted" ? "Accepted" : l.status === "new" ? "Back to new request" : STAGES[l.status], l.at, l.by]),
    ...(s.paidAt ? [[`$${usd} received`, s.paidAt, s.paidBy || ""] as [string, string, string]] : []),
    ...(s.exams || []).flatMap((x, i) => { const n = s.exams!.length > 1 ? `, try ${i + 1}` : ""; return [[`Exam paid${n}`, x.paidAt, x.paidBy], ...(x.result ? [[`${x.result === "pass" ? "Passed" : "Failed"}${n}`, x.at!, x.by!]] : [])] as [string, string | Date, string][]; })];
  const Head = ({ n }: { n: number }) => <h3 className="mb-1.5 text-[14px] font-bold text-yai-navy lg:hidden">{n}. {TITLES[n - 1]}</h3>;
  const cell = `${CELL} bg-blue-50/60 px-3 pb-3 pt-1.5`;
  return <div className={COLS}>
    <div className={cell}><Head n={1} /><Contact email={s.email} telegram={s.telegram} />
      <dl className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1">{facts.map(([k, v]) => v && <div key={k} className="min-w-0"><dt className="text-[12px] leading-tight text-gray-600">{k}</dt><dd className="break-words text-[14px] font-semibold leading-snug text-yai-navy">{v}</dd></div>)}</dl></div>
    <div className={cell}><Head n={2} />
      {open && <ul className="mb-2 space-y-1 lg:hidden">{ticks(s, busy, save).map((x, i) => <li key={STEPS[i]} className="flex min-h-[32px] items-center justify-between gap-3 text-[15px]">{STEPS[i]}{x}</li>)}</ul>}
      <ul className="space-y-0.5 text-[14px] text-gray-700">{did.map(([what, at, by], i) => <li key={i}><b className="text-yai-navy">{what}</b> {short(at)}, {by}</li>)}{!!training && !s.paidAt && <li>${usd - training} yaikh.com email and ${training} training for one year</li>}</ul>
      <div className="flex flex-wrap gap-x-4">
        {undo && <button type="button" disabled={busy} className={LINK} onClick={() => save(undo[1])}>Take back: {undo[0]}</button>}
        {open && !accepted && <button type="button" disabled={busy} className={LINK} onClick={() => save({ status: "declined" })}>Do not accept</button>}
        {s.passedAt && <button type="button" aria-pressed={!!s.internAt} disabled={busy} onClick={() => save({ intern: !s.internAt })} className={LINK}>{s.internAt ? "✓ Internship started" : "Mark: internship started"}</button>}
      </div>
      <form className="mt-1" onSubmit={(e) => { e.preventDefault(); save({ note }); }}>
        <label className="text-[13px] text-gray-600">Team note, the student does not see it<textarea value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} rows={2} className="mt-0.5 block w-full rounded border border-gray-300 bg-white px-2 py-1 text-[15px] text-yai-navy outline-none focus:border-yai-orange" /></label>
        {note.trim() !== (s.note || "") && <button type="submit" disabled={busy} className={`${NAVY} mt-1`}>Save note</button>}
      </form></div>
    <div className={cell}><Head n={3} />{open ? <Access key={String(edit)} s={s} busy={busy} send={send} edit={edit} /> : <p className="text-[14px] text-gray-700">{s.status === "started" ? "The form is not finished yet." : "Not accepted."}</p>}</div>
    <div className={cell}><Head n={4} /><p className="mb-1.5 text-[14px] text-gray-700"><b className="text-yai-navy">{way.done} of {way.total} lessons finished.</b> {s.study ? `${s.study.plan === "short" ? "Short plan" : "Full plan"} from ${day(s.study.start)}.` : "No plan chosen yet."} {way.started && way.now && <>Now: <b className="text-yai-navy">{way.now.name}</b></>}</p><LessonMap way={way} /></div>
  </div>;
}

function Row({ s, i, open, edit, toggle, onChange }: { s: Student; i: number; open: boolean; edit: boolean; toggle: (edit?: boolean) => void; onChange: (s: Student) => void }) {
  const [busy, setBusy] = useState(false), [failed, setFailed] = useState(false);
  /** Resolves to the error, or "" when saved. */
  const send: Send = async (body) => {
    if (s.example) { onChange(onExample(s, body)); return ""; }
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
  const way = wayOf(s), stage = stageOf(s), marks = s.status !== "started" && s.status !== "declined";
  const cell = `${CELL} hidden h-[38px] items-center gap-2 overflow-hidden border-t px-3 lg:flex ${open ? "bg-blue-50" : "bg-white group-hover:bg-gray-50"}`;
  return (
    <li data-no={s.no}>
      <div className={`group ${COLS}`}>
        <button type="button" aria-expanded={open} onClick={() => toggle()} className={`${CELL} flex h-[44px] w-full items-center gap-2 border-t px-3 text-left text-[15px] lg:h-[38px] ${open ? "bg-blue-50" : "bg-white group-hover:bg-gray-50"}`}>
          <span className="w-6 shrink-0 text-right text-[13px] tabular-nums text-gray-600">{i}</span>
          <b className="min-w-0 truncate text-yai-navy" title={s.name}>{s.name || s.email}</b>
          {s.example && <span className="shrink-0 rounded border border-gray-300 px-1.5 text-[12px] text-gray-600">example</span>}
          <span className={`${SMALL} !min-h-[24px] ml-auto shrink-0 lg:hidden ${TONE[stage]}`}>{STAGES[stage]}</span>
          <ChevronRight size={17} aria-hidden="true" className={`shrink-0 text-gray-500 lg:ml-auto ${open ? "rotate-90" : ""}`} />
        </button>
        <div className={cell}>{marks ? <div className={`${TICKS} w-full`}>{ticks(s, busy, save).map((x, k) => <span key={STEPS[k]} className="flex">{x}</span>)}</div> : <span className={`${SMALL} ${TONE[stage]}`}>{STAGES[stage]}</span>}</div>
        <div className={cell}>{s.loginAt && <span className="min-w-0 flex-1 truncate text-[14px] font-semibold text-yai-navy" title={s.partnerEmail}>{s.partnerEmail}</span>}{marks && <button type="button" onClick={() => toggle(true)} className={`${SMALL} shrink-0 ${s.loginAt ? "border border-gray-300 bg-white text-yai-navy hover:border-yai-navy" : s.status === "accepted" ? TODO : "border border-gray-300 bg-white text-gray-700 hover:border-yai-navy"}`}>{s.loginAt ? "Change" : "Username and password"}</button>}</div>
        <div className={`${cell} !gap-3`}>{!marks || (!s.loginAt && !way.started) ? null : <>
          <span className="w-[22%] shrink-0"><Bar part={way.part} /></span><b className="w-[72px] shrink-0 whitespace-nowrap text-[13px] tabular-nums">{way.done} of {way.total}</b><span className="min-w-0 flex-1 truncate text-[14px]" title={way.now?.name}>{!way.started ? "Not started" : way.now ? way.now.name : "All finished"}</span></>}</div>
      </div>
      {failed && <p role="alert" className="bg-rose-50 px-4 py-1.5 text-[14px] font-semibold text-rose-700">Could not save. Please refresh and try again.</p>}
      {open && <Details s={s} busy={busy} save={save} send={send} edit={edit} />}
    </li>
  );
}

const BOX = "overflow-y-auto overscroll-contain rounded-xl border-b border-gray-200 lg:max-h-[max(420px,calc(100dvh-150px))]";
const SUB = "text-[12px] leading-none text-gray-600";
/** `shown` = the students after search and filter; `open` = the student whose details are out. */
export function StudentTowers({ shown, total, open, setOpen, onChange }: { shown: Student[]; total: number; open: string; setOpen: (no: string) => void; onChange: (s: Student) => void }) {
  const [edit, setEdit] = useState(false);
  if (!shown.length) return <p className="rounded-xl bg-white p-4 text-[15px] text-gray-700">{total ? "No student matches." : "No student has enrolled yet."}</p>;
  const sub = [<span key={1} className={`${SUB} pl-8`}>Name</span>, <span key={2} className={`${TICKS} w-full`}>{STEPS.map((x) => <span key={x} className={`${SUB} text-center`}>{x}</span>)}</span>, <span key={3} className={SUB}>Username</span>, <span key={4} className={SUB}>Finished, and the lesson now</span>];
  return (
    <div data-towers className={BOX}>
      <div className={`sticky top-0 z-10 hidden bg-[#eceadf] ${COLS}`}>{TITLES.map((title, i) => <div key={title} className={`${CELL} rounded-t-xl border-t bg-white px-3 pb-2 pt-2`}>
        <h3 className="flex items-center gap-2 truncate text-[15px] font-bold text-yai-navy"><span className="grid h-[22px] w-[22px] shrink-0 place-items-center rounded-full bg-yai-navy text-[12px] text-white">{i + 1}</span>{title}</h3><div className="mt-2 flex">{sub[i]}</div>
      </div>)}</div>
      <ul>{shown.map((s, i) => { const on = s.no === open; return <Row key={s.no} s={s} i={i + 1} open={on} edit={on && edit} onChange={onChange} toggle={(e = false) => { setEdit(e); setOpen(on && (!e || edit) ? "" : s.no); }} />; })}</ul>
    </div>
  );
}

/** Every accepted student's way to the exam: closest first, then who has not started, then who has passed. */
export function Everyone({ list, onOpen }: { list: Student[]; onOpen: (no: string) => void }) {
  const all = list.filter((s) => s.status === "accepted").map((s) => ({ s, w: wayOf(s), mock: [1, 2].map((set) => (s.mocks || []).filter((m) => m.set === set).map(percent)).map((x) => (x.length ? Math.max(...x) : undefined)) }));
  const score = (x: (typeof all)[number]) => x.w.part * 1000 + Math.max(0, ...x.mock.map((m) => m || 0));
  const groups = [
    { title: "On the way, closest to the exam first", rows: all.filter((x) => !x.s.passedAt && x.w.started).sort((a, b) => score(b) - score(a)) },
    { title: "Not started", rows: all.filter((x) => !x.s.passedAt && !x.w.started) }, { title: "Passed the exam", rows: all.filter((x) => x.s.passedAt) },
  ];
  if (!all.length) return <p className="rounded-xl bg-white p-4 text-[15px] text-gray-700">No student is accepted yet.</p>;
  const cols = "grid grid-cols-[28px_minmax(0,1fr)_84px] items-center gap-x-3 px-3 lg:grid-cols-[28px_minmax(0,1.1fr)_minmax(0,1.5fr)_84px_minmax(0,1.6fr)_64px_64px_130px]", wide = "hidden lg:block";
  return <div data-everyone className={`${BOX} border-x border-t bg-white`}>
    <div className={`${cols} sticky top-0 z-10 h-[38px] border-b border-gray-200 bg-white text-[13px] text-gray-600`}><span /><span>Student</span><span className={wide}>Lesson plan</span><span>Lessons</span><span className={wide}>Now</span><span className={wide}>Mock 1</span><span className={wide}>Mock 2</span><span className={wide}>Exam</span></div>
    {groups.map((g) => g.rows.length > 0 && <section key={g.title}><h3 className="bg-[#f4f3ec] px-3 py-1.5 text-[14px] font-bold text-yai-navy">{g.title}, {g.rows.length}</h3>
      <ol>{g.rows.map(({ s, w, mock }, i) => { const stage = stageOf(s); return <li key={s.no}><button type="button" onClick={() => onOpen(s.no)} className={`${cols} h-[38px] w-full border-t border-gray-100 text-left text-[14px] hover:bg-gray-50`}>
        <span className="text-right text-[13px] tabular-nums text-gray-600">{i + 1}</span><span className="flex min-w-0 items-center gap-2"><b className="truncate text-[15px] text-yai-navy">{s.name || s.email}</b>{s.example && <span className="shrink-0 rounded border border-gray-300 px-1.5 text-[12px] text-gray-600">example</span>}</span>
        <span className={wide}><Bar part={w.part} /></span><b className="whitespace-nowrap tabular-nums">{w.done} of {w.total}</b><span className={`${wide} truncate`}>{!w.started ? "–" : w.now ? w.now.name : "All finished"}</span>
        {mock.map((m, k) => <span key={k} className={`${wide} tabular-nums`}>{m === undefined ? "–" : `${m}%`}</span>)}<span className={wide}>{["exam", "retake", "passed"].includes(stage) ? <span className={`${SMALL} !min-h-[24px] ${TONE[stage]}`}>{STAGES[stage]}</span> : "–"}</span>
      </button></li>; })}</ol></section>)}
  </div>;
}
