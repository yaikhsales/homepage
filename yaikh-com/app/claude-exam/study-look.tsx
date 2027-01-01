"use client";

/* Day and evening colours of the study pages. The first visit follows the computer; after that the student's choice stays on the device.
 * The colours themselves are in study-colours.css. */
import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";
import LangFlags from "@/components/lang-flags";
import type { Lang } from "../i18n";
import { KEY } from "./study-first";
import { Back } from "./ui";

type Look = "day" | "evening";

export function LookSwitch({ label, day, evening, small }: { label: string; day: string; evening: string; small?: boolean }) {
  const [look, setLook] = useState<Look>();
  useEffect(() => setLook(document.documentElement.dataset.study === "evening" ? "evening" : "day"), []);
  const pick = (l: Look) => { setLook(l); document.documentElement.dataset.study = l; try { localStorage.setItem(KEY, l); } catch { /* only for this page */ } };
  return (
    <div role="group" aria-label={label} className="inline-flex rounded-full bg-s-card p-1 text-[16px] font-semibold leading-snug text-s-text">
      {([["day", day, Sun], ["evening", evening, Moon]] as const).map(([l, text, Icon]) => (
        <button key={l} type="button" data-colours={l} aria-pressed={look === l} onClick={() => pick(l)} title={small ? text : undefined} className={`inline-flex ${small ? "min-h-[32px] min-w-[34px] px-1.5" : "min-h-[40px] min-w-[40px] px-2.5 min-[900px]:px-3.5"} items-center justify-center gap-1.5 rounded-full focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-s-main ${look === l ? "bg-s-ink text-s-on-ink" : "hover:bg-s-soft"}`}><Icon size={17} aria-hidden="true" /><span className={small ? "sr-only" : "sr-only min-[900px]:not-sr-only"}>{text}</span></button>
      ))}
    </div>
  );
}

/* The mock exams, in the same colours. */
export const PANEL = "rounded-3xl border border-s-line bg-s-card p-5 text-s-text sm:p-8";
export const SOFT = "text-s-quiet";
export const BUTTON = "inline-flex min-h-[52px] items-center justify-center gap-2 rounded-full bg-s-main px-7 py-3 text-center text-[18px] font-bold leading-snug text-s-on-main hover:bg-s-main-over focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-s-main disabled:opacity-60";
export function StudyPage({ children, back, flags, look }: { children: React.ReactNode; back?: { href: string; text: string }; flags?: Lang[]; look: { label: string; day: string; evening: string } }) {
  return (
    <main className="study min-h-screen bg-s-page px-4 py-6 text-s-text sm:px-6 sm:py-8">
      <div className="mx-auto max-w-6xl pb-24">
        <div className="mb-7 flex flex-wrap items-center justify-between gap-4 [&_a]:!text-s-link">{back ? <Back {...back} /> : <span />}<div className="flex flex-wrap items-center gap-4"><LookSwitch {...look} /><LangFlags big only={flags} /></div></div>
        {children}
      </div>
    </main>
  );
}
