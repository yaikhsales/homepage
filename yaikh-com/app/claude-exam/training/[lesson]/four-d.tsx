"use client";

/* Our own animation at the top of the lesson "The 4D Framework": Rithy's request for the night car wash goes through Delegation, Description,
 * Discernment and Diligence. Drawn by the page itself, no video file and no sound. It starts when the student presses Play. Someone who has asked
 * the computer for less motion sees the same scenes as still pictures, one after another. */
import { useEffect, useRef, useState } from "react";
import { AlertTriangle, Bot, Check, Code2, Handshake, Lock, MessageSquare, Pause, PenLine, Play, RotateCcw, Search, ShieldCheck, Split, UserRound } from "lucide-react";
import type { Pair } from "@/lib/exam-training";
import { FOCUS, type Words } from "../shared";

/** Seconds: when a scene begins. The last number is the end. */
const AT = [0, 5, 13, 22, 31, 39], END = 44;
const NAMES = ["Delegation", "Description", "Discernment", "Diligence"], ICONS = [Split, PenLine, Search, ShieldCheck];
const W = {
  title: ["Watch the idea: one request, four steps", "មើលគំនិតនេះ៖ សំណើមួយ បួនជំហាន"],
  play: ["Play", "ចាក់"], pause: ["Pause", "ផ្អាក"], again: ["Again", "ម្តងទៀត"],
  ask: ["Car owners should be able to book a night in an app.", "ម្ចាស់រថយន្តគួរតែអាចកក់ម៉ោងលាងរថយន្តពេលយប់ក្នុងកម្មវិធី។"],
  from: ["Rithy, owner of the night car wash", "រិទ្ធី ម្ចាស់សេវាលាងរថយន្តពេលយប់"],
  people: ["People", "មនុស្ស"], both: ["You and AI", "អ្នក និង AI"], code: ["Normal code", "កូដធម្មតា"],
  j1: ["Talk to the car owners", "និយាយជាមួយម្ចាស់រថយន្ត"], j2: ["Make the booking page", "បង្កើតទំព័រកក់"], j3: ["Save every booking", "រក្សាទុកការកក់នីមួយៗ"],
  you: ["You tell AI", "អ្នកប្រាប់ AI"], prompt: ["Make a booking page for the phone, in Khmer and English. One time can be booked only once.", "សូមបង្កើតទំព័រកក់សម្រាប់ទូរសព្ទ ជាភាសាខ្មែរ និងអង់គ្លេស។ ម៉ោងនីមួយៗអាចកក់បានតែម្តងប៉ុណ្ណោះ។"],
  page: ["Book a night", "កក់ម៉ោងពេលយប់"], twice: ["Booked twice!", "កក់ជាន់គ្នា!"], repaired: ["Booked once", "កក់ម្តង"],
  feedback: ["11 o'clock is booked twice. Please repair it.", "ម៉ោង ១១ ត្រូវបានកក់ជាន់គ្នា។ សូមកែតម្រូវ។"],
  d1: ["We keep the phone numbers of the owners safe.", "យើងរក្សាលេខទូរសព្ទរបស់ម្ចាស់រថយន្តឱ្យមានសុវត្ថិភាព។"], d2: ["We say openly that AI helped.", "យើងបញ្ជាក់ដោយបើកចំហថា AI បានជួយ។"], d3: ["Rithy and you stay responsible for the app.", "រិទ្ធី និងអ្នកនៅតែទទួលខុសត្រូវចំពោះកម្មវិធី។"],
  ready: ["The app is ready, and you know why it is good.", "កម្មវិធីរួចរាល់ហើយ ហើយអ្នកយល់ដឹងថាហេតុអ្វីបានជាវាល្អ។"],
} satisfies Record<string, Pair>;
const SAYS: Pair[] = [
  ["Rithy has an idea. What do you do first?", "រិទ្ធីមានគំនិតមួយ។ តើអ្នកធ្វើអ្វីមុនគេ?"],
  ["Delegation: decide who does which work.", "Delegation៖ សម្រេចថានរណាធ្វើការងារណា។"],
  ["Description: tell AI clearly what you want.", "Description៖ ប្រាប់ AI ឱ្យច្បាស់ថាអ្នកចង់បានអ្វី។"],
  ["Discernment: check the result, and say what is wrong.", "Discernment៖ ពិនិត្យលទ្ធផល ហើយប្រាប់ថាមានអ្វីខុស។"],
  ["Diligence: be careful, be honest and stay responsible.", "Diligence៖ ប្រុងប្រយ័ត្ន ស្មោះត្រង់ និងទទួលខុសត្រូវ។"],
  ["Four steps, and then you start again with the next idea.", "បួនជំហាន ហើយបន្ទាប់មក អ្នកចាប់ផ្តើមម្តងទៀតជាមួយគំនិតបន្ទាប់។"],
];
const ease = "motion-safe:transition-all motion-safe:duration-700";
const In = ({ on, children, className = "" }: { on: boolean; children: React.ReactNode; className?: string }) => <div aria-hidden={!on} className={`${ease} ${on ? "opacity-100" : "translate-y-3 opacity-0"} ${className}`}>{children}</div>;

const SmallCar = () => (
  <svg viewBox="0 0 64 32" aria-hidden="true" className="h-7 w-14"><path d="M4 24v-5c0-3 2-4 4-4l7-1 7-7c1-1 2-2 5-2h12c3 0 4 1 6 3l5 6 8 1c2 1 4 2 4 4v5z" style={{ fill: "var(--s-main)" }} /><path d="M21 14l5-5h6v5zM34 9h5c2 0 2 0 3 2l3 3H34z" style={{ fill: "var(--s-card)" }} /><circle cx="17" cy="25" r="5" style={{ fill: "var(--s-text)" }} /><circle cx="47" cy="25" r="5" style={{ fill: "var(--s-text)" }} /></svg>
);

export default function FourD({ t }: { t: Words }) {
  const [s, setS] = useState(0), [playing, setPlaying] = useState(false), last = useRef(0);
  const scene = AT.reduce((n, x, i) => (s >= x ? i : n), 0), w = (k: keyof typeof W) => t.of(W[k]);
  useEffect(() => {
    if (!playing) return;
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (calm) { // still pictures: every scene as it looks at its end
      const show = () => setS((v) => { const i = AT.findIndex((x) => x > v); if (v >= END) return v; return i < 0 ? END : (AT[i + 1] ?? END) - 0.1; });
      show(); const id = setInterval(show, 6000); return () => clearInterval(id);
    }
    last.current = performance.now();
    const id = setInterval(() => { const now = performance.now(), d = (now - last.current) / 1000; last.current = now; setS((v) => Math.min(END, v + d)); }, 80);
    return () => clearInterval(id);
  }, [playing]);
  useEffect(() => { if (s >= END) setPlaying(false); }, [s]);
  const on = (x: number) => s >= x, go = (i: number) => { setS(AT[i] + (playing ? 0 : 0.01)); setPlaying(true); };
  const road = Math.min(100, s < AT[1] ? 2 + (s / AT[1]) * 8 : s < AT[5] ? 10 + ((s - AT[1]) / (AT[5] - AT[1])) * 84 : 97);
  const text = w("prompt"), typed = Math.max(0, Math.min(1, (s - AT[2] - 1) / 4)), letters = typeof Intl !== "undefined" && "Segmenter" in Intl ? Array.from(new Intl.Segmenter("km").segment(text), (x) => x.segment) : Array.from(text);
  const ended = s >= END, jobs = [["j1", UserRound, "people"], ["j2", Handshake, "both"], ["j3", Code2, "code"]] as const;
  const time = (h: string, k: number) => { const eleven = k === 2, bad = eleven && on(AT[3] + 1.5) && !on(AT[3] + 6.5), good = eleven && on(AT[3] + 6.5); return <span key={h} className={`${ease} relative grid min-h-[34px] place-items-center rounded-md border-2 text-[14px] font-bold leading-none ${bad ? "border-s-bad-text bg-s-bad text-s-bad-text" : good ? "border-s-tick bg-s-good text-s-good-text" : "border-s-line bg-s-soft"}`}>{t.num(h)}</span>; };
  const phone = (
    <div className="mx-auto w-[150px] shrink-0 overflow-hidden rounded-[18px] border-[5px] border-s-ink bg-s-card"><p className="bg-s-ink px-2 py-1.5 text-center text-[13px] font-bold leading-snug text-s-on-ink">{w("page")}</p><div className="grid grid-cols-2 gap-1.5 p-2">{["9:00", "10:00", "11:00", "12:00", "1:00", "2:00"].map(time)}</div></div>
  );
  return (
    <section data-animation aria-label={w("title")} className="stage-wide mb-9 overflow-hidden rounded-3xl border border-s-line bg-s-card">
      <div className="bg-s-head px-4 pt-4 sm:px-6">
        <ol className="grid grid-cols-4 gap-1.5">{NAMES.map((x, i) => { const Icon = ICONS[i], now = scene === i + 1, past = scene > i + 1; return (
          <li key={x}><button type="button" data-scene={i + 1} aria-current={now ? "step" : undefined} onClick={() => go(i + 1)} className={`${ease} flex w-full flex-col items-center gap-1 rounded-xl px-1 py-2 text-[13px] font-bold leading-snug sm:text-[16px] ${FOCUS} ${now ? "bg-s-card text-s-main" : past ? "text-s-good-text" : "text-s-quiet"}`}>
            <span className={`${ease} grid h-10 w-10 place-items-center rounded-full ${now ? "scale-110 bg-s-main text-s-on-main" : past ? "bg-s-tick text-s-on-tick" : "bg-s-card"}`}>{past ? <Check size={20} aria-hidden="true" /> : <Icon size={20} aria-hidden="true" />}</span><span lang="en">{x}</span></button></li>); })}</ol>
        <div aria-hidden="true" className="relative mt-2 h-9"><span className="absolute inset-x-0 bottom-1.5 border-b-[3px] border-dashed border-s-field" /><span className="absolute bottom-1 -translate-x-1/2 motion-safe:transition-[left] motion-safe:duration-100 motion-safe:ease-linear" style={{ left: `clamp(28px, ${road}%, calc(100% - 28px))` }}><SmallCar /></span></div>
      </div>
      <div data-scenes className="relative h-[330px] sm:h-[270px]">
        {[
          <div key={0} className="mx-auto flex h-full max-w-[460px] flex-col justify-center"><In on={on(0)}><div className="flex items-start gap-3"><span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-[#3F4A1F] text-[20px] font-bold leading-none text-white">R</span><div className="rounded-2xl rounded-tl-md border border-s-line bg-s-page px-4 py-3"><p className="flex items-center gap-1.5 text-[14px] font-semibold text-s-quiet"><MessageSquare size={15} aria-hidden="true" />{w("from")}</p><p className="mt-1 text-[20px] font-semibold leading-snug">{w("ask")}</p></div></div></In></div>,
          <div key={1} className="grid h-full content-center gap-2.5 sm:grid-cols-3 sm:gap-4">{jobs.map(([job, Icon, who], i) => <div key={job} className="flex items-stretch gap-2 rounded-2xl border-2 border-dashed border-s-field p-2.5 sm:min-h-[170px] sm:flex-col sm:p-3"><p className="flex w-[112px] shrink-0 items-center gap-2 text-[15px] font-bold leading-snug text-s-link sm:w-auto"><Icon size={20} aria-hidden="true" className="shrink-0" />{w(who)}</p><In on={on(AT[1] + 1.2 + i * 1.8)} className="min-w-0 flex-1 rounded-xl bg-s-warm px-3 py-2.5 text-[16px] font-semibold leading-snug">{w(job)}</In></div>)}</div>,
          <div key={2} className="flex h-full items-center gap-4 sm:gap-7"><div className="min-w-0 flex-1"><p className="flex items-center gap-1.5 text-[14px] font-bold text-s-quiet"><PenLine size={15} aria-hidden="true" />{w("you")}</p><p className="mt-1.5 min-h-[150px] rounded-xl bg-s-ink px-4 py-3 text-[16px] text-s-on-ink sm:min-h-[120px] sm:text-[17px]">{letters.slice(0, Math.ceil(letters.length * typed)).join("")}<span aria-hidden="true" className={typed < 1 ? "motion-safe:animate-pulse" : "opacity-0"}>▌</span></p></div><In on={on(AT[2] + 5.6)}>{phone}</In></div>,
          <div key={3} className="flex h-full items-center gap-4 sm:gap-7">{phone}<div className="min-w-0 flex-1 space-y-3"><In on={on(AT[3] + 1.5)}><p className={`${ease} flex w-fit items-center gap-2 rounded-xl px-3 py-2 font-bold ${on(AT[3] + 6.5) ? "bg-s-good text-s-good-text" : "bg-s-bad text-s-bad-text"}`}>{on(AT[3] + 6.5) ? <Check size={19} aria-hidden="true" /> : <AlertTriangle size={19} aria-hidden="true" />}{t.num("11:00")} · {w(on(AT[3] + 6.5) ? "repaired" : "twice")}</p></In><In on={on(AT[3] + 3.6)}><p className="rounded-xl bg-s-ink px-4 py-3 text-[16px] text-s-on-ink sm:text-[17px]">{w("feedback")}</p></In><In on={on(AT[3] + 5.2)}><p className="flex items-center gap-2 text-[15px] font-bold text-s-link"><Bot size={19} aria-hidden="true" />AI ✓</p></In></div></div>,
          <ul key={4} className="mx-auto flex h-full max-w-[560px] flex-col justify-center gap-3">{([["d1", Lock], ["d2", MessageSquare], ["d3", UserRound]] as const).map(([k, Icon], i) => <li key={k}><In on={on(AT[4] + 0.8 + i * 1.9)} className="flex items-center gap-3 rounded-xl border border-s-line bg-s-page px-4 py-2.5 text-[17px] font-semibold leading-snug"><Icon size={21} aria-hidden="true" className="shrink-0 text-s-link" /><span className="min-w-0 flex-1">{w(k)}</span><span className={`${ease} grid h-7 w-7 shrink-0 place-items-center rounded-full bg-s-tick text-s-on-tick ${on(AT[4] + 1.6 + i * 1.9) ? "scale-100" : "scale-0"}`}><Check size={17} strokeWidth={3} aria-hidden="true" /></span></In></li>)}</ul>,
          <div key={5} className="flex h-full items-center justify-center gap-5 sm:gap-9">{phone}<In on={on(AT[5] + 0.6)} className="max-w-[280px]"><span className="grid h-12 w-12 place-items-center rounded-full bg-s-tick text-s-on-tick"><Check size={28} strokeWidth={3} aria-hidden="true" /></span><p className="mt-3 text-[20px] font-semibold leading-snug">{w("ready")}</p></In></div>,
        ].map((x, i) => <div key={i} aria-hidden={scene !== i} className={`absolute inset-0 px-4 py-3 sm:px-6 motion-safe:transition-opacity motion-safe:duration-500 ${scene === i ? "opacity-100" : "pointer-events-none opacity-0"}`}>{x}</div>)}
      </div>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-s-line px-4 py-3 sm:px-6">
        <button type="button" data-play={playing ? "pause" : ended ? "again" : "play"} onClick={() => { if (ended) setS(0); setPlaying(!playing); }} className={`inline-flex min-h-[48px] items-center gap-2 rounded-full bg-s-main px-5 font-bold leading-none text-s-on-main hover:bg-s-main-over ${FOCUS}`}>{playing ? <Pause size={19} aria-hidden="true" /> : ended ? <RotateCcw size={19} aria-hidden="true" /> : <Play size={19} aria-hidden="true" />}{w(playing ? "pause" : ended ? "again" : "play")}</button>
        {s > 0 && !ended && <button type="button" data-again onClick={() => { setS(0); setPlaying(true); }} className={`inline-flex min-h-[44px] items-center gap-2 rounded-full px-3 font-bold leading-none text-s-link ${FOCUS}`}><RotateCcw size={18} aria-hidden="true" />{w("again")}</button>}
        <p data-says className="min-w-[240px] flex-1 font-semibold leading-snug">{t.of(SAYS[scene])}</p>
      </div>
      <div aria-hidden="true" className="h-1 bg-s-line"><div className="h-full bg-s-main motion-safe:transition-[width] motion-safe:duration-100 motion-safe:ease-linear" style={{ width: `${(s / END) * 100}%` }} /></div>
    </section>
  );
}
