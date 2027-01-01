"use client";

/* Code in the lessons about the Claude API (from 2027-01-01). The code stays in English; the student clicks a line and reads what it does. Nothing runs
 * here and nothing is sent: the answer of Claude below it is prepared. */
import { useState } from "react";
import { FileCode2, Sparkles } from "lucide-react";
import type { Pair } from "@/lib/exam-training";
import type { CodeNotes } from "../lessons";
import { FOCUS, type Words } from "../shared";

export default function CodeBox({ t, code, answer }: { t: Words; code: CodeNotes; answer?: Pair }) {
  const [at, setAt] = useState(0), note = code.notes[at], lines = code.text.split("\n");
  return (
    <div data-code className="mt-4 overflow-hidden rounded-2xl border-2 border-s-ink">
      <p lang="en" className="flex items-center gap-2 bg-s-ink px-4 py-2 font-mono text-[15px] font-semibold text-s-on-ink"><FileCode2 size={17} aria-hidden="true" />{code.file}</p>
      <ol lang="en" className="bg-s-card py-2 font-mono text-[14.5px] leading-[1.6]">{lines.map((line, i) => {
        const n = code.notes.findIndex((x) => x.lines[0] <= i + 1 && i + 1 <= x.lines[1]), on = n >= 0 && n === at, indent = line.length - line.trimStart().length;
        const inside = <><span aria-hidden="true" className={`w-6 shrink-0 select-none text-right ${on ? "font-bold text-s-main" : "text-s-quiet"}`}>{i + 1}</span><code className="min-w-0 whitespace-pre-wrap break-words" style={{ paddingLeft: `${indent + 2}ch`, textIndent: "-2ch" }}>{line.trimStart()}</code></>;
        const look = `flex w-full gap-3 border-l-4 px-2 py-[3px] text-left ${on ? "border-s-main bg-s-warm" : "border-transparent"}`;
        return <li key={i}>{n < 0 ? <span className={look}>{inside}</span> : <button type="button" data-codeline={i + 1} aria-pressed={on} onClick={() => setAt(n)} className={`${look} cursor-pointer hover:bg-s-soft ${FOCUS} focus-visible:!-outline-offset-2`}>{inside}</button>}</li>;
      })}</ol>
      <p data-codenote role="status" className="min-h-[92px] border-t-2 border-s-main bg-s-warm px-5 py-3"><b className="block text-[15px] text-s-main">{note.lines[0] === note.lines[1] ? t.w("codeLine", note.lines[0]) : t.w("codeLines", note.lines[0], note.lines[1])}</b>{t.of(note.text)}</p>
      {answer && <div data-codeanswer className="border-t border-s-line bg-s-soft px-5 py-4"><p className="flex flex-wrap items-center gap-x-2 text-[15px] font-bold text-s-link"><Sparkles size={17} aria-hidden="true" />{t.w("codeAnswer")}<span className="font-normal text-s-quiet">{t.w("codePrepared")}</span></p><p className="mt-1">{t.of(answer)}</p></div>}
    </div>
  );
}
