"use client";

/* A mock exam: start, 60 questions one at a time, then the score per topic and the questions to study again.
 * Answers are kept on this device while the exam is open, so a reload loses nothing; the clock is the server's. */
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { DOMAIN_COPY, percent, READY_PERCENT, type MockResult, type MockSet, type Pair } from "@/lib/exam-training";
import { BUTTON, PANEL, SOFT, StudyPage } from "../../study-look";
import { Lines, useCopy } from "../../ui";

type Q = { id: string; d: number; q: Pair; a: Pair[]; pick: number };
type Review = { id: string; ok: boolean; right: number[]; why: Pair };
type Answers = Record<string, number[]>;
const PLAIN = "min-h-[52px] rounded-full border border-s-field px-6 text-[17px] font-semibold hover:bg-s-soft focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-s-main disabled:opacity-40";
const clock = (ms: number) => { const s = Math.max(0, Math.ceil(ms / 1000)); return `${Math.floor(s / 3600)}:${String(Math.floor(s / 60) % 60).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`; };
const post = async (body: object) => (await fetch("/api/exam-students/mock", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) })).json();

export default function MockClient({ set, no, past }: { set: MockSet; no: string; past: MockResult[] }) {
  const { say, line, pair } = useCopy();
  const [qs, setQs] = useState<Q[]>([]);
  const [answers, setAnswers] = useState<Answers>({});
  const [at, setAt] = useState(0);
  const [ending, setEnding] = useState(false);
  const [until, setUntil] = useState(0);
  const [left, setLeft] = useState(0);
  const [busy, setBusy] = useState(false);
  const [wrong, setWrong] = useState("");
  const [result, setResult] = useState<{ result: MockResult; review: Review[] } | null>(null);
  const store = useRef("");
  const top = useRef<HTMLDivElement>(null);
  const locked = set === 2 && !past.some((p) => p.set === 1);
  const running = qs.length > 0 && !result;

  const fail = (e?: string) => setWrong(e === "closed" ? "x.closed" : e === "unauthorized" ? "x.unauthorized" : e === "first" ? "m.first" : "x.server");
  async function start() {
    if (busy) return;
    setBusy(true); setWrong("");
    try {
      const d = await post({ step: "start", set });
      if (d.ok) {
        store.current = `cc-mock-${no}-${set}-${d.startedAt}`;
        try { setAnswers(JSON.parse(localStorage.getItem(store.current) || "{}")); } catch { /* storage may be blocked */ }
        setQs(d.questions); setUntil(Date.now() + d.leftMs); setLeft(d.leftMs);
      } else fail(d.error);
    } catch { fail(); }
    setBusy(false);
  }
  const finish = useCallback(async () => {
    setBusy(true); setWrong("");
    try {
      const d = await post({ step: "finish", set, answers });
      if (d.ok) {
        setResult(d);
        try { localStorage.removeItem(store.current); } catch { /* storage may be blocked */ }
      } else fail(d.error);
    } catch { fail(); }
    setBusy(false);
  }, [answers, set]);

  useEffect(() => {
    if (!running) return;
    const t = setInterval(() => setLeft(until - Date.now()), 1000);
    return () => clearInterval(t);
  }, [running, until]);
  /* Time is up: hand in what is there, once. After a failed send the button stays. */
  const out = running && left <= 0;
  const handedIn = useRef(false);
  useEffect(() => { if (out && !handedIn.current) { handedIn.current = true; setEnding(true); finish(); } }, [out, finish]);
  useEffect(() => { if (qs.length) top.current?.scrollIntoView({ block: "start" }); }, [at, ending, qs.length, result]);

  function choose(q: Q, i: number) {
    setAnswers((v) => {
      const mine = v[q.id] || [];
      const next = q.pick === 1 ? [i] : mine.includes(i) ? mine.filter((x) => x !== i) : [...mine, i].slice(-q.pick);
      const all = { ...v, [q.id]: next };
      try { localStorage.setItem(store.current, JSON.stringify(all)); } catch { /* storage may be blocked */ }
      return all;
    });
  }
  const full = (q: Q) => (answers[q.id] || []).length === q.pick;
  const empty = qs.filter((q) => !full(q)).length;
  const alert = <div role="alert">{wrong && <p className="mt-4 text-[16px] font-semibold text-s-bad-text"><Lines of={say(wrong)} rest="" /></p>}</div>;
  const q = qs[at];

  return (
    <StudyPage back={running ? undefined : { href: "/claude-exam/my", text: line("backmy") }} flags={["km", "en"]} look={{ label: line("look"), day: line("lookDay"), evening: line("lookEvening") }}>
      <div ref={top} className={`${PANEL} mx-auto max-w-3xl scroll-mt-4`}>
        {!qs.length && (
          <>
            <h1 className="text-[27px] font-bold"><Lines of={say("mock", set)} rest="font-serif font-semibold text-s-link" /></h1>
            {(locked ? ["m.first"] : ["m.t", "m.clock", "m.en"]).map((k) => <p key={k} className="mt-4 text-[17px]"><Lines of={say(k)} rest={SOFT} /></p>)}
            {!locked && <button type="button" onClick={start} disabled={busy} className={`${BUTTON} mt-6 focus-visible:!outline-s-main`}>{line(busy ? "wait" : "m.start")}</button>}
            {alert}
            {past.some((p) => p.set === set) && (
              <section className="mt-8 border-t border-s-line pt-5">
                <h2 className="text-[19px] font-bold"><Lines of={say("m.last")} rest="font-semibold" /></h2>
                <ul className="mt-2 space-y-1 text-[17px]">{past.filter((p) => p.set === set).reverse().map((p) => <li key={p.at}>{new Date(p.at).toLocaleDateString("en-GB", { timeZone: "Asia/Phnom_Penh" })} · <b>{percent(p)}%</b></li>)}</ul>
              </section>
            )}
          </>
        )}

        {running && (
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-s-line pb-4 text-[17px] font-bold">
            <span>{at + 1} / {qs.length}</span>
            <span className={left < 10 * 60e3 ? "text-s-bad-text" : ""}>{line("m.left")}: <span className="tabular-nums">{clock(left)}</span></span>
          </div>
        )}

        {running && !ending && (
          <>
            <fieldset>
              <legend className="text-[19px] font-semibold"><Lines of={pair(q.q)} rest={`mt-2 ${SOFT}`} /></legend>
              {q.pick > 1 && <p className="mt-3 text-[16px] font-bold text-s-main">{line("m.pick", q.pick)}</p>}
              <div className="mt-5 space-y-3">
                {q.a.map((a, i) => {
                  const on = (answers[q.id] || []).includes(i);
                  return (
                    <label key={i} className={`flex cursor-pointer gap-4 rounded-2xl border-2 p-4 text-[17px] focus-within:outline focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-s-main ${on ? "border-s-link bg-s-soft" : "border-s-line hover:border-s-field"}`}>
                      <input type={q.pick > 1 ? "checkbox" : "radio"} name={q.id} checked={on} onChange={() => choose(q, i)} className="mt-1.5 h-5 w-5 shrink-0 accent-s-link" />
                      <span className="min-w-0"><Lines of={pair(a)} rest={SOFT} /></span>
                    </label>
                  );
                })}
              </div>
            </fieldset>
            <div className="mt-6 flex flex-wrap gap-3">
              <button type="button" onClick={() => setAt(at - 1)} disabled={!at} className={PLAIN}>{line("back")}</button>
              <button type="button" onClick={() => (at + 1 < qs.length ? setAt(at + 1) : setEnding(true))} className={`${BUTTON} flex-1 focus-visible:!outline-s-main`}>{line(at + 1 < qs.length ? "next" : "m.end")}</button>
            </div>
            <details className="mt-7 border-t border-s-line pt-4">
              <summary className="min-h-[44px] cursor-pointer py-2 text-[17px] font-semibold">{line("m.all")}</summary>
              <div className="mt-3 grid grid-cols-6 gap-2 sm:grid-cols-10">
                {qs.map((x, i) => <button key={x.id} type="button" onClick={() => setAt(i)} aria-current={i === at ? "true" : undefined} className={`min-h-[44px] rounded-xl text-[16px] font-bold ${i === at ? "outline outline-2 outline-s-edge" : ""} ${full(x) ? "bg-s-link text-s-on-main" : "bg-s-soft"}`}>{i + 1}</button>)}
              </div>
              <button type="button" onClick={() => setEnding(true)} className={`${PLAIN} mt-5`}>{line("m.end")}</button>
            </details>
          </>
        )}

        {running && ending && (
          <>
            <p className="text-[19px] font-semibold"><Lines of={busy ? say("wait") : empty ? say("m.empty", empty) : say("mock", set)} rest={SOFT} /></p>
            <div className="mt-6 flex flex-wrap gap-3">
              {!out && <button type="button" onClick={() => setEnding(false)} disabled={busy} className={PLAIN}>{line("m.keep")}</button>}
              <button type="button" onClick={finish} disabled={busy} className={`${BUTTON} flex-1 focus-visible:!outline-s-main`}>{line(busy ? "wait" : "m.end")}</button>
            </div>
            {alert}
          </>
        )}

        {result && (
          <>
            <h1 className="text-[25px] font-bold"><Lines of={say("m.result")} rest="font-serif font-semibold text-s-link" /></h1>
            <p className="mt-4 font-serif text-6xl font-semibold text-s-main">{percent(result.result)}%</p>
            <p className="mt-1 text-[18px] font-semibold">{line("m.right", result.result.right)}</p>
            <p className="mt-4 text-[17px] font-semibold"><Lines of={say(percent(result.result) >= READY_PERCENT ? "m.ready" : "m.more")} rest="" /></p>
            <ul className="mt-6 space-y-4 border-t border-s-line pt-5">
              {Object.entries(result.result.topics).sort((a, b) => a[1][0] / a[1][1] - b[1][0] / b[1][1]).map(([d, [r, n]]) => (
                <li key={d} className="text-[17px]">
                  <span className="flex items-start justify-between gap-4"><span><Lines of={say(DOMAIN_COPY[d])} rest={SOFT} /></span><b className="shrink-0">{r} / {n}</b></span>
                  <span aria-hidden="true" className="mt-1.5 block h-2.5 overflow-hidden rounded-full bg-s-line"><span className={`block h-full rounded-full ${r / n >= READY_PERCENT / 100 ? "bg-s-tick" : "bg-s-main"}`} style={{ width: `${(r / n) * 100}%` }} /></span>
                </li>
              ))}
            </ul>
            <p className={`mt-6 text-[15px] ${SOFT}`}><Lines of={say("m.note")} rest="" /></p>
            {result.review.some((r) => !r.ok) && (
              <section className="mt-8">
                <h2 className="text-[21px] font-bold"><Lines of={say("m.review")} rest="font-serif font-semibold text-s-link" /></h2>
                <ol className="mt-3">
                  {result.review.map((r, i) => {
                    const x = qs.find((v) => v.id === r.id);
                    if (r.ok || !x) return null;
                    const list = (ids: number[]) => ids.map((n) => <span key={n} className="mt-1 block"><Lines of={pair(x.a[n])} rest={SOFT} /></span>);
                    return (
                      <li key={r.id} className="border-t border-s-line py-5 text-[17px]">
                        <p className="font-semibold"><span className="text-s-main">{i + 1}.</span> <Lines of={pair(x.q)} rest={SOFT} /></p>
                        <div className="mt-3 rounded-2xl bg-s-bad p-4"><b className="text-[15px]">{line("m.yours")}</b>{answers[r.id]?.length ? list(answers[r.id]) : <span className="block">{line("m.none")}</span>}</div>
                        <div className="mt-2 rounded-2xl bg-s-good p-4"><b className="text-[15px]">{line("m.answer")}</b>{list(r.right)}<span className="mt-3 block border-t border-s-line pt-3"><Lines of={pair(r.why)} rest={SOFT} /></span></div>
                      </li>
                    );
                  })}
                </ol>
              </section>
            )}
            <Link href="/claude-exam/my" className={`${BUTTON} mt-6 focus-visible:!outline-s-main`}>{line("backmy")}</Link>
          </>
        )}
      </div>
    </StudyPage>
  );
}
