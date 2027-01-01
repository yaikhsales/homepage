"use client";

/* What our practices share: a page of four towers. The first one gives the work (a customer, a manager), the second is the chat with
 * AI, the others show what comes out of it. Wide screens show all four; medium ones keep the first on the left and switch the
 * right side; phones switch all four. The place where the student has something to do next is orange. */
import { useContext, useEffect, useState } from "react";
import { ArrowLeft, ArrowRight, Bell, Check, FolderOpen, type LucideIcon, MessageSquare, Send, ShieldCheck } from "lucide-react";
import type { Pair } from "@/lib/exam-training";
import { FOCUS, LangSwitch, LINK, Look, PRIMARY, Stage, type Words } from "./shared";

export const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
export const calm = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
export const smooth = () => (calm() ? "auto" : "smooth") as ScrollBehavior;
export const typeMs = (x: string) => (calm() ? 0 : Math.min(1500, 200 + x.length * 14));
export const OPTION = (on: boolean) => `flex min-h-[48px] w-full cursor-pointer items-center gap-3 rounded-xl border-2 bg-s-card px-4 py-2 text-left ${on ? "border-s-edge" : "border-s-line hover:border-s-field"}`;
export const PLAIN = `min-h-[48px] rounded-full border-2 border-s-ink bg-s-card px-6 font-bold ${FOCUS}`;

/** Khmer letters belong together with their signs, so the text grows by whole letters. */
export function Typed({ text, live }: { text: string; live: boolean }) {
  const [n, setN] = useState(live ? 0 : Infinity);
  useEffect(() => {
    if (!live || calm()) return setN(Infinity);
    const start = performance.now(), ms = typeMs(text); let id = 0;
    const tick = () => { const part = (performance.now() - start) / ms; setN(part >= 1 ? Infinity : part); if (part < 1) id = requestAnimationFrame(tick); };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
    // Types once, when it first appears; a change of language shows the whole text.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  if (n === Infinity) return <>{text}</>;
  const letters = "Segmenter" in Intl ? Array.from(new Intl.Segmenter("km").segment(text), (s) => s.segment) : Array.from(text);
  return <>{letters.slice(0, Math.ceil(letters.length * n)).join("")}</>;
}

/** `full` = the longer name, where the screen has room for it. */
export type Tower<P extends string> = { id: P; name: string; full?: string; Icon: LucideIcon; look: string; body: React.ReactNode };
const SPLIT = "min-[700px]:grid-cols-[minmax(0,42%)_minmax(0,1fr)]", EVEN = `${SPLIT} xl:grid-cols-[minmax(0,1.05fr)_minmax(0,1.15fr)_minmax(0,1fr)_minmax(0,0.95fr)]`;
/** With an app on a computer screen, the third tower needs more room. */
const APP = `${SPLIT} xl:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)_minmax(0,1.3fr)_minmax(0,0.85fr)]`;
/** With code to paste and to read: the working place needs the most room. */
const CODE = `${SPLIT} xl:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)_minmax(0,1.12fr)_minmax(0,1fr)]`;
const HEAD = "flex min-h-[48px] min-w-0 items-center justify-center gap-1.5 border-b-[3px] px-1.5 text-[14px] font-bold leading-snug min-[700px]:justify-start min-[700px]:px-4 min-[700px]:gap-2 min-[700px]:text-[16px] xl:border-l xl:border-l-s-line";

/** `pane` = the open tower on a phone, `side` = the right one at a medium width, `where` = the one with work to do.
 *  `news` = the words for "a new message waits in the first tower", `count` = how many. `guide` = the trainer's words for a phone, where the first tower is closed. */
export function Towers<P extends string>({ t, title, back, towers, pane, side, where, active, news, count = 1, guide, nextText, show, screens, code }: {
  t: Words; title: string; back: string; towers: Tower<P>[]; pane: P; side: P; where: P; active: boolean; news?: string; count?: number; guide?: React.ReactNode; nextText: string; show: (p: P) => void; /** The third tower shows an app on a computer and a phone. */ screens?: boolean; /** The simulator. */ code?: boolean;
}) {
  const stage = useContext(Stage), Page = stage ? "div" : "main"; // on the stage of "My studies" the page around it has the title and the way back
  const COLS = code ? CODE : screens ? APP : EVEN, first = towers[0].id, far = where !== first && side !== where;
  const head = ({ id, name, full, Icon }: Tower<P>) => {
    const next = where === id, open = pane === id;
    return <button key={id} type="button" aria-pressed={open} onClick={() => show(id)} className={`${HEAD} ${id === first ? "flex-1" : "flex-auto"} ${FOCUS} ${open ? "border-b-s-main" : "border-b-transparent"} ${id === first || side === id ? "min-[700px]:border-b-s-main" : "min-[700px]:border-b-transparent"} ${next ? "bg-s-warm xl:border-b-s-main" : "xl:border-b-transparent"}`}>
      <Icon size={18} aria-hidden="true" className="hidden shrink-0 text-s-link min-[700px]:block" /><span className="min-w-0 min-[700px]:text-left">{full ? <><span className="xl:hidden">{name}</span><span className="hidden xl:inline">{full}</span></> : name}</span>
      {id === first && news ? <span role="img" aria-label={news} className="grid h-[22px] w-[22px] shrink-0 place-items-center rounded-full bg-s-main text-[13px] leading-none text-s-on-main">{t.num(count)}</span> : next && <span aria-hidden="true" className="h-2.5 w-2.5 shrink-0 rounded-full bg-s-edge" />}
    </button>;
  };
  return (
    <Page lang={t.lang} className={`study flex ${stage ? "h-full" : "h-[100dvh] min-h-[560px]"} flex-col bg-s-card text-[17px] text-s-text ${t.km ? "leading-[1.8]" : "leading-normal"}`}>
      {!stage && <header className="flex flex-wrap items-center gap-x-6 gap-y-1 bg-s-head px-4 py-2 sm:px-6">
        <a href={back} className={`inline-flex min-h-[44px] items-center gap-2 font-semibold ${LINK}`}><ArrowLeft size={18} aria-hidden="true" />{t.w("tab2")}</a>
        <h1 className="order-3 w-full text-[20px] font-semibold leading-snug min-[700px]:order-none min-[700px]:w-auto">{title}</h1>
        <span className="ml-auto flex items-center gap-2"><Look t={t} /><LangSwitch t={t} /></span>
      </header>}
      <nav className={`flex border-b border-s-line bg-s-soft min-[700px]:grid ${COLS}`}>{head(towers[0])}<div className="flex min-w-0 flex-[3.4] xl:contents">{towers.slice(1).map(head)}</div></nav>
      {pane !== first && guide}
      <div className={`grid min-h-0 flex-1 ${COLS}`}>{towers.map(({ id, name, look, body }) => (
        <section key={id} aria-label={name} className={`min-h-0 min-w-0 flex-col ${look} ${pane === id ? "flex" : "hidden"} ${id === first || side === id ? "min-[700px]:flex" : "min-[700px]:hidden"} xl:flex xl:border-l xl:border-s-line ${where === id && active ? "min-[700px]:shadow-[inset_0_0_0_3px_var(--s-edge)]" : ""}`}>{body}</section>
      ))}</div>
      {active && (pane !== where || far) && <div className={`border-t border-s-line bg-s-card p-3 xl:hidden ${pane === where ? "hidden" : ""} ${far ? "min-[700px]:block" : "min-[700px]:hidden"}`}><button type="button" onClick={() => show(where)} className={`${PRIMARY} w-full justify-center gap-2`}>{nextText}<ArrowRight size={18} aria-hidden="true" /></button></div>}
    </Page>
  );
}

/** The changed places in the app (data-changed, or all of it) are marked for a moment. */
export function flash(box: HTMLElement | null) {
  if (!box?.offsetParent || !box.firstElementChild) return;
  const found = Array.from(box.querySelectorAll("[data-changed]")), marks = found.length ? found : [box.firstElementChild];
  marks[box.querySelector("[data-device]") ? 0 : marks.length - 1].scrollIntoView({ block: "nearest", behavior: smooth() });
  for (const m of marks) m.animate([{ boxShadow: "0 0 0 4px #FF7A1A" }, { boxShadow: "0 0 0 4px #FF7A1A", offset: 0.8 }, { boxShadow: "0 0 0 4px transparent" }], { duration: 2600 });
}

/* ── the first tower ── */
export const Progress = ({ part, steps, at, done }: { part: string; steps: string[]; at: number; done: boolean }) => (
  <div className="px-4 pb-2.5 pt-3 shadow-[0_1px_0_var(--s-line)]"><p className="text-[15px] font-semibold leading-snug">{part}</p>
    <ol className="mt-2 flex gap-1.5">{steps.map((x, i) => <li key={x} aria-current={i === at ? "step" : undefined} className={`h-2 flex-1 rounded-full ${i < at || (i === at && done) ? "bg-s-tick" : i === at ? "bg-s-edge" : "bg-s-card"}`}><span className="sr-only">{x}</span></li>)}</ol></div>
);
export const Message = ({ from, text, fresh }: { from: string; text: string; fresh?: boolean }) => (
  <figure className={`rounded-2xl rounded-tl-md border px-4 py-2.5 ${fresh ? "border-s-edge bg-s-warm" : "border-s-line bg-s-card"}`}><figcaption className="flex items-center gap-2 text-[15px] font-bold text-s-link"><MessageSquare size={17} aria-hidden="true" />{from}</figcaption><blockquote className="mt-0.5">{text}</blockquote></figure>
);
export const StepDone = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <div className="space-y-2"><h3 className="flex gap-1.5 text-[15px] font-semibold text-s-good-text"><Check size={18} aria-hidden="true" className="mt-0.5 shrink-0" />{title}</h3>{children}</div>
);
export const News = ({ text, button, onClick }: { text: string; button: string; onClick: () => void }) => (
  <div data-news role="status" className="mt-4 rounded-2xl border-2 border-s-edge bg-s-warm px-4 py-3"><p className="flex gap-2 font-bold"><Bell size={20} aria-hidden="true" className="mt-1 shrink-0 text-s-main" />{text}</p><button type="button" onClick={onClick} className={`${PRIMARY} mt-2.5`}>{button}</button></div>
);
/** A new step starts at its title; inside a step, the thing to do next comes into sight. */
export function useSteps(box: React.RefObject<HTMLDivElement>, at: number, inside: unknown[], done: boolean, km: boolean) {
  const [seen] = useState({ at: -2 }), [fonts, setFonts] = useState(false);
  // After a reload the letters come a moment later and make the page longer.
  useEffect(() => { const id = setTimeout(() => document.fonts?.ready.then(() => setFonts(true)), 400); return () => clearTimeout(id); }, []);
  useEffect(() => {
    const e = box.current;
    if (seen.at !== at) { seen.at = at; e?.scrollTo({ top: at < 0 ? 0 : e.scrollTop + (e.querySelector(done ? "[data-news]" : "[data-new]")?.getBoundingClientRect().top || 0) - e.getBoundingClientRect().top - 12, behavior: smooth() }); }
    else (done ? e?.querySelector("[data-news]") : e?.querySelector("[data-say]") || e?.querySelector("[data-now]"))?.scrollIntoView({ block: "nearest", behavior: smooth() });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [at, done, fonts, km, ...inside]);
}

/* ── the chat ── */
export const Divider = ({ children }: { children: React.ReactNode }) => <p className="flex items-center gap-3 text-[14px] font-semibold text-s-quiet before:h-px before:flex-1 before:bg-s-line after:h-px after:flex-1 after:bg-s-line">{children}</p>;
export const Yours = ({ children }: { children: React.ReactNode }) => <p className="ml-auto w-fit max-w-[88%] whitespace-pre-wrap break-words rounded-2xl rounded-br-md bg-s-soft px-4 py-3">{children}</p>;
export const Ai = ({ text, live, children }: { text: string; live: boolean; children?: React.ReactNode }) => <div><b className="block text-[15px] text-s-link">AI</b><p className="whitespace-pre-wrap break-words"><Typed text={text} live={live} /></p>{children}</div>;
export const Choices = ({ t, list, wrong, onChoose }: { t: Words; list: Pair[]; wrong?: number[]; onChoose: (i: number) => void }) => (
  <div className="space-y-2">{list.map((c, i) => <button key={c[0]} type="button" data-choice={i} disabled={wrong?.includes(i)} onClick={() => onChoose(i)} className={`${OPTION(false)} ${FOCUS} disabled:cursor-default disabled:border-s-line disabled:bg-s-soft disabled:text-s-off-text disabled:line-through`}><span className="grid h-7 w-7 shrink-0 place-items-center rounded-md bg-s-soft text-[15px] font-bold">{t.num(i + 1)}</span><span>{t.of(c)}</span></button>)}</div>
);
/** `typing` = the student writes; otherwise `value` is a prepared prompt or nothing. */
export function PromptBox({ t, value, typing, canSend, placeholder, folder, mode, send, max = 400, onChange, onSend, num }: {
  t: Words; value: string; typing: boolean; canSend: boolean; placeholder: string; folder?: string; mode?: string; send: string; max?: number; onChange: (x: string) => void; onSend: () => void; num?: (n: number) => React.ReactNode;
}) {
  return (
    <form onSubmit={(e) => { e.preventDefault(); if (canSend) onSend(); }} className="border-t border-s-line px-3 py-3">
      <div className={`rounded-2xl border-2 p-2 ${canSend || typing ? "border-s-edge" : "border-s-line"}`}>
        <div className="flex items-start">{num?.(3)}<textarea aria-label="Prompt box" rows={value.length > 160 ? 6 : value.length > 110 ? 5 : value.length > 60 ? 3 : 2} maxLength={max} readOnly={!typing} value={value} onChange={(e) => onChange(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); if (canSend) onSend(); } }}
          placeholder={placeholder} className={`block w-full resize-none bg-transparent px-2 py-1 text-[17px] outline-none placeholder:text-s-quiet ${t.km ? "leading-[1.8]" : ""}`} /></div>
        <div className="mt-1 flex items-center justify-between gap-2"><p className="flex flex-wrap items-center gap-x-3 px-1 text-[14px] leading-snug text-s-quiet">{folder && <span lang="en" className="inline-flex items-center gap-1.5">{num?.(2)}<FolderOpen size={16} aria-hidden="true" />{folder}</span>}{mode && <span className="inline-flex items-center gap-1.5"><ShieldCheck size={16} aria-hidden="true" className="shrink-0" />{mode}</span>}</p>
          <button type="submit" disabled={!canSend} className={`inline-flex min-h-[44px] shrink-0 items-center gap-2 rounded-full bg-s-main px-5 font-bold text-s-on-main hover:bg-s-main-over disabled:bg-s-off disabled:text-s-off-text ${FOCUS}`}><Send size={17} aria-hidden="true" />{send}</button></div>
      </div>
    </form>
  );
}
