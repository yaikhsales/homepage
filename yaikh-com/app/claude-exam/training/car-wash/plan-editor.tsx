"use client";

/* Tower 2, "Your plan": the student makes it, part by part, and can change every part at any time. No answer is right or wrong here. */
import { useState } from "react";
import { ArrowDown, ArrowUp, Bot, Check, ChevronDown, CircleAlert, CircleHelp, Code2, Handshake, Grid3x3, Lightbulb, ListChecks, Lock, type LucideIcon, Minus, Monitor, NotebookPen, Plus, Rocket, Smartphone, Tablet, ThumbsUp, UserRound, Wrench, X } from "lucide-react";
import type { Pair } from "@/lib/exam-training";
import { YAI_FACE as YaiFace } from "../people";
import { FOCUS, type Words } from "../shared";
import { Dot, FACE } from "./car-wash-app";
import { CAR_WASH, type Person, type Place, type Who } from "./content";
import { PERSONS, type Plan, upgradeKey } from "./night";
import type { OwnProject, Upgrade } from "./saved-plans";
import { SAY } from "./words";

export type Made = Plan & { /** Numbers = prepared questions, texts = the student's own. */ asked: (number | string)[]; /** What the live AI answered, as Rithy, to an own question. */ replies: Record<string, string>; goal: string; ups: Record<string, Upgrade>; own: OwnProject; /** Which of Yai's questions about the own project is open. */ q: number };
export type Section = 1 | 2 | 3 | 5 | 6;
const { part1: P1, part2: P2, part3: P3, part4: P4, part5: P5, own: OWN, people: PEOPLE } = CAR_WASH;
const TOOL: Record<string, LucideIcon> = { phone: Smartphone, kiosk: Monitor, tablet: Tablet, keyBox: Grid3x3, locker: Lock, ai: Bot, code: Code2 }, HELPER: Record<string, LucideIcon> = { together: Handshake, agent: Bot, code: Code2, nobody: Minus };
const idOf = (w: Who) => (typeof w === "string" ? w : w.id), H = "text-[17px] font-bold leading-snug", CARD = "rounded-xl border-2 bg-s-card";
const CHIP = (on: boolean) => `min-h-[44px] rounded-xl border-2 px-3 py-1.5 text-left text-[16px] font-semibold leading-snug ${FOCUS} ${on ? "border-s-link bg-s-soft" : "border-s-line bg-s-card hover:border-s-field"}`;

export const YaiAsks = ({ t, text }: { t: Words; text: Pair }) => <p data-yai className="flex gap-2.5 rounded-xl border border-s-link bg-s-card px-3 py-2"><YaiFace /><span className="min-w-0">{t.of(text)}</span></p>;
export const nameOf = (t: Words, who?: string) => { const w = P3.who.find((x) => idOf(x) === who); return w && t.of(typeof w === "string" ? PEOPLE[w].name : w.text); };

/** One name for a job. AI and normal code wait until the student has chosen them as a tool. */
function WhoList({ t, tools, value, onPick }: { t: Words; tools: string[]; value?: string; onPick: (x: string) => void }) {
  const locked = P3.who.some((w) => typeof w !== "string" && w.needsTool && !tools.includes(w.needsTool));
  return <>
    <div role="group" aria-label={t.of(SAY.who)} className="grid grid-cols-2 gap-2">{P3.who.map((w) => {
      const id = idOf(w), Icon = HELPER[id], off = typeof w !== "string" && !!w.needsTool && !tools.includes(w.needsTool);
      return <button key={id} type="button" data-who={id} disabled={off} aria-pressed={value === id} onClick={() => onPick(id)} className={`${CHIP(value === id)} flex items-center gap-2 disabled:cursor-default disabled:border-dashed disabled:bg-s-soft disabled:text-s-off-text`}>
        {typeof w === "string" ? <Dot of={w} /> : off ? <Lock size={18} aria-hidden="true" className="shrink-0" /> : <Icon size={20} aria-hidden="true" className="shrink-0 text-s-link" />}
        <span className="min-w-0">{typeof w === "string" ? <>{t.of(PEOPLE[w].name)}<span className="block text-[13px] font-normal text-s-quiet">{t.of(PEOPLE[w].role)}</span></> : t.of(w.text)}</span></button>; })}</div>
    {locked && <p className="mt-2 flex gap-2 text-[15px] leading-snug text-s-quiet"><Lock size={16} aria-hidden="true" className="mt-0.5 shrink-0" />{t.of(SAY.lock)}</p>}
  </>;
}

const Row = ({ id, open, title, value, onClick, children }: { id: string; open: boolean; title: string; value?: React.ReactNode; onClick: () => void; children: React.ReactNode }) => (
  <li data-row={id} className={`${CARD} ${open ? "border-s-edge" : "border-s-line"}`}>
    <button type="button" aria-expanded={open} onClick={onClick} className={`flex min-h-[52px] w-full items-center gap-2 rounded-[10px] px-3 py-2 text-left ${FOCUS}`}><span className="min-w-0 flex-1"><span className="block font-semibold leading-snug">{title}</span>{value && <span className="mt-0.5 block text-[15px] font-bold leading-snug text-s-link">{value}</span>}</span><ChevronDown size={20} aria-hidden="true" className={`shrink-0 ${open ? "rotate-180" : ""}`} /></button>
    {open && <div className="space-y-4 px-3 pb-3 pt-1">{children}</div>}
  </li>
);

function Process({ t, s, set, known }: { t: Words; s: Made; set: (c: Partial<Made>) => void; known: boolean }) {
  const [drag, setDrag] = useState<string>(), steps = P1.order.steps, text = (id: string) => t.of(steps.find((x) => x.id === id)!.text);
  const move = (id: string, to: number) => { const rest = s.order.filter((x) => x !== id); rest.splice(Math.max(0, Math.min(rest.length, to)), 0, id); set({ order: rest }); };
  const small = `grid h-11 w-9 shrink-0 place-items-center rounded-lg text-s-link hover:bg-s-soft disabled:text-s-off-text ${FOCUS}`;
  return <>
    {known && <section><h3 className={H}>{t.of(P1.known)}</h3>
      {s.asked.length ? <ul className="mt-2 space-y-2">{s.asked.map((a) => <li key={a} data-known className="flex gap-2.5 rounded-lg bg-s-soft px-3 py-2">{typeof a === "number" ? <><Check size={19} aria-hidden="true" className="mt-1 shrink-0 text-s-good-text" />{t.of(P1.questions[a].rithy)}</> : <><NotebookPen size={18} aria-hidden="true" className="mt-1 shrink-0 text-s-main" /><span className="min-w-0 break-words">{a}{s.replies[a] && <span className="mt-0.5 block font-semibold">{s.replies[a]}</span>}</span></>}</li>)}</ul> : <p className="mt-1 text-s-quiet">{t.of(SAY.nothingYet)}</p>}
    </section>}
    <section><label className={H} htmlFor="goal">{t.of(P1.goal.task)}</label>
      <textarea id="goal" rows={2} maxLength={200} value={s.goal} onChange={(e) => set({ goal: e.target.value })} className={`mt-2 block w-full resize-none rounded-xl border-2 border-s-field px-3 py-2 ${FOCUS} ${t.km ? "leading-[1.8]" : ""}`} />
      {s.goal.trim().length > 5 && !/[0-9០-៩]/.test(s.goal) && <div className="mt-2"><YaiAsks t={t} text={P1.goal.yai} /></div>}
    </section>
    <section><h3 className={H}>{t.of(P1.order.task)}</h3>
      <ol className="mt-2 space-y-2">{s.order.map((id, i) => (
        <li key={id} data-step={id} draggable onDragStart={(e) => { setDrag(id); e.dataTransfer.effectAllowed = "move"; e.dataTransfer.setData("text/plain", id); }} onDragEnd={() => setDrag(undefined)} onDragOver={(e) => { if (drag) { e.preventDefault(); if (drag !== id) move(drag, i); } }} onDrop={(e) => e.preventDefault()}
          className={`flex cursor-grab items-center gap-1 rounded-xl border-2 bg-s-card py-1 pl-2.5 pr-1 ${drag === id ? "border-s-edge opacity-60" : "border-s-field"}`}><span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-s-ink text-[15px] font-bold leading-none text-s-on-ink">{t.num(i + 1)}</span><span className="min-w-0 flex-1 px-1.5 font-semibold leading-snug">{text(id)}</span>
          <button type="button" aria-label={`${t.of(SAY.up)}: ${text(id)}`} disabled={!i} onClick={() => move(id, i - 1)} className={small}><ArrowUp size={19} aria-hidden="true" /></button><button type="button" aria-label={`${t.of(SAY.down)}: ${text(id)}`} disabled={i === s.order.length - 1} onClick={() => move(id, i + 1)} className={small}><ArrowDown size={19} aria-hidden="true" /></button><button type="button" aria-label={`${t.of(SAY.remove)}: ${text(id)}`} onClick={() => set({ order: s.order.filter((x) => x !== id) })} className={small}><X size={19} aria-hidden="true" /></button></li>
      ))}</ol>
      {s.order.length < steps.length && <><p className="mb-2 mt-4 text-[15px] font-semibold text-s-quiet">{t.of(SAY.add)}</p>
        <div className="space-y-2">{steps.filter((x) => !s.order.includes(x.id)).map((x) => <button key={x.id} type="button" data-add={x.id} onClick={() => set({ order: [...s.order, x.id] })} className={`flex w-full items-center gap-2.5 border-dashed ${CHIP(false)}`}><Plus size={19} aria-hidden="true" className="shrink-0 text-s-main" />{t.of(x.text)}</button>)}</div></>}
    </section>
  </>;
}

const Tools = ({ t, s, onTool }: { t: Words; s: Made; onTool: (id: string) => void }) => (
  <ul className="space-y-3">{P2.tools.map((x) => { const on = s.tools.includes(x.id), Icon = TOOL[x.id]; return (
    <li key={x.id}><button type="button" data-tool={x.id} aria-pressed={on} onClick={() => onTool(x.id)} className={`w-full ${CARD} px-3.5 py-3 text-left ${FOCUS} ${on ? "border-s-link bg-s-soft" : "border-s-line hover:border-s-field"}`}>
      <span className="flex items-center gap-2.5 font-bold leading-snug"><Icon size={22} aria-hidden="true" className="shrink-0 text-s-link" /><span className="flex-1">{t.of(x.name)}</span><span className={`grid h-7 w-7 shrink-0 place-items-center rounded-full border-2 ${on ? "border-s-link bg-s-link text-s-on-main" : "border-s-field"}`}>{on && <Check size={18} aria-hidden="true" />}</span></span>
      <span className="mt-2 flex gap-2.5 text-[16px]"><ThumbsUp size={17} aria-hidden="true" className="mt-1 shrink-0 text-s-good-text" /><span><span className="sr-only">{t.of(SAY.good)}: </span>{t.of(x.good)}</span></span>
      <span className="mt-1 flex gap-2.5 text-[16px]"><CircleAlert size={17} aria-hidden="true" className="mt-1 shrink-0 text-s-main" /><span><span className="sr-only">{t.of(SAY.difficult)}: </span>{t.of(x.difficult)}</span></span>
    </button></li>); })}</ul>
);

function People({ t, s, set, person, onPerson }: { t: Words; s: Made; set: (c: Partial<Made>) => void; person: Person; onPerson: (p: Person) => void }) {
  const [open, setOpen] = useState(() => P3.jobs.find((x) => !s.jobs[x.id])?.id), sees = s.screens[person] || [];
  const give = (job: string, who: string) => { const jobs = { ...s.jobs, [job]: who }; set({ jobs }); setOpen(P3.jobs.find((x) => !jobs[x.id])?.id); };
  return <>
    <section><h3 className={H}>{t.of(P3.task)}</h3>
      <ul className="mt-2 space-y-2">{P3.jobs.map((x) => <Row key={x.id} id={x.id} open={open === x.id} title={t.of(x.text)} value={nameOf(t, s.jobs[x.id])} onClick={() => setOpen(open === x.id ? undefined : x.id)}><WhoList t={t} tools={s.tools} value={s.jobs[x.id]} onPick={(w) => give(x.id, w)} /></Row>)}</ul>
    </section>
    <section><h3 className={H}>{t.of(P3.screens.task)}</h3>
      <div role="group" className="mt-2 flex flex-wrap gap-1.5">{PERSONS.map((p) => <button key={p} type="button" data-person={p} aria-pressed={p === person} onClick={() => onPerson(p)} className={`flex min-h-[44px] items-center gap-1.5 rounded-full border-2 py-1 pl-1.5 pr-3 text-[16px] font-semibold leading-snug ${FOCUS} ${p === person ? `border-transparent text-white ${FACE[p]}` : "border-s-line bg-s-card"}`}><Dot of={p} />{t.of(PEOPLE[p].name)}</button>)}</div>
      <ul className="mt-2 space-y-1.5">{P3.screens.info.map((x) => { const on = sees.includes(x.id); return <li key={x.id}><label className={`flex cursor-pointer items-center gap-3 ${CHIP(on)}`}><input type="checkbox" data-see={x.id} checked={on} onChange={() => set({ screens: { ...s.screens, [person]: on ? sees.filter((y) => y !== x.id) : [...sees, x.id] } })} className={`h-5 w-5 shrink-0 accent-s-link ${FOCUS}`} />{t.of(x.text)}</label></li>; })}</ul>
    </section>
  </>;
}

function Versions({ t, s, set }: { t: Words; s: Made; set: (c: Partial<Made>) => void }) {
  const [open, setOpen] = useState<string | undefined>(P5.upgrades.find((x) => !ready(s.ups[x.id]))?.id), now = P5.upgrades.filter((x) => s.ups[x.id]?.when === 0).length;
  const put = (id: string, c: Upgrade) => set({ ups: { ...s.ups, [id]: { ...s.ups[id], ...c } } });
  const pick = (q: Pair, list: Pair[], value: number | undefined, on: (i: number) => void, cols: string) => <div><p className="mb-2 font-semibold leading-snug">{t.of(q)}</p><div role="group" aria-label={t.of(q)} className={cols}>{list.map((x, i) => <button key={x[0]} type="button" data-pick={i} aria-pressed={value === i} onClick={() => on(i)} className={CHIP(value === i)}>{t.of(x)}</button>)}</div></div>;
  return <>
    <ul className="space-y-2">{P5.upgrades.map((x) => { const u = s.ups[x.id] || {}, r = u.who ? x.results[upgradeKey(u.who)] : undefined; return (
      <Row key={x.id} id={x.id} open={open === x.id} title={t.of(x.job)} value={[u.when !== undefined && t.of(P5.when.a[u.when]), nameOf(t, u.who)].filter(Boolean).join(" · ")} onClick={() => setOpen(open === x.id ? undefined : x.id)}>
        <div data-q="when">{pick(P5.when.q, P5.when.a, u.when, (i) => put(x.id, { when: i }), "grid grid-cols-3 gap-2 [&>button]:px-1.5 [&>button]:text-center")}</div>
        <div data-q="first">{pick(P5.first.q, P5.first.a, u.first, (i) => put(x.id, { first: i }), "flex flex-wrap gap-2")}</div>
        <div><p className="mb-2 font-semibold leading-snug">{t.of(SAY.who)}</p><WhoList t={t} tools={s.tools} value={u.who} onPick={(who) => put(x.id, { who })} /></div>
        {r && <div data-result={r[0]} role="status" className="space-y-2"><p className="flex gap-2.5 font-semibold"><CircleHelp size={19} aria-hidden="true" className="mt-1 shrink-0 text-s-link" />{t.of(x.message)}</p><Outcome t={t} result={r[0]} text={t.of(r[1])} />{r[0] !== "good" && <YaiAsks t={t} text={x.yai} />}</div>}
      </Row>); })}</ul>
    {now >= 3 && <YaiAsks t={t} text={P5.tooMuch} />}
    {grownUp(s) && <section data-versions className="rounded-xl bg-s-soft px-4 py-3"><h3 className={H}>{t.of(P5.result)}</h3>
      <dl className="mt-2 space-y-2">{P5.when.a.map((w, i) => { const mine = P5.upgrades.filter((x) => s.ups[x.id]?.when === i); return mine.length > 0 && <div key={w[0]}><dt className="text-[15px] font-bold text-s-link">{t.of(w)}</dt>{mine.map((x) => <dd key={x.id} className="mt-1 rounded-lg bg-s-card px-3 py-1.5 leading-snug">{t.of(x.job)}</dd>)}</div>; })}</dl><p className="mt-3 font-semibold">{t.of(P5.remember)}</p></section>}
  </>;
}
const ready = (u?: Upgrade) => !!u && u.when !== undefined && u.first !== undefined && !!u.who;
export const grownUp = (s: Made) => P5.upgrades.every((x) => ready(s.ups[x.id]));

/** What came out of the plan, in words: worked, worked but slowly, or a problem. Never "right" or "wrong". */
export const Outcome = ({ t, result, text }: { t: Words; result: "good" | "slow" | "problem"; text: string }) => (
  <div className={`rounded-lg border-l-4 px-3 py-2 ${result === "good" ? "border-s-tick bg-s-good" : result === "slow" ? "border-s-slow-edge bg-s-slow" : "border-s-main bg-s-warm"}`}><p>{text}</p><p className="mt-1 text-[15px] font-bold leading-snug">{t.of(result === "good" ? P4.worked : result === "slow" ? SAY.slow : P4.problem)}</p></div>
);

export const PLACES: [Place, LucideIcon][] = [["people", UserRound], ["together", Handshake], ["ai", ListChecks], ["agent", Bot], ["code", Code2]];
export const planned = (s: Made) => !!s.own.goal.trim() && s.own.jobs.filter((x) => x.text.trim() && x.who).length >= 3 && s.own.jobs.every((x) => !x.text.trim() || x.who);

/** Part 6: the student's own project. Nobody checks it; Yai asks three questions, one after another. */
function Project({ t, s, set }: { t: Words; s: Made; set: (c: Partial<Made>) => void }) {
  const o = s.own, put = (c: Partial<OwnProject>) => set({ own: { ...o, ...c } }), job = (i: number, c: Partial<OwnProject["jobs"][number]>) => put({ jobs: o.jobs.map((x, n) => (n === i ? { ...x, ...c } : x)) });
  const area = `mt-2 block w-full resize-none rounded-xl border-2 border-s-field px-3 py-2 font-normal ${FOCUS} ${t.km ? "leading-[1.8]" : ""}`, line = `mt-1.5 block h-12 w-full rounded-xl border-2 border-s-field bg-s-card px-3 font-normal ${FOCUS}`;
  return <>
    <section><h3 className={H}>{t.of(OWN.task)}</h3><div role="group" className="mt-2 space-y-2">{OWN.ideas.map((x, i) => <button key={x[0]} type="button" data-idea={i} aria-pressed={o.idea === i} onClick={() => put({ idea: i })} className={`block w-full ${CHIP(o.idea === i)}`}>{t.of(x)}</button>)}</div></section>
    <section className="space-y-4">
      <p className="flex gap-2 text-[15px] leading-snug text-s-quiet"><Lock size={16} aria-hidden="true" className="mt-0.5 shrink-0" />{t.of(OWN.private)}</p>
      <label className={`block ${H}`}>{t.of(OWN.fields.goal)}<textarea data-own="goal" rows={2} maxLength={300} value={o.goal} onChange={(e) => put({ goal: e.target.value })} className={area} /></label>
      <label className={`block ${H}`}>{t.of(OWN.fields.success)}<textarea data-own="success" rows={2} maxLength={300} value={o.success} onChange={(e) => put({ success: e.target.value })} className={area} /></label>
    </section>
    <section><h3 className={H}>{t.of(OWN.fields.jobs)}</h3>
      <ol className="mt-2 space-y-3">{o.jobs.map((x, i) => { const name = t.of(SAY.job).replace("{x}", t.num(i + 1)); return (
        <li key={i} data-job={i} className={`${CARD} border-s-line px-3 pb-3 pt-2`}>
          <div className="flex items-center justify-between"><label htmlFor={`job-${i}`} className="font-semibold text-s-link">{name}</label>{o.jobs.length > 3 && <button type="button" aria-label={`${t.of(SAY.remove)}: ${name}`} onClick={() => put({ jobs: o.jobs.filter((_, n) => n !== i) })} className={`-mr-1 grid h-11 w-11 place-items-center rounded-lg text-s-link hover:bg-s-soft ${FOCUS}`}><X size={19} aria-hidden="true" /></button>}</div>
          <input id={`job-${i}`} value={x.text} maxLength={120} onChange={(e) => job(i, { text: e.target.value })} className={line} />
          {x.text.trim() && <><p className="mb-1.5 mt-3 text-[15px] font-semibold leading-snug">{t.of(OWN.fields.who)}</p>
            <div role="group" aria-label={t.of(OWN.fields.who)} className="grid grid-cols-2 gap-2">{PLACES.map(([p, Icon]) => <button key={p} type="button" data-place={p} aria-pressed={x.who === p} onClick={() => job(i, { who: p })} className={`${CHIP(x.who === p)} flex items-center gap-2 text-[15px]`}><Icon size={18} aria-hidden="true" className="shrink-0 text-s-link" />{t.of(OWN.places[p])}</button>)}</div>
            <label className="mt-3 block text-[15px] font-semibold leading-snug">{t.of(OWN.fields.why)}<input value={x.why} maxLength={160} onChange={(e) => job(i, { why: e.target.value })} className={`${line} text-[17px]`} /></label></>}
        </li>); })}</ol>
      {o.jobs.length < 6 && <button type="button" data-addjob onClick={() => put({ jobs: [...o.jobs, { text: "", why: "" }] })} className={`mt-3 flex w-full items-center gap-2.5 border-dashed ${CHIP(false)}`}><Plus size={19} aria-hidden="true" className="shrink-0 text-s-main" />{t.of(SAY.addJob)}</button>}
    </section>
    {planned(s) && <section data-think className="space-y-3"><YaiAsks t={t} text={OWN.yai[Math.min(s.q, 2)]} />{s.q < 2 && <button type="button" data-nextq onClick={() => set({ q: s.q + 1 })} className={CHIP(false)}>{t.of(SAY.nextQ)}</button>}</section>}
    {planned(s) && s.q >= 2 && <section data-reflect><h3 className={H}>{t.of(OWN.reflect.title)}</h3><p className="mt-1 text-[15px] text-s-quiet">{t.of(SAY.optional)}</p>
      <div className="mt-2 space-y-4">{OWN.reflect.list.map((x, i) => <label key={x[0]} className="block font-semibold leading-snug">{t.of(x)}<textarea rows={2} maxLength={300} value={o.reflect[i] || ""} onChange={(e) => put({ reflect: [0, 1, 2].map((n) => (n === i ? e.target.value : o.reflect[n] || "")) })} className={area} /></label>)}</div></section>}
  </>;
}

/** The own project on the board with the five places; every job is a card. */
export const Board = ({ t, own }: { t: Words; own: OwnProject }) => (
  <ul className="space-y-2.5">{PLACES.map(([p, Icon]) => { const mine = own.jobs.filter((x) => x.text.trim() && x.who === p); return (
    <li key={p} data-board={p} className="rounded-xl border-2 border-s-line bg-s-soft px-3 py-2"><p className="flex items-center gap-2 text-[16px] font-bold leading-snug text-s-link"><Icon size={19} aria-hidden="true" className="shrink-0" />{t.of(OWN.places[p])}</p>
      {mine.length > 0 && <ul className="mt-2 space-y-2 pb-1">{mine.map((x, i) => <li key={i} className="break-words rounded-md bg-s-card px-3 py-2 text-[16px] font-semibold leading-snug shadow-[0_1px_4px_rgba(10,31,71,.3)] motion-safe:animate-[rise_.4s_ease-out]">{x.text}{x.why.trim() && <span className="mt-1 block text-[15px] font-normal">{x.why}</span>}</li>)}</ul>}</li>); })}</ul>
);

const TABS: [Section, Pair, LucideIcon][] = [[1, SAY.process, NotebookPen], [2, SAY.tools, Wrench], [3, SAY.persons, Handshake], [5, SAY.versions, Rocket], [6, SAY.project, Lightbulb]];
export function PlanEditor({ t, s, set, upTo, known = true, section, onSection, person, onPerson }: { t: Words; s: Made; set: (c: Partial<Made>) => void; /** The last part that is open. */ upTo: number; /** Show what Rithy has answered. */ known?: boolean; section: Section; onSection: (x: Section) => void; person: Person; onPerson: (p: Person) => void }) {
  /** A tool that goes away takes its jobs with it: AI cannot do a job in an app without AI. */
  const onTool = (id: string) => {
    const tools = s.tools.includes(id) ? s.tools.filter((x) => x !== id) : [...s.tools, id], can = (who?: string) => { const w = P3.who.find((x) => idOf(x) === who); return !!w && (typeof w === "string" || !w.needsTool || tools.includes(w.needsTool)); };
    set({ tools, jobs: Object.fromEntries(Object.entries(s.jobs).filter(([, w]) => can(w))), ups: Object.fromEntries(Object.entries(s.ups).map(([k, u]) => [k, can(u.who) ? u : { ...u, who: undefined }])) });
  };
  const tabs = TABS.filter(([n]) => n <= upTo);
  return <>
    {tabs.length > 1 && <div role="group" className="mb-4 flex flex-wrap gap-1.5">{tabs.map(([n, name, Icon]) => <button key={n} type="button" data-section={n} aria-pressed={n === section} onClick={() => onSection(n)} className={`flex min-h-[44px] items-center gap-1.5 rounded-lg px-2.5 text-[15px] font-semibold leading-snug ${FOCUS} ${n === section ? "bg-s-link text-s-on-main" : "bg-s-soft ring-1 ring-s-line"}`}><Icon size={16} aria-hidden="true" className="shrink-0" />{t.of(name)}</button>)}</div>}
    <div key={section} className="space-y-6">{section === 1 ? <Process t={t} s={s} set={set} known={known} /> : section === 2 ? <Tools t={t} s={s} onTool={onTool} /> : section === 3 ? <People t={t} s={s} set={set} person={person} onPerson={onPerson} /> : section === 5 ? <Versions t={t} s={s} set={set} /> : <Project t={t} s={s} set={set} />}</div>
  </>;
}
