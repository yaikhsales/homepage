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
/** The Khmer word for "free" stays in one piece: a browser would break the line inside it. */
const whole = (t: string) => t.replaceAll("ឥតគិតថ្លៃ", "ឥត\u2060គិត\u2060ថ្លៃ");

export function Lines({ of, first = "", rest = "text-white/80" }: { of: Line[]; first?: string; rest?: string }) {
  return <>{of.map((l, i) => <span key={l.lang} lang={l.lang} className={`block ${l.lang === "km" ? "leading-[1.9]" : "leading-relaxed"} ${i ? rest : first}`}>{whole(l.text)}</span>)}</>;
}

const LOGO = "relative grid h-[5em] w-[5em] shrink-0 place-items-center overflow-hidden rounded-full bg-[#F0EEE6] shadow-lg";
/** Yai, Claude, Anthropic: three logos, one size, one line (Gamini, 2026-12-29). Two flags on crossed poles stand in the gap
 *  between Yai and Claude and touch no logo, as on the Facebook card (Gamini, 2026-12-30). Our own drawing, no stock photo.
 *  Every size is in em, so the text size here scales the whole group. */
export function Logos() {
  return (
    <div className="relative flex h-[10.3em] w-[17.8em] shrink-0 items-end justify-end gap-[1.06em] text-[16px] lg:text-[20px]">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/images/flags-cambodia-usa.webp" alt="" width={282} height={165} className="absolute left-0 top-0 h-[7.24em] w-[12.375em] max-w-none" />
      <span className={LOGO}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/images/yai-logo.jpg" alt="Yai" className="h-full w-full scale-[1.18] object-cover" />
      </span>
      <span role="img" aria-label="Claude" className={LOGO}><ClaudeMark className="h-[3.1em] w-[3.1em]" /></span>
      <span role="img" aria-label="Anthropic" className={LOGO}>
        <svg viewBox="0 0 24 24" fill="#191919" aria-hidden="true" className="h-[3.1em] w-[3.1em]"><path d="M17.3041 3.541h-3.6718l6.696 16.918H24Zm-10.6082 0L0 20.459h3.7442l1.3693-3.5527h7.0052l1.3693 3.5528h3.7442L10.5363 3.5409Zm-.3712 10.2232 2.2914-5.9456 2.2914 5.9456Z" /></svg>
      </span>
    </div>
  );
}

export function Back({ href, text }: { href: string; text: string }) {
  return <Link href={href} className="inline-flex min-h-[44px] items-center gap-2 text-[16px] font-semibold text-white/90 hover:text-white"><ArrowLeft size={18} aria-hidden="true" />{text}</Link>;
}

/** `bare`: the page puts its own way back and its own flags in its header. */
export function Page({ children, back, flags, bare }: { children: React.ReactNode; back?: { href: string; text: string }; flags?: Lang[]; bare?: boolean }) {
  return (
    <main className="relative min-h-screen overflow-clip mesh-hero grain px-4 py-6 text-white sm:px-6 sm:py-10">
      <div className="relative mx-auto max-w-6xl pb-24">
        {!bare && <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          {back ? <Back {...back} /> : <span />}
          <LangFlags big only={flags} />
        </div>}
        {children}
      </div>
    </main>
  );
}
