"use client";

import { useState } from "react";
import Link from "next/link";
import { Check, ExternalLink } from "lucide-react";
import { EXAM_GUIDE } from "@/lib/exam-program";
import { COURSES, OURS, PROJECTS, TRAINING_KEYS, type Pair } from "@/lib/exam-training";
import { BUTTON, Lines, Page, PANEL, SOFT, useCopy } from "../ui";

export const LINK = "inline-flex min-h-[44px] items-center gap-2 text-[17px] font-bold text-yai-blue underline underline-offset-4";

/** Ticks are saved one by one; a failed save puts the tick back and says so. */
export function useTicks(start: string[]) {
  const [ticks, setTicks] = useState(start);
  const [wrong, setWrong] = useState("");
  const toggle = async (key: string, done: boolean) => {
    const flip = (on: boolean) => setTicks((v) => (on ? [...v.filter((k) => k !== key), key] : v.filter((k) => k !== key)));
    flip(done); setWrong("");
    try {
      const d = await (await fetch("/api/exam-students/training", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ key, done }) })).json();
      if (!d.ok) throw new Error(d.error);
    } catch (e) {
      flip(!done);
      setWrong((e as Error).message === "unauthorized" ? "x.unauthorized" : "x.server");
    }
  };
  return { ticks, toggle, wrong };
}

export function Tick({ on, onChange }: { on: boolean; onChange: (v: boolean) => void }) {
  const { line } = useCopy();
  return (
    <label className="mt-3 flex min-h-[44px] cursor-pointer items-center gap-3 text-[16px] font-semibold">
      <input type="checkbox" checked={on} onChange={(e) => onChange(e.target.checked)} className="peer sr-only" />
      <span aria-hidden="true" className={`grid h-7 w-7 shrink-0 place-items-center rounded-lg border-2 peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-yai-blue ${on ? "border-green-700 bg-green-700 text-white" : "border-slate-400"}`}>{on && <Check size={18} strokeWidth={3} />}</span>
      <span className="leading-relaxed">{line("finished")}</span>
    </label>
  );
}

export default function TrainingClient({ start }: { start: string[] }) {
  const { say, line, pair } = useCopy();
  const { ticks, toggle, wrong } = useTicks(start);
  const count = TRAINING_KEYS.filter((k) => ticks.includes(k)).length;
  const no = (key: string) => TRAINING_KEYS.indexOf(key) + 1;
  const item = (key: string, title: React.ReactNode, text: Pair, more: React.ReactNode) => (
    <li key={key} className="flex gap-4 border-t border-slate-200 py-5">
      <span className={`w-9 shrink-0 text-center font-serif text-[30px] font-semibold leading-none ${ticks.includes(key) ? "text-green-700" : "text-yai-orange-dark"}`}>{no(key)}</span>
      <div className="min-w-0 flex-1">
        <h3 className="text-[19px] font-bold leading-snug">{title}</h3>
        <p className={`mt-1 text-[16px] ${SOFT}`}><Lines of={pair(text)} rest="" /></p>
        {more}
        <Tick on={ticks.includes(key)} onChange={(v) => toggle(key, v)} />
      </div>
    </li>
  );
  const head = (k: string, note: string) => (
    <>
      <h2 className="text-[23px] font-bold"><Lines of={say(k)} rest="font-serif font-semibold text-yai-blue" /></h2>
      <p className={`mb-5 mt-2 text-[16px] ${SOFT}`}><Lines of={say(note)} rest="" /></p>
    </>
  );
  return (
    <Page back={{ href: "/claude-exam/my", text: line("backmy") }} flags={["km", "en"]}>
      <div className="mx-auto max-w-3xl">
        <h1 className="text-[28px] font-bold sm:text-4xl"><Lines of={say("tr")} rest="font-serif font-semibold !leading-tight" /></h1>
        <p className="mt-3 text-[18px]"><Lines of={say("trt")} /></p>
        <p className="mt-5 text-[18px] font-bold text-yai-amber">{line("j4t", `${count} / ${TRAINING_KEYS.length}`)}</p>
        <progress value={count} max={TRAINING_KEYS.length} aria-label={line("j4t", `${count} / ${TRAINING_KEYS.length}`)} className="mt-2 h-3 w-full overflow-hidden rounded-full [&::-moz-progress-bar]:bg-yai-orange [&::-webkit-progress-bar]:bg-white/20 [&::-webkit-progress-value]:bg-yai-orange" />
        <div role="alert" className="sticky top-3 z-10">{wrong && <p className="mt-4 rounded-2xl bg-red-50 px-5 py-3 text-[16px] font-semibold text-red-800"><Lines of={say(wrong)} rest="" /></p>}</div>

        <section className={`${PANEL} mt-8`}>
          {head("courses", "trc")}
          <p className="mb-5 rounded-2xl bg-yai-cream px-5 py-4 text-[16px]">
            <Lines of={say("trn")} rest="" />
            <a href="https://academy.claude.com/courses/claude-101" target="_blank" rel="noopener noreferrer" className={LINK}>Claude 101 <ExternalLink size={17} aria-hidden="true" /></a>
          </p>
          <ol>{COURSES.map((c) => item(c.key, c.title, c.why, (
            <>
              <p className="mt-2 text-[17px] font-bold"><Lines of={pair(c.lessons)} rest="" /></p>
              <a href={c.url} target="_blank" rel="noopener noreferrer" aria-label={`${line("open")}: ${c.title}`} className={LINK}>{line("open")} · {line("mins", c.minutes)} <ExternalLink size={17} aria-hidden="true" /></a>
            </>
          )))}</ol>
        </section>

        <section className={`${PANEL} mt-6`}>
          {head("ours", "tro")}
          <ol>{OURS.map((l) => item(l.key, <Lines of={pair(l.title)} rest="font-semibold" />, l.topic, <Link href={`/claude-exam/training/${l.slug}`} className={LINK}>{line("open")} · {line("mins", l.minutes)}</Link>))}</ol>
        </section>

        <section className={`${PANEL} mt-6`}>
          {head("projects", "trp")}
          <a href={EXAM_GUIDE} target="_blank" rel="noopener noreferrer" className={`${LINK} mb-3`}>{line("f.guide")} <ExternalLink size={17} aria-hidden="true" className="shrink-0" /></a>
          <ol>{PROJECTS.map((p) => item(p.key, <Lines of={pair(p.title)} rest="font-semibold" />, p.text, null))}</ol>
        </section>

        <Link href="/claude-exam/mock/1" className={`${BUTTON} mt-8 w-full sm:w-auto`}>{line("mock", 1)}</Link>
      </div>
    </Page>
  );
}
