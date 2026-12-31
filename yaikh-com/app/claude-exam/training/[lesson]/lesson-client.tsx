"use client";

import { useState } from "react";
import { ArrowLeft, ExternalLink, PlayCircle } from "lucide-react";
import type { StudyLang } from "@/lib/exam-plan";
import type { Pair } from "@/lib/exam-training";
import type { Lesson } from "../lessons";
import type { Quiz } from "../our-lessons";
import QuizDialog from "../quiz";
import { LINK, PRIMARY, Shell, useStudyLang, useTicks } from "../shared";

export type LessonView = { tick: string; title: Pair; topic: Pair; about?: Pair; note?: Pair[]; video?: Pair; lesson: Lesson; portal?: string; quiz?: Quiz[]; next?: { href: string; title: Pair } };

export default function LessonClient({ view, start, lang }: { view: LessonView; start: string[]; lang: StudyLang }) {
  const t = useStudyLang(lang);
  const { ticks, toggle, answered, wrong } = useTicks(start);
  const [asking, setAsking] = useState(false);
  const id = view.tick.slice(1), ask = !!view.quiz && !ticks.includes(`q${id}`);
  const onward = view.next?.href || "/claude-exam/training";
  const { parts, remember, exercise } = view.lesson;
  const h2 = "text-[23px] font-semibold leading-snug";
  return (
    <Shell t={t}
      top={<a href="/claude-exam/training" className={`inline-flex min-h-[44px] items-center gap-2 font-semibold ${LINK}`}><ArrowLeft size={18} aria-hidden="true" />{t.w("back")}</a>}
      head={<div className="mx-auto max-w-3xl pb-7">
        <p className="font-semibold">{t.of(view.topic)}</p>
        <h1 className="mt-1 text-[32px] font-semibold leading-snug sm:text-[38px]">{t.of(view.title)}</h1>
        {t.km && view.portal && view.title[0] !== view.title[1] && <p lang="en">{view.title[0]}</p>}
      </div>}
    >
      <article className="mx-auto max-w-3xl text-[18px]">
        {view.note && <section className="mb-7 rounded-2xl bg-[#E8F5FC] p-6"><h2 className={h2}>{t.w("note")}</h2>{view.note.map((x) => <p key={x[0]} className="mt-2">{t.of(x)}</p>)}</section>}
        {view.about && <p className="text-[20px]">{t.of(view.about)}</p>}
        {view.portal && !view.video && <p className="mb-6 mt-3"><a href={view.portal} target="_blank" rel="noopener noreferrer" className={`inline-flex min-h-[44px] items-center gap-2 font-semibold ${LINK}`}>{t.w("portal")}<ExternalLink size={17} aria-hidden="true" /></a></p>}
        {parts.map((p, i) => (
          <section key={i} className="mb-9">
            {p.title && <h2 className={h2}>{t.of(p.title)}</h2>}
            {p.text.map((x) => <p key={x[0]} className="mt-3">{t.of(x)}</p>)}
            {p.list && <ul className="mt-3 list-disc space-y-3 pl-6">{p.list.map((x) => <li key={x[0]}>{t.of(x)}</li>)}</ul>}
            {p.code && <pre tabIndex={0} lang="en" className="mt-4 overflow-x-auto rounded-2xl bg-yai-navy p-5 text-[15px] leading-relaxed text-white"><code>{p.code}</code></pre>}
          </section>
        ))}
        {remember && <section className="rounded-2xl bg-[#FFF1E6] p-6"><h2 className={h2}>{t.w("remember")}</h2><ul className="mt-3 list-disc space-y-3 pl-5">{remember.map((r) => <li key={r[0]}>{t.of(r)}</li>)}</ul></section>}
        {exercise && <section className="mt-5 rounded-2xl border border-[#D7E1EA] p-6"><h2 className={h2}>{t.w("try")}</h2><p className="mt-2">{t.of(exercise)}</p></section>}
        {view.video && <video key={t.lang} controls playsInline preload="metadata" src={t.of(view.video)} className="mt-6 w-full rounded-2xl bg-yai-navy" />}
        {/* Reading, video, questions (Gamini, 2026-12-31). Until our own video exists, the video is Anthropic's. */}
        {view.portal && !view.video && <p className="mt-6"><a href={view.portal} target="_blank" rel="noopener noreferrer" className={`${PRIMARY} gap-2`}><PlayCircle size={21} aria-hidden="true" />{t.w("portal")}</a></p>}
        <label className="mt-6 flex min-h-[48px] cursor-pointer items-center gap-3 font-semibold"><input type="checkbox" checked={ticks.includes(view.tick)} onChange={(e) => (e.target.checked && ask ? setAsking(true) : toggle(view.tick, e.target.checked))} className="h-6 w-6 accent-green-700" />{t.w("finishedPart")}</label>
        <p role="alert" className="font-semibold text-red-700">{wrong && t.w(wrong)}</p>
        <a href={onward} onClick={(e) => { if (ask) { e.preventDefault(); setAsking(true); } }} className={`${PRIMARY} mt-4`}>{view.next ? t.of(view.next.title) : t.w("back")}</a>
      </article>
      {asking && view.quiz && <QuizDialog t={t} quiz={view.quiz} onRight={() => answered(id)} onNext={() => window.location.assign(onward)} onClose={() => setAsking(false)} />}
    </Shell>
  );
}
