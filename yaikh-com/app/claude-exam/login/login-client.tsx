"use client";

import { useState } from "react";
import Link from "next/link";
import { STARS } from "@/lib/password-rule";
import { FIELD, LABEL, SUBMIT } from "../[track]/enrol-form";
import { Lines, Page, PANEL, SOFT, TELEGRAM_URL, useCopy } from "../ui";

export default function LoginClient() {
  const { say, line } = useCopy();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [wrong, setWrong] = useState("");
  const [busy, setBusy] = useState(false);

  async function signIn(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true); setWrong("");
    try {
      const d = await (await fetch("/api/exam-students/session", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, password }) })).json();
      if (d.ok) { window.location.assign("/claude-exam/training"); return; } // straight to the lessons (Gamini, 2026-12-31)
      setWrong(d.error === "wrong" ? "wrong" : d.error === "too many" ? "many" : "offline");
    } catch { setWrong("offline"); }
    setBusy(false);
  }

  return (
    <Page back={{ href: "/claude-exam", text: line("all") }} flags={["km", "en"]}>
      <section className={`mx-auto max-w-xl ${PANEL}`}>
        <h1 className="text-[26px] font-bold"><Lines of={say("login")} rest="font-serif font-semibold text-yai-blue" /></h1>
        <p className={`mt-3 text-[16px] ${SOFT}`}><Lines of={say("loginhint")} rest="" /></p>
        <form onSubmit={signIn} className="mt-6 space-y-5">
          <label className={LABEL}>{line("user")}<input required value={email} onChange={(e) => setEmail(e.target.value)} maxLength={160} autoComplete="username" autoCapitalize="none" spellCheck={false} placeholder="name@yaikh.com" aria-describedby="domains" className={FIELD} /><span id="domains" className={`mt-1 block text-[15px] font-normal ${SOFT}`}>{line("domains")}</span></label>
          <label className={LABEL}>{line("e2")}<input type={show ? "text" : "password"} placeholder={STARS} required value={password} onChange={(e) => setPassword(e.target.value)} maxLength={200} autoComplete="current-password" className={FIELD} /></label>
          <label className="flex min-h-[44px] items-center gap-3 text-[16px]"><input type="checkbox" checked={show} onChange={(e) => setShow(e.target.checked)} className="h-5 w-5 accent-yai-blue" />{line("pwShow")}</label>
          <div role="alert">{wrong && <p className="text-[16px] font-semibold text-red-700"><Lines of={say(`x.${wrong}`)} rest="" /></p>}</div>
          <div className="flex"><button type="submit" disabled={busy} className={SUBMIT}>{line(busy ? "wait" : "signin")}</button></div>
          <p className="text-[16px]"><a href={TELEGRAM_URL} target="_blank" rel="noopener noreferrer" className="block underline underline-offset-4"><Lines of={say("forgot")} rest="" /></a></p>
          <p className="text-[16px]"><Link href="/claude-exam" className="font-semibold text-yai-blue underline underline-offset-4">{line("notyet")}</Link></p>
        </form>
      </section>
    </Page>
  );
}
