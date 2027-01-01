"use client";

/* Two parts of "My studies" that open on its stage: what to do before the first lesson, and the choice of a plan. */
import { useState } from "react";
import { Check } from "lucide-react";
import { courseProgress, datedPlan, PORTAL, type PlanName, type Study } from "@/lib/exam-plan";
import { WELCOME } from "./our-lessons";
import { FOCUS, LINK, PRIMARY, saveStudy, wrongKey, type Words } from "./shared";

const SOFT = "text-s-quiet";
const H2 = "text-[25px] font-semibold leading-snug";

export function Chooser({ t, plan, today, onSaved, onCancel }: { t: Words; plan?: Study; today: string; onSaved: (d: { training: string[]; study: Study }) => void; onCancel?: () => void }) {
  const [name, setName] = useState<PlanName>(plan?.plan || "full");
  const [start, setStart] = useState(plan?.start || today);
  const [state, setState] = useState("");
  const days = /^20\d\d-\d\d-\d\d$/.test(start) ? datedPlan({ plan: name, start }) : [];
  const save = async (e: React.FormEvent) => {
    e.preventDefault(); setState("wait");
    try { onSaved(await saveStudy({ study: { plan: name, start } })); } catch (x) { setState(wrongKey(x)); }
  };
  return (
    <form onSubmit={save} className="max-w-3xl">
      <h2 className="text-[26px] font-semibold leading-snug">{t.w("choose")}</h2>
      <div className="mt-4 grid gap-4 md:grid-cols-2">
        {(["full", "short"] as const).map((p) => (
          <label key={p} className={`flex cursor-pointer gap-3 rounded-2xl border-2 p-5 ${name === p ? "border-s-edge bg-s-warm" : "border-s-line"}`}>
            <input type="radio" name="plan" checked={name === p} onChange={() => setName(p)} className="mt-1 h-5 w-5 shrink-0 accent-s-main" />
            <span><b className="block text-[19px] font-semibold">{t.w(p)}</b><span className={`mt-1 block text-[17px] ${SOFT}`}>{t.w(`${p}t`)}</span></span>
          </label>
        ))}
      </div>
      <label className="mt-6 block font-semibold">{t.w("start")}
        <input type="date" required min="2026-01-01" max="2030-12-31" value={start} onChange={(e) => setStart(e.target.value)} className={`mt-1 block min-h-[48px] rounded-xl border border-s-field bg-s-card px-4 text-[17px] ${FOCUS}`} />
      </label>
      {days.length > 0 && <p className="mt-3 font-semibold">{t.w(name === "short" ? "examOn" : "ends", t.date(days[days.length - 1].date))}</p>}
      <p role="alert" className="mt-2 font-semibold text-s-bad-text">{state.startsWith("x.") && t.w(state)}</p>
      <div className="mt-3 flex flex-wrap items-center gap-5">
        <button type="submit" disabled={state === "wait"} className={PRIMARY}>{t.w(state === "wait" ? "wait" : "save")}</button>
        {onCancel && <button type="button" onClick={onCancel} className={`min-h-[44px] ${LINK}`}>{t.w("cancel")}</button>}
      </div>
    </form>
  );
}

/** Preparation only: no days and no lessons here (Gamini, 2026-12-31). */
export function Preparation({ t, ticks, plan, onStudies }: { t: Words; ticks: string[]; plan?: Study; onStudies: () => void }) {
  return (
    <>
        <details className="mb-9 rounded-2xl bg-s-area px-6 py-4">
          <summary className={`cursor-pointer text-[20px] font-semibold leading-snug ${FOCUS}`}>{t.of(WELCOME.title)}</summary>
          <div className="max-w-4xl space-y-3 pb-2 pt-3">{WELCOME.text.map((x) => <p key={x[0]}>{t.of(x)}</p>)}</div>
        </details>
        <div className="grid gap-x-14 gap-y-10 lg:grid-cols-2">
          <section>
            <h2 className={H2}>{t.w("before")}</h2>
            <ol className="mt-3 space-y-2.5">
              {([["b1", true], ["b2", true], ["b3"], ["b4"], ["b5"]] as [string, boolean?][]).map(([k, ok], i) => (
                <li key={k} className="flex gap-3">
                  <span className={`mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full text-[15px] font-bold leading-none ${ok ? "bg-s-tick text-s-on-tick" : "bg-s-head"}`}>{ok ? <Check size={17} strokeWidth={3} role="img" aria-label={t.w("done")} /> : t.num(i + 1)}</span>
                  <span>{k === "b4" ? <a href={PORTAL} target="_blank" rel="noopener noreferrer" className={LINK}>{t.w(k)}</a> : t.w(k)}{k === "b5" && <b className="block font-semibold">{t.w("booking")}</b>}</span>
                </li>
              ))}
            </ol>
          </section>
          <div className="space-y-10">
            <section>
              <h2 className={H2}>{t.w("h1")}</h2>
              <p className="mt-2">{t.w("h1t")}</p>
              <div className="mt-4 flex min-h-[56px] overflow-hidden rounded-xl text-center text-[17px] font-bold leading-snug">
                <span className="grid w-[72%] place-items-center bg-s-head p-2">{t.w("bar1")}</span><span className="grid flex-1 place-items-center bg-s-area p-2">{t.w("bar2")}</span>
              </div>
            </section>
            <section>
              <h2 className={H2}>{t.w("path")}</h2>
              <ul className="mt-2">
                {courseProgress(ticks, plan).map((c) => <li key={c.name} className="flex justify-between gap-4 border-b border-s-line py-2.5"><span lang="en">{c.name}</span><b className="shrink-0">{t.w("count", c.done, c.total)}</b></li>)}
              </ul>
            </section>
          </div>
        </div>
        <button type="button" onClick={onStudies} className={`${PRIMARY} mt-10`}>{t.w("toStudies")}</button>
    </>
  );
}
