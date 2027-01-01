"use client";

/* What the study plan and the lesson pages share: ticks, the language, and the light page with its sky-blue head. */
import { createContext, useContext, useState } from "react";
import { STUDY_LANGS, type StudyLang } from "@/lib/exam-plan";
import type { Pair } from "@/lib/exam-training";
import { LookSwitch } from "../study-look";
import { TELEGRAM_URL } from "../ui";
import { WORDS } from "./words";

export async function saveStudy(body: object) {
  const d = await (await fetch("/api/exam-students/training", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) })).json();
  if (!d.ok) throw new Error(d.error);
  return d;
}
export const wrongKey = (e: unknown) => ((e as Error).message === "unauthorized" ? "x.unauthorized" : "x.server");

/** On the stage of "My studies" a lesson shares the language and the ticks of the page around it, and has no head of its own. */
type Tools = { lang: StudyLang; pick: (l: StudyLang) => void; ticks: string[]; setTicks: (v: string[]) => void; toggle: (key: string, done: boolean) => Promise<void>; answered: (id: string) => Promise<string>; wrong: string; next: () => void };
export const Stage = createContext<Tools | null>(null);

/** Ticks are saved one by one; a failed save puts the tick back and says so. */
export function useTicks(start: string[]) {
  const stage = useContext(Stage);
  const [ticks, setTicks] = useState(start);
  const [wrong, setWrong] = useState("");
  const toggle = async (key: string, done: boolean) => {
    const flip = (on: boolean) => setTicks((v) => (on ? [...v.filter((k) => k !== key), key] : v.filter((k) => k !== key)));
    flip(done); setWrong("");
    try { await saveStudy({ key, done }); } catch (e) { flip(!done); setWrong(wrongKey(e)); }
  };
  /** The question of a lesson was answered: that ticks the lesson too. Gives back what went wrong, or nothing. */
  const answered = async (id: string) => {
    try { setTicks((await saveStudy({ key: `q${id}`, done: true })).training); return ""; } catch (e) { return wrongKey(e); }
  };
  return stage || { ticks, setTicks, toggle, answered, wrong };
}

const digits = (x: string | number) => String(x).replace(/\d/g, (d) => "០១២៣៤៥៦៧៨៩"[+d]);
const MONTHS = { en: "January February March April May June July August September October November December".split(" "), km: "មករា កុម្ភៈ មីនា មេសា ឧសភា មិថុនា កក្កដា សីហា កញ្ញា តុលា វិច្ឆិកា ធ្នូ".split(" ") };
const WEEKDAYS = { en: "Sun Mon Tue Wed Thu Fri Sat".split(" "), km: "អាទិត្យ ចន្ទ អង្គារ ពុធ ព្រហស្បតិ៍ សុក្រ សៅរ៍".split(" ") };

/** One language at a time (Gamini, 2026-12-31). The choice is saved on the student's record. */
export function useStudyLang(start: StudyLang) {
  const stage = useContext(Stage), [own, set] = useState(start), lang = stage ? stage.lang : own;
  const km = lang === "km";
  return {
    lang, km,
    pick: stage ? stage.pick : (l: StudyLang) => { set(l); saveStudy({ lang: l }).catch(() => undefined); }, // only the choice for next time is lost
    of: (p: Readonly<Pair>) => p[km ? 1 : 0],
    num: (x: string | number) => (km ? digits(x) : String(x)),
    w: (k: string, x: string | number = "", y: string | number = "") => WORDS[k][km ? 1 : 0].replace("{x}", km ? digits(x) : String(x)).replace("{y}", km ? digits(y) : String(y)),
    /** 28 Dec */
    short: (iso: string) => { const d = new Date(`${iso}T00:00:00Z`), month = MONTHS[lang][d.getUTCMonth()]; return km ? `${digits(d.getUTCDate())} ${month}` : `${WEEKDAYS.en[d.getUTCDay()]} ${d.getUTCDate()} ${month.slice(0, 3)}`; },
    date: (iso: string) => {
      const d = new Date(`${iso}T00:00:00Z`), day = WEEKDAYS[lang][d.getUTCDay()], month = MONTHS[lang][d.getUTCMonth()];
      return km ? `ថ្ងៃ${day} ទី${digits(d.getUTCDate())} ${month}` : `${day} ${d.getUTCDate()} ${month}`;
    },
  };
}
export type Words = ReturnType<typeof useStudyLang>;

export const FOCUS = "focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-s-main";
export const LINK = `text-s-link underline underline-offset-[3px] hover:text-s-main ${FOCUS}`;
export const PRIMARY = `inline-flex min-h-[48px] items-center rounded-full bg-s-main px-6 py-2 text-[17px] font-bold leading-snug text-s-on-main hover:bg-s-main-over disabled:opacity-60 ${FOCUS}`;

export const LangSwitch = ({ t, small }: { t: Words; small?: boolean }) => (
  <div role="group" aria-label={t.w("lang")} className="ml-auto inline-flex rounded-full bg-s-card p-1 text-[16px] font-semibold leading-snug">
    {STUDY_LANGS.map((l) => (
      <button key={l} type="button" lang={l} aria-pressed={t.lang === l} onClick={() => t.pick(l)} className={`${small ? "min-h-[32px] px-2.5 text-[15px]" : "min-h-[40px] px-4"} rounded-full ${FOCUS} ${t.lang === l ? "bg-s-ink text-s-on-ink" : "hover:bg-s-card"}`}>{l === "km" ? "ខ្មែរ" : "English"}</button>
    ))}
  </div>
);

/** The end of a practice: back to "My studies", or on the stage to the next lesson. */
export function EndLink({ t, next }: { t: Words; next: string }) {
  const stage = useContext(Stage);
  return stage ? <button type="button" onClick={stage.next} className={PRIMARY}>{t.w("next")}</button> : <a href={next} className={PRIMARY}>{t.w("tab2")}</a>;
}

export const Look = ({ t, small }: { t: Words; small?: boolean }) => <LookSwitch small={small} label={t.w("colours")} day={t.w("dayLook")} evening={t.w("eveningLook")} />;

/** Khmer letters reach far below the line, so Khmer text stands further apart. */
export function Shell({ t, top, head, children }: { t: Words; top: React.ReactNode; head: React.ReactNode; children: React.ReactNode }) {
  const stage = useContext(Stage), report = <p className="mt-12 border-t border-s-line pt-5"><a href={TELEGRAM_URL} target="_blank" rel="noopener noreferrer" className={`inline-flex min-h-[44px] items-center ${LINK}`}>{t.w("report")}</a></p>;
  if (stage) return <div lang={t.lang} className={`px-5 pb-20 pt-6 sm:px-7 ${t.km ? "leading-[1.85]" : ""}`}>{head}{children}{report}</div>;
  return (
    <main lang={t.lang} className={`study min-h-screen bg-s-page pb-24 text-[17px] text-s-text ${t.km ? "leading-[1.85]" : "leading-normal"}`}>
      <header className="bg-s-head px-4 pt-5 sm:px-8">
        <div className="mx-auto max-w-[1120px]">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
            {top}
            <span className="ml-auto flex flex-wrap items-center gap-2"><Look t={t} /><LangSwitch t={t} /></span>
          </div>
          {head}
        </div>
      </header>
      <div className="stage mx-auto max-w-[1120px] px-4 pt-8 sm:px-8 min-[1184px]:px-0">
        {children}
        {/* Students check the texts while they learn (Gamini, 2026-12-31). */}
        {report}
      </div>
    </main>
  );
}
