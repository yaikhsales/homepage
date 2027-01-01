"use client";

/* The lesson "Effective prompting techniques": the student sees a weak prompt and what AI made of it, thinks, answers, and then sees the better
 * prompt and the tip. After six of them the student writes an own prompt, which goes to the free AI on the M4, changes it and compares.
 * The own texts stay on the student's device; we do not store them. */
import { useEffect, useState } from "react";
import { Lock } from "lucide-react";
import type { Pair } from "@/lib/exam-training";
import { YAI_FACE } from "../people";
import type { PromptLesson } from "../prompts-lesson";
import { FOCUS, PRIMARY, type Words } from "../shared";
import CaseBox, { Ask, CarWashMsg, H, LABEL, Pane, Prompt, Result, RISE, Why, WIDE } from "./case-box";

type Answer = { text: string; /** The free AI had no answer; `text` is empty. */ busy?: boolean };
type State = { first: string; firstAnswer?: Answer; second: string; secondAnswer?: Answer; used: string[] };
const FRESH: State = { first: "", second: "", used: [] };
/** The better answer of the case "limits" is a table, so the page shows a real one. */
const LIST: { head: Pair[]; rows: [string, string, Pair][] } = {
  head: [["Time", "ម៉ោង"], ["Car", "រថយន្ត"], ["Cleaner", "អ្នកលាងសម្អាត"]],
  rows: [["21:00", "12", ["Piseth", "ពិសិដ្ឋ"]], ["23:00", "18", ["Piseth", "ពិសិដ្ឋ"]]],
};
const Table = ({ t }: { t: Words }) => (
  <table className="w-full text-left"><thead><tr>{LIST.head.map((x) => <th key={x[0]} scope="col" className="border-b-2 border-s-ink py-1 pr-3">{t.of(x)}</th>)}</tr></thead><tbody>{LIST.rows.map((r) => <tr key={r[0]} className="border-b border-s-line"><td className="py-1 pr-3">{t.num(r[0])}</td><td className="py-1 pr-3">{t.num(r[1])}</td><td className="py-1">{t.of(r[2])}</td></tr>)}</tbody></table>
);

/** Rithy's last message: the student writes a prompt, sends it, changes it and compares. */
function OwnPrompt({ t, lesson: { labels, cases, own }, no }: { t: Words; lesson: PromptLesson; no: string }) {
  const key = `prompts-${no}`;
  const [s, setS] = useState(FRESH);
  const [working, setWorking] = useState("");
  const set = (c: Partial<State>) => setS((v) => ({ ...v, ...c }));
  useEffect(() => { try { const v = JSON.parse(localStorage.getItem(key) || "null"); if (Array.isArray(v?.used)) setS({ ...FRESH, ...v }); } catch { /* start new */ } }, [key]);
  useEffect(() => { if (s !== FRESH) try { localStorage.setItem(key, JSON.stringify(s)); } catch { /* not remembered */ } }, [s, key]);

  async function send(which: "first" | "second") {
    const text = s[which].trim();
    if (working || text.length < 5) return;
    setWorking(which);
    let answer = "";
    try {
      const d = await (await fetch("/api/exam-students/practice", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ kind: "prompt", text, lang: t.lang }), signal: AbortSignal.timeout(40000) })).json();
      if (d.ok && typeof d.text === "string") answer = d.text;
    } catch { /* the prepared example comes */ }
    const a: Answer = answer ? { text: answer } : { text: "", busy: true };
    set(which === "first" ? { firstAnswer: a, second: s.second || text } : { secondAnswer: a });
    setWorking("");
  }
  const said = (a: Answer) => <Result title={t.of(labels.result)}><p data-said>{a.busy ? t.of(own.fallback) : a.text}</p>{!a.busy && <p className="mt-2 text-[16px] leading-snug text-s-quiet">{t.of(own.notClaude)}</p>}</Result>;
  const write = (which: "first" | "second", again: boolean) => <>
    <textarea aria-label={t.of(own[which])} data-own={which} rows={5} maxLength={600} value={s[which]} onChange={(e) => set(which === "first" ? { first: e.target.value } : { second: e.target.value })} className={`mt-1.5 block w-full resize-y rounded-lg border-2 border-s-field bg-s-card px-3 py-2 ${FOCUS} ${t.km ? "leading-[1.8]" : ""}`} />
    <button type="button" data-send={which} disabled={!!working || s[which].trim().length < 5} onClick={() => send(which)} className={`${PRIMARY} mt-3`}>{t.w(working === which ? "aiWrites" : again ? "sendAgain" : "send")}</button>
  </>;
  return (
    <section data-mine className={`${WIDE} border-s-edge`}><h2 className={H}>{t.of(own.title)}</h2>
      <div className="mt-4"><CarWashMsg t={t} m={own.message} /></div>
      <p className="mt-4 font-semibold">{t.of(own.task)}</p>
      <p className="mt-2 flex gap-2 text-[16px] leading-snug text-s-quiet"><Lock size={16} aria-hidden="true" className="mt-0.5 shrink-0" />{t.w("noPrivate")}</p>
      <div className="mt-4 grid gap-4 min-[700px]:grid-cols-2">
        <div className="min-w-0 rounded-xl border-2 border-s-line bg-s-soft p-4"><h3 className={`${LABEL} text-s-quiet`}>{t.of(own.first)}</h3>{s.firstAnswer ? <><Prompt>{s.first}</Prompt>{said(s.firstAnswer)}</> : write("first", false)}</div>
        {s.firstAnswer ? <div className="min-w-0 rounded-xl border-2 border-s-tick bg-s-good p-4"><h3 className={`${LABEL} text-s-good-text`}>{t.of(own.second)}</h3>{write("second", !!s.secondAnswer)}{s.secondAnswer && said(s.secondAnswer)}</div>
          : <div className="hidden rounded-xl border-2 border-dashed border-s-field p-4 min-[700px]:block"><h3 className={`${LABEL} text-s-quiet`}>{t.of(own.second)}</h3></div>}
      </div>
      {s.firstAnswer && <ul data-yai className="mt-4 space-y-2">{own.yai.map((x) => <li key={x[0]} className="flex gap-2.5 rounded-xl border border-s-link bg-s-card px-3 py-2"><YAI_FACE /><span className="min-w-0">{t.of(x)}</span></li>)}</ul>}
      {s.secondAnswer && <fieldset data-tips className="mt-5"><legend className="font-semibold">{t.of(own.tips)}</legend><div className="mt-2 grid gap-2 min-[700px]:grid-cols-2">{cases.map((c) => <label key={c.id} className={`flex min-h-[48px] cursor-pointer items-center gap-3 rounded-xl border-2 px-4 py-2 leading-snug ${s.used.includes(c.id) ? "border-s-link bg-s-soft" : "border-s-line"}`}><input type="checkbox" checked={s.used.includes(c.id)} onChange={(e) => set({ used: e.target.checked ? [...s.used, c.id] : s.used.filter((x) => x !== c.id) })} className="h-5 w-5 shrink-0 accent-s-link" />{t.of(c.tip)}</label>)}</div></fieldset>}
    </section>
  );
}

export default function PromptCases({ t, lesson, no, all, onDone }: { t: Words; lesson: PromptLesson; no: string; all: boolean; onDone: () => void }) {
  const { labels, cases, repair } = lesson;
  return (
    <CaseBox t={t} cases={cases} steps={labels.steps} store={`cases-291895-${no}`} all={all} onDone={onDone} rest={<>
      <section data-repair className="mb-9"><h2 className={H}>{t.of(repair.title)}</h2>
        <ol className="mt-3 space-y-3">{repair.list.map((x, i) => <li key={x[0]} className="flex gap-3"><b aria-hidden="true" className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-s-ink text-[17px] leading-none text-s-on-ink">{t.num(i + 1)}</b><span>{t.of(x)}</span></li>)}</ol></section>
      <OwnPrompt t={t} lesson={lesson} no={no} />
    </>}>
      {(c, solved, onRight) => <>
        <div className="mt-5 grid gap-4 min-[700px]:grid-cols-2">
          <Pane title={t.of(labels.weak)} prompt={t.of(c.weak)}><Result title={t.of(labels.result)}>{t.of(c.weakResult)}</Result></Pane>
          {solved ? <div data-better className={`min-w-0 ${RISE}`}><Pane good title={t.of(labels.better)} prompt={t.of(c.better)}><Result title={t.of(labels.result)}>{c.id === "limits" ? <Table t={t} /> : t.of(c.betterResult)}</Result></Pane></div>
            : <Ask key={c.id} t={t} label={labels.think} quiz={c} onRight={onRight} />}
        </div>
        {solved && <Why t={t} tip={c.tip} label={labels.why} text={c.why} />}
      </>}
    </CaseBox>
  );
}
