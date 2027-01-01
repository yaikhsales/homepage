"use client";

/* The question at the end of one of our lessons, before the student goes on (Gamini, 2026-12-31). The video plays on
 * Anthropic's site, so it opens when the student ticks the lesson or presses "Next lesson". A right answer is saved as
 * q<lesson number>, which also ticks the lesson; that student is not asked again. */
import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import { mixed } from "./mix";
import type { Quiz } from "./our-lessons";
import { FOCUS, PRIMARY, type Words } from "./shared";

export default function QuizDialog({ t, quiz: written, onRight, onNext, onClose }: { t: Words; quiz: Quiz[]; onRight: () => Promise<string>; onNext: () => void; onClose: () => void }) {
  const box = useRef<HTMLDialogElement>(null);
  const [quiz] = useState(() => mixed(written)); // a new order each time the questions open, and still until they close
  const [at, setAt] = useState(0);
  const [pick, setPick] = useState(-1);
  const [state, setState] = useState<"ask" | "hint" | "wait" | "right" | "more" | "x.unauthorized" | "x.server">("ask");
  useEffect(() => { box.current?.showModal(); }, []);

  const { q, a, right, hint } = quiz[at];
  const check = async (e: React.FormEvent) => {
    e.preventDefault();
    if (pick !== right) return setState("hint");
    if (at + 1 < quiz.length) return setState("more");
    setState("wait");
    setState(((await onRight()) || "right") as typeof state);
  };
  return (
    <dialog ref={box} onClose={onClose} lang={t.lang} aria-labelledby="quiz-title" className={`w-[min(680px,calc(100vw-32px))] rounded-2xl bg-s-card p-0 text-[18px] text-s-text shadow-2xl backdrop:bg-black/50 ${t.km ? "leading-[1.85]" : "leading-normal"}`}>
      <div className="flex items-center justify-between gap-4 bg-s-head px-7 py-3">
        <h2 id="quiz-title" className="text-[21px] font-semibold leading-snug">{quiz.length > 1 ? t.w("qOf", at + 1, quiz.length) : t.w("qOne")}</h2>
        <button type="button" onClick={() => box.current?.close()} aria-label={t.w("close")} className={`-mr-3 grid h-11 w-11 shrink-0 place-items-center rounded-full hover:bg-s-card ${FOCUS}`}><X size={22} aria-hidden="true" /></button>
      </div>
      {state === "right" || state === "more"
        ? <div className="px-7 py-7">
            <p role="status" className="text-[22px] font-semibold text-s-good-text">{t.w(state === "more" ? "qYes" : "qRight")}</p>
            <button type="button" autoFocus onClick={state === "more" ? () => { setAt(at + 1); setPick(-1); setState("ask"); } : onNext} className={`${PRIMARY} mt-5`}>{t.w(state === "more" ? "qMore" : "next")}</button>
          </div>
        : <form onSubmit={check} className="px-7 py-6">
            <fieldset>
              <legend className="text-[22px] font-semibold leading-snug">{t.of(q)}</legend>
              <div className="mt-4 space-y-2.5">
                {a.map((x, i) => (
                  <label key={`${at}-${i}`} className={`flex min-h-[52px] cursor-pointer items-center gap-3 rounded-xl border-2 px-4 py-2.5 ${pick === i ? "border-s-edge bg-s-warm" : "border-s-line hover:bg-s-soft"}`}>
                    <input type="radio" name="answer" required checked={pick === i} onChange={() => { setPick(i); setState("ask"); }} className="h-5 w-5 shrink-0 accent-s-main" />
                    <span>{t.of(x)}</span>
                  </label>
                ))}
              </div>
            </fieldset>
            <p role="alert" className="mt-4 font-semibold text-s-bad-text">{state === "hint" ? t.of(hint) : state.startsWith("x.") ? t.w(state) : ""}</p>
            <button type="submit" disabled={state === "wait"} className={`${PRIMARY} mt-3`}>{t.w(state === "wait" ? "wait" : "check")}</button>
          </form>}
    </dialog>
  );
}
