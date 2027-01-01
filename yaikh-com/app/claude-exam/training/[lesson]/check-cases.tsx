"use client";

/* The lessons "A closer look at Discernment" and "A closer look at Diligence". The student is the quality controller. Tap the wrong line in AI's answer, say how you know, and then see
 * the feedback to AI, the new answer and the reason. No live AI here. The checklist at the end stays open for a student who has finished the lesson,
 * and "My studies" has a link to it (#checklist). */
import { useEffect, useState } from "react";
import { ClipboardCheck, Lock, X } from "lucide-react";
import type { CheckCase, CheckLesson } from "../check-lesson";
import { YAI_FACE } from "../people";
import { FOCUS, type Words } from "../shared";
import CaseBox, { Ask, H, LABEL, Pane, Prompt, Result, ResultTitle, RISE, Why, WIDE } from "./case-box";

function Check({ t, c, labels, solved, onRight }: { t: Words; c: CheckCase; labels: CheckLesson["labels"]; solved: boolean; onRight: () => void }) {
  const [found, setFound] = useState(!c.spot.length), [missed, setMissed] = useState(false);
  const shown = found || solved, tap = (i: number) => { if (c.spot.includes(i)) setFound(true); else setMissed(true); };
  return <>
    <div className="mt-5 grid gap-4 min-[700px]:grid-cols-2">
      <div className="min-w-0 rounded-xl border-2 border-s-line bg-s-soft p-4">
        <p className={`${LABEL} text-s-quiet`}>{t.of(labels.prompt)}</p><Prompt>{t.of(c.prompt)}</Prompt>
        {c.result.length > 0 && <ResultTitle>{t.of(labels.result)}</ResultTitle>}
        <ol className="mt-1.5 space-y-2">{c.result.map((x, i) => {
          const wrong = shown && c.spot.includes(i), look = `flex w-full items-start gap-3 rounded-lg border-2 px-3 py-2 text-left leading-snug ${wrong ? "border-s-bad-text bg-s-bad" : "border-s-line bg-s-card"}`;
          const line = <><b aria-hidden="true" className={`shrink-0 ${wrong ? "text-s-bad-text" : "text-s-quiet"}`}>{t.num(i + 1)}</b><span className="min-w-0 flex-1 break-words">{t.of(x)}</span>{wrong && <X size={20} aria-hidden="true" className="shrink-0 text-s-bad-text" />}</>;
          return <li key={x[0]}>{shown ? <div data-wrong={wrong ? i : undefined} className={look}>{line}</div> : <button type="button" data-line={i} onClick={() => tap(i)} className={`${look} min-h-[48px] hover:border-s-main ${FOCUS}`}>{line}</button>}</li>;
        })}</ol>
      </div>
      {solved ? <div data-better className={`min-w-0 ${RISE}`}><Pane good title={t.of(labels.tell)} prompt={t.of(c.tell)}><Result title={t.of(labels.better)}>{t.of(c.betterResult)}</Result></Pane></div>
        : shown ? <Ask t={t} quiz={c} onRight={onRight} />
        : <div data-spot className="min-w-0 rounded-xl max-[699px]:sticky max-[699px]:top-2 max-[699px]:z-10 max-[699px]:order-first border-2 border-s-edge bg-s-warm p-4"><h3 className="text-[20px] font-semibold leading-snug">{t.of(labels.spot)}</h3>
            <div role="alert">{missed && c.spotHint && <p className={`mt-3 flex gap-2.5 rounded-xl border border-s-link bg-s-card px-3 py-2 ${RISE}`}><YAI_FACE /><span className="min-w-0">{t.of(c.spotHint)}</span></p>}</div></div>}
    </div>
    {solved && <Why t={t} label={labels.why} text={c.why} />}
  </>;
}

/** The student's own lines about the work with AI, to give to a client. They stay on this device. */
function Statement({ t, own, no }: { t: Words; own: NonNullable<CheckLesson["own"]>; no: string }) {
  const key = `statement-${no}`, [lines, setLines] = useState<string[]>([]);
  useEffect(() => { try { const v = JSON.parse(localStorage.getItem(key) || "[]"); if (Array.isArray(v)) setLines(v.map(String)); } catch { /* start new */ } }, [key]);
  const write = (i: number, x: string) => { const n = own.fields.map((_, j) => (j === i ? x : lines[j] || "")); setLines(n); try { localStorage.setItem(key, JSON.stringify(n)); } catch { /* not remembered */ } };
  return (
    <section data-statement className={`${WIDE} border-s-edge`}><h2 className={H}>{t.of(own.title)}</h2>
      <p className="mt-3 font-semibold">{t.of(own.task)}</p>
      <div className="mt-4 grid gap-4 min-[700px]:grid-cols-2">{own.fields.map((x, i) => <label key={x[0]} className="block font-semibold leading-snug">{t.of(x)}<textarea data-line-own={i} rows={2} maxLength={400} value={lines[i] || ""} onChange={(e) => write(i, e.target.value)} className={`mt-1.5 block w-full resize-y rounded-lg border-2 border-s-field bg-s-card px-3 py-2 font-normal ${FOCUS} ${t.km ? "leading-[1.8]" : ""}`} /></label>)}</div>
      <p className="mt-3 flex gap-2 text-[16px] leading-snug text-s-quiet"><Lock size={16} aria-hidden="true" className="mt-0.5 shrink-0" />{t.w("onDevice")}</p>
      <p className="mt-4 rounded-xl bg-s-soft px-5 py-4">{t.of(own.example)}</p>
    </section>
  );
}

export default function CheckCases({ t, lesson: { labels, cases, checklist, own }, id, no, all, onDone }: { t: Words; lesson: CheckLesson; /** The number of the lesson. */ id: string; no: string; all: boolean; onDone: () => void }) {
  return (
    <CaseBox t={t} cases={cases} steps={labels.steps} store={`cases-${id}-${no}`} all={all} onDone={onDone} rest={<>
      {own && <Statement t={t} own={own} no={no} />}
      {checklist && <section id="checklist" className={`${WIDE} border-s-tick bg-s-good`}>
        <h2 className={`flex items-start gap-3 ${H}`}><ClipboardCheck size={28} aria-hidden="true" className="mt-0.5 shrink-0 text-s-good-text" />{t.of(checklist.title)}</h2>
        <ol className="mt-4 grid gap-2.5 min-[700px]:grid-cols-2">{checklist.list.map((x, i) => <li key={x[0]} className="flex items-center gap-3 rounded-xl bg-s-card px-4 py-2.5 font-semibold leading-snug"><b aria-hidden="true" className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-s-tick text-[17px] leading-none text-s-on-tick">{t.num(i + 1)}</b>{t.of(x)}</li>)}</ol>
        <p className="mt-4 text-[16px]">{t.w("keepList")}</p>
      </section>}</>}>
      {(c, solved, onRight) => <Check key={c.id} t={t} c={c} labels={labels} solved={solved} onRight={onRight} />}
    </CaseBox>
  );
}
