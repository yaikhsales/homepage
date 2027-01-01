"use client";

import { useContext, useState } from "react";
import { ArrowLeft, BookOpen, Check, ExternalLink, Lightbulb, PlayCircle } from "lucide-react";
import type { StudyLang } from "@/lib/exam-plan";
import type { LessonView } from "../lesson-view";
import QuizDialog from "../quiz";
import { LINK, PRIMARY, Shell, Stage, useStudyLang, useTicks } from "../shared";
import FinalQuestions from "./final-questions";
import FourD from "./four-d";
import CheckCases from "./check-cases";
import CodeBox from "./code-notes";
import GuideBox from "./guide";
import KeyPractice from "./key-practice";
import NotebookBox from "./notebook";
import RequestPractice from "./request-practice";
import PromptCases from "./prompt-cases";


/** Our own animations, at the top of a lesson. */
const ANIMATIONS: Record<string, typeof FourD> = { "291876": FourD };

/** "Step 1. Product Description: …" → ["1", "Product Description: …"], so that the steps of a lesson get big numbers (Gamini, 2026-12-31). */
const step = (x: string) => x.match(/^(?:Step|ជំហានទី)\s*([0-9០-៩]+)\s*[.:៖]\s*(.+)$/)?.slice(1);

export default function LessonClient({ view, no, start, lang }: { view: LessonView; no: string; start: string[]; lang: StudyLang }) {
  const t = useStudyLang(lang);
  const { ticks, toggle, answered, wrong } = useTicks(start);
  const stage = useContext(Stage), Animation = ANIMATIONS[view.tick.slice(1)];
  const [asking, setAsking] = useState(false);
  const [rest, setRest] = useState(!view.cases && !view.checks && !view.key && !view.request); // the cases come first: what follows would give their answers away
  const id = view.tick.slice(1), ask = !!view.quiz && !ticks.includes(`q${id}`);
  const onward = view.next?.href || "/claude-exam/training";
  const { parts, remember, exercise } = view.lesson;
  const h2 = "text-[23px] font-semibold leading-snug";
  return (
    <Shell t={t}
      top={<a href="/claude-exam/training" className={`inline-flex min-h-[44px] items-center gap-2 font-semibold ${LINK}`}><ArrowLeft size={18} aria-hidden="true" />{t.w("back")}</a>}
      head={<div className="mx-auto max-w-[660px] pb-6">
        <p className="font-semibold">{t.of(view.topic)}</p>
        <h1 className="mt-1 text-[32px] font-semibold leading-snug sm:text-[38px]">{t.of(view.title)}</h1>
        {t.km && view.portal && view.title[0] !== view.title[1] && <p lang="en">{view.title[0]}</p>}
      </div>}
    >
      <article className="mx-auto max-w-[660px] text-[18px]">
        {Animation && <Animation t={t} />}
        {view.note && <section className="mb-7 rounded-2xl bg-s-soft p-6"><h2 className={h2}>{t.w("note")}</h2>{view.note.map((x) => <p key={x[0]} className="mt-2">{t.of(x)}</p>)}</section>}
        {view.about && (view.request ? <p className="text-[20px]"><span className="max-[699px]:hidden">{t.of(view.about)}</span><span className="min-[700px]:hidden">{t.of(view.request.aboutPhone)}</span></p> : <p className="text-[20px]">{t.of(view.about)}</p>)}
        {view.portal && !view.video && <p className="mb-6 mt-3"><a href={view.portal} target="_blank" rel="noopener noreferrer" className={`inline-flex min-h-[44px] items-center gap-2 font-semibold ${LINK}`}>{t.w("portal")}<ExternalLink size={17} aria-hidden="true" /></a></p>}
        {parts.map((p, i) => p.words ? (
          <section key={i} className="mb-9 rounded-2xl border-2 border-s-link p-6">
            <h2 className={`flex items-start gap-3 ${h2}`}><BookOpen size={26} aria-hidden="true" className="mt-1 shrink-0 text-s-link" />{t.of(p.title!)}</h2>
            {p.text.map((x) => <p key={x[0]} className="mt-3">{t.of(x)}</p>)}
            <dl className="mt-5 divide-y divide-s-line border-y border-s-line">{p.list!.map((x) => { const [, word, means] = t.of(x).match(/^(.+?)(?::|៖)\s*(.+)$/)!; return <div key={x[0]} className="py-3"><dt lang="en" className="font-bold text-s-link">{word}</dt><dd className="first-letter:uppercase">{means}</dd></div>; })}</dl>
            {p.after?.map((x) => <p key={x[0]} className="mt-4 font-semibold">{t.of(x)}</p>)}
          </section>
        ) : p.story ? (
          <section key={i} className="mb-9 rounded-2xl bg-s-soft p-6">
            <h2 className={`flex items-start gap-3 ${h2}`}><Lightbulb size={26} aria-hidden="true" className="mt-1 shrink-0 text-s-link" />{t.of(p.title!)}</h2>
            {p.text.map((x) => <p key={x[0]} className="mt-3">{t.of(x)}</p>)}
            {p.list && <ul className="mt-4 space-y-3">{p.list.map((x) => { const n = step(t.of(x)); return <li key={x[0]} className="flex items-center gap-3 rounded-xl bg-s-card px-4 py-3">{n ? <><b aria-hidden="true" className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-s-main text-[22px] leading-none text-s-on-main">{n[0]}</b><span className="sr-only">{t.of(x)}</span><span aria-hidden="true" className="block first-letter:uppercase">{n[1]}</span></> : <><Check size={20} aria-hidden="true" className="mt-1 shrink-0 self-start text-s-good-text" /><span>{t.of(x)}</span></>}</li>; })}</ul>}
            {p.after?.map((x) => <p key={x[0]} className="mt-4 text-[20px] font-semibold">{t.of(x)}</p>)}
          </section>
        ) : (
          <section key={i} className={p.title && step(p.title[0]) ? "mb-9 rounded-2xl border-2 border-s-edge p-6" : "mb-9"}>
            {p.title && (step(t.of(p.title)) ? <h2 className="flex items-center gap-4"><b aria-hidden="true" className="grid h-[68px] w-[68px] shrink-0 place-items-center rounded-full bg-s-main text-[40px] leading-none text-s-on-main">{step(t.of(p.title))![0]}</b><span className="sr-only">{t.of(p.title)}</span><span aria-hidden="true" className={h2}>{step(t.of(p.title))![1]}</span></h2> : <h2 className={h2}>{t.of(p.title)}</h2>)}
            {p.text.map((x) => <p key={x[0]} className="mt-3">{t.of(x)}</p>)}
            {p.list && (p.list.every((x) => /^\d+\. /.test(x[0])) ? <ol className="mt-4 space-y-3">{p.list.map((x, n) => <li key={x[0]} className="flex gap-3"><b aria-hidden="true" className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-s-ink text-[17px] leading-none text-s-on-ink">{t.num(n + 1)}</b><span>{t.of(x).replace(/^[0-9០-៩]+\.\s*/, "")}</span></li>)}</ol>
              : <ul className="mt-3 list-disc space-y-3 pl-6">{p.list.map((x) => <li key={x[0]}>{t.of(x)}</li>)}</ul>)}
            {p.code && typeof p.code !== "string" && <CodeBox t={t} code={p.code} answer={p.answer} />}
            {p.notebook && <NotebookBox t={t} task={p.notebook} />}
            {p.guide && <GuideBox t={t} guide={p.guide} store={`guide-${id}-${no}`} />}
            {typeof p.code === "string" && <pre tabIndex={0} lang="en" className="mt-4 overflow-x-auto rounded-2xl bg-s-ink p-5 text-[16px] leading-relaxed text-s-on-ink"><code>{p.code}</code></pre>}
            {p.after?.map((x) => <p key={x[0]} className="mt-4">{t.of(x)}</p>)}
          </section>
        ))}
        {view.cases && <PromptCases t={t} lesson={view.cases} no={no} all={ticks.includes(view.tick)} onDone={() => setRest(true)} />}
        {view.checks && <CheckCases t={t} lesson={view.checks} id={id} no={no} all={ticks.includes(view.tick)} onDone={() => setRest(true)} />}
        {view.key && <KeyPractice t={t} lesson={view.key} all={ticks.includes(view.tick)} onDone={() => setRest(true)} />}
        {view.request && <RequestPractice t={t} lesson={view.request} store={`request-${no}`} all={ticks.includes(view.tick)} onDone={() => setRest(true)} />}
        {view.final && <FinalQuestions t={t} final={view.final} />}
        {rest && remember && <section className="rounded-2xl bg-s-warm p-6"><h2 className={h2}>{t.w("remember")}</h2><ul className="mt-3 list-disc space-y-3 pl-5">{remember.map((r) => <li key={r[0]}>{t.of(r)}</li>)}</ul></section>}
        {rest && exercise && <section className="mt-5 rounded-2xl border border-s-line p-6"><h2 className={h2}>{t.w("try")}</h2><p className="mt-2">{t.of(exercise)}</p></section>}
        {view.video && <video key={t.lang} controls playsInline preload="metadata" src={t.of(view.video)} className="mt-6 w-full rounded-2xl bg-s-ink" />}
        {/* Reading, video, questions (Gamini, 2026-12-31). Until our own video exists, the video is Anthropic's. */}
        {rest && <>
        {view.portal && !view.video && <p className="mt-6"><a href={view.portal} target="_blank" rel="noopener noreferrer" className={`${PRIMARY} gap-2`}><PlayCircle size={21} aria-hidden="true" />{t.w("portal")}</a></p>}
        <label className="mt-6 flex min-h-[48px] cursor-pointer items-center gap-3 font-semibold"><input type="checkbox" checked={ticks.includes(view.tick)} onChange={(e) => (e.target.checked && ask ? setAsking(true) : toggle(view.tick, e.target.checked))} className="h-6 w-6 accent-s-tick" />{t.w("finishedPart")}</label>
        <p role="alert" className="font-semibold text-s-bad-text">{wrong && t.w(wrong)}</p>
        <a href={onward} onClick={(e) => { if (ask || stage) { e.preventDefault(); if (ask) setAsking(true); else stage!.next(); } }} className={`${PRIMARY} mt-4`}>{view.next ? t.of(view.next.title) : t.w("back")}</a>
        </>}
      </article>
      {asking && view.quiz && <QuizDialog t={t} quiz={view.quiz} onRight={() => answered(id)} onNext={() => { if (stage) { setAsking(false); stage.next(); } else window.location.assign(onward); }} onClose={() => setAsking(false)} />}
    </Shell>
  );
}
