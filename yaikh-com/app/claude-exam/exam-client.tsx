"use client";

import Link from "next/link";
import { ArrowRight, Award, Globe2, Layers, Lightbulb } from "lucide-react";
import { CLAUDE_EXAMS as EXAMS } from "@/lib/claude-exams";
import { TRAINING_USD, type Track } from "@/lib/exam-program";
import { useLang } from "../i18n";
import { PAGES } from "../i18n-pages";
import { CARD, Lines, Logos, Page, type Line } from "./ui";

/** Two paths, three steps each; the architect is the main one and comes first (Gamini, 2026-12-29). No `exam` = our own sessions. */
const PATHS: { title: string; steps: { step: string; who: string; exam?: string }[] }[] = [
  { title: "ex.pathA", steps: [{ step: "ex.aware", who: "ex.awareA" }, { step: "ex.foundation", who: "ex.who3", exam: EXAMS.architectF }, { step: "ex.professional", who: "ex.who4", exam: EXAMS.architectP }] },
  { title: "ex.pathD", steps: [{ step: "ex.aware", who: "ex.awareD" }, { step: "ex.foundation", who: "ex.who2", exam: EXAMS.developerF }, { step: "ex.professional", who: "ex.who5", exam: EXAMS.developerP }] },
];
const KM_TITLE = "ការប្រឡងវិញ្ញាបនបត្រ Claude";
const ICONS = [Lightbulb, Layers, Award];

/** Khmer first with English under it until the visitor picks a flag. The Khmer flag keeps both; any other shows that language alone. */
function useLines() {
  const { t, lang, picked } = useLang();
  return (k: string, x?: number): Line[] =>
    picked && lang !== "km" ? [{ lang, text: t(k, x) }] : (["km", "en"] as const).map((l) => ({ lang: l, text: PAGES[k][l === "km" ? 1 : 0].replace("{x}", String(x)) }));
}

export default function ExamClient() {
  const { t, picked } = useLang();
  const lines = useLines();
  const line = (k: string) => lines(k).map((l) => l.text).join(" · ");
  const tracks: { track: Track; title: string; price: Line[]; icon: React.ReactNode }[] = [
    // eslint-disable-next-line @next/next/no-img-element
    { track: "cambodia", title: "ex.free", price: lines("ex.zero"), icon: <img src="/images/flag-cambodia.png" alt="" className="h-12 w-auto rounded-lg shadow" /> },
    { track: "international", title: "ex.intl", price: lines("ex.year", TRAINING_USD.international), icon: <Globe2 size={48} strokeWidth={1.5} aria-hidden="true" className="text-yai-amber" /> },
  ];
  return (
    <Page back={{ href: "/", text: line("back.home") }}>
      <header className="flex flex-col gap-5 sm:flex-row sm:items-center sm:gap-7">
        <Logos />
        <div>
          <h1>
            {!picked && <span lang="km" className="block text-2xl font-bold leading-relaxed">{KM_TITLE}</span>}
            <span className="block font-serif text-4xl font-semibold leading-tight tracking-tight sm:text-5xl">{t("nav.exam")}</span>
          </h1>
          <p className="mt-2 text-[17px] text-white/85">{line("ex.partner")}</p>
        </div>
      </header>

      <div className="mt-10 grid gap-5 md:grid-cols-2">
        {tracks.map((c) => (
          <Link key={c.track} href={`/claude-exam/${c.track}`} className="group flex flex-col rounded-3xl border-2 border-yai-amber/60 bg-white/[0.1] p-6 transition hover:border-yai-amber hover:bg-white/[0.15] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white sm:p-8">
            <span className="flex h-12 items-center">{c.icon}</span>
            <h2 className="mt-5 text-[22px] font-bold sm:text-2xl"><Lines of={lines(c.title)} rest="font-serif text-[21px] font-semibold text-white/95 sm:text-[23px]" /></h2>
            <p className="mt-3 text-[21px] font-bold text-yai-amber"><Lines of={c.price} rest="" /></p>
            <p className="mt-2 text-[17px] text-white/85">{line("ex.freeT")}</p>
            <span className="mt-auto pt-6">
              <span className="inline-flex min-h-[52px] items-center gap-2 rounded-full bg-yai-orange px-6 py-2.5 text-[17px] font-bold leading-snug transition group-hover:bg-yai-orange-dark">
                <span><Lines of={lines("ex.see")} rest="" /></span><ArrowRight size={20} aria-hidden="true" className="shrink-0" />
              </span>
            </span>
          </Link>
        ))}
      </div>
      <p className="mt-5"><Link href="/claude-exam/my" className="inline-flex min-h-[44px] items-center text-[17px] font-semibold underline decoration-white/40 underline-offset-4 hover:decoration-white">{line("ex.my")}</Link></p>

      {PATHS.map((p) => (
        <section key={p.title} className="mt-12">
          <h2 className="mb-5 text-[26px] font-bold sm:text-3xl"><Lines of={lines(p.title)} rest="font-serif font-semibold text-yai-amber" /></h2>
          <ol className="grid gap-5 md:grid-cols-3">
            {p.steps.map((s, i) => {
              const Icon = ICONS[i];
              return (
                <li key={s.step} className={`${CARD} flex flex-col p-6`}>
                  <span className="flex items-center justify-between text-yai-amber">
                    <span className="font-serif text-5xl font-semibold leading-none">{i + 1}</span><Icon size={30} strokeWidth={1.75} aria-hidden="true" />
                  </span>
                  <h3 className="mt-4 text-[22px] font-bold"><Lines of={lines(s.step)} rest="font-serif font-semibold" /></h3>
                  <p className="mt-3 border-t border-white/15 pt-3 text-[17px]"><Lines of={lines(s.who)} rest="text-white/80" /></p>
                  <p className="mt-auto pt-5 text-[17px] font-bold">
                    {s.exam || <Link href="/events" className="inline-flex min-h-[44px] items-center gap-2 underline decoration-white/40 underline-offset-4 hover:decoration-white">{line("ex.events")}<ArrowRight size={18} aria-hidden="true" /></Link>}
                  </p>
                </li>
              );
            })}
          </ol>
        </section>
      ))}

      <p className="mt-10 max-w-3xl text-[16px] text-white/80"><Lines of={lines("ex.note")} rest="" /></p>
    </Page>
  );
}
