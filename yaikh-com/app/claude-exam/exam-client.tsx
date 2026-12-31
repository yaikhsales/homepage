"use client";

import { Fragment } from "react";
import Link from "next/link";
import { ArrowRight, Award, Layers, Lightbulb, LogIn, MapPin } from "lucide-react";
import LangFlags from "@/components/lang-flags";
import { CLAUDE_EXAMS as EXAMS } from "@/lib/claude-exams";
import { EXAM_FEE_PAID_USD, EXAM_FEE_USD, PARTNER_EMAIL_USD, TRACK_VIDEO, TRAINING_USD, type Track } from "@/lib/exam-program";
import { useLang } from "../i18n";
import { PAGES } from "../i18n-pages";
import { Back, BUTTON, CARD, Lines, Logos, Page, type Line } from "./ui";

/** Two paths, three steps each; the architect is the main one and comes first (Gamini, 2026-12-29). No `exam` = our own sessions. */
const PATHS: { title: string; tone: string; edge: string; steps: { step: string; who: string; exam?: string }[] }[] = [
  { title: "ex.pathA", tone: "text-yai-amber", edge: "!border-yai-orange", steps: [{ step: "ex.aware", who: "ex.awareA" }, { step: "ex.foundation", who: "ex.who3", exam: EXAMS.architectF }, { step: "ex.professional", who: "ex.who4", exam: EXAMS.architectP }] },
  { title: "ex.pathD", tone: "text-sky-300", edge: "!border-sky-400", steps: [{ step: "ex.aware", who: "ex.awareD" }, { step: "ex.foundation", who: "ex.who2", exam: EXAMS.developerF }, { step: "ex.professional", who: "ex.who5", exam: EXAMS.developerP }] },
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
  const costs = (track: Track): [React.ReactNode, string][] => [
    TRAINING_USD[track] ? [`US$${TRAINING_USD[track]}`, "ex.costYear"] : [<Lines key="free" of={lines("ex.zero")} rest="" />, "ex.costFree"],
    [`+ US$${PARTNER_EMAIL_USD}`, "ex.costMail"],
    [`+ US$${EXAM_FEE_USD}–${EXAM_FEE_PAID_USD}`, "ex.costExam"],
  ];
  const tracks: { track: Track; title: string; icon: React.ReactNode }[] = [
    // eslint-disable-next-line @next/next/no-img-element
    { track: "cambodia", title: "ex.free", icon: <img src="/images/flag-cambodia.png" alt="" className="h-16 w-auto rounded-lg shadow" /> },
    // eslint-disable-next-line @next/next/no-img-element
    { track: "international", title: "ex.intl", icon: <img src="/images/globe-3d.webp" alt="" width={88} height={88} className="h-[88px] w-[88px]" /> },
  ];
  return (
    <Page bare>
      {/* One row at the top: logos and title left, flags with the student login under them right, the way back under the
          logos (Gamini, 2026-12-31). Arranged for a 13 to 15 inch laptop; the phone gets its own version later. */}
      <div className="mb-6 flex flex-col items-start gap-3 lg:absolute lg:right-0 lg:top-0 lg:z-10 lg:mb-0 lg:items-end">
        <LangFlags big />
        {/* The study plan sends anyone who is not signed in, or not accepted yet, to /claude-exam/my. A plain link on purpose:
            the browser must ask the server each time, not reuse an answer from before the login. */}
        <a href="/claude-exam/training" className={BUTTON.replace("min-h-[52px]", "min-h-[48px]").replace("py-3", "py-2")}><LogIn size={20} aria-hidden="true" className="shrink-0" />{line("ex.login")}</a>
      </div>
      <header className="flex flex-col gap-5 sm:flex-row sm:items-end sm:gap-7">
        <Logos />
        <div>
          <h1>
            {!picked && <span lang="km" className="block text-2xl font-bold leading-relaxed">{KM_TITLE}</span>}
            <span className="block font-serif text-4xl font-semibold leading-tight tracking-tight sm:text-5xl">{t("nav.exam")}</span>
          </h1>
          <p className="mt-2 text-[17px] text-white/85">{line("ex.partner")}</p>
        </div>
      </header>
      <div className="mt-2"><Back href="/" text={line("back.home")} /></div>

      <div className="mt-3 grid gap-5 lg:grid-cols-2 lg:grid-rows-[auto_1fr_repeat(5,auto)] lg:gap-y-0">
        {/* Text left, film right (Gamini, 2026-12-30); on a phone the film comes last.
            Side by side, both cards share the same 7 rows, so prices, boxes and buttons always line up. */}
        {tracks.map((c) => (
          <div key={c.track} className="group relative flex flex-col rounded-3xl sm:grid sm:grid-cols-[minmax(0,1fr)_auto] sm:grid-rows-[auto_1fr_repeat(5,auto)] sm:gap-x-6 lg:gap-x-4 lg:row-span-7 lg:grid-rows-subgrid border-2 border-yai-amber/60 bg-white/[0.1] p-6 transition hover:border-yai-amber hover:bg-white/[0.15] sm:p-8">
            <span className="flex h-[88px] items-center sm:col-start-1 sm:row-start-1">{c.icon}</span>
            <h2 className="mt-4 text-[26px] sm:col-start-1 sm:row-start-2 font-bold sm:text-[28px] xl:text-[31px]"><Lines of={lines(c.title)} first="!leading-[1.65]" rest="!leading-[1.35] font-serif text-[25px] font-semibold text-white/95 sm:text-[27px] xl:text-[30px]" /></h2>
            {/* Everything a student pays, big number first. On a phone the words go under the number. */}
            <dl className="mt-5 grid items-center gap-x-6 gap-y-1 text-[20px] font-semibold sm:col-span-2 sm:row-span-3 sm:row-start-3 sm:grid-cols-[auto_minmax(0,1fr)] sm:grid-rows-subgrid sm:gap-y-3">
              {costs(c.track).map(([amount, what], i) => (
                <Fragment key={what}>
                  <dt className={`font-bold text-yai-amber ${i ? "text-[26px]" : "text-[34px]"}`}>{amount}</dt>
                  <dd className="mb-3 border-l-4 border-yai-amber/60 pl-4 sm:mb-0"><Lines of={lines(what)} rest="" /></dd>
                </Fragment>
              ))}
            </dl>
            <p className="mt-5 flex items-center gap-3 rounded-2xl sm:col-span-2 bg-white/[0.12] px-4 py-3 text-[21px] font-bold"><MapPin size={28} aria-hidden="true" className="shrink-0 text-yai-amber" /><span><Lines of={lines("ex.freeT")} rest="" /></span></p>
            <span className="mt-auto pt-6 sm:col-span-2">
              {/* The link covers the whole card; only the film lies above it. */}
              <Link href={`/claude-exam/${c.track}`} className="inline-flex min-h-[52px] items-center gap-2 rounded-full bg-yai-orange px-6 py-2.5 text-[17px] font-bold leading-snug transition after:absolute after:inset-0 after:rounded-3xl group-hover:bg-yai-orange-dark focus-visible:outline-none focus-visible:after:outline focus-visible:after:outline-2 focus-visible:after:outline-offset-2 focus-visible:after:outline-white">
                <span><Lines of={lines("ex.see")} rest="" /></span><ArrowRight size={20} aria-hidden="true" className="shrink-0" />
              </Link>
            </span>
            {TRACK_VIDEO[c.track] && (
              <video controls playsInline preload="none" src={TRACK_VIDEO[c.track]} poster={TRACK_VIDEO[c.track]!.replace(/\.mp4$/, ".jpg")} aria-label={line(c.title)} className="relative z-10 mx-auto mt-7 aspect-[9/16] w-full max-w-[348px] sm:col-start-2 sm:row-span-2 sm:row-start-1 sm:mt-0 sm:w-[252px] lg:w-[198px] xl:w-[240px] rounded-2xl bg-black object-cover" />
            )}
          </div>
        ))}
      </div>

      {PATHS.map((p) => (
        <section key={p.title} className="mt-12">
          <h2 className="mb-5 text-[26px] font-bold sm:text-3xl"><Lines of={lines(p.title)} rest={`font-serif font-semibold ${p.tone}`} /></h2>
          <ol className="grid gap-5 md:grid-cols-3">
            {p.steps.map((s, i) => {
              const Icon = ICONS[i];
              return (
                <li key={s.step} className={`${CARD} ${p.edge} flex flex-col p-6`}>
                  <span className={`flex items-center justify-between ${p.tone}`}>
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
