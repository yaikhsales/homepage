"use client";

/* The words of an answer: short paragraphs, "- " lists, **bold** and links, appearing word by word as Yai writes. */
import { useEffect, useMemo, useRef, useState } from "react";

function Inline({ text }: { text: string }) {
  const parts = text.split(/(\*\*[^*]+\*\*|(?:https?:\/\/)?(?:www\.)?(?:main\.)?(?:yaikh\.com|t\.me)(?:\/[\w\-/?=#@]*)?|[\w.]+@yaikh\.com)/g);
  return (
    <>
      {parts.map((p, i) => {
        if (!(i % 2)) return p;
        if (p.startsWith("**")) return <strong key={i} className="font-semibold">{p.slice(2, -2)}</strong>;
        return <a key={i} href={p.includes("@yaikh.com") ? `mailto:${p}` : p.startsWith("http") ? p : `https://${p}`} target="_blank" rel="noopener noreferrer" className="font-medium text-yai-blue underline underline-offset-2">{p}</a>;
      })}
    </>
  );
}

function Markdown({ text, writing }: { text: string; writing: boolean }) {
  // A bold that is still being written is closed, so no stars show.
  const whole = (text.split("**").length - 1) % 2 ? `${text.replace(/\*\*$/, "")}${text.endsWith("**") ? "" : "**"}` : text.replace(/([^*])\*$/, "$1");
  const groups: Array<string | string[]> = [];
  for (const line of whole.split("\n").map((l) => l.trim()).filter(Boolean)) {
    const item = line.match(/^(?:[-•*]|\d+[.)])\s+(.*)/)?.[1];
    const last = groups[groups.length - 1];
    if (item !== undefined) { if (Array.isArray(last)) last.push(item); else groups.push([item]); } else groups.push(line);
  }
  return (
    <div className={`yai-text${writing ? " is-writing" : ""} space-y-3 break-words text-[15.5px] leading-[1.65] text-slate-800`}>
      {groups.map((g, i) => Array.isArray(g)
        ? <ul key={i} className="space-y-1.5 pl-5">{g.map((x, j) => <li key={j} className="list-disc marker:text-slate-400"><Inline text={x} /></li>)}</ul>
        : <p key={i}><Inline text={g} /></p>)}
    </div>
  );
}

/** Words (Khmer, Chinese and Japanese have no spaces, so the browser's word finder is used where there is one). */
function pieces(text: string, lang: string): string[] {
  try {
    return Array.from(new Intl.Segmenter(lang, { granularity: "word" }).segment(text), (s) => s.segment);
  } catch {
    return text.match(/\S+\s*|\s+/g) ?? [text];
  }
}

export default function Answer({ text, lang, live, onDone }: { text: string; lang: string; /** being written now */ live: boolean; onDone?: () => void }) {
  const parts = useMemo(() => pieces(text, lang), [text, lang]);
  const [n, setN] = useState(live ? 0 : parts.length);
  const done = useRef(onDone);
  done.current = onDone;
  useEffect(() => {
    if (!live) { setN(parts.length); return; }
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { setN(parts.length); done.current?.(); return; }
    const start = performance.now();
    const every = Math.min(24, 3800 / parts.length); // a long answer never takes more than about four seconds
    const id = setInterval(() => {
      const at = Math.min(parts.length, Math.ceil((performance.now() - start) / every));
      setN(at);
      if (at >= parts.length) { clearInterval(id); done.current?.(); }
    }, 30);
    return () => clearInterval(id);
  }, [live, parts]);
  return <Markdown text={live ? parts.slice(0, n).join("") : text} writing={live && n < parts.length} />;
}
