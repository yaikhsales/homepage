"use client";

/* "Getting an API key" as a practice with two screens (Gamini, 2027-01-01). The key is made here on the page, looks like a practice key and is never
 * saved or sent; there is no field to type or paste one. The screens are our own: no logo and no look of Anthropic's Console. */
import { useEffect, useRef, useState } from "react";
import { Check, GitBranch, KeyRound, MessagesSquare, Plus, Send, Server, ShieldAlert, Smartphone, Sparkles, Trash2 } from "lucide-react";
import type { KeyLesson } from "../key-lesson";
import { FOCUS, PRIMARY, type Words } from "../shared";
import { CarWashMsg, H, RISE, WIDE } from "./case-box";

const LETTERS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789", four = () => Array.from({ length: 4 }, () => LETTERS[Math.floor(Math.random() * LETTERS.length)]).join("");
/** Made on the page, never saved and never sent. */
export const newKey = () => `PRACTICE-KEY-${four()}-${four()}`, masked = (k: string) => `${k.slice(0, 15)}••-••${k.slice(-2)}`;
const PLACES = [Server, Smartphone, GitBranch, MessagesSquare]; // in the order of the choices
/** What the customer writes stands in quotes in the task. */
const quoted = (x: string) => x.match(/["«](.+)["»]/)?.[1] || x;

export default function KeyPractice({ t, lesson: { labels, notReal, screens, later, done }, all, onDone }: { t: Words; lesson: KeyLesson; /** The lesson is ticked already. */ all: boolean; onDone: () => void }) {
  const steps = screens.flatMap((s) => s.steps.map((x) => ({ ...x, screen: s })));
  const [at, setAt] = useState(0), [pick, setPick] = useState<number | null>(null), [sent, setSent] = useState(false), [finished, setFinished] = useState(false);
  const [name, setName] = useState(""), [ends, setEnds] = useState<number | null>(null), [key, setKey] = useState(""), [old, setOld] = useState<string[]>([]);
  const box = useRef<HTMLElement>(null), after = useRef<HTMLElement>(null), moved = useRef(false), tell = useRef(onDone);
  tell.current = onDone;
  const ready = finished || all;
  useEffect(() => { if (ready) tell.current(); }, [ready]);
  useEffect(() => { if (moved.current) box.current?.scrollIntoView({ block: "start" }); }, [at]);

  const s = steps[at], is = (id: string) => s.id === id, choice = pick === null ? undefined : s.choices?.[pick];
  const closed = is("copy") && pick !== null && !choice!.go, can = sent || !!choice?.go, last = at === steps.length - 1;
  const replaced = is("leak") && can; // the old key is deleted, a new one is on the server
  const choose = (i: number) => {
    setPick(i);
    if (is("name")) setName(s.choices![i].label[0]);
    if (is("expires")) setEnds(i);
    if (is("leak") && s.choices![i].go) { setOld([key]); setKey(newKey()); setFinished(true); }
  };
  const go = () => {
    if (last) return after.current?.scrollIntoView({ block: "start" });
    moved.current = true; setPick(null); setSent(false); setAt(at + 1);
    if (is("expires")) { setKey(newKey()); setOld([]); }
  };
  const again = () => { setOld([key, ...old]); setKey(newKey()); setPick(null); };

  const [, number, title] = t.of(s.screen.title).match(/^(\S+)\.\s*(.+)$/)!;
  const row = "flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5 py-2.5", endsText = ends === null ? "" : t.of(steps.find((x) => x.id === "expires")!.choices![ends].label);
  return <>
    <style>{"@keyframes rise{from{opacity:0;transform:translateY(14px)}}"}</style>
    <section ref={box} data-key-practice={s.id} className={`${WIDE} border-s-link !pt-0`}>
      <p data-notreal className="sticky top-0 z-10 -mx-5 flex items-start gap-2.5 rounded-t-[14px] border-b-2 border-s-edge bg-s-warm px-5 py-2 text-[15px] font-semibold leading-snug"><ShieldAlert size={19} aria-hidden="true" className="mt-px shrink-0 text-s-main" />{t.of(notReal)}</p>
      <h2 className={`mt-4 flex items-center gap-3 ${H}`}><b aria-hidden="true" className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-s-main text-[24px] leading-none text-s-on-main">{number}</b><span className="sr-only">{t.of(s.screen.title)}</span><span aria-hidden="true">{title}</span></h2>
      <div role="img" aria-label={t.w("count", at + 1, steps.length)} className="mt-3 flex gap-1.5">{steps.map((x, i) => <span key={x.id} className={`h-1.5 flex-1 rounded-full ${i < at || finished ? "bg-s-tick" : i === at ? "bg-s-main" : "bg-s-line"}`} />)}</div>
      {s.message && <div className="mt-4"><CarWashMsg t={t} m={{ from: "vanna", text: s.message.text }} /></div>}

      <div className="mt-4 grid items-start gap-4 min-[700px]:grid-cols-2">
        {/* The practice screen. */}
        <div data-screen className="min-w-0 overflow-hidden rounded-xl border-2 border-s-ink bg-s-card">
          <p className="flex items-center gap-2 bg-s-ink px-4 py-2 font-semibold leading-snug text-s-on-ink">{is("try") ? <Smartphone size={18} aria-hidden="true" className="shrink-0" /> : <KeyRound size={18} aria-hidden="true" className="shrink-0" />}<span className="min-w-0 flex-1">{is("try") ? t.of(labels.places[1]) : t.of(labels.keys)}</span><span className="rounded-full border border-s-on-ink px-2.5 text-[14px]">{t.of(labels.practice)}</span></p>
          {is("open") ? <div className="grid min-h-[190px] place-content-center justify-items-center gap-3 p-5 text-s-quiet"><KeyRound size={44} strokeWidth={1.5} aria-hidden="true" /><p>{t.of(s.empty!)}</p></div>
            : is("try") ? <div className="flex min-h-[190px] flex-col justify-end gap-3 bg-s-soft p-4">
                {sent ? <><p data-bubble className={`ml-8 self-end rounded-2xl rounded-br-md bg-s-link px-4 py-2 text-s-card ${RISE}`}>{quoted(t.of(s.ask))}</p><p data-reply className={`mr-8 flex items-start gap-2 self-start rounded-2xl rounded-bl-md border border-s-line bg-s-card px-4 py-2 ${RISE}`}><Sparkles size={17} aria-hidden="true" className="mt-1.5 shrink-0 text-s-main" /><span>{t.of(s.answer!)}</span></p></>
                  : <p className="rounded-xl border-2 border-dashed border-s-line px-4 py-2 text-s-quiet">{quoted(t.of(s.ask))}</p>}
              </div>
            : is("place") ? <ul className="grid grid-cols-2 gap-2.5 p-4">{PLACES.map((Icon, i) => <li key={i} data-here={pick === i || undefined} className={`flex min-h-[104px] flex-col items-center justify-center gap-1 rounded-xl border-2 px-2 py-2.5 text-center text-[16px] leading-snug ${pick === i ? "border-s-main bg-s-warm" : "border-s-line text-s-quiet"}`}><Icon size={26} aria-hidden="true" />{t.of(labels.places[i])}{pick === i && <b className={`flex items-center gap-1.5 text-[15px] text-s-main ${RISE}`}><KeyRound size={15} aria-hidden="true" />{t.of(labels.here)}</b>}</li>)}</ul>
            : <div className="divide-y divide-s-line px-4">
                <p className={row}><span className="text-s-quiet">{t.of(labels.name)}</span><b lang="en" className={name ? "font-mono text-[16px]" : "text-s-quiet"}>{name || "…"}</b></p>
                <p className={row}><span className="text-s-quiet">{t.of(labels.expires)}</span><b className={endsText ? "" : "text-s-quiet"}>{endsText || "…"}</b></p>
                {key && <div className="py-2.5"><p className="flex items-baseline justify-between gap-3"><span lang="en" className="text-s-quiet">Key</span>{!is("copy") && <b className="text-[15px] text-s-good-text">{t.of(labels.works)}</b>}</p>
                  <p data-key={is("copy") && !closed ? "whole" : "masked"} lang="en" className={`mt-1 break-words rounded-lg px-3 py-2.5 font-mono text-[16px] font-bold ${is("copy") && !closed ? "bg-s-ink text-s-on-ink" : "bg-s-soft"}`}>{is("copy") && !closed ? key : masked(key)}</p></div>}
                {old.length > 0 && <ul className="py-2.5 text-s-quiet">{old.map((k) => <li key={k} data-old className="flex flex-wrap items-baseline justify-between gap-x-3"><s lang="en" className="font-mono text-[15px]">{masked(k)}</s><span className="flex items-center gap-1.5 text-[15px]"><Trash2 size={14} aria-hidden="true" />{t.of(labels.deleted)}</span></li>)}</ul>}
              </div>}
        </div>

        {/* What the student does. */}
        <div className="min-w-0 rounded-xl border-2 border-s-edge bg-s-warm p-4">
          <h3 className="text-[20px] font-semibold leading-snug">{t.of(s.ask)}</h3>
          {s.button && !sent && <button type="button" data-do onClick={() => (is("open") ? go() : setSent(true))} className={`${PRIMARY} mt-4 gap-2`}>{is("open") ? <Plus size={19} aria-hidden="true" /> : <Send size={18} aria-hidden="true" />}{t.of(s.button)}</button>}
          {s.choices && <div className="mt-3 space-y-2">{s.choices.map((x, i) => <button key={x.label[0]} type="button" data-choice={i} aria-pressed={pick === i} disabled={pick !== i && (closed || ((is("copy") || is("leak")) && can))} onClick={() => pick !== i && choose(i)} className={`block min-h-[48px] w-full rounded-xl border-2 px-4 py-2 text-left leading-snug disabled:border-s-line disabled:text-s-off-text ${FOCUS} ${pick === i ? "border-s-main bg-s-card font-semibold" : "border-s-field bg-s-card hover:border-s-main"}`}>{t.of(x.label)}</button>)}</div>}
          <div role="status">
            {choice && <p key={`${at}-${pick}`} data-then className={`mt-3 rounded-xl border border-s-link bg-s-card px-4 py-2.5 ${RISE}`}>{t.of(choice.then)}</p>}
            {replaced && <p data-done className={`mt-3 flex items-start gap-2.5 font-semibold ${RISE}`}><Check size={22} aria-hidden="true" className="mt-0.5 shrink-0 text-s-good-text" />{t.of(done)}</p>}
          </div>
          {closed && <button type="button" data-again onClick={again} className={`${PRIMARY} mt-4 gap-2`}><Plus size={19} aria-hidden="true" />{t.of(s.again!)}</button>}
          {can && <button type="button" data-onward onClick={go} className={`${PRIMARY} mt-4`}>{t.w("caseNext")}</button>}
        </div>
      </div>
    </section>
    {ready && <section ref={after} data-later className="mb-5 scroll-mt-4 rounded-2xl bg-s-soft p-6"><h2 className={H}>{t.of(later.title)}</h2><ul className="mt-3 list-disc space-y-3 pl-5">{later.list.map((x) => <li key={x[0]}>{t.of(x)}</li>)}</ul></section>}
  </>;
}
