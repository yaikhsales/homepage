"use client";

/* The simulator: the form of every practice with code (Gamini, 2027-01-01: "first the lesson gives the instruction, the second you are really doing it,
 * the third is whatever the output, the fourth is kind of showing the code"). The same four towers as in the coffee shop. Nothing runs and nothing is
 * sent. In the secret file the student can only paste our line, so no real key gets in; the practice key is made on the page and never saved. Kept on
 * this device: only the number of the step. */
import { useContext, useEffect, useMemo, useRef, useState } from "react";
import { Braces, Check, CircleCheck, ClipboardPaste, Code2, ExternalLink, FileLock2, FilePlus2, FileText, Lock, MessageSquare, MonitorCheck, NotebookText, Play, RotateCcw, ShieldAlert, Smartphone, SquarePen } from "lucide-react";
import type { StudyLang } from "@/lib/exam-plan";
import type { Pair } from "@/lib/exam-training";
import { LABEL, RISE } from "../[lesson]/case-box";
import { CopyBox } from "../[lesson]/guide";
import { newKey } from "../[lesson]/key-practice";
import { viewOf } from "../lesson-view";
import { Guide, Msg, YAI_FACE } from "../people";
import QuizDialog from "../quiz";
import { FOCUS, LINK, PRIMARY, Stage, useStudyLang, useTicks } from "../shared";
import { Progress, Towers } from "../towers";
import CodeTower, { MARK } from "./code-tower";
import Output from "./output";
import type { KeyChoice } from "../key-lesson";
import type { Lesson } from "./types";
import { NOT_REAL, PHONE, SIM, TOWERS } from "./words";
import { isDone, isNew, play, putCode, putFile, repaired, runCell, tidy, type World } from "./world";

type Pane = "messages" | "work" | "output" | "code";
const NOTEBOOK = /\.ipynb$/;
const fileIcon = (name: string) => (NOTEBOOK.test(name) ? NotebookText : name === ".env" ? FileLock2 : FileText);
const SMALL = `inline-flex min-h-[44px] items-center gap-2 rounded-full border-2 border-s-main bg-s-card px-4 py-1 text-[16px] font-bold leading-snug ${FOCUS}`;

/** The code of the open cell. It grows with its text. */
function Code({ cell, label, value, onChange, readOnly }: { cell: number; label: string; value: string; onChange: (x: string) => void; readOnly: boolean }) {
  const box = useRef<HTMLTextAreaElement>(null);
  useEffect(() => { const e = box.current; if (!e) return; const fit = () => { e.style.height = "0"; e.style.height = `${e.scrollHeight + 4}px`; }; fit(); window.addEventListener("resize", fit); return () => window.removeEventListener("resize", fit); }, [value]);
  return <textarea ref={box} data-code={cell} lang="en" aria-label={label} rows={1} value={value} readOnly={readOnly} onChange={(e) => onChange(e.target.value)} spellCheck={false} autoCapitalize="off" autoCorrect="off" autoComplete="off" className={`block w-full resize-none overflow-hidden rounded-lg border-2 border-s-main bg-s-card px-3 py-2 font-mono text-[14px] leading-[1.55] max-[699px]:text-[16px] ${FOCUS}`} />;
}

const lastRun = (x: World) => Object.keys(x.outs).map(Number).reduce((a, c) => (x.outs[c].n > (x.outs[a]?.n || 0) ? c : a), 0);

export default function Simulator({ id, no, lang, lesson }: { /** The number of Anthropic's lesson. */ id: string; no: string; lang: StudyLang; lesson: Lesson }) {
  const { stages, done, notes } = lesson, store = `sim-${id}-${no}`, view = useMemo(() => viewOf(id)!, [id]);
  const t = useStudyLang(lang), { ticks, answered, toggle } = useTicks([]), stage = useContext(Stage), [asking, setAsking] = useState(false), [begun, setBegun] = useState(false); // like the coffee shop: first the introduction, then "Start"
  const steps = useMemo(() => stages.flatMap((g) => g.steps.map((s) => ({ ...s, stage: g }))), [stages]), { worlds, book } = useMemo(() => play(steps, lesson), [steps, lesson]);
  const [at, setAt] = useState(0), [w, setW] = useState<World>(worlds[0]), [open, setOpen] = useState(worlds[0].files[0]?.name || ""), [key, setKey] = useState("PRACTICE-KEY");
  const [clip, setClip] = useState(""), [naming, setNaming] = useState<string | null>(null), [wrong, setWrong] = useState<"" | "name" | "code">(""), [pick, setPick] = useState<number | null>(null);
  const [busy, setBusy] = useState(0), [seen, setSeen] = useState(() => lastRun(worlds[0])), [ran, setRan] = useState(0), [finished, setFinished] = useState(false), [pane, setPane] = useState<Pane>("messages"), [side, setSide] = useState<Pane>("work");
  const chat = useRef<HTMLDivElement>(null), desk = useRef<HTMLDivElement>(null), result = useRef<HTMLDivElement>(null), target = useRef<HTMLDivElement>(null), timer = useRef(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const pickOf = (i: number) => { const d = steps[i].do; return d.type === "choose" || d.type === "fix" ? d.choices.findIndex((x) => x.go) : null; };
  const fresh = () => { setClip(""); setNaming(null); setWrong(""); setPick(null); setRan(0); };
  const start = (n: number) => { const end = n === steps.length, i = end ? n - 1 : n; fresh(); setAt(i); setW(worlds[n]); setOpen(worlds[n].files[0]?.name || ""); setSeen(lastRun(worlds[n])); setFinished(end); if (end) setPick(pickOf(i)); setPane("messages"); setSide("work"); };
  useEffect(() => { setKey(newKey()); try { const n = Number(localStorage.getItem(store)); if (Number.isInteger(n) && n > 0 && n <= steps.length) { setBegun(true); start(n); } } catch { /* start new */ } }, [store]); // eslint-disable-line react-hooks/exhaustive-deps -- only once
  const keep = (n: number) => { try { localStorage.setItem(store, String(n)); } catch { /* not remembered */ } };
  const show = (p: Pane) => { setPane(p); if (p !== "messages") setSide(p); };

  const s = steps[at], d = s.do, goal = worlds[at + 1], last = at === steps.length - 1, real = (x: string) => x.replace("{practiceKey}", key), notebook = w.files.find((f) => NOTEBOOK.test(f.name)), file = w.files.find((f) => f.name === open);
  const fix = d.type === "fix" ? d : undefined, choice = (d.type === "choose" || d.type === "fix") && pick !== null ? d.choices[pick] : undefined, ok = d.type === "choose" || d.type === "fix" ? !!choice?.go : isDone(s, w, goal);
  const cell = !ok && (d.type === "cell" || d.type === "edit") ? d.cell : 0, before = cell ? worlds[at].code[cell] || "" : "", want = cell ? goal.code[cell] : "", changed = !!cell && tidy(w.code[cell] || "") === tidy(want);
  /** The file that waits for a text, and that text. */
  const waits = ok ? undefined : d.type === "file" ? { name: d.file, text: d.text } : d.type === "newFile" && d.text && w.files.some((f) => f.name === d.name) ? { name: d.name, text: d.text } : undefined;
  const intro = at === 0 && !begun && !finished, needName = d.type === "newFile" && !ok && !waits && !intro, whole = d.type === "edit" && tidy(d.from) === tidy(before);
  /** The tower with something to do now. */
  const where: Pane = finished || intro || d.type === "choose" || (fix && !ok && !busy) ? "messages" : ok || busy ? "output"   : d.type === "ready" || clip || changed || naming !== null || wrong ? "work" : "messages";

  // Every tower scrolls by itself: to the cell of this step, to the new result, to Yai's help.
  useEffect(() => { const e = desk.current, a = target.current; if (e && a) e.scrollTop = Math.max(0, a.offsetTop - 64); }, [at, open, pane]);
  useEffect(() => { chat.current?.scrollTo({ top: 0 }); }, [at, finished]);
  useEffect(() => { if (!busy) result.current?.scrollTo({ top: 0 }); }, [at, busy, w.runs]);
  useEffect(() => { if (fix && pick !== null) document.querySelectorAll("[data-sim] [data-changed]").forEach((e) => { if ((e as HTMLElement).offsetParent) e.scrollIntoView({ block: "nearest" }); }); }, [pick]); // eslint-disable-line react-hooks/exhaustive-deps -- the changed lines come into sight
  useEffect(() => { if (!ran || busy) return; const h = [...document.querySelectorAll<HTMLElement>("[data-help]")].find((e) => e.offsetParent), timeout = window.setTimeout(() => h?.scrollIntoView({ block: "center" }), 60); return () => window.clearTimeout(timeout); }, [ran, busy, w.runs]);

  const copy = (x: string) => () => { setClip(x); setWrong(""); setSide("work"); window.setTimeout(() => setPane("work"), 450); }; // on a phone the student first sees that it is copied
  const make = (name: string) => {
    if (d.type !== "newFile") return;
    if (name.trim() !== d.name) return setWrong("name");
    setW(putFile(w, d.name, "")); setOpen(d.name); setNaming(null); setWrong(""); setClip(""); if (d.text) setPane("messages"); else show("output");
  };
  const fill = (x: string) => { if (!waits) return; if (tidy(x) !== tidy(real(waits.text))) return setWrong("code"); setW(putFile(w, waits.name, waits.text)); setWrong(""); show("output"); };
  const write = (x: string) => { setW(putCode(w, cell, x)); setWrong(""); };
  const run = (c: number) => {
    const code = tidy(w.code[c] || ""), mine = c === cell ? (code === tidy(want) ? want : d.type === "edit" && code === tidy(before) ? before : undefined) : w.code[c];
    if (mine === undefined) return setWrong("code");
    const to = runCell(putCode(w, c, mine), c, book);
    setWrong(""); setBusy(c); setSeen(c); show("output");
    timer.current = window.setTimeout(() => { setBusy(0); setRan(c); setW(to); }, to.outs[c]?.asks ? 1400 : to.outs[c]?.text ? 600 : 250);
  };
  const choose = (i: number) => { setPick(i); if (last && d.type === "choose" && d.choices[i].go) { setFinished(true); keep(steps.length); } };
  const repair = (i: number) => {
    if (!fix) return;
    const c = fix.choices[i], to = repaired(worlds[at], fix.show, c.out, c);
    setPick(i); setBusy(fix.show); setSeen(fix.show); show("output"); setW({ ...to, outs: Object.fromEntries(Object.entries(to.outs).map(([k, o]) => [k, +k === fix.show ? { ...o, text: w.outs[fix.show]?.text || "" } : o])) }); // the code changes at once, the result comes later
    timer.current = window.setTimeout(() => { setBusy(0); setW(to); }, 1400);
  };
  const go = () => { if (last) { setFinished(true); keep(steps.length); setPane("messages"); return; } keep(at + 1); fresh(); setAt(at + 1); setPane("messages"); setSide(steps[at + 1].do.type === "fix" ? "output" : "work"); const to = worlds[at + 1]; setW((v) => (["fix", "ready"].includes(steps[at + 1].do.type) ? to : v)); if (to.files.length && steps[at + 1].do.type === "fix") setSeen(lastRun(to)); };
  const asks = busy > 0 && (!!fix || !!book.shows[Object.keys(book.shows).find((k) => k.startsWith(`${busy}|${w.code[busy]}`)) || ""]?.asks);

  const paste = (onClick: () => void, all?: boolean) => <button type="button" data-paste onClick={onClick} className={`${SMALL} mt-2 ${RISE}`}><ClipboardPaste size={18} aria-hidden="true" />{t.of(all ? SIM.replace : SIM.paste)}</button>;
  const unknown = wrong === "code" && <div role="alert" data-unknown className={`mt-2 rounded-xl border border-s-link bg-s-card px-3.5 py-2 leading-snug ${RISE}`}><p className="flex gap-2.5"><YAI_FACE /><span className="min-w-0">{t.of(SIM.unknown)}</span></p>{cell > 0 && <button type="button" data-restore onClick={() => write(d.type === "edit" ? before : want)} className={`mt-1 min-h-[44px] font-semibold ${LINK}`}>{t.of(SIM.restore)}</button>}</div>;
  const late = d.type === "edit" && changed && ran === d.run[d.run.length - 1] && !busy; // ran the last cell, but not all before it
  const order = !ok && ((d.type === "edit" && changed && d.run.length > 1) || (d.type === "ready" && !intro)) && "run" in d && <p data-order className={`mt-3 font-semibold ${RISE}`}>{t.of(SIM.order).replace("{x}", d.run.map((x) => t.num(x)).join(", "))}</p>;
  const help = s.help && !ok && (wrong === "name" || late) && <p role="alert" data-help className={`mt-3 flex scroll-mb-4 gap-2.5 rounded-xl border border-s-link bg-s-card px-3.5 py-2.5 leading-snug ${RISE}`}><YAI_FACE /><span className="min-w-0">{wrong === "name" && <b className="block">{t.of(SIM.wrongName)}</b>}{t.of(s.help)}</span></p>;
  const quiz = view.quiz && !ticks.includes(`q${id}`) ? view.quiz : undefined, onward = () => { if (quiz) setAsking(true); else { if (!ticks.includes(view.tick)) toggle(view.tick, true); stage?.next(); } };
  const say = s.say[d.type === "newFile" && d.text && !needName ? 1 : 0] || s.say[0], more = d.type === "newFile" ? [] : s.say.slice(1), NEXT = <button type="button" data-onward onClick={go} className={`${PRIMARY} w-full justify-center`}>{t.w("caseNext")}</button>, FOOT = "shrink-0 border-t border-s-line bg-s-card p-3";

  /* ── 1: Yai tells ── */
  const messages = <>
    {!intro && <Progress part={`${t.of(s.stage.title)} · ${t.w("stepOf", at + 1, steps.length)}`} steps={steps.map((x, i) => t.w("stepOf", i + 1, steps.length))} at={at} done={ok || finished} />}
    <div ref={chat} data-chat className="min-h-0 flex-1 overflow-y-auto px-4 py-4">
      {intro && <div data-about className={RISE}><Msg from="yai" text={view.about!} t={t} />
        <button type="button" data-begin onClick={() => setBegun(true)} className={`${PRIMARY} mt-4`}>{t.w("tab1s")}</button>
        {view.portal && <p className="mt-4"><a href={view.portal} target="_blank" rel="noopener noreferrer" className={`inline-flex min-h-[44px] items-center gap-2 text-[16px] font-semibold ${LINK}`}>{t.w("portal")}<ExternalLink size={16} aria-hidden="true" className="shrink-0" /></a></p>}</div>}
      {intro ? null : finished ? <div data-end className={RISE}>
        {choice && !fix && <p data-then className="mb-3.5 rounded-xl border border-s-link bg-s-card px-4 py-2.5">{t.of(choice.then)}</p>}
        <div data-done><Msg from="yai" text={done} t={t} /></div>
        <h2 className="mt-5 text-[20px] font-semibold leading-snug">{t.w("remember")}</h2><ul data-remember className="mt-2 list-disc space-y-2 pl-5">{view.lesson.remember?.map((x) => <li key={x[0]}>{t.of(x)}</li>)}</ul>
        <button type="button" data-startagain onClick={() => { keep(0); setKey(newKey()); start(0); }} className={`mt-3 flex min-h-[44px] items-center gap-2 font-semibold ${LINK}`}><RotateCcw size={16} aria-hidden="true" />{t.of(SIM.again)}</button>
      </div> : <div key={`${s.id}-${say[0]}`} data-task className={RISE}>
        <Msg from="yai" text={say} t={t} fresh />{more.map((x) => <div key={x[0]} className="mt-3"><Msg from="yai" text={x} t={t} fresh /></div>)}
        {needName && d.type === "newFile" && <CopyBox key={`${s.id}-name`} t={t} text={d.name} onCopy={copy(d.name)} />}
        {waits && <CopyBox key={`${s.id}-text`} t={t} text={real(waits.text)} onCopy={copy(waits.text)} />}
        {!ok && d.type === "cell" && <CopyBox key={s.id} t={t} text={d.code} onCopy={copy(d.code)} />}
        {!ok && d.type === "edit" && <>{!whole && <><p className={`mt-4 ${LABEL} text-s-quiet`}>{t.of(SIM.change)}</p><p lang="en" data-from className="mt-1 break-words rounded-lg border-2 border-dashed border-s-field px-3 py-2 font-mono text-[15px]">{d.from}</p><p className={`-mb-3 mt-3 ${LABEL} text-s-quiet`}>{t.of(SIM.into)}</p></>}<CopyBox key={s.id} t={t} text={d.to} onCopy={copy(d.to)} /></>}
        {order}{help}
        {(d.type === "choose" || d.type === "fix") && <><div className="mt-3.5 space-y-2">{(d.choices as KeyChoice[]).map((x, i) => <button key={x.label[0]} type="button" data-choice={i} aria-pressed={pick === i} disabled={busy > 0 || (ok && pick !== i)} onClick={() => (fix ? repair(i) : choose(i))} className={`block min-h-[48px] w-full break-words rounded-xl border-2 bg-s-card px-4 py-2 text-left leading-snug disabled:border-s-line disabled:text-s-off-text ${FOCUS} ${pick === i ? "border-s-main font-semibold" : "border-s-field hover:border-s-main"}`}>{t.of(x.label)}</button>)}</div>
          <div role="status">{choice && !fix && <p key={pick} data-then className={`mt-3 rounded-xl border border-s-link bg-s-card px-4 py-2.5 ${RISE}`}>{t.of(choice.then)}</p>}</div></>}
        {ok && d.type !== "choose" && <p className="mt-4 flex items-center gap-2 font-semibold text-s-good-text"><Check size={20} aria-hidden="true" />{t.w("done")}</p>}
      </div>}
    </div>
    {finished ? <div className={FOOT}><button type="button" data-finish onClick={onward} className={`${PRIMARY} w-full justify-center`}>{t.w(quiz ? "fStart" : "next")}</button></div> : d.type === "choose" && ok && <div className={FOOT}>{NEXT}</div>}</>;

  /* ── 2: the student does it ── */
  const shownCells = fix ? fix.show : Math.max(cell, ...Object.keys(w.code).filter((c) => w.code[+c]).map(Number), 1) + 1, most = Math.max(...Object.keys(worlds[steps.length].code).map(Number));
  const work = <div ref={desk} data-editor className="relative min-h-0 flex-1 overflow-y-auto">
    <div className="sticky top-0 z-[5] flex flex-wrap items-center gap-x-1 bg-s-ink px-2 pt-1.5 text-s-on-ink">
      {!w.files.length && <Braces size={18} aria-hidden="true" className="mx-1.5 shrink-0" />}<span className="sr-only">{t.of(SIM.files)}</span>
      {w.files.map((f) => { const Icon = fileIcon(f.name), here = open === f.name, call = !here && ((!!cell && f === notebook) || waits?.name === f.name); return <button key={f.name} type="button" data-file={f.name} aria-pressed={here} onClick={() => { setOpen(f.name); setWrong(""); }} className={`inline-flex min-h-[44px] max-w-full items-center gap-1 rounded-t-lg px-2 font-mono text-[13px] min-[1440px]:px-2.5 min-[1440px]:text-[14px] ${FOCUS} focus-visible:!-outline-offset-2 ${here ? "bg-s-card font-bold text-s-text" : call ? "bg-s-main font-bold text-s-on-main" : "hover:underline"}`}><Icon size={16} aria-hidden="true" className="shrink-0" /><span lang="en" className="min-w-0 break-all text-left">{f.name}</span></button>; })}
      {lesson.files.map((f) => <span key={f} data-closed={f} className="inline-flex min-h-[44px] items-center gap-1 px-2 font-mono text-[13px] opacity-75"><Lock size={14} aria-hidden="true" className="shrink-0" /><span lang="en">{f}</span></span>)}
      {steps.slice(at).some((x) => x.do.type === "newFile") && <button type="button" data-newfile disabled={!needName} onClick={() => { setNaming(""); setWrong(""); }} className={`my-1 ml-auto inline-flex min-h-[40px] items-center gap-1.5 rounded-full px-3 text-[15px] font-bold leading-snug ${FOCUS} ${needName && naming === null ? "bg-s-main text-s-on-main" : "opacity-60"}`}><FilePlus2 size={17} aria-hidden="true" />{t.of(SIM.newFile)}</button>}
    </div>
    {naming !== null && needName && d.type === "newFile" && <form data-naming onSubmit={(e) => { e.preventDefault(); make(naming); }} className="border-b-2 border-s-main bg-s-warm p-3">
      <label className="block font-semibold leading-snug">{t.of(SIM.rename)}<input data-name autoFocus lang="en" value={naming} onChange={(e) => { setNaming(e.target.value); setWrong(""); }} spellCheck={false} autoCapitalize="off" autoCorrect="off" autoComplete="off" maxLength={60} className={`mt-1.5 block min-h-[44px] w-full rounded-lg border-2 border-s-field bg-s-card px-3 font-mono text-[16px] font-normal ${FOCUS}`} /></label>
      <div className="flex flex-wrap items-center gap-x-3">{clip === d.name && naming.trim() !== d.name && paste(() => { setNaming(d.name); setWrong(""); })}<button type="submit" data-make className={`${PRIMARY} mt-2 !min-h-[44px]`}>{t.of(SIM.make)}</button></div>
      <div className="min-[700px]:hidden">{help}</div>
    </form>}
    <div className="p-3 pb-8">
      {!file ? <p className="grid min-h-[190px] place-items-center text-s-quiet"><Braces size={52} strokeWidth={1.3} aria-hidden="true" /></p>
        : lesson.page ? <div data-page className="space-y-3">
          <h3 className="text-[19px] font-semibold leading-snug">{t.of(lesson.page.title)}</h3>
          <ol lang="en" className="space-y-2">{(w.code[lesson.page.cell].match(/"""([\s\S]*)"""/)?.[1] || "").split("\n").map((l) => { const fresh = fix && pick !== null && isNew(worlds[at].code[lesson.page!.cell].replace(/^.*?"""/, ""), l); return <li key={l} data-rule data-changed={fresh ? "" : undefined} className={`rounded-xl border-2 px-4 py-3 text-[18px] leading-snug ${fresh ? `border-s-main bg-s-warm font-semibold ${RISE}` : "border-s-line bg-s-soft"}`}>{l}</li>; })}</ol>
          {Object.keys(w.code).map(Number).filter((c) => c !== lesson.page!.cell).map((c) => <details key={c} className="rounded-xl border-2 border-s-line"><summary className={`min-h-[44px] cursor-pointer px-4 py-2 text-[15px] font-semibold text-s-quiet ${FOCUS}`}>{t.w("cell", c)}</summary><pre lang="en" data-code={c} className="whitespace-pre-wrap break-words px-4 pb-3 font-mono text-[13px] leading-[1.55]"><code>{w.code[c]}</code></pre></details>)}
        </div>
        : NOTEBOOK.test(file.name) ? <div className="space-y-4">{Array.from({ length: Math.min(most, shownCells) }, (_, i) => i + 1).map((c) => {
          const code = w.code[c] || "", now = c === cell, can = !ok && !intro && (d.type === "cell" || d.type === "edit" || d.type === "ready") && !busy && !!code.trim();
          return <div key={c} ref={now ? target : undefined} data-cell={c} className="grid grid-cols-[44px_minmax(0,1fr)] gap-x-2.5">
            <div className="text-center"><button type="button" data-run={c} disabled={!can} onClick={() => run(c)} aria-label={t.w("runCell", c)} title={t.w("runCell", c)} className={`grid h-11 w-11 place-items-center rounded-full ${FOCUS} ${can ? "bg-s-main text-s-on-main hover:bg-s-main-over" : "border-2 border-s-line text-s-off-text"}`}><Play size={19} fill="currentColor" aria-hidden="true" className="ml-0.5" /></button><span lang="en" data-runs className="mt-0.5 block font-mono text-[13px] text-s-quiet">[{busy === c || (fix && busy) ? "*" : fix ? c : w.outs[c]?.n ?? " "}]</span></div>
            <div className="min-w-0"><p className="text-[14px] font-semibold leading-snug text-s-quiet">{t.w("cell", c)}</p>
              <div className="mt-0.5">{now ? <Code cell={c} label={t.w("cell", c)} value={code} onChange={write} readOnly={busy > 0} /> : <pre lang="en" data-code={c} className="min-h-[38px] whitespace-pre-wrap break-words rounded-lg border-2 border-s-line bg-s-soft px-3 py-2 font-mono text-[14px] leading-[1.55]"><code>{!fix || pick === null ? code : code.split("\n").map((l, i) => <span key={i} data-changed={isNew(worlds[at].code[c], l) ? "" : undefined} className={`block min-h-[1.55em] ${isNew(worlds[at].code[c], l) ? MARK : ""}`}>{l}</span>)}</code></pre>}</div>
              {now && !changed && clip && ((d.type === "cell" && clip === d.code) || (d.type === "edit" && clip === d.to && tidy(code) === tidy(before))) && paste(() => write(want), whole)}
              {now && unknown}
            </div>
          </div>;
        })}</div>
        : <div ref={waits?.name === file.name ? target : undefined} data-text={file.name} tabIndex={waits?.name === file.name ? 0 : undefined} onPaste={(e) => { e.preventDefault(); fill(e.clipboardData.getData("text")); }} className={`min-h-[190px] rounded-lg p-3 ${waits?.name === file.name ? `border-2 border-dashed border-s-main ${FOCUS}` : ""}`}>
          {file.text && <pre lang="en" className="whitespace-pre-wrap break-all font-mono text-[15px] leading-[1.6]"><code>{real(file.text)}</code></pre>}
          {waits?.name === file.name && clip === waits.text && paste(() => fill(real(waits.text)))}
          {waits?.name === file.name && unknown}
        </div>}
    </div>
  </div>;

  /* ── 3: what comes out ── */
  /** On the phone: only the last answer; while there is an error, somebody is still writing. */
  const last2 = fix ? w.outs[fix.show]?.text || "" : s.phone?.text || s.shows?.[s.shows.length - 1].text || "", answer = fix && w.outs[fix.show]?.error ? "" : typeof last2 === "string" ? last2.split("\n").pop()!.replace(/^Claude: /, "") : t.of(last2), said = (x: string | Pair) => (typeof x === "string" ? x : t.of(x));
  const output = <><div ref={result} data-output className="min-h-0 flex-1 overflow-y-auto p-4 pb-8">
    {Object.keys(w.outs).length > 0 && !lesson.begin && <div role="group" aria-label={t.of(TOWERS.output)} className="mb-3 flex flex-wrap gap-1">{Object.keys(w.outs).map(Number).map((c) => <button key={c} type="button" data-result={c} aria-label={t.w("cell", c)} title={t.w("cell", c)} aria-pressed={seen === c} disabled={busy > 0} onClick={() => setSeen(c)} className={`min-h-[36px] min-w-[36px] rounded-full border-2 px-2 text-[15px] font-bold leading-none ${FOCUS} ${seen === c ? "border-s-ink bg-s-ink text-s-on-ink" : w.outs[c].error ? "border-s-bad-text bg-s-card text-s-bad-text" : "border-s-line bg-s-card hover:border-s-main"}`}>{seen === c ? t.w("cell", c) : t.num(c)}</button>)}</div>}
    {(!lesson.page || busy > 0) && <Output t={t} out={w.outs[seen]} busy={!busy ? "" : asks ? "asks" : "runs"} />}
    {(ok || fix) && !busy && (!finished || lesson.page) && d.type !== "choose" && <div key={`${s.id}-${pick}`} data-after className={RISE}>
      {s.phone && <figure data-phone={s.phone.who || s.phone.name![0]} className={lesson.page ? "" : "mt-4"}><figcaption className="mb-1.5 flex items-center justify-center gap-1.5 text-[15px] font-semibold leading-snug text-s-quiet"><Smartphone size={17} aria-hidden="true" />{t.of(s.phone.name || PHONE[s.phone.who!])}</figcaption>
        <div lang={lesson.page ? t.lang : "en"} className={`mx-auto space-y-2 border-[6px] border-s-ink bg-s-card px-3 ${lesson.page ? `max-w-[340px] rounded-[30px] py-6 text-[17px] ${t.km ? "leading-[1.7]" : "leading-snug"}` : "max-w-[290px] rounded-[26px] py-4 text-[15px] leading-snug"}`}><p className="ml-auto w-fit max-w-[88%] rounded-2xl rounded-br-md bg-s-link px-3 py-2 text-s-card">{said(s.phone.asked)}</p><p data-answer className="w-fit max-w-[88%] rounded-2xl rounded-bl-md border border-s-line bg-s-soft px-3 py-2">{answer === "" ? <span role="img" aria-label="…" className="flex gap-1 py-1.5">{[0, 1, 2].map((i) => <span key={i} className="h-2 w-2 rounded-full bg-s-quiet motion-safe:animate-pulse" style={{ animationDelay: `${i * 0.2}s` }} />)}</span> : answer}</p></div></figure>}
      {fix && choice && !finished && <p data-then role="status" className={`mt-4 rounded-xl border-2 px-3.5 py-2.5 ${ok ? "border-s-tick bg-s-good" : "border-s-link bg-s-card"}`}>{t.of(choice.then)}</p>}
      {s.see && <p data-see className="mt-4 flex items-start gap-2.5 rounded-xl border border-s-link bg-s-card px-3.5 py-2.5"><CircleCheck size={22} aria-hidden="true" className="mt-1 shrink-0 text-s-good-text" /><span className="min-w-0">{t.of(s.see)}</span></p>}
    </div>}
  </div>{ok && !busy && !finished && d.type !== "choose" && <div className={FOOT}>{NEXT}</div>}</>;

  const code = <div className="relative min-h-0 flex-1 overflow-y-auto"><CodeTower t={t} w={w} notes={notes} file={notebook?.name} old={fix && pick !== null ? worlds[at].code : undefined} /></div>;
  const name = (p: Pane, i: number) => `${t.num(i)}. ${t.of(TOWERS[p])}`;
  return (
    <div data-sim={s.id} className="flex h-full flex-col">
      <div className="min-h-0 flex-1">
        <Towers<Pane> code t={t} title={t.of(view.title)} back="/claude-exam/training" pane={pane} side={side} where={where} active={!finished} nextText={fix && choice && !ok ? t.w("chooseAgain") : t.of(TOWERS[where])} show={show} guide={!ok && !busy && !finished && !intro && pane === "work" ? <Guide text={late && s.help ? s.help : say} t={t}>{order}</Guide> : undefined} towers={[
          { id: "messages", name: name("messages", 1), Icon: MessageSquare, look: "bg-s-soft", body: messages }, { id: "work", name: `${t.num(2)}. ${t.of(SIM.place)}`, full: name("work", 2), Icon: SquarePen, look: "", body: work },
          { id: "output", name: name("output", 3), Icon: MonitorCheck, look: "bg-s-soft", body: output }, { id: "code", name: name("code", 4), Icon: Code2, look: "bg-s-card", body: code },
        ]} />
      </div>
      <p data-notreal lang={t.lang} className={`flex shrink-0 items-start gap-2 border-t-2 border-s-edge bg-s-warm px-4 py-1.5 text-[14px] font-semibold leading-snug ${t.km ? "!leading-[1.5]" : ""}`}><ShieldAlert size={17} aria-hidden="true" className="mt-px shrink-0 text-s-main" />{t.of(NOT_REAL)}</p>
      {asking && view.quiz && <QuizDialog t={t} quiz={view.quiz} onRight={() => answered(id)} onNext={() => { setAsking(false); stage?.next(); }} onClose={() => setAsking(false)} />}
    </div>
  );
}
