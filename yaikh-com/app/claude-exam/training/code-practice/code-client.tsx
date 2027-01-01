"use client";

/* The form of every lesson with code (Gamini, 2027-01-01): three towers. Left: Yai tells one small step. Middle: the student pastes it in a pretend editor
 * and runs it. Right: what comes out. Nothing runs and nothing is sent. In the secret file the student can only paste our line, so no real key gets in;
 * the practice key is made on the page and never saved. Kept on this device: only the number of the step. Below 1024 px the three stand one below the other. */
import { useContext, useEffect, useMemo, useRef, useState } from "react";
import { Braces, Check, CircleCheck, ClipboardPaste, ExternalLink, FileLock2, FilePlus2, FileText, Hand, type LucideIcon, MessageSquare, MonitorCheck, NotebookText, Play, RotateCcw, ShieldAlert, Smartphone } from "lucide-react";
import type { StudyLang } from "@/lib/exam-plan";
import { LABEL, RISE } from "../[lesson]/case-box";
import { CopyBox } from "../[lesson]/guide";
import { newKey } from "../[lesson]/key-practice";
import { viewOf } from "../lesson-view";
import { YAI_FACE } from "../people";
import QuizDialog from "../quiz";
import type { RequestLesson } from "../request-lesson";
import { FOCUS, LINK, PRIMARY, Stage, useStudyLang, useTicks, type Words } from "../shared";
import Output from "./output";
import { isDone, play, putCode, putFile, runCell, tidy, type World } from "./world";

const CELLS = [1, 2, 3, 4, 5], NOTEBOOK = /\.ipynb$/;
const fileIcon = (name: string) => (NOTEBOOK.test(name) ? NotebookText : name === ".env" ? FileLock2 : FileText);
const SMALL = `inline-flex min-h-[44px] items-center gap-2 rounded-full border-2 border-s-main bg-s-card px-4 py-1 text-[16px] font-bold leading-snug ${FOCUS}`;

/** The code of the open cell. It grows with its text. */
function Code({ cell, label, value, onChange, readOnly }: { cell: number; label: string; value: string; onChange: (x: string) => void; readOnly: boolean }) {
  const box = useRef<HTMLTextAreaElement>(null);
  useEffect(() => { const e = box.current; if (!e) return; const fit = () => { e.style.height = "0"; e.style.height = `${e.scrollHeight + 4}px`; }; fit(); window.addEventListener("resize", fit); return () => window.removeEventListener("resize", fit); }, [value]);
  return <textarea ref={box} data-code={cell} lang="en" aria-label={label} rows={1} value={value} readOnly={readOnly} onChange={(e) => onChange(e.target.value)} spellCheck={false} autoCapitalize="off" autoCorrect="off" autoComplete="off" className={`block w-full resize-none overflow-hidden rounded-lg border-2 border-s-main bg-s-card px-3 py-2 font-mono text-[14px] leading-[1.55] max-lg:text-[16px] ${FOCUS}`} />;
}

/** One tower: its name on top, and its own scrolling on a laptop. */
function Tower({ n, name, Icon, look, children, box }: { n: string; name: string; Icon: LucideIcon; look: string; children: React.ReactNode; box?: React.RefObject<HTMLDivElement> }) {
  return (
    <section data-code-tower={n} aria-label={name} className={`flex min-w-0 scroll-mt-[72px] flex-col max-lg:border-b-8 max-lg:border-s-page lg:min-h-0 lg:border-l lg:border-s-line lg:first:border-l-0 ${look}`}>
      <h2 className="flex min-h-[44px] shrink-0 items-center gap-2 border-b-[3px] border-s-main px-4 text-[16px] font-bold leading-snug"><Icon size={18} aria-hidden="true" className="shrink-0 text-s-link" />{name}</h2>
      <div ref={box} data-scroll className="relative min-h-0 flex-1 lg:overflow-y-auto lg:overscroll-contain">{children}</div>
    </section>
  );
}

export default function CodePractice({ id, no, lang, lesson }: { /** The number of Anthropic's lesson. */ id: string; no: string; lang: StudyLang; lesson: RequestLesson }) {
  const { labels: L, notReal, stages, done } = lesson, store = `request-${no}`, view = useMemo(() => viewOf(id)!, [id]);
  const t = useStudyLang(lang), { ticks, answered, toggle } = useTicks([]), stageTools = useContext(Stage), [asking, setAsking] = useState(false);
  const steps = useMemo(() => stages.flatMap((g) => g.steps.map((s) => ({ ...s, stage: g }))), [stages]), { worlds, book } = useMemo(() => play(steps), [steps]);
  const [at, setAt] = useState(0), [w, setW] = useState<World>(worlds[0]), [open, setOpen] = useState(""), [key, setKey] = useState("PRACTICE-KEY");
  const [clip, setClip] = useState(""), [naming, setNaming] = useState<string | null>(null), [wrong, setWrong] = useState<"" | "name" | "code">(""), [pick, setPick] = useState<number | null>(null), [busy, setBusy] = useState(0), [seen, setSeen] = useState(0), [ran, setRan] = useState(0), [finished, setFinished] = useState(false);
  const box = useRef<HTMLDivElement>(null), chat = useRef<HTMLDivElement>(null), desk = useRef<HTMLDivElement>(null), side = useRef<HTMLDivElement>(null), target = useRef<HTMLDivElement>(null), timer = useRef(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const start = (n: number) => { const i = Math.min(n, steps.length - 1); setAt(i); setW(worlds[n]); setOpen(worlds[n].files[0]?.name || ""); setFinished(n === steps.length); setClip(""); setNaming(null); setWrong(""); setPick(n === steps.length ? pickOf(i) : null); setRan(0); setSeen(lastRun(worlds[n])); };
  const lastRun = (x: World) => CELLS.reduce((a, c) => ((x.outs[c]?.n || 0) > (x.outs[a]?.n || 0) ? c : a), 0);
  const pickOf = (i: number) => { const d = steps[i].do; return d.type === "choose" ? d.choices.findIndex((x) => x.go) : null; };
  useEffect(() => { setKey(newKey()); try { const n = Number(localStorage.getItem(store)); if (Number.isInteger(n) && n > 0 && n <= steps.length) start(n); } catch { /* start new */ } /* only once */ }, [store]); // eslint-disable-line react-hooks/exhaustive-deps
  const keep = (n: number) => { try { localStorage.setItem(store, String(n)); } catch { /* not remembered */ } };

  const s = steps[at], d = s.do, goal = worlds[at + 1], real = (x: string) => x.replace("{practiceKey}", key), book1 = w.files.find((f) => NOTEBOOK.test(f.name)), file = w.files.find((f) => f.name === open);
  const choice = d.type === "choose" && pick !== null ? d.choices[pick] : undefined, ok = d.type === "choose" ? !!choice?.go : isDone(s, w, goal), last = at === steps.length - 1;
  const cell = !ok && (d.type === "cell" || d.type === "edit") ? d.cell : 0, before = cell ? worlds[at].code[cell] || "" : "", want = cell ? goal.code[cell] : "";
  const changed = !!cell && tidy(w.code[cell] || "") === tidy(want);
  /** The file that waits for a text, and that text. */
  const waits = ok ? undefined : d.type === "file" ? { name: d.file, text: d.text } : d.type === "newFile" && d.text && w.files.some((f) => f.name === d.name) ? { name: d.name, text: d.text } : undefined;
  const needName = d.type === "newFile" && !ok && !waits;
  const isPhone = () => window.matchMedia("(max-width: 1023px)").matches;

  // On a laptop every tower scrolls by itself; on a phone the page does, and it goes to where something happens.
  const see = (x: Element | null | undefined, block: ScrollLogicalPosition = "start") => window.setTimeout(() => x?.scrollIntoView({ block }), 60);
  useEffect(() => { const e = desk.current, a = target.current; if (e && a && !isPhone()) e.scrollTop = Math.max(0, a.offsetTop - 64); }, [at, open]);
  useEffect(() => { if (!ran || busy) return; side.current?.scrollTo({ top: 0 }); }, [ran, busy, w.runs]);
  // Yai helps: on a laptop in the left tower, on a phone under the cells.
  useEffect(() => { if (!ran || busy) return; const h = [...(box.current?.querySelectorAll("[data-help]") || [])].find((e) => (e as HTMLElement).offsetParent); if (h) { const id = see(h, isPhone() ? "center" : "nearest"); return () => window.clearTimeout(id); } }, [ran, busy, w.runs]); // eslint-disable-line react-hooks/exhaustive-deps

  const copy = (x: string) => () => { setClip(x); setWrong(""); if (isPhone()) see(target.current || desk.current?.closest("section"), target.current ? "center" : "start"); };
  const make = (name: string) => {
    if (d.type !== "newFile") return;
    if (name.trim() !== d.name) return setWrong("name");
    setW(putFile(w, d.name, "")); setOpen(d.name); setNaming(null); setWrong("");
    if (isPhone()) see(d.text ? chat.current?.querySelector("[data-task]") : side.current?.querySelector("[data-after]"), "center");
  };
  const fill = (x: string) => { if (!waits) return; if (tidy(x) !== tidy(real(waits.text))) return setWrong("code"); setW(putFile(w, waits.name, waits.text)); setWrong(""); if (isPhone()) see(side.current?.closest("section")); };
  const write = (x: string) => { setW(putCode(w, cell, x)); setWrong(""); };
  const run = (c: number) => {
    const code = tidy(w.code[c] || "");
    if (c === cell && code !== tidy(want) && (d.type === "cell" || code !== tidy(before))) return setWrong("code");
    setWrong(""); setBusy(c); setSeen(c);
    if (isPhone()) see(side.current?.closest("section"));
    timer.current = window.setTimeout(() => { setBusy(0); setRan(c); setW((v) => runCell(c === cell ? putCode(v, c, code === tidy(want) ? want : before) : v, c, book)); }, c === 4 ? 1400 : c === 1 ? 700 : 150);
  };
  const choose = (i: number) => { setPick(i); if (last && d.type === "choose" && d.choices[i].go) { setFinished(true); keep(steps.length); } };
  const go = () => { keep(at + 1); setAt(at + 1); setClip(""); setWrong(""); setPick(null); setRan(0); setNaming(null); chat.current?.scrollTo({ top: 0 }); side.current?.scrollTo({ top: 0 }); if (isPhone()) box.current?.scrollTo({ top: 0 }); };

  const paste = (onClick: () => void) => <button type="button" data-paste onClick={onClick} className={`${SMALL} mt-2 ${RISE}`}><ClipboardPaste size={18} aria-hidden="true" />{t.of(L.paste)}</button>;
  const unknown = wrong === "code" && <div role="alert" data-unknown className={`mt-2 rounded-xl border border-s-link bg-s-card px-3.5 py-2 leading-snug ${RISE}`}><p className="flex gap-2.5"><YAI_FACE /><span className="min-w-0">{t.of(L.unknown)}</span></p>{cell > 0 && <button type="button" data-restore onClick={() => write(d.type === "edit" ? before : want)} className={`mt-1 min-h-[44px] font-semibold ${LINK}`}>{t.of(L.restore)}</button>}</div>;
  const help = s.help && !ok && (wrong === "name" || (d.type === "edit" && changed && ran === d.run[d.run.length - 1] && w.outs[ran])) && <p role="alert" data-help className={`mt-3 scroll-mb-4 flex gap-2.5 rounded-xl border border-s-link bg-s-card px-3.5 py-2.5 leading-snug ${RISE}`}><YAI_FACE /><span className="min-w-0">{wrong === "name" && <b className="block">{t.of(L.wrongName)}</b>}{t.of(s.help)}</span></p>;
  const order = !ok && d.type === "edit" && changed && <p data-order className={`mt-3 font-semibold ${RISE}`}>{t.of(L.order).replace("{x}", d.run.map(t.num).join(", "))}</p>;
  const asked = w.code[4]?.match(/A customer asks: ([^"]+)"/)?.[1];
  const quiz = view.quiz && !ticks.includes(`q${id}`) ? view.quiz : undefined, onward = () => { if (quiz) setAsking(true); else { if (!ticks.includes(view.tick)) toggle(view.tick, true); stageTools?.next(); } };
  const [, number, title] = t.of(s.stage.title).match(/^(\S+)\.\s*(.+)$/)!, NEXT = <button type="button" data-onward onClick={go} className={`${PRIMARY} mt-4`}>{t.w("caseNext")}</button>;
  const said = (x: string) => <span className={`min-w-0 ${t.km ? "leading-[1.65]" : ""}`}>{x}</span>;
  return (
    <div ref={box} data-request={s.id} lang={t.lang} className="flex h-full flex-col max-lg:block max-lg:overflow-y-auto">
      <p data-notreal className="sticky top-0 z-10 flex shrink-0 items-start gap-2.5 border-b-2 border-s-edge bg-s-warm px-4 py-1.5 text-[15px] font-semibold leading-snug"><ShieldAlert size={19} aria-hidden="true" className="mt-px shrink-0 text-s-main" />{t.of(notReal)}</p>
      <div className="grid min-h-0 flex-1 lg:grid-cols-[minmax(0,4.2fr)_minmax(0,6fr)_minmax(0,5fr)]">
        <Tower n="tell" name={t.of(lesson.towers[0])} Icon={MessageSquare} look="bg-s-warm" box={chat}>
          <div className="p-4 pb-8">
            <div className="flex items-center gap-2.5"><b aria-hidden="true" className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-s-main text-[20px] leading-none text-s-on-main">{number}</b><h3 className="min-w-0 flex-1 text-[19px] font-semibold leading-snug"><span className="sr-only">{t.of(s.stage.title)}</span><span aria-hidden="true">{title}</span></h3><span className="shrink-0 text-[14px] font-semibold text-s-quiet">{t.w("stepOf", at + 1, steps.length)}</span></div>
            <div aria-hidden="true" className="mt-3 flex gap-1">{steps.map((x, i) => <span key={x.id} className={`h-1.5 flex-1 rounded-full ${i < at || finished ? "bg-s-tick" : i === at ? "bg-s-main" : "bg-s-line"}`} />)}</div>
            {at === 0 && <div data-about className="mt-4"><p className="max-lg:hidden">{t.of(view.about!)}</p><p className="lg:hidden">{t.of(lesson.aboutPhone)}</p>{view.portal && <p className="mt-1"><a href={view.portal} target="_blank" rel="noopener noreferrer" className={`inline-flex min-h-[44px] items-center gap-2 text-[16px] font-semibold ${LINK}`}>{t.w("portal")}<ExternalLink size={16} aria-hidden="true" className="shrink-0" /></a></p>}</div>}
            {finished ? <div data-end className={`mt-5 ${RISE}`}>
              <p data-done className="flex items-start gap-2.5 text-[19px] font-semibold leading-snug"><CircleCheck size={26} aria-hidden="true" className="mt-0.5 shrink-0 text-s-good-text" />{said(t.of(done))}</p>
              {choice && <p data-then className="mt-3 rounded-xl border border-s-link bg-s-card px-4 py-2.5">{t.of(choice.then)}</p>}
              <h3 className="mt-5 text-[19px] font-semibold leading-snug">{t.w("remember")}</h3><ul data-remember className="mt-2 list-disc space-y-2 pl-5">{view.lesson.remember?.map((x) => <li key={x[0]}>{t.of(x)}</li>)}</ul>
              <button type="button" data-finish onClick={onward} className={`${PRIMARY} mt-5`}>{t.w(quiz ? "fStart" : "next")}</button>
              <button type="button" data-startagain onClick={() => { keep(0); setKey(newKey()); start(0); }} className={`mt-2 flex min-h-[44px] items-center gap-2 font-semibold ${LINK}`}><RotateCcw size={16} aria-hidden="true" />{t.of(L.again)}</button>
            </div> : <div key={s.id} data-task className={`mt-5 scroll-mt-16 ${RISE}`}>
              {s.say.slice(0, d.type === "newFile" && d.text && needName ? 1 : undefined).map((x, i) => <p key={x[0]} className={`flex items-start gap-2.5 text-[19px] font-semibold leading-snug ${i ? "mt-3" : ""}`}><YAI_FACE />{s.sayPhone ? <><span className="min-w-0 max-lg:hidden">{t.of(x)}</span><span className="min-w-0 lg:hidden">{t.of(s.sayPhone[i])}</span></> : said(t.of(x))}</p>)}
              {needName && d.type === "newFile" && <CopyBox key={`${s.id}-name`} t={t} text={d.name} onCopy={copy(d.name)} />}
              {waits && <CopyBox key={`${s.id}-text`} t={t} text={real(waits.text)} onCopy={copy(waits.text)} />}
              {!ok && d.type === "cell" && <CopyBox key={s.id} t={t} text={d.code} onCopy={copy(d.code)} />}
              {!ok && d.type === "edit" && <><p className={`mt-4 ${LABEL} text-s-quiet`}>{t.of(L.change)}</p><p lang="en" data-from className="mt-1 break-words rounded-lg border-2 border-dashed border-s-field px-3 py-2 font-mono text-[15px]">{d.from}</p><p className={`mt-3 ${LABEL} text-s-quiet`}>{t.of(L.into)}</p><div className="-mt-3"><CopyBox key={s.id} t={t} text={d.to} onCopy={copy(d.to)} /></div></>}
              {d.type === "edit" ? <div className="max-lg:hidden">{order}{help}</div> : help}
              {d.type === "choose" && <><div className="mt-3 space-y-2">{d.choices.map((x, i) => <button key={x.label[0]} type="button" data-choice={i} aria-pressed={pick === i} disabled={ok && pick !== i} onClick={() => choose(i)} className={`block min-h-[48px] w-full break-words rounded-xl border-2 bg-s-card px-4 py-2 text-left leading-snug disabled:border-s-line disabled:text-s-off-text ${FOCUS} ${pick === i ? "border-s-main font-semibold" : "border-s-field hover:border-s-main"}`}>{t.of(x.label)}</button>)}</div>
                <div role="status">{choice && <p key={pick} data-then className={`mt-3 rounded-xl border border-s-link bg-s-card px-4 py-2.5 ${RISE}`}>{t.of(choice.then)}</p>}</div>{ok && NEXT}</>}
              {ok && d.type !== "choose" && <p className="mt-4 flex items-center gap-2 font-semibold text-s-good-text max-lg:hidden"><Check size={20} aria-hidden="true" />{t.w("done")}</p>}
            </div>}
          </div>
        </Tower>

        <Tower n="do" name={t.of(lesson.towers[1])} Icon={Hand} look="bg-s-card" box={desk}>
          <div className="top-0 z-[5] flex flex-wrap items-center gap-x-1 gap-y-1 bg-s-ink lg:sticky px-2 pt-1.5 text-s-on-ink">
            <Braces size={18} aria-hidden="true" className="mx-1.5 shrink-0" /><span className="sr-only">{t.of(L.files)}</span>
            {w.files.map((f) => { const Icon = fileIcon(f.name), here = open === f.name, call = !here && ((!!cell && f === book1) || waits?.name === f.name); return <button key={f.name} type="button" data-file={f.name} aria-pressed={here} onClick={() => { setOpen(f.name); setWrong(""); }} className={`inline-flex min-h-[44px] max-w-full items-center gap-1.5 rounded-t-lg px-2.5 font-mono text-[14px] ${FOCUS} focus-visible:!-outline-offset-2 ${here ? "bg-s-card font-bold text-s-text" : call ? "bg-s-main font-bold text-s-on-main" : "hover:underline"}`}><Icon size={16} aria-hidden="true" className="shrink-0" /><span lang="en" className="min-w-0 break-all text-left">{f.name}</span></button>; })}
            {steps.slice(at).some((x) => x.do.type === "newFile") && <button type="button" data-newfile disabled={!needName} onClick={() => { setNaming(""); setWrong(""); }} className={`my-1 ml-auto inline-flex min-h-[40px] items-center gap-1.5 rounded-full px-3 text-[15px] font-bold leading-snug ${FOCUS} ${needName && naming === null ? "bg-s-main text-s-on-main" : "opacity-60"}`}><FilePlus2 size={17} aria-hidden="true" />{t.of(L.newFile)}</button>}
          </div>
          {naming !== null && needName && d.type === "newFile" && <form ref={target as unknown as React.RefObject<HTMLFormElement>} data-naming onSubmit={(e) => { e.preventDefault(); make(naming); }} className="border-b-2 border-s-main bg-s-warm p-3">
            <label className="block font-semibold leading-snug">{t.of(L.rename)}<input data-name autoFocus lang="en" value={naming} onChange={(e) => { setNaming(e.target.value); setWrong(""); }} spellCheck={false} autoCapitalize="off" autoCorrect="off" autoComplete="off" maxLength={60} className={`mt-1.5 block min-h-[44px] w-full rounded-lg border-2 border-s-field bg-s-card px-3 font-mono text-[16px] font-normal ${FOCUS}`} /></label>
            <div className="flex flex-wrap items-center gap-x-3">{clip === d.name && naming.trim() !== d.name && paste(() => { setNaming(d.name); setWrong(""); })}<button type="submit" data-make className={`${PRIMARY} mt-2 !min-h-[44px]`}>{t.of(L.make)}</button></div>
          </form>}
          <div data-desk className="p-3 pb-8">
            {!file ? <p className="grid min-h-[190px] place-items-center text-s-quiet"><Braces size={52} strokeWidth={1.3} aria-hidden="true" /></p>
              : NOTEBOOK.test(file.name) ? <div className="space-y-4">{CELLS.map((c) => {
                const code = w.code[c] || "", out = w.outs[c], now = c === cell, can = !ok && (d.type === "cell" || d.type === "edit") && !busy && !!code.trim();
                return <div key={c} ref={now ? target : undefined} data-cell={c} className="grid grid-cols-[44px_minmax(0,1fr)] gap-x-2.5">
                  <div className="text-center"><button type="button" data-run={c} disabled={!can} onClick={() => run(c)} aria-label={t.w("runCell", c)} title={t.w("runCell", c)} className={`grid h-11 w-11 place-items-center rounded-full ${FOCUS} ${can ? "bg-s-main text-s-on-main hover:bg-s-main-over" : "border-2 border-s-line text-s-off-text"}`}><Play size={19} fill="currentColor" aria-hidden="true" className="ml-0.5" /></button><span lang="en" data-count className="mt-0.5 block font-mono text-[13px] text-s-quiet">[{busy === c ? "*" : out?.n ?? " "}]</span></div>
                  <div className="min-w-0"><p className="text-[14px] font-semibold leading-snug text-s-quiet">{t.w("cell", c)}</p>
                    <div className="mt-0.5">{now ? <Code cell={c} label={t.w("cell", c)} value={code} onChange={write} readOnly={busy > 0} /> : <pre lang="en" data-code={c} className="min-h-[38px] whitespace-pre-wrap break-words rounded-lg border-2 border-s-line bg-s-soft px-3 py-2 font-mono text-[14px] leading-[1.55]"><code>{code}</code></pre>}</div>
                    {now && !changed && clip && ((d.type === "cell" && clip === d.code) || (d.type === "edit" && clip === d.to && tidy(code) === tidy(before))) && paste(() => write(want))}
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
          {d.type === "edit" && !ok && <div data-hints className="scroll-mb-24 px-3 pb-4 lg:hidden">{order}{help}</div>}
        </Tower>

        <Tower n="out" name={t.of(lesson.towers[2])} Icon={MonitorCheck} look="bg-s-soft" box={side}>
          <div className="p-4 pb-8">
            {Object.keys(w.outs).length > 0 && <div role="group" aria-label={t.of(lesson.towers[2])} className="mb-3 flex flex-wrap gap-1">{CELLS.filter((c) => w.outs[c]).map((c) => <button key={c} type="button" data-result={c} aria-pressed={seen === c} disabled={busy > 0} onClick={() => setSeen(c)} className={`min-h-[40px] rounded-full border-2 px-2.5 text-[15px] font-bold leading-none min-[1440px]:px-3.5 ${FOCUS} ${seen === c ? "border-s-ink bg-s-ink text-s-on-ink" : w.outs[c].error ? "border-s-bad-text bg-s-card text-s-bad-text" : "border-s-line bg-s-card hover:border-s-main"}`}>{t.w("cell", c)}</button>)}</div>}
            <Output t={t} lesson={lesson} out={w.outs[seen]} busy={busy} />
            {ok && !busy && d.type !== "choose" && <div data-after className={`scroll-mt-20 ${RISE}`}>
              {s.phone && w.outs[5] && <figure data-malis className="mt-4"><figcaption className="mb-1.5 flex items-center justify-center gap-1.5 text-[15px] font-semibold leading-snug text-s-quiet"><Smartphone size={17} aria-hidden="true" />{t.of(L.phone)}</figcaption>
                <div lang="en" className="mx-auto max-w-[290px] space-y-2 rounded-[26px] border-[6px] border-s-ink bg-s-card px-3 py-4 text-[15px] leading-snug"><p className="ml-7 w-fit justify-self-end rounded-2xl rounded-br-md bg-s-link px-3 py-2 text-s-card">{asked}</p><p data-answer className="mr-5 w-fit rounded-2xl rounded-bl-md border border-s-line bg-s-soft px-3 py-2">{w.outs[5].text}</p></div></figure>}
              {s.see && <p data-see className="mt-4 flex items-start gap-2.5 rounded-xl border border-s-link bg-s-card px-3.5 py-2.5"><CircleCheck size={22} aria-hidden="true" className="mt-1 shrink-0 text-s-good-text" /><span className="min-w-0">{t.of(s.see)}</span></p>}
              {NEXT}
            </div>}
          </div>
        </Tower>
      </div>
      {asking && view.quiz && <QuizDialog t={t} quiz={view.quiz} onRight={() => answered(id)} onNext={() => { setAsking(false); stageTools?.next(); }} onClose={() => setAsking(false)} />}
    </div>
  );
}
