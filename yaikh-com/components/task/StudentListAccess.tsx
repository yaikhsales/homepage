"use client";

/* Opening the student list with an own email and password, and the people who may open it. Server side: lib/exam-staff.ts. */

import { useState } from "react";
import { goodPassword, MAX, MIN, RULE, STARS } from "@/lib/password-rule";

export const INPUT = "min-h-[44px] w-full rounded border border-gray-300 bg-white px-3 text-[16px] outline-none focus:border-yai-orange";
export const NAVY = "min-h-[44px] rounded bg-yai-navy px-5 text-[15px] font-bold text-white disabled:opacity-40";
export const PLAIN = "min-h-[44px] rounded border border-gray-300 bg-white px-4 text-[15px] font-bold text-gray-800 hover:bg-gray-50 disabled:opacity-40";
export type Person = { email: string; first: boolean; owner: boolean };

const WRONG: Record<string, string> = {
  wrong: "The email or password is not correct.", "too many": "Too many tries. Please wait 15 minutes.", email: "Please check the email.", yourself: "This is you. You are the owner and can already open this list.",
  short: `The password needs ${RULE}.`, same: "This is the password you have now. Please choose a different one.",
  public: "There is a calendar code in this password, and those can be read on the internet. Please choose another password.",
};

async function call(method: string, body: object): Promise<{ error: string; people?: Person[] }> {
  try {
    const d = await (await fetch("/api/exam-students/staff", { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) })).json();
    return { error: d.ok ? "" : WRONG[d.error] || "Could not do this. Please try again.", people: d.people };
  } catch { return { error: "No connection. Please try again." }; }
}

/** Easy to read from paper: no 0/o, 1/l/i. 12 letters and digits in three groups with "-" between them. */
export function makePassword(): string {
  const abc = "abcdefghjkmnpqrstuvwxyz23456789", out: string[] = [];
  while (out.length < 12) for (const n of crypto.getRandomValues(new Uint8Array(24))) if (n < 248 && out.length < 12) out.push(abc[n % 31]);
  const made = out.join("").replace(/(.{4})(?=.)/g, "$1-");
  return goodPassword(made) ? made : makePassword(); // once in a while there is no digit
}

const Box = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <section className="rounded-lg border border-[#d9d3c1] bg-white p-6 text-[16px] leading-relaxed text-yai-navy"><h2 className="text-[20px] font-bold">{title}</h2>{children}</section>
);
const Wrong = ({ text }: { text: string }) => (text ? <p role="alert" className="mt-2 text-[15px] font-semibold text-rose-700">{text}</p> : null);

/** For the browser's password manager only. The student login is on this site too, often with the same email, and the browser then saves one
 *  password over the other. With a name of its own, the password of the list is kept apart. */
const Keeper = () => <input type="text" name="username" autoComplete="username" value="Student list" readOnly hidden />;

export function SignIn({ onOpen }: { onOpen: () => void }) {
  const [email, setEmail] = useState(""), [password, setPassword] = useState(""), [wrong, setWrong] = useState(""), [busy, setBusy] = useState(false);
  return (
    <Box title="Student list">
      <p className="mt-2">Please sign in with your own email and password.</p>
      <form className="mt-4 grid max-w-md gap-3" onSubmit={async (e) => { e.preventDefault(); setBusy(true); const { error } = await call("POST", { email, password }); setBusy(false); setWrong(error); if (!error) onOpen(); }}>
        <Keeper />
        <label className="text-[14px] font-semibold">Email<input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} name="staff-email" autoComplete="email" className={`${INPUT} mt-1`} /></label>
        <label className="text-[14px] font-semibold">Password<input type="password" placeholder={STARS} required value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" className={`${INPUT} mt-1`} /></label>
        <button type="submit" disabled={busy} className={`${NAVY} justify-self-start`}>Sign in</button>
      </form>
      <Wrong text={wrong} />
    </Box>
  );
}

/** `first` = the person came in with a first password and has to replace it. */
export function OwnPassword({ first, onDone, onCancel }: { first?: boolean; onDone: () => void; onCancel?: () => void }) {
  const [old, setOld] = useState(""), [next, setNext] = useState(""), [show, setShow] = useState(false), [wrong, setWrong] = useState(""), [busy, setBusy] = useState(false);
  const type = show ? "text" : "password";
  return (
    <Box title={first ? "Choose your own password" : "Change my password"}>
      {first && <p className="mt-2">You signed in with a first password. Now make your own. You use it from the next time on, and only you know it.</p>}
      <form className="mt-4 grid max-w-md gap-3" onSubmit={async (e) => { e.preventDefault(); setBusy(true); const { error } = await call("PUT", { password: old, next }); setBusy(false); setWrong(error); if (!error) onDone(); }}>
        <Keeper />
        {!first && <label className="text-[14px] font-semibold">Password now<input type={type} placeholder={STARS} required value={old} onChange={(e) => setOld(e.target.value)} autoComplete="current-password" className={`${INPUT} mt-1`} /></label>}
        <label className="text-[14px] font-semibold">New password<input type={type} placeholder={STARS} required value={next} onChange={(e) => setNext(e.target.value)} autoComplete="new-password" className={`${INPUT} mt-1`} /><span className="mt-1 block font-normal text-gray-700">{RULE}</span></label>
        <label className="flex items-center gap-2 text-[15px]"><input type="checkbox" checked={show} onChange={(e) => setShow(e.target.checked)} className="h-5 w-5" />Show password</label>
        <div className="flex gap-2"><button type="submit" disabled={busy} className={NAVY}>Save password</button>{onCancel && <button type="button" className={PLAIN} onClick={onCancel}>Cancel</button>}</div>
      </form>
      <Wrong text={wrong} />
    </Box>
  );
}

/** Below the list: who can open it. Only the owner sees the people and can change them. */
export function Access({ me, people, onPeople }: { me: string; people?: Person[]; onPeople: (p: Person[]) => void }) {
  const [changing, setChanging] = useState(false), [adding, setAdding] = useState(false), [saved, setSaved] = useState(false);
  const [email, setEmail] = useState(""), [password, setPassword] = useState(""), [given, setGiven] = useState(""), [wrong, setWrong] = useState(""), [removing, setRemoving] = useState("");
  const act = async (method: string, body: object) => { const r = await call(method, body); setWrong(r.error); if (r.people) onPeople(r.people); return !r.error; };
  if (changing) return <div className="mt-7"><OwnPassword onDone={() => { setChanging(false); setSaved(true); }} onCancel={() => setChanging(false)} /></div>;
  return (
    <details className="mt-3 rounded-lg border border-[#d9d3c1] bg-white px-4 text-[15px] text-yai-navy [&[open]]:pb-4">
      <summary className="flex min-h-[44px] cursor-pointer items-center font-bold">Who can open this list, and my password</summary>
      <p className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-2">You are signed in as <b className="break-all">{me}</b><button type="button" className={PLAIN} onClick={() => { setChanging(true); setSaved(false); }}>Change my password</button>{saved && <span role="status" className="font-semibold text-green-800">Password saved.</span>}</p>
      {people && <>
        <ul className="mt-4 divide-y divide-gray-200 border-y border-gray-200">
          {people.map((p) => (
            <li key={p.email} className="flex min-h-[52px] flex-wrap items-center gap-x-4 gap-y-2 py-2">
              <b className="break-all">{p.email}</b><span className="text-gray-700">{p.owner ? "Owner" : p.first ? "Has not signed in with an own password yet" : "Can open the list"}</span>
              {!p.owner && (removing !== p.email ? <button type="button" className={`${PLAIN} ml-auto`} onClick={() => setRemoving(p.email)}>Remove</button>
                : <span className="ml-auto flex items-center gap-2">Remove this person?<button type="button" className="min-h-[44px] rounded bg-rose-700 px-5 font-bold text-white" onClick={async () => { await act("DELETE", { email: p.email }); setRemoving(""); }}>Yes, remove</button><button type="button" className={PLAIN} onClick={() => setRemoving("")}>No</button></span>)}
            </li>
          ))}
        </ul>
        {given ? <div role="status" className="mt-4 rounded-lg bg-green-50 p-4"><p className="font-bold text-green-900">Give this to the person now. The password is not shown again.</p><p className="mt-1 text-[17px]">{email}<br /><span className="font-mono font-semibold">{given}</span></p><button type="button" className={`${PLAIN} mt-3`} onClick={() => { setGiven(""); setEmail(""); setAdding(false); }}>Done</button></div> : !adding ? <button type="button" className={`${PLAIN} mt-4`} onClick={() => setAdding(true)}>Let another person of the team open this list</button> : (
          <form className="mt-4 grid items-end gap-3 sm:grid-cols-[1fr_1fr_auto_auto]" onSubmit={async (e) => { e.preventDefault(); if (await act("PATCH", { email, password })) { setGiven(password); setPassword(""); } }}>
            <label className="text-[14px] font-semibold">Email of the person (not a student)<input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="off" className={`${INPUT} mt-1`} /></label>
            <label className="text-[14px] font-semibold">First password<span className="mt-1 flex gap-2"><input required minLength={MIN} maxLength={MAX} placeholder={STARS} title={RULE} value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="off" autoCapitalize="none" spellCheck={false} className={`${INPUT} font-mono`} /><button type="button" className={`${PLAIN} shrink-0`} onClick={() => setPassword(makePassword())}>Make one</button></span></label>
            <button type="submit" className={NAVY}>Save person</button>
            <button type="button" className={PLAIN} onClick={() => { setAdding(false); setWrong(""); }}>Cancel</button>
          </form>)}
        <Wrong text={wrong} />
      </>}
    </details>
  );
}
