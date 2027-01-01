"use client";

/* Tower 3, the output: what came out of the cell. A response of Claude can be read part by part. */
import { useEffect, useState } from "react";
import { Code2, MonitorCheck, Sparkles } from "lucide-react";
import { FOCUS, type Words } from "../shared";
import { RISE } from "../[lesson]/case-box";
import type { Part } from "./types";
import { PARTS, SIM } from "./words";
import type { Out } from "./world";

/** "Message(content=[…], model=…)" in pieces; a piece with a name can be clicked. */
export function piecesOf(text: string): { part?: Part; text: string }[] {
  const all: { part?: Part; text: string }[] = [];
  for (const line of text.split("\n")) {
    const named = line.match(/^ {2}(content|model|role|stop_reason|usage)=/)?.[1] as Part | undefined, part = named || (/^ {3}/.test(line) ? "content" : undefined);
    const think = line.match(/^(.*?)(ThinkingBlock\(.*?\))(.*)$/);
    if (think) { all.push({ part: "content", text: think[1].trim() }, { part: "ThinkingBlock", text: think[2] + think[3].trim() }); }
    else all.push({ part, text: line.trim() });
  }
  return all;
}

/** The way of a request to Claude and back. */
function Journey({ t }: { t: Words }) {
  const [back, setBack] = useState(false);
  useEffect(() => { const id = window.setTimeout(() => setBack(true), 700); return () => window.clearTimeout(id); }, []);
  const end = "grid justify-items-center gap-1.5 text-[15px] font-semibold leading-snug", disc = "grid h-14 w-14 place-items-center rounded-2xl";
  return (
    <div data-journey role="status" className="grid min-h-[230px] place-content-center gap-5 p-5 text-center">
      <style>{"@keyframes go{from{left:0}to{left:calc(100% - 14px)}}"}</style>
      <div className="flex items-center gap-3"><span className={end}><span className={`${disc} bg-s-ink text-s-on-ink`}><Code2 size={28} aria-hidden="true" /></span>{t.of(SIM.yours)}</span>
        <span aria-hidden="true" className="relative mb-6 h-1 w-24 rounded-full bg-s-line min-[1280px]:w-32"><span key={String(back)} className="absolute -top-[5px] h-3.5 w-3.5 rounded-full bg-s-main" style={{ animation: `go .65s ease-in-out both ${back ? "reverse" : "normal"}` }} /></span>
        <span className={end}><span className={`${disc} bg-s-main text-s-on-main`}><Sparkles size={28} aria-hidden="true" /></span><span lang="en">Claude</span></span></div>
      <p className="text-[18px] font-semibold">{t.of(back ? SIM.back : SIM.go)}</p>
    </div>
  );
}

export default function Output({ t, out, busy }: { t: Words; out?: Out; /** A cell runs now; "asks" = it sends something to Claude. */ busy: "" | "runs" | "asks" }) {
  const [part, setPart] = useState<Part | "">("");
  useEffect(() => setPart(""), [out?.n, out?.key]);
  if (busy === "asks") return <Journey t={t} />;
  if (busy) return <p role="status" className="grid min-h-[230px] place-items-center text-s-quiet">{t.w("wait")}</p>;
  if (!out) return <div className="grid min-h-[230px] place-content-center justify-items-center gap-3 p-5 text-center text-s-quiet"><MonitorCheck size={46} strokeWidth={1.4} aria-hidden="true" /><p data-waiting className="text-[18px]">{t.of(SIM.wait)}</p></div>;
  if (out.error) return <pre lang="en" data-out="error" className={`whitespace-pre-wrap break-words rounded-xl border-2 border-s-bad-text bg-s-bad px-4 py-3 font-mono text-[16px] leading-[1.6] text-s-bad-text ${RISE}`}>{String(out.text)}</pre>;
  const text = typeof out.text === "string" ? out.text : t.of(out.text);
  if (!text) return <p data-out="nothing" className={`rounded-xl border-2 border-dashed border-s-line px-4 py-3 text-s-quiet ${RISE}`}>{t.of(SIM.nothing)}</p>;
  if (!text.startsWith("Message(")) return <p lang="en" data-out="text" className={`whitespace-pre-wrap break-words rounded-xl border-2 border-s-line bg-s-card px-4 py-3 font-mono leading-[1.6] ${text.startsWith("[") ? "text-[14px]" : "text-[17px] font-semibold"} ${RISE}`}>{text}</p>;
  return (
    <div key={out.n} className={RISE}>
      <div lang="en" data-out="message" className="rounded-xl border-2 border-s-line bg-s-card px-2 py-2 font-mono text-[15px] leading-[1.5]">
        {piecesOf(text).map((x, i) => x.part ? <button key={i} type="button" data-part-of={x.part} aria-pressed={part === x.part} onClick={() => setPart(x.part!)} className={`my-0.5 block w-full break-words rounded-lg border-l-4 px-2.5 py-1 text-left ${x.part === "ThinkingBlock" ? "ml-4 !w-[calc(100%-16px)]" : ""} ${FOCUS} ${part === x.part ? "border-s-main bg-s-warm font-semibold" : "border-s-line hover:border-s-main hover:bg-s-soft"}`}>{x.text}</button>
          : <p key={i} className="px-2.5">{x.text}</p>)}
      </div>
      <p role="status" data-meaning={part || "none"} className={`mt-2.5 rounded-xl px-4 py-2.5 leading-snug ${part ? "border-2 border-s-main bg-s-warm" : "bg-s-soft text-s-quiet"}`}>{part ? <><b lang="en" className="block font-mono text-[15px] text-s-main">{part}</b>{t.of(PARTS[part])}</> : t.of(SIM.tap)}</p>
    </div>
  );
}
