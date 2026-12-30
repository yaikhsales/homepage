"use client";

import { EXAM_FEE_USD, EXAM_GUIDE, PARTNER_EMAIL_USD, PEARSON, TRAINING_USD, type Track } from "@/lib/exam-program";
import { COURSE_MINUTES, COURSES, OURS } from "@/lib/exam-training";
import { BUTTON, CARD, Lines, Logos, Page, useCopy } from "../ui";
import EnrolForm from "./enrol-form";

const STEPS = 9;
/** Share of the Architect Foundations exam, from Anthropic's guide. */
const TOPICS: [string, number][] = [["t1", 27], ["t2", 20], ["t3", 20], ["t4", 18], ["t5", 15]];
const FACTS: [string, string][] = [["f.fee", `US$${EXAM_FEE_USD}`], ["f.q", "60"], ["f.min", "120"], ["f.pass", "720"]];

export default function PlanClient({ track }: { track: Track }) {
  const { say, line, pair } = useCopy();
  return (
    <Page back={{ href: "/claude-exam", text: line("all") }} flags={["km", "en"]}>
      <header className="max-w-4xl">
        <Logos />
        <h1 className="mt-6 text-[26px] font-bold sm:text-4xl"><Lines of={say("title")} rest="font-serif text-[27px] font-semibold !leading-tight sm:text-[42px]" /></h1>
        <p className="mt-4 text-[19px] font-bold text-yai-amber"><Lines of={say(`for.${track}`, TRAINING_USD[track])} rest="" /></p>
        <p className="mt-3 text-[18px]"><Lines of={say("lead")} /></p>
        <a href="#enrol" className={`${BUTTON} mt-6 lg:hidden`}>{line("enrol")}</a>
      </header>

      <div className="mt-10 grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_420px]">
        <div>
          <ol className="space-y-4">
            {Array.from({ length: STEPS }, (_, i) => i + 1).map((n) => (
              <li key={n} className={`${CARD} flex gap-4 p-5 sm:gap-6 sm:p-6`}>
                <span className="w-9 shrink-0 text-center font-serif text-[40px] font-semibold leading-none text-yai-amber sm:w-12 sm:text-5xl">{n}</span>
                <div className="min-w-0 flex-1">
                  <h2 className="text-[20px] font-bold"><Lines of={say(`p${n}`)} rest="font-serif text-[21px] font-semibold" /></h2>
                  <p className="mt-2 text-[17px]"><Lines of={say(`p${n}t`, PARTNER_EMAIL_USD)} /></p>
                  {n === 5 && (
                    <>
                      <ol className="mt-4 space-y-3 border-t border-white/15 pt-4">
                        {COURSES.map((c, i) => (
                          <li key={c.key} className="flex gap-3 text-[17px]">
                            <span className="w-6 shrink-0 font-bold text-yai-amber">{i + 1}</span>
                            <span className="min-w-0"><b>{c.title}</b><Lines of={pair(c.lessons)} first="text-[15px] text-white/80" rest="text-[15px] text-white/80" /></span>
                          </li>
                        ))}
                        {OURS.map((l, i) => (
                          <li key={l.key} className="flex gap-3 text-[17px]">
                            <span className="w-6 shrink-0 font-bold text-yai-amber">{COURSES.length + i + 1}</span>
                            <span className="min-w-0 font-bold"><Lines of={pair(l.title)} rest="font-semibold text-white/80" /></span>
                          </li>
                        ))}
                      </ol>
                      <p className="mt-4 text-[17px] font-semibold text-yai-amber"><Lines of={say("hours", Math.round((COURSE_MINUTES + OURS.reduce((m, l) => m + l.minutes, 0)) / 60))} rest="" /></p>
                    </>
                  )}
                </div>
              </li>
            ))}
          </ol>

          <section className={`${CARD} mt-8 p-6`}>
            <h2 className="text-[20px] font-bold"><Lines of={say("exam")} rest="font-serif font-semibold" /></h2>
            <dl className="mt-5 grid grid-cols-2 gap-5 sm:grid-cols-4">
              {FACTS.map(([k, v]) => (
                <div key={k} className="flex flex-col-reverse justify-end">
                  <dt className="mt-1 text-[15px]"><Lines of={say(k)} /></dt>
                  <dd className="font-serif text-4xl font-semibold text-yai-amber">{v}</dd>
                </div>
              ))}
            </dl>
            <ul className="mt-6 space-y-3 border-t border-white/15 pt-5">
              {TOPICS.map(([k, share]) => (
                <li key={k} className="flex items-start justify-between gap-4 text-[17px]">
                  <span><Lines of={say(k)} first="font-semibold" /></span>
                  <span className="shrink-0 font-bold text-yai-amber">{share}%</span>
                </li>
              ))}
            </ul>
            <p className="mt-6 text-[17px]"><Lines of={say("f.level")} /></p>
            <p className="mt-3 text-[17px]"><Lines of={say("f.rules")} /></p>
            <p className="mt-4 border-t border-white/15 pt-4 text-[15px] leading-relaxed text-white/80">
              {line("f.src")}: <a href={EXAM_GUIDE} target="_blank" rel="noopener noreferrer" className="underline hover:text-white">{line("f.guide")}</a>, <a href={PEARSON} target="_blank" rel="noopener noreferrer" className="underline hover:text-white">Pearson</a>
            </p>
          </section>
        </div>

        <div id="enrol" className="scroll-mt-6 lg:sticky lg:top-6 lg:max-h-[calc(100vh-3rem)] lg:overflow-y-auto lg:rounded-3xl"><EnrolForm track={track} /></div>
      </div>
    </Page>
  );
}
