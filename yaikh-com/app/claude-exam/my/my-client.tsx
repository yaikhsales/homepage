"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import type { Path, Status, Track } from "@/lib/exam-program";
import { FIELD, LABEL, SUBMIT } from "../[track]/enrol-form";
import { Lines, Page, TELEGRAM_URL, useCopy } from "../ui";

type Me = { no: string; track: Track; status: Status; email: string; telegram: string; name: string; birthDate: string; school: string; subject: string; country: string; path: Path };
const API = "/api/exam-students/session";

export default function MyClient() {
  const { say, line } = useCopy();
  const [me, setMe] = useState<Me | null | undefined>(undefined);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [wrong, setWrong] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => { fetch(API, { cache: "no-store" }).then((r) => r.json()).then((d) => setMe(d.student ?? null)).catch(() => setMe(null)); }, []);

  async function signIn(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true); setWrong("");
    try {
      const d = await (await fetch(API, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, password }) })).json();
      if (d.ok) { setMe(d.student); setPassword(""); } else setWrong(d.error === "wrong" ? "wrong" : d.error === "too many" ? "many" : "server");
    } catch { setWrong("server"); }
    setBusy(false);
  }
  async function signOut() {
    await fetch(API, { method: "DELETE" }).catch(() => undefined);
    setMe(null);
  }

  const details: [string, string][] = me ? [
    ["name", me.name], ["birth", me.birthDate.split("-").reverse().join("/")], ["school", me.school], ["subject", me.subject], ["country", me.country],
    ["path", line(`path.${me.path}`)], ["email", me.email], ["telegram", me.telegram.startsWith("+") ? me.telegram : `@${me.telegram}`],
  ] : [];

  return (
    <Page back={{ href: "/claude-exam", text: line("all") }} flags={["km", "en"]}>
      <section className="mx-auto max-w-xl rounded-3xl bg-white p-6 text-yai-navy shadow-2xl sm:p-8">
        <h1 className="text-[26px] font-bold"><Lines of={say("my")} rest="font-serif font-semibold text-yai-blue" /></h1>
        {me === undefined && <p className="mt-6 text-[17px]">{line("wait")}</p>}

        {me === null && (
          <form onSubmit={signIn} className="mt-6 space-y-5">
            <label className={LABEL}>{line("email")}<input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="username" className={FIELD} /></label>
            <label className={LABEL}>{line("e2")}<input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" className={FIELD} /></label>
            <div role="alert">{wrong && <p className="text-[16px] font-semibold text-red-700"><Lines of={say(`x.${wrong}`)} rest="" /></p>}</div>
            <div className="flex"><button type="submit" disabled={busy} className={SUBMIT}>{line(busy ? "wait" : "signin")}</button></div>
            <p className="text-[16px]"><a href={TELEGRAM_URL} target="_blank" rel="noopener noreferrer" className="block underline underline-offset-4"><Lines of={say("forgot")} rest="" /></a></p>
            <p className="text-[16px]"><Link href="/claude-exam" className="font-semibold text-yai-blue underline underline-offset-4">{line("notyet")}</Link></p>
          </form>
        )}

        {me && (
          <>
            <p role="status" className={`mt-5 rounded-2xl px-5 py-4 text-[19px] font-bold ${me.status === "accepted" ? "bg-green-50 text-green-900" : "bg-yai-cream"}`}>
              <Lines of={say(`s.${me.status}`)} rest="font-semibold" />
            </p>
            <p className="mt-5 text-[17px]">{line("number")}: <b className="whitespace-nowrap text-[20px]">{me.no}</b></p>
            <dl className="mt-4 divide-y divide-slate-200 border-y border-slate-200">
              {details.map(([k, v]) => <div key={k} className="py-3"><dt className="text-[15px] leading-relaxed text-slate-600">{line(k)}</dt><dd className="break-words text-[18px] font-semibold">{v}</dd></div>)}
            </dl>
            <div className="mt-6 flex flex-wrap gap-3">
              <a href={TELEGRAM_URL} target="_blank" rel="noopener noreferrer" className={`${SUBMIT} text-center`}>{line("write")}</a>
              <button type="button" onClick={signOut} className="min-h-[52px] rounded-full border border-slate-300 px-5 text-[17px] font-semibold hover:bg-slate-50">{line("signout")}</button>
            </div>
          </>
        )}
      </section>
    </Page>
  );
}
