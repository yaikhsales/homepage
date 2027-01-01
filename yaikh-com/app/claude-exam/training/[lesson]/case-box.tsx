"use client";

/* A lesson in questions and answers (Gamini, 2026-12-31): six cases from the night car wash, one at a time. The student thinks and answers, and
 * only then sees the better way and the reason. What comes after the cases would give the answers away, so the page keeps it back until then. */
import { useEffect, useRef, useState } from "react";
import { Check, Sparkles } from "lucide-react";
import type { Pair } from "@/lib/exam-training";
import { CAR_WASH } from "../car-wash/content";
import { mixed } from "../mix";
import type { Quiz } from "../our-lessons";
import { Msg } from "../people";
import type { PersonId } from "../people-words";
import { FOCUS, PRIMARY, type Words } from "../shared";

export type Message = { from: PersonId; text: Pair };
export type Steps = Record<1 | 2 | 3, Pair>;
export const H = "text-[23px] font-semibold leading-snug", LABEL = "text-[16px] font-bold leading-snug", RISE = "motion-safe:animate-[rise_.5s_ease-out]";
/** The boxes of these lessons are wider than the text on a laptop. */
export const WIDE = "mb-9 scroll-mt-4 rounded-2xl border-2 p-5 stage-wide";
const stepName = (x: string) => x.replace(/^(Step|ជំហានទី)\s*[0-9០-៩]+\s*[.:៖]\s*/, "");

/** A message of the car wash. Vanna plans here; in the inbox of the coffee shop Vanna has another job. */
export const CarWashMsg = ({ t, m }: { t: Words; m: Message }) => <Msg from={m.from} about={m.from === "vanna" ? CAR_WASH.people.vanna.role : undefined} text={m.text} t={t} />;

export const Prompt = ({ children }: { children: React.ReactNode }) => <p className="mt-1.5 whitespace-pre-line break-words rounded-lg bg-s-ink px-3.5 py-2.5 text-[18px] text-s-on-ink">{children}</p>;
/** A prompt and what AI made of it. */
export const Pane = ({ good, title, prompt, children }: { good?: boolean; title: string; prompt: string; children: React.ReactNode }) => (
  <div className={`min-w-0 rounded-xl border-2 p-4 ${good ? "border-s-tick bg-s-good" : "border-s-line bg-s-soft"}`}>
    <p className={`${LABEL} ${good ? "text-s-good-text" : "text-s-quiet"}`}>{title}</p>
    <Prompt>{prompt}</Prompt>
    {children}
  </div>
);
export const ResultTitle = ({ children }: { children: React.ReactNode }) => <p className={`mt-3 flex items-center gap-1.5 ${LABEL} text-s-quiet`}><Sparkles size={16} aria-hidden="true" className="shrink-0" />{children}</p>;
export const Result = ({ title, children }: { title: string; children: React.ReactNode }) => <><ResultTitle>{title}</ResultTitle><div className="mt-1.5 whitespace-pre-line break-words rounded-lg border border-s-line bg-s-card px-3.5 py-2.5">{children}</div></>;
export const Why = ({ t, tip, label, text }: { t: Words; tip?: Pair; label: Pair; text: Pair }) => (
  <div data-why className={`mt-4 rounded-xl bg-s-soft px-5 py-4 ${RISE}`}>{tip && <h3 className="mb-2 flex items-start gap-2.5 text-[21px] font-semibold leading-snug"><Check size={24} aria-hidden="true" className="mt-0.5 shrink-0 text-s-good-text" />{t.of(tip)}</h3>}<p className={`${LABEL} text-s-link`}>{t.of(label)}</p><p>{t.of(text)}</p></div>
);

/** The question of a case. A wrong answer is crossed out and the hint comes. */
export function Ask({ t, label, quiz: written, onRight }: { t: Words; label?: Pair; quiz: Quiz; onRight: () => void }) {
  const [quiz, setQuiz] = useState<Quiz>(); // mixed in the browser: the server would mix in another order
  const [wrong, setWrong] = useState<number[]>([]);
  useEffect(() => { setQuiz(mixed([written])[0]); setWrong([]); }, [written]);
  return (
    <div data-think className={`min-w-0 rounded-xl border-2 border-s-edge bg-s-warm p-4 ${RISE}`}>
      {label && <p className={`mb-1 ${LABEL} text-s-main`}>{t.of(label)}</p>}
      <h3 className="text-[20px] font-semibold leading-snug">{t.of(written.q)}</h3>
      <div className="mt-3 space-y-2">{quiz?.a.map((x, i) => <button key={x[0]} type="button" data-answer={i === quiz.right ? "right" : ""} disabled={wrong.includes(i)} onClick={() => (i === quiz.right ? onRight() : setWrong([...wrong, i]))} className={`block min-h-[48px] w-full rounded-xl border-2 border-s-field bg-s-card px-4 py-2 text-left leading-snug hover:border-s-main disabled:border-s-line disabled:text-s-off-text disabled:line-through ${FOCUS}`}>{t.of(x)}</button>)}</div>
      <p role="alert" className="mt-3 font-semibold text-s-bad-text">{wrong.length > 0 && t.of(written.hint)}</p>
    </div>
  );
}

type Case = { id: string; step: 1 | 2 | 3; message: Message };
/** `children` draws one case; `rest` is what comes after the six. `all` = the lesson is ticked already. */
export default function CaseBox<C extends Case>({ t, cases, steps, store, all, onDone, children, rest }: { t: Words; cases: C[]; steps: Steps; store: string; all: boolean; onDone: () => void; children: (c: C, solved: boolean, onRight: () => void) => React.ReactNode; rest: React.ReactNode }) {
  const [done, setDone] = useState(0), [at, setAt] = useState(0);
  const box = useRef<HTMLElement>(null), after = useRef<HTMLDivElement>(null), moved = useRef(false), tell = useRef(onDone);
  tell.current = onDone;
  useEffect(() => { try { const n = Number(localStorage.getItem(store)); if (n > 0 && n <= cases.length) { setDone(n); setAt(Math.min(n, cases.length - 1)); } } catch { /* start new */ } }, [store, cases.length]);
  const ready = done >= cases.length || all;
  useEffect(() => { if (ready) tell.current(); }, [ready]);
  useEffect(() => { if (moved.current) box.current?.scrollIntoView({ block: "start" }); }, [at]);
  const open = (i: number) => { moved.current = true; setAt(i); };
  const right = () => { const n = Math.max(done, at + 1); setDone(n); try { localStorage.setItem(store, String(n)); } catch { /* not remembered */ } };
  const c = cases[at], name = t.of(steps[c.step]);
  return <>
    <style>{"@keyframes rise{from{opacity:0;transform:translateY(14px)}}"}</style>
    <section ref={box} data-cases aria-label={t.w("caseOf", at + 1, cases.length)} className={`${WIDE} border-s-link`}>
      <ol className="mb-5 flex flex-wrap items-center gap-2">{cases.map((x, i) => <li key={x.id}><button type="button" data-case={i} aria-label={t.w("caseOf", i + 1, cases.length)} aria-current={i === at ? "step" : undefined} disabled={i > done} onClick={() => open(i)} className={`grid h-11 w-11 place-items-center rounded-lg border-2 text-[17px] font-bold leading-none ${FOCUS} ${i === at ? "border-s-ink bg-s-ink text-s-on-ink" : i < done ? "border-s-tick bg-s-good text-s-good-text" : "border-s-line text-s-quiet"}`}>{i < done && i !== at ? <Check size={19} aria-hidden="true" /> : t.num(i + 1)}</button></li>)}</ol>
      <div aria-live="polite">
        <p className="flex items-center gap-3"><b aria-hidden="true" className="grid h-[52px] w-[52px] shrink-0 place-items-center rounded-full bg-s-main text-[30px] leading-none text-s-on-main">{t.num(c.step)}</b><span className="sr-only">{name}</span><span aria-hidden="true" className="text-[20px] font-semibold leading-snug">{stepName(name)}</span></p>
        <div className="mt-4"><CarWashMsg t={t} m={c.message} /></div>
        {children(c, at < done, right)}
      </div>
      {at < done && <button type="button" data-nextcase onClick={() => (at + 1 < cases.length ? open(at + 1) : after.current?.scrollIntoView({ block: "start" }))} className={`${PRIMARY} mt-5`}>{t.w("caseNext")}</button>}
    </section>
    {ready && <div ref={after} className="scroll-mt-4">{rest}</div>}
  </>;
}
