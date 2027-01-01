"use client";

/* A practice notebook with two cells. No Python runs here: the page knows what Python would answer, also when the order is wrong, when a number
 * was changed without a new run, and after a restart. */
import { useState } from "react";
import { Play, RotateCcw } from "lucide-react";
import type { NotebookTask } from "../notebook-lesson";
import { FOCUS, type Words } from "../shared";
import { RISE } from "./case-box";

type Out = { n: number; /** Cars that the notebook knew in this run; none = the error. */ cars?: number };

export default function NotebookBox({ t, task }: { t: Words; task: NotebookTask }) {
  const [cars, setCars] = useState(task.values[0]), [knows, setKnows] = useState<Out>(), [out, setOut] = useState<Out>(), [runs, setRuns] = useState(0), [fresh, setFresh] = useState(false);
  const run = (cell: 1 | 2) => { const n = runs + 1; setRuns(n); setFresh(false); if (cell === 1) setKnows({ n, cars }); else setOut({ n, cars: knows?.cars }); };
  const restart = () => { setKnows(undefined); setOut(undefined); setRuns(0); setFresh(true); };
  const old = out?.cars !== undefined && out.cars !== cars;
  const cell = (no: 1 | 2, code: string, n: number | undefined, below: React.ReactNode) => (
    <div data-cell={no} className="grid grid-cols-[48px_minmax(0,1fr)] gap-x-3">
      <div className="text-center">
        <button type="button" data-run={no} onClick={() => run(no)} aria-label={t.w("runCell", no)} title={t.w("runCell", no)} className={`grid h-12 w-12 place-items-center rounded-full bg-s-main text-s-on-main hover:bg-s-main-over ${FOCUS}`}><Play size={21} fill="currentColor" aria-hidden="true" className="ml-0.5" /></button>
        <span lang="en" data-count className="mt-1 block font-mono text-[14px] text-s-quiet">[{n ?? " "}]</span>
      </div>
      <div className="min-w-0">
        <p className="text-[15px] font-semibold leading-snug text-s-quiet">{t.w("cell", no)}</p>
        <pre lang="en" className="mt-1 whitespace-pre-wrap break-words rounded-lg border-2 border-s-line bg-s-soft px-3.5 py-2.5 font-mono text-[15px] leading-[1.6]"><code>{code}</code></pre>
        {below}
      </div>
    </div>
  );
  const note = "mt-2.5 rounded-xl border border-s-link bg-s-card px-4 py-2";
  return (
    <div data-notebook className="mt-5 rounded-2xl border-2 border-s-ink">
      <p className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-t-[13px] bg-s-ink px-4 py-1.5 text-s-on-ink"><span lang="en" className="min-w-0 flex-1 font-mono text-[15px] font-semibold">{task.file}</span>
        <button type="button" data-restart onClick={restart} className={`inline-flex min-h-[44px] items-center gap-2 rounded-full px-3 text-[15px] font-semibold hover:underline ${FOCUS}`}><RotateCcw size={16} aria-hidden="true" />{t.of(task.restart)}</button></p>
      <div className="space-y-5 p-4">
        {fresh && <p role="status" data-note="restarted" className={`rounded-xl border border-s-link bg-s-card px-4 py-2 ${RISE}`}>{t.of(task.restarted)}</p>}
        {cell(1, task.one.code.replace(`cars = ${task.values[0]}`, `cars = ${cars}`), knows?.n, <>
          <div role="group" aria-label="cars" className="mt-2 flex flex-wrap items-center gap-2"><span lang="en" className="font-mono text-[15px]">cars =</span>{task.values.map((v) => <button key={v} type="button" data-cars={v} aria-pressed={cars === v} onClick={() => setCars(v)} className={`min-h-[44px] min-w-[52px] rounded-lg border-2 font-mono text-[16px] font-bold ${FOCUS} ${cars === v ? "border-s-main bg-s-warm" : "border-s-field bg-s-card hover:border-s-main"}`}>{v}</button>)}</div>
          <div role="status">{knows && !out && <p data-note="ran1" className={`${note} ${RISE}`}>{t.of(task.one.ran)}</p>}</div>
        </>)}
        {cell(2, task.two.code, out?.n, <div role="status">{out && <div key={out.n} className={RISE}>
          {out.cars === undefined ? <p lang="en" data-out="error" className="mt-2 break-words rounded-lg border-2 border-s-bad-text bg-s-bad px-3.5 py-2 font-mono text-[15px] text-s-bad-text">{task.two.error}</p>
            : <p lang="en" data-out="text" className="mt-2 px-3.5 font-mono text-[16px] font-bold">{task.two.output.replace("{x}", String(out.cars * task.price))}</p>}
          <p data-note={out.cars === undefined ? "error" : old ? "changed" : "ran2"} className={note}>{t.of(out.cars === undefined ? task.two.errorNote : old ? task.changed : task.two.ran)}</p>
        </div>}</div>)}
      </div>
    </div>
  );
}
