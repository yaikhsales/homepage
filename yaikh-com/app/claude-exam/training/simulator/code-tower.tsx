"use client";

/* Tower 4, the code: everything the student has run so far, all cells in order. Nothing to type here; a click on a line says what it means. */
import { useEffect, useRef, useState } from "react";
import { FOCUS, type Words } from "../shared";
import { RISE } from "../[lesson]/case-box";
import type { Lesson } from "./types";
import { SIM } from "./words";
import type { World } from "./world";

/** A changed line, marked for a moment. */
export const MARK = "rounded bg-s-warm shadow-[inset_0_0_0_2px_var(--s-main)]";

export default function CodeTower({ t, w, notes, file, old }: { t: Words; w: World; notes: Lesson["notes"]; file?: string; /** The code before a repair: lines that are not in it are marked. */ old?: World["code"] }) {
  const [open, setOpen] = useState(""), cells = Object.keys(w.outs).map(Number).sort((a, b) => a - b), last = cells.reduce((a, c) => (w.outs[c].n > (w.outs[a]?.n || 0) ? c : a), 0);
  const box = useRef<HTMLDivElement>(null);
  // The newest code comes into sight.
  useEffect(() => { const e = box.current?.querySelector<HTMLElement>(`[data-codecell="${last}"]`), scroll = box.current?.parentElement; if (e && scroll) scroll.scrollTop = e.offsetTop - 16; }, [last, w.runs]);
  return (
    <div ref={box} data-wholecode className="p-4 pb-8">
      <p className="text-[16px] leading-snug text-s-quiet">{t.of(SIM.grows)}</p>
      {cells.length > 0 && file && <p lang="en" className="mt-3 font-mono text-[14px] font-semibold">{file}</p>}
      {cells.map((c) => {
        const lines = w.outs[c].code.split("\n"), all = notes[c] || [];
        return <section key={c} data-codecell={c} className={`mt-2.5 overflow-hidden rounded-xl border-2 ${c === last ? "border-s-main" : "border-s-line"}`}>
          <p className={`px-3 py-1 text-[13px] font-bold leading-snug ${c === last ? "bg-s-warm text-s-main" : "bg-s-soft text-s-quiet"}`}>{t.w("cell", c)}</p>
          <ol lang="en" className="py-1 font-mono text-[13px] leading-[1.55]">{lines.map((line, i) => {
            // A note stands at the first line that has its words.
            const here = all.filter((x) => lines.findIndex((l) => l.includes(x.find)) === i), key = `${c}-${i}`, on = open === key, pad = { paddingLeft: `calc(${Math.min(8, line.length - line.trimStart().length) + 2}ch + 8px)`, textIndent: "-2ch" };
            return <li key={key} data-changed={old && !old[c].split("\n").includes(line) ? "" : undefined} className={old && !old[c].split("\n").includes(line) ? MARK : ""}>{here.length === 0 ? <span className="block whitespace-pre-wrap break-words pr-2" style={pad}>{line.trimStart() || " "}</span>
              : <button type="button" data-codeline={key} aria-expanded={on} onClick={() => setOpen(on ? "" : key)} style={pad} className={`block w-full whitespace-pre-wrap break-words border-l-[3px] pr-2 text-left ${FOCUS} focus-visible:!-outline-offset-2 ${on ? "border-s-main bg-s-warm font-semibold" : "border-s-link hover:bg-s-soft"}`}>{line.trimStart()}</button>}
              {on && <div role="status" lang={t.lang} data-codemeaning className={`border-y border-s-main bg-s-warm px-3 py-2 font-sans text-[16px] leading-snug ${t.km ? "!leading-[1.65]" : ""} ${RISE}`}>{here.map((x) => <p key={x.find} className="mt-1 first:mt-0">{here.length > 1 && <b lang="en" className="block font-mono text-[13px] text-s-main">{x.find}</b>}{t.of(x.text)}</p>)}</div>}</li>;
          })}</ol>
        </section>; })}
    </div>
  );
}
