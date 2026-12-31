"use client";

/* What the study plan and the lesson pages share: ticks, the language, and the light page with its sky-blue head. */
import { useState } from "react";
import { STUDY_LANGS, type StudyLang } from "@/lib/exam-plan";
import type { Pair } from "@/lib/exam-training";
import { TELEGRAM_URL } from "../ui";
import { WORDS } from "./words";

export async function saveStudy(body: object) {
  const d = await (await fetch("/api/exam-students/training", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) })).json();
  if (!d.ok) throw new Error(d.error);
  return d;
}
export const wrongKey = (e: unknown) => ((e as Error).message === "unauthorized" ? "x.unauthorized" : "x.server");

/** Ticks are saved one by one; a failed save puts the tick back and says so. */
export function useTicks(start: string[]) {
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
  return { ticks, setTicks, toggle, answered, wrong };
}

const digits = (x: string | number) => String(x).replace(/\d/g, (d) => "០១២៣៤៥៦៧៨៩"[+d]);
const MONTHS = { en: "January February March April May June July August September October November December".split(" "), km: "មករា កុម្ភៈ មីនា មេសា ឧសភា មិថុនា កក្កដា សីហា កញ្ញា តុលា វិច្ឆិកា ធ្នូ".split(" ") };
const WEEKDAYS = { en: "Sun Mon Tue Wed Thu Fri Sat".split(" "), km: "អាទិត្យ ចន្ទ អង្គារ ពុធ ព្រហស្បតិ៍ សុក្រ សៅរ៍".split(" ") };

/** One language at a time (Gamini, 2026-12-31). The choice is saved on the student's record. */
export function useStudyLang(start: StudyLang) {
  const [lang, set] = useState(start);
  const km = lang === "km";
  return {
    lang, km,
    pick: (l: StudyLang) => { set(l); saveStudy({ lang: l }).catch(() => undefined); }, // only the choice for next time is lost
    of: (p: Readonly<Pair>) => p[km ? 1 : 0],
    num: (x: string | number) => (km ? digits(x) : String(x)),
    w: (k: string, x: string | number = "", y: string | number = "") => WORDS[k][km ? 1 : 0].replace("{x}", km ? digits(x) : String(x)).replace("{y}", km ? digits(y) : String(y)),
    date: (iso: string) => {
      const d = new Date(`${iso}T00:00:00Z`), day = WEEKDAYS[lang][d.getUTCDay()], month = MONTHS[lang][d.getUTCMonth()];
      return km ? `ថ្ងៃ${day} ទី${digits(d.getUTCDate())} ${month}` : `${day} ${d.getUTCDate()} ${month}`;
    },
  };
}
export type Words = ReturnType<typeof useStudyLang>;

export const FOCUS = "focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-[#C24E00]";
export const LINK = `text-[#0B5C96] underline underline-offset-[3px] hover:text-[#C24E00] ${FOCUS}`;
export const PRIMARY = `inline-flex min-h-[48px] items-center rounded-full bg-[#C24E00] px-6 py-2 text-[17px] font-bold leading-snug text-white hover:bg-[#A84300] disabled:opacity-60 ${FOCUS}`;

export const LangSwitch = ({ t }: { t: Words }) => (
  <div role="group" aria-label={t.w("lang")} className="ml-auto inline-flex rounded-full bg-white/70 p-1 text-[16px] font-semibold leading-snug">
    {STUDY_LANGS.map((l) => (
      <button key={l} type="button" lang={l} aria-pressed={t.lang === l} onClick={() => t.pick(l)} className={`min-h-[40px] rounded-full px-4 ${FOCUS} ${t.lang === l ? "bg-yai-navy text-white" : "hover:bg-white"}`}>{l === "km" ? "ខ្មែរ" : "English"}</button>
    ))}
  </div>
);

/** Khmer letters reach far below the line, so Khmer text stands further apart. */
export function Shell({ t, top, head, children }: { t: Words; top: React.ReactNode; head: React.ReactNode; children: React.ReactNode }) {
  return (
    <main lang={t.lang} className={`min-h-screen bg-white pb-24 text-[17px] text-yai-navy ${t.km ? "leading-[1.85]" : "leading-normal"}`}>
      <header className="bg-[#BFE3F7] px-4 pt-5 sm:px-8">
        <div className="mx-auto max-w-[1120px]">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
            {top}
            <LangSwitch t={t} />
          </div>
          {head}
        </div>
      </header>
      <div className="mx-auto max-w-[1120px] px-4 pt-8 sm:px-8 min-[1184px]:px-0">
        {children}
        {/* Students check the texts while they learn (Gamini, 2026-12-31). */}
        <p className="mt-12 border-t border-[#D7E1EA] pt-5"><a href={TELEGRAM_URL} target="_blank" rel="noopener noreferrer" className={`inline-flex min-h-[44px] items-center ${LINK}`}>{t.w("report")}</a></p>
      </div>
    </main>
  );
}
