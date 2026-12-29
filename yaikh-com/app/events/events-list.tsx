"use client";

import Link from "next/link";
import LangFlags from "@/components/lang-flags";
import { formatDateRange, formatTimeRange, cateringItems } from "@/lib/event-format";
import { useLang, type Lang } from "../i18n";
import { PAGES } from "../i18n-pages";

export type EventRow = {
  id: string; href: string; titleEn: string; titleKm?: string; venue?: string; catering: string[];
  date: string; endDate?: string; startTime?: string; endTime?: string; time?: string;
};

/* Most browsers carry no Khmer dates and would show English ones. */
const KM_DAYS = ["អាទិត្យ", "ច័ន្ទ", "អង្គារ", "ពុធ", "ព្រហស្បតិ៍", "សុក្រ", "សៅរ៍"];
const KM_MONTHS = ["មករា", "កុម្ភៈ", "មីនា", "មេសា", "ឧសភា", "មិថុនា", "កក្កដា", "សីហា", "កញ្ញា", "តុលា", "វិច្ឆិកា", "ធ្នូ"];
const kmDate = (d: Date) => `ថ្ងៃ${KM_DAYS[d.getUTCDay()]} ទី${d.getUTCDate()} ${KM_MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;

/* English keeps the shared wording; the other languages use the browser's own date names. */
function dateIn(lang: Lang, e: EventRow): string {
  const from = new Date(`${e.date}T00:00:00Z`), to = new Date(`${e.endDate || e.date}T00:00:00Z`);
  if (lang === "en" || Number.isNaN(from.getTime()) || Number.isNaN(to.getTime())) return formatDateRange(e);
  if (lang === "km") return to > from ? `${kmDate(from)} – ${kmDate(to)}` : kmDate(from);
  const f = new Intl.DateTimeFormat(lang, { weekday: "short", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
  return to > from ? f.formatRange(from, to) : f.format(from);
}

export default function EventsList({ events }: { events: EventRow[] }) {
  const { t, lang, picked } = useLang();
  return (
    <main className="relative min-h-screen overflow-hidden mesh-hero grain text-white px-4 py-6 sm:px-6 sm:py-10">
      <div className="relative mx-auto max-w-3xl">
        <div className="flex flex-wrap items-center gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/images/yai-logo.jpg" alt="Yai" className="h-9 w-auto rounded-md shadow" />
          <h1 className="text-2xl font-extrabold text-white">{t("nav.events")}</h1>
          <div className="sm:ml-auto"><LangFlags big /></div>
        </div>

        {events.length === 0 ? (
          <p className="mt-5 rounded-2xl border border-white/15 bg-white/5 p-8 text-white/70">{t("ev.none")}</p>
        ) : (
          <ul className="mt-5 space-y-3">
            {events.map((e) => (
              <li key={e.id}>
                <Link href={e.href}
                  className="flex items-stretch overflow-hidden rounded-xl border border-white/15 bg-white/10 transition hover:border-white/40 hover:bg-white/15">
                  <div className="min-w-0 flex-1 px-4 py-3">
                    {/* The organiser writes the title in English and Khmer: the Khmer one shows for Khmer and before a flag is picked. */}
                    {e.titleKm && (!picked || lang === "km") ? (
                      <p lang="km" className="text-[15px] font-bold leading-snug text-white">{e.titleKm}</p>
                    ) : null}
                    <h2 className="text-[15px] font-bold leading-snug text-white/90">{e.titleEn}</h2>
                    <p className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] text-white/80">
                      <span>📅 {dateIn(lang, e)}</span>
                      {formatTimeRange(e) ? <span>🕘 {formatTimeRange(e)}</span> : null}
                      {e.venue ? <span>📍 {e.venue}</span> : null}
                      {e.catering.length > 0 ? (
                        <span>{cateringItems(e.catering).map((c) => `${c.icon} ${t(`ev.${c.value}`)}`).join("  ")}</span>
                      ) : null}
                    </p>
                  </div>
                  <span className="flex min-w-[140px] flex-col items-center justify-center bg-yai-orange px-4 text-center text-white shadow-lg sm:min-w-[170px]">
                    {!picked && <span lang="km" className="text-[15px] font-bold leading-tight">{PAGES["ev.register"][1]}</span>}
                    <span className="mt-0.5 text-xl font-extrabold leading-tight sm:text-2xl">{t("ev.register")} →</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}

        <div className="mt-6">
          <Link href="/" className="text-sm font-semibold text-white/60 underline hover:text-white">{t("back.home")}</Link>
        </div>
      </div>
    </main>
  );
}
