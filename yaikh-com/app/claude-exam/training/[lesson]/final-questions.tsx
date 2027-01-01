"use client";

/* The questions at the end of the course: twelve, mixed from all lessons, at least one of each. No pass mark and nothing is saved. A wrong answer
 * gives the hint and another try; at the end the page says how many were right at the first try and which lessons to read again. */
import { useState } from "react";
import { ArrowRight, Check, RotateCcw } from "lucide-react";
import { isBlock, WEEKS } from "@/lib/exam-plan";
import { KM_NAMES } from "@/lib/exam-plan-km";
import { mixed, shuffled } from "../mix";
import { QUIZZES, type FinalQuiz, type Quiz } from "../our-lessons";
import { FOCUS, LINK, PRIMARY, type Words } from "../shared";

type Q = Quiz & { lesson: string };
const NAMES = Object.fromEntries(WEEKS.flat(2).filter(isBlock).flatMap((b) => b.lessons.map((l) => [l.id, l.name])));
/** One question of every lesson, then more from anywhere until there are enough. */
function draw({ count, from }: FinalQuiz): Q[] {
  const each = from.filter((id) => QUIZZES[id]?.length).map((lesson) => shuffled(QUIZZES[lesson]).map((q) => ({ ...q, lesson })));
  const list = [...each.map((l) => l[0]), ...shuffled(each.flatMap((l) => l.slice(1)))].slice(0, Math.max(count, each.length));
  return shuffled(list).map((q) => ({ ...mixed([q])[0], lesson: q.lesson }));
}

export default function FinalQuestions({ t, final }: { t: Words; final: FinalQuiz }) {
  const [list, setList] = useState<Q[]>([]), [at, setAt] = useState(0), [tried, setTried] = useState<number[]>([]), [solved, setSolved] = useState(false), [missed, setMissed] = useState<string[]>([]);
  const start = () => { setList(draw(final)); setAt(0); setTried([]); setSolved(false); setMissed([]); };
  const q = list[at], over = list.length > 0 && at >= list.length, again = final.from.filter((id) => missed.includes(id));
  const choose = (i: number) => { if (i === q.right) return setSolved(true); if (!tried.length) setMissed([...missed, q.lesson]); setTried([...tried, i]); };
  return (
    <section data-final className="stage-wide mb-9 scroll-mt-4 rounded-2xl border-2 border-s-link bg-s-card p-6">
      <h2 className="text-[23px] font-semibold leading-snug">{t.of(final.title)}</h2>
      {!list.length && <><p className="mt-2">{t.of(final.text)}</p><button type="button" data-start onClick={start} className={`${PRIMARY} mt-5`}>{t.w("fStart")}</button></>}
      {q && <div key={at} className="motion-safe:animate-[stage_.35s_ease-out]">
        <p className="mt-2 text-[16px] font-semibold text-s-quiet">{t.w("qOf", at + 1, list.length)}</p>
        <div aria-hidden="true" className="mt-2 flex gap-1">{list.map((_, i) => <span key={i} className={`h-2 flex-1 rounded-full ${i < at || (i === at && solved) ? "bg-s-tick" : i === at ? "bg-s-edge" : "bg-s-line"}`} />)}</div>
        <h3 className="mt-5 text-[21px] font-semibold leading-snug">{t.of(q.q)}</h3>
        <div className="mt-4 space-y-2.5">{q.a.map((x, i) => { const right = solved && i === q.right; return <button key={x[0]} type="button" data-answer={i === q.right ? "right" : ""} disabled={solved || tried.includes(i)} onClick={() => choose(i)} className={`flex min-h-[52px] w-full items-center gap-3 rounded-xl border-2 px-4 py-2.5 text-left leading-snug ${FOCUS} ${right ? "border-s-tick bg-s-good font-semibold text-s-good-text" : tried.includes(i) ? "border-s-line text-s-quiet line-through" : solved ? "border-s-line text-s-quiet" : "border-s-field bg-s-page hover:border-s-main"}`}>{right && <Check size={20} strokeWidth={3} aria-hidden="true" className="shrink-0" />}{t.of(x)}</button>; })}</div>
        <p role="status" className={`mt-4 min-h-[28px] font-semibold ${solved ? "text-s-good-text" : "text-s-bad-text"}`}>{solved ? t.w("qYes") : tried.length > 0 && t.of(q.hint)}</p>
        {solved && <button type="button" data-more autoFocus onClick={() => { setAt(at + 1); setTried([]); setSolved(false); }} className={`${PRIMARY} mt-2 gap-2`}>{t.w(at + 1 < list.length ? "qMore" : "caseNext")}<ArrowRight size={18} aria-hidden="true" /></button>}
      </div>}
      {over && <div role="status" className="mt-4 motion-safe:animate-[stage_.35s_ease-out]">
        <p data-first className="text-[24px] font-semibold leading-snug">{t.w("fFirst", list.length - missed.length, list.length)}</p>
        {again.length ? <><p className="mt-4">{t.w("fRead")}</p><ul className="mt-1">{again.map((id) => <li key={id}><a href={`/claude-exam/training/${id}`} className={`inline-flex min-h-[44px] items-center font-semibold ${LINK}`}>{t.of([NAMES[id], KM_NAMES[NAMES[id]] || NAMES[id]])}</a></li>)}</ul></> : <p className="mt-3">{t.w("fAll")}</p>}
        <button type="button" data-start onClick={start} className={`mt-5 inline-flex min-h-[48px] items-center gap-2 rounded-full border-2 border-s-ink px-5 font-bold ${FOCUS}`}><RotateCcw size={18} aria-hidden="true" />{t.w("fAgain")}</button>
      </div>}
    </section>
  );
}
