"use client";

import Link from "next/link";
import { OURS } from "@/lib/exam-training";
import { BUTTON, Lines, Page, PANEL, SOFT, useCopy } from "../../ui";
import { LESSONS } from "../lessons";
import { Tick, useTicks } from "../training-client";

export default function LessonClient({ slug, start }: { slug: string; start: string[] }) {
  const { say, line, pair } = useCopy();
  const { ticks, toggle, wrong } = useTicks(start);
  const at = OURS.findIndex((l) => l.slug === slug);
  const lesson = OURS[at];
  const next = OURS[at + 1];
  const { parts, remember, exercise } = LESSONS[slug];
  return (
    <Page back={{ href: "/claude-exam/training", text: line("backtr") }} flags={["km", "en"]}>
      <article className={`${PANEL} mx-auto max-w-3xl`}>
        <p className="text-[16px] font-bold text-yai-orange-dark"><Lines of={pair(lesson.topic)} rest="" /></p>
        <h1 className="mt-2 text-[27px] font-bold sm:text-[32px]"><Lines of={pair(lesson.title)} rest="font-serif font-semibold text-yai-blue" /></h1>
        {parts.map((p) => (
          <section key={p.title[0]} className="mt-8">
            <h2 className="text-[21px] font-bold"><Lines of={pair(p.title)} rest="font-serif font-semibold text-yai-blue" /></h2>
            {p.text.map((t) => <p key={t[0]} className="mt-3 text-[17px]"><Lines of={pair(t)} rest={`mt-1 ${SOFT}`} /></p>)}
            {p.code && <pre tabIndex={0} className="mt-4 overflow-x-auto rounded-2xl bg-yai-navy p-4 text-[14px] leading-relaxed text-white"><code>{p.code}</code></pre>}
          </section>
        ))}
        <section className="mt-9 rounded-2xl bg-yai-cream p-5">
          <h2 className="text-[20px] font-bold"><Lines of={say("remember")} rest="font-semibold" /></h2>
          <ul className="mt-3 list-disc space-y-3 pl-5 text-[17px]">{remember.map((r) => <li key={r[0]}><Lines of={pair(r)} rest={SOFT} /></li>)}</ul>
        </section>
        <section className="mt-5 rounded-2xl border border-slate-200 p-5">
          <h2 className="text-[20px] font-bold"><Lines of={say("try")} rest="font-semibold" /></h2>
          <p className="mt-2 text-[17px]"><Lines of={pair(exercise)} rest={`mt-1 ${SOFT}`} /></p>
        </section>
        <Tick on={ticks.includes(lesson.key)} onChange={(v) => toggle(lesson.key, v)} />
        <div role="alert">{wrong && <p className="mt-2 text-[16px] font-semibold text-red-700"><Lines of={say(wrong)} rest="" /></p>}</div>
        <Link href={next ? `/claude-exam/training/${next.slug}` : "/claude-exam/training"} className={`${BUTTON} mt-4 focus-visible:!outline-yai-navy`}>
          <span>{next ? <Lines of={pair(next.title)} rest="" /> : line("backtr")}</span>
        </Link>
      </article>
    </Page>
  );
}
