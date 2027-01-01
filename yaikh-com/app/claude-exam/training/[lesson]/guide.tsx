"use client";

/* Yai leads through an installation, one small step on the screen at a time (Gamini, 2027-01-01). First the student says what computer it is. The place
 * is kept on this device. Nothing is checked from here: the student compares the own screen with "what you see now". */
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, Check, CircleCheck, Copy, ExternalLink, Eye, Globe, Laptop, Monitor, ShieldAlert } from "lucide-react";
import type { Guide } from "../notebook-lesson";
import { YAI_FACE } from "../people";
import { FOCUS, LINK, PRIMARY, type Words } from "../shared";
import { TELEGRAM_URL } from "../../ui";
import { RISE } from "./case-box";

const ICONS: Record<string, typeof Globe> = { windows: Monitor, mac: Laptop, browser: Globe };
const SECOND = `inline-flex min-h-[48px] items-center rounded-full border-2 border-s-field bg-s-card px-5 py-1.5 font-semibold leading-snug hover:border-s-main disabled:border-s-line disabled:text-s-off-text ${FOCUS}`;

/** `onCopy` = the page itself can paste it too, so it counts as copied even when the browser does not allow it. */
export function CopyBox({ t, text, onCopy }: { t: Words; text: string; onCopy?: () => void }) {
  const [copied, setCopied] = useState(false), code = useRef<HTMLElement>(null);
  const copy = async () => {
    if (onCopy) { onCopy(); setCopied(true); }
    try { await navigator.clipboard.writeText(text); setCopied(true); } catch { if (code.current) window.getSelection()?.selectAllChildren(code.current); } // not allowed: the text is marked, ready to copy by hand
  };
  return (
    <div className="mt-4 overflow-hidden rounded-xl border-2 border-s-ink">
      <pre lang="en" className="whitespace-pre-wrap break-words bg-s-ink px-4 py-3 font-mono text-[16px] leading-[1.6] text-s-on-ink"><code ref={code} data-command>{text}</code></pre>
      <button type="button" data-copy onClick={copy} className={`flex min-h-[48px] w-full items-center justify-center gap-2 bg-s-main px-4 font-bold text-s-on-main hover:bg-s-main-over ${FOCUS} focus-visible:!-outline-offset-4`}>{copied ? <Check size={19} aria-hidden="true" /> : <Copy size={18} aria-hidden="true" />}<span role="status">{t.w(copied ? "copied" : "copy")}</span></button>
    </div>
  );
}

export default function GuideBox({ t, guide, store }: { t: Words; guide: Guide; /** Where the place is kept. */ store: string }) {
  const [path, setPath] = useState(""), [at, setAt] = useState(0), [tips, setTips] = useState(0), [small, setSmall] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    setSmall(window.matchMedia("(max-width: 767px)").matches);
    try { const v = JSON.parse(localStorage.getItem(store) || "null"), p = guide.paths.find((x) => x.id === v?.path); if (p && v.at >= 0 && v.at <= p.steps.length) { setPath(p.id); setAt(v.at); } } catch { /* start new */ }
  }, [store, guide]);
  const go = (p: string, n: number) => { setPath(p); setAt(n); setTips(0); try { localStorage.setItem(store, JSON.stringify({ path: p, at: n })); } catch { /* not remembered */ } box.current?.scrollIntoView({ block: "nearest" }); };
  const way = guide.paths.find((x) => x.id === path), s = way?.steps[at];
  const again = <button type="button" data-chooseagain onClick={() => go("", 0)} className={`min-h-[44px] text-[16px] font-semibold ${LINK}`}>{t.w("chooseAgain")}</button>;
  // To install something a computer is needed, so on a phone the way without it comes first.
  const ways = small ? [...guide.paths].sort((a, b) => +(b.id === "browser") - +(a.id === "browser")) : guide.paths;
  return (
    <div ref={box} data-guide={way ? `${path}-${at}` : "start"} className="mt-5 scroll-mt-4 rounded-2xl border-2 border-s-link">
      <p data-safe className="sticky top-0 z-10 flex items-start gap-2.5 rounded-t-[13px] border-b-2 border-s-edge bg-s-warm px-5 py-2 text-[15px] font-semibold leading-snug"><ShieldAlert size={19} aria-hidden="true" className="mt-px shrink-0 text-s-main" />{t.of(guide.safe)}</p>
      <div key={`${path}-${at}`} className={`p-5 ${RISE}`}>
        {!way ? <>
          <p className="flex items-center gap-3 text-[20px] font-semibold leading-snug"><YAI_FACE />{t.of(guide.start)}</p>
          <div className="mt-4 space-y-2.5">{ways.map((p) => { const Icon = ICONS[p.id] || Globe; return <button key={p.id} type="button" data-way={p.id} onClick={() => go(p.id, 0)} className={`flex min-h-[60px] w-full items-center gap-4 rounded-xl border-2 border-s-field bg-s-card px-4 py-2 text-left font-semibold leading-snug hover:border-s-main ${FOCUS}`}><Icon size={26} aria-hidden="true" className="shrink-0 text-s-link" />{t.of(p.label)}</button>; })}</div>
        </> : !s ? <>
          <p data-finished className="flex items-center gap-3 text-[22px] font-semibold leading-snug"><CircleCheck size={30} aria-hidden="true" className="shrink-0 text-s-good-text" />{t.w("done")}</p>
          <p className="mt-2">{again}</p>
        </> : <>
          <div className="flex flex-wrap items-center justify-between gap-x-4"><p className="text-[16px] font-semibold text-s-quiet">{t.of(way.label)} · {t.w("stepOf", at + 1, way.steps.length)}</p>{again}</div>
          <div aria-hidden="true" className="mt-1 flex gap-1.5">{way.steps.map((x, i) => <span key={x.id} className={`h-1.5 flex-1 rounded-full ${i < at ? "bg-s-tick" : i === at ? "bg-s-main" : "bg-s-line"}`} />)}</div>
          <p className="mt-5 flex items-start gap-3 text-[20px] font-semibold leading-snug"><YAI_FACE /><span className={`min-w-0 ${t.km ? "leading-[1.7]" : ""}`}>{t.of(s.do)}</span></p>
          {s.link && <a data-link href={s.link.url} target="_blank" rel="noopener noreferrer" className={`${PRIMARY} mt-4 gap-2`}>{t.of(s.link.label)}<ExternalLink size={18} aria-hidden="true" /></a>}
          {s.copy && <CopyBox t={t} text={s.copy} />}
          <p className="mt-4 flex items-start gap-3 rounded-xl bg-s-soft px-4 py-3"><Eye size={22} aria-hidden="true" className="mt-1 shrink-0 text-s-link" /><span className="min-w-0">{t.of(s.see)}</span></p>
          <div role="status">{s.help.slice(0, tips).map((x) => <p key={x[0]} data-tip className={`mt-3 flex items-start gap-2.5 rounded-xl border border-s-link bg-s-card px-4 py-2.5 ${RISE}`}><YAI_FACE /><span className="min-w-0">{t.of(x)}</span></p>)}
            {tips > s.help.length && <div data-stuck className={`mt-3 flex items-start gap-2.5 rounded-xl border-2 border-s-edge bg-s-warm px-4 py-2.5 ${RISE}`}><YAI_FACE /><div className="min-w-0"><p>{t.of(guide.stuck)}</p><a href={TELEGRAM_URL} target="_blank" rel="noopener noreferrer" className={`inline-flex min-h-[44px] items-center gap-2 font-semibold ${LINK}`}>{t.w("openTelegram")}<ExternalLink size={17} aria-hidden="true" /></a>{path !== "browser" && <p>{t.of(guide.goOn)}</p>}</div></div>}</div>
          <div className="mt-5 flex flex-wrap items-center gap-3">
            <button type="button" data-seen onClick={() => go(path, at + 1)} className={`${PRIMARY} gap-2`}><Check size={19} aria-hidden="true" />{t.of(guide.done)}</button>
            <button type="button" data-other disabled={tips > s.help.length} onClick={() => setTips(tips + 1)} className={SECOND}>{t.of(guide.other)}</button>
            {at > 0 && <button type="button" data-before onClick={() => go(path, at - 1)} className={`inline-flex min-h-[44px] items-center gap-1.5 font-semibold ${LINK}`}><ArrowLeft size={17} aria-hidden="true" />{t.w("backShort")}</button>}
          </div>
        </>}
      </div>
    </div>
  );
}
