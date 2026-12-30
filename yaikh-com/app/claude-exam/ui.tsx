"use client";

/* Shared looks of the Claude certification pages: the night-blue page, the round glass cards, the three logos. */
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import ClaudeMark from "@/components/claude-mark";
import LangFlags from "@/components/lang-flags";
import { useLang, type Lang } from "../i18n";
import type { Pair } from "@/lib/exam-training";
import { COPY } from "./copy";

export const TELEGRAM_URL = "https://t.me/yaikh1";
export const CARD = "rounded-3xl border border-white/15 bg-white/[0.07]";
export const BUTTON = "inline-flex min-h-[52px] items-center justify-center gap-2 rounded-full bg-yai-orange px-7 py-3 text-center text-[18px] font-bold leading-snug text-white transition hover:bg-yai-orange-dark focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white disabled:opacity-60";

export const PANEL = "rounded-3xl bg-white p-5 text-yai-navy shadow-2xl sm:p-8";
export const SOFT = "text-slate-600";

export type Line = { lang: string; text: string };

/** Khmer with English under it. The English flag, or any flag these pages have no words for, shows English alone. */
export function useCopy() {
  const { lang, picked } = useLang();
  const both = !picked || lang === "km";
  /** Words that are not in copy.ts: lessons, courses, questions. */
  const pair = ([en, km]: Pair): Line[] => (both ? [{ lang: "km", text: km }, { lang: "en", text: en }] : [{ lang: "en", text: en }]);
  const say = (k: string, x?: string | number) => pair(COPY[k].map((s) => (x === undefined ? s : s.replace("{x}", String(x)))) as Pair);
  /** Both on one line, for labels, buttons and messages. */
  const line = (k: string, x?: string | number) => say(k, x).map((l) => l.text).join(" · ");
  return { say, line, pair };
}

/** Khmer letters reach far below the line, so Khmer lines stand further apart. */
export function Lines({ of, first = "", rest = "text-white/80" }: { of: Line[]; first?: string; rest?: string }) {
  return <>{of.map((l, i) => <span key={l.lang} lang={l.lang} className={`block ${l.lang === "km" ? "leading-[1.9]" : "leading-relaxed"} ${i ? rest : first}`}>{l.text}</span>)}</>;
}

const LOGO = "relative grid h-14 w-14 place-items-center rounded-full bg-[#F0EEE6] object-cover shadow-lg sm:h-16 sm:w-16";
/** Yai, Claude, Anthropic: three logos, one size, one line (Gamini, 2026-12-29). Behind them two flags on crossed poles:
 *  Cambodia above Yai, the USA above Anthropic (Gamini, 2026-12-30). Our own drawing, no stock photo. */
export function Logos() {
  return (
    <div className="relative flex w-[282px] shrink-0 items-center justify-center gap-3 pt-[104px]">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/images/flags-cambodia-usa.webp" alt="" width={282} height={165} className="absolute -top-2 left-0 h-[165px] sm:top-0 w-[282px] max-w-none" />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/images/yai-logo.jpg" alt="Yai" className={LOGO} />
      <span role="img" aria-label="Claude" className={LOGO}><ClaudeMark className="h-9 w-9" /></span>
      <span role="img" aria-label="Anthropic" className={LOGO}>
        <svg viewBox="0 0 24 24" fill="#191919" aria-hidden="true" className="h-9 w-9"><path d="M17.3041 3.541h-3.6718l6.696 16.918H24Zm-10.6082 0L0 20.459h3.7442l1.3693-3.5527h7.0052l1.3693 3.5528h3.7442L10.5363 3.5409Zm-.3712 10.2232 2.2914-5.9456 2.2914 5.9456Z" /></svg>
      </span>
    </div>
  );
}

export function Page({ children, back, flags }: { children: React.ReactNode; back?: { href: string; text: string }; flags?: Lang[] }) {
  return (
    <main className="relative min-h-screen overflow-clip mesh-hero grain px-4 py-6 text-white sm:px-6 sm:py-10">
      <div className="relative mx-auto max-w-6xl pb-24">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          {back ? <Link href={back.href} className="inline-flex min-h-[44px] items-center gap-2 text-[16px] font-semibold text-white/90 hover:text-white"><ArrowLeft size={18} aria-hidden="true" />{back.text}</Link> : <span />}
          <LangFlags big only={flags} />
        </div>
        {children}
      </div>
    </main>
  );
}
