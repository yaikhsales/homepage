"use client";

import Link from "next/link";
import { Check } from "lucide-react";
import { PARTNER_ACADEMY } from "@/lib/exam-program";
import { studyProgress } from "@/lib/exam-plan";
import type { OwnView } from "@/lib/exam-students";
import { percent, READY_PERCENT } from "@/lib/exam-training";
import { SUBMIT } from "../[track]/enrol-form";
import { Lines, Page, PANEL, SOFT, TELEGRAM_URL, useCopy, type Line } from "../ui";

const GO = "mt-3 inline-flex min-h-[48px] items-center rounded-full bg-yai-orange px-6 py-2 text-[17px] font-bold leading-snug text-white hover:bg-yai-orange-dark focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-yai-navy";

/** The whole way from enrolment to the internship. The first step that is not done is the one to do now. */
function Journey({ me }: { me: OwnView }) {
  const { say, line } = useCopy();
  const best = (set: number) => Math.max(-1, ...me.mocks.filter((m) => m.set === set).map(percent));
  const { done: finished, total } = studyProgress(me.training, me.study);
  const go = (href: string, k: string) => <Link href={href} className={GO}>{line(k)}</Link>;
  const steps: { k: string; done: boolean; about?: string; text?: Line[]; body?: React.ReactNode }[] = [
    { k: "j1", done: true },
    { k: "j2", done: true },
    { k: "j3", about: "j3a", done: true, body: <p className="mt-1 break-all text-[17px] font-semibold">{me.partnerEmail}</p> },
    { k: "j4", about: "j4a", done: finished === total, text: say("j4t", `${finished} / ${total}`), body: go("/claude-exam/training", "j4go") },
    { k: "j5", done: best(1) >= READY_PERCENT && best(2) >= READY_PERCENT, text: say("j5t", READY_PERCENT),
      body: (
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
    { k: "j6", about: "j6a", done: me.passed, text: !me.passed ? say("j6t") : undefined, body: !me.passed && <a href={PARTNER_ACADEMY} target="_blank" rel="noopener noreferrer" className="mt-2 inline-flex min-h-[44px] items-center text-[17px] font-bold text-yai-blue underline underline-offset-4">{line("j6go")}</a> },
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

export default function MyClient({ me }: { me: OwnView }) {
  const { say, line } = useCopy();
  async function signOut() {
    await fetch("/api/exam-students/session", { method: "DELETE" }).catch(() => undefined);
    window.location.assign("/claude-exam");
  }
  return (
    <Page back={{ href: "/claude-exam/training", text: line("backplan") }} flags={["km", "en"]}>
      <section className={`mx-auto max-w-2xl ${PANEL}`}>
        <div className="flex items-start justify-between gap-4">
          <h1 className="text-[26px] font-bold"><Lines of={say("my")} rest="font-serif font-semibold text-yai-blue" /></h1>
          <button type="button" onClick={signOut} className="min-h-[48px] shrink-0 rounded-full border border-slate-300 px-5 text-[16px] font-semibold hover:bg-slate-50">{line("signout")}</button>
        </div>
        <p className="mt-4 text-[17px]">{line("number")}: <b className="whitespace-nowrap text-[20px]">{me.no}</b></p>
        <Journey me={me} />
        <div className="mt-6 flex"><a href={TELEGRAM_URL} target="_blank" rel="noopener noreferrer" className={`${SUBMIT} text-center`}>{line("write")}</a></div>
      </section>
    </Page>
  );
}
