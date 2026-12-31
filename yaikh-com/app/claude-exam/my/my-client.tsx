"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check } from "lucide-react";
import { PARTNER_ACADEMY, PARTNER_EMAIL_USD, type Path, type Status, type Track } from "@/lib/exam-program";
import { percent, READY_PERCENT, TRAINING_KEYS, type MockResult } from "@/lib/exam-training";
import { FIELD, LABEL, SUBMIT } from "../[track]/enrol-form";
import PathGroups from "../path-groups";
import { Lines, Page, PANEL, SOFT, TELEGRAM_URL, useCopy, type Line } from "../ui";

type Me = { no: string; track: Track; status: Status; email: string; telegram: string; name: string; birthDate: string; school: string; subject: string; country: string; path: Path; partnerEmail: string; training: string[]; mocks: MockResult[]; passed: boolean; intern: boolean };
const API = "/api/exam-students/session";

const GO = "mt-3 inline-flex min-h-[48px] items-center rounded-full bg-yai-orange px-6 py-2 text-[17px] font-bold leading-snug text-white hover:bg-yai-orange-dark focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-yai-navy";

/** The whole way from enrolment to the internship. The first step that is not done is the one to do now. */
function Journey({ me }: { me: Me }) {
  const { say, line } = useCopy();
  const open = me.status === "accepted";
  const best = (set: number) => Math.max(-1, ...me.mocks.filter((m) => m.set === set).map(percent));
  const finished = TRAINING_KEYS.filter((k) => me.training.includes(k)).length;
  const go = (href: string, k: string) => <Link href={href} className={GO}>{line(k)}</Link>;
  const steps: { k: string; done: boolean; about?: string; text?: Line[]; body?: React.ReactNode }[] = [
    { k: "j1", done: true },
    { k: "j2", done: open },
    { k: "j3", about: "j3a", done: !!me.partnerEmail, text: open && !me.partnerEmail ? say("j3t", PARTNER_EMAIL_USD) : undefined, body: me.partnerEmail && <p className="mt-1 break-all text-[17px] font-semibold">{me.partnerEmail}</p> },
    { k: "j4", about: "j4a", done: finished === TRAINING_KEYS.length, text: open ? say("j4t", `${finished} / ${TRAINING_KEYS.length}`) : undefined, body: open && go("/claude-exam/training", "j4go") },
    { k: "j5", done: best(1) >= READY_PERCENT && best(2) >= READY_PERCENT, text: say("j5t", READY_PERCENT),
      body: open && (
        <ul className="mt-2 space-y-2">
          {([1, 2] as const).map((set) => (
            <li key={set} className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[17px]">
              {set === 1 || best(1) >= 0
                ? <Link href={`/claude-exam/mock/${set}`} className="inline-flex min-h-[44px] items-center font-bold text-yai-blue underline underline-offset-4">{line("mock", set)}</Link>
                : <span className={`inline-flex min-h-[44px] items-center ${SOFT}`}>{line("mock", set)}</span>}
              {best(set) >= 0 && <b className={best(set) >= READY_PERCENT ? "text-green-800" : "text-yai-orange-dark"}>{best(set)}%</b>}
            </li>
          ))}
        </ul>
      ) },
    { k: "j6", about: "j6a", done: me.passed, text: open && !me.passed ? say("j6t") : undefined, body: open && !me.passed && <a href={PARTNER_ACADEMY} target="_blank" rel="noopener noreferrer" className="mt-2 inline-flex min-h-[44px] items-center text-[17px] font-bold text-yai-blue underline underline-offset-4">{line("j6go")}</a> },
    { k: "j7", about: "j7a", done: me.intern },
  ];
  const now = steps.findIndex((s) => !s.done);
  return (
    <section className="mt-7">
      <h2 className="text-[21px] font-bold"><Lines of={say("steps")} rest="font-serif font-semibold text-yai-blue" /></h2>
      <ol className="mt-4 space-y-3">
        {steps.map((s, i) => (
          <li key={s.k} aria-current={i === now ? "step" : undefined} className={`flex gap-4 rounded-2xl border p-4 ${i === now ? "border-yai-orange bg-orange-50/60" : "border-slate-200"}`}>
            <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-full text-[18px] font-bold ${s.done ? "bg-green-700 text-white" : i === now ? "bg-yai-orange text-white" : "bg-slate-100 text-slate-700"}`}>
              {s.done ? <Check size={22} role="img" aria-label={line("done")} /> : i + 1}
            </span>
            <div className="min-w-0 flex-1">
              {i === now && <p className="text-[15px] font-bold text-yai-orange-dark">{line("now")}</p>}
              <h3 className="text-[18px] font-bold"><Lines of={say(s.k)} rest="font-semibold" /></h3>
              {s.about && <p className={`mt-1 text-[16px] ${SOFT}`}><Lines of={say(s.about)} rest="" /></p>}
              {s.text && <p className={`mt-1 text-[16px] ${SOFT}`}><Lines of={s.text} rest="" /></p>}
              {s.body}
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}

export default function MyClient() {
  const { say, line } = useCopy();
  const router = useRouter();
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
      if (d.ok) {
        // The login leads straight to the lessons (Gamini, 2026-12-31); anyone not accepted yet sees where they stand.
        if (d.student.status === "accepted") { router.push("/claude-exam/training"); return; }
        setMe(d.student); setPassword("");
      } else setWrong(d.error === "wrong" ? "wrong" : d.error === "too many" ? "many" : "server");
    } catch { setWrong("server"); }
    setBusy(false);
  }
  async function signOut() {
    await fetch(API, { method: "DELETE" }).catch(() => undefined);
    setMe(null);
  }

  const details: [string, React.ReactNode][] = me ? [
    ["name", me.name], ["birth", me.birthDate.split("-").reverse().join("/")], ["school", me.school], ["subject", me.subject], ["country", me.country],
    ["path", <PathGroups key="path" value={me.path} />], ["email", me.email], ["telegram", me.telegram.startsWith("+") ? me.telegram : `@${me.telegram}`],
  ] : [];

  return (
    <Page back={{ href: "/claude-exam", text: line("all") }} flags={["km", "en"]}>
      <section className={`mx-auto max-w-2xl ${PANEL}`}>
        <h1 className="text-[26px] font-bold"><Lines of={say(me ? "my" : "login")} rest="font-serif font-semibold text-yai-blue" /></h1>
        {me === undefined && <p className="mt-6 text-[17px]">{line("wait")}</p>}

        {me === null && (
          <form onSubmit={signIn} className="mt-6 space-y-5">
            <label className={LABEL}>{line("j3")}<input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="username" aria-describedby="mailhint" className={FIELD} /><span id="mailhint" className={`mt-1 block text-[15px] font-normal ${SOFT}`}><Lines of={say("mailhint")} rest="" /></span></label>
            <label className={LABEL}>{line("e2")}<input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" aria-describedby="pwhint" className={FIELD} /><span id="pwhint" className={`mt-1 block text-[15px] font-normal ${SOFT}`}><Lines of={say("pwhint")} rest="" /></span></label>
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
            {me.status !== "declined" && <Journey me={me} />}
            <h2 className="mt-8 text-[21px] font-bold"><Lines of={say("details")} rest="font-serif font-semibold text-yai-blue" /></h2>
            <dl className="mt-3 divide-y divide-slate-200 border-y border-slate-200">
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
