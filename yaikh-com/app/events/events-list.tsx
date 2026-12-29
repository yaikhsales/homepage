"use client";

import Link from "next/link";
import LangFlags from "@/components/lang-flags";
import PhotoSlideshow from "@/components/event/PhotoSlideshow";
import { TeamsIcon } from "@/components/event/TeamsIcon";
import { formatDateRange, cateringItems } from "@/lib/event-format";
import { useLang, type Lang } from "../i18n";
import { PAGES } from "../i18n-pages";

export type SessionRow = {
  no: number; date: string; endDate?: string; time: string; mode: "onsite" | "online"; place: string; over: boolean; photos: string[];
};
export type EventRow = { id: string; href: string; titleEn: string; titleKm?: string; titleZh?: string; catering: string[]; sessions: SessionRow[] };

/* Most browsers carry no Khmer dates and would show English ones. */
const KM_DAYS = ["អាទិត្យ", "ច័ន្ទ", "អង្គារ", "ពុធ", "ព្រហស្បតិ៍", "សុក្រ", "សៅរ៍"];
const KM_MONTHS = ["មករា", "កុម្ភៈ", "មីនា", "មេសា", "ឧសភា", "មិថុនា", "កក្កដា", "សីហា", "កញ្ញា", "តុលា", "វិច្ឆិកា", "ធ្នូ"];
const kmDate = (d: Date) => `ថ្ងៃ${KM_DAYS[d.getUTCDay()]} ទី${d.getUTCDate()} ${KM_MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;

/* English keeps the shared wording; the other languages use the browser's own date names. */
function dateIn(lang: Lang, e: { date: string; endDate?: string }): string {
  const from = new Date(`${e.date}T00:00:00Z`), to = new Date(`${e.endDate || e.date}T00:00:00Z`);
  if (lang === "en" || Number.isNaN(from.getTime()) || Number.isNaN(to.getTime())) return formatDateRange(e);
  if (lang === "km") return to > from ? `${kmDate(from)} – ${kmDate(to)}` : kmDate(from);
  const f = new Intl.DateTimeFormat(lang, { weekday: "short", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
  return to > from ? f.formatRange(from, to) : f.format(from);
}

function Details({ s, catering, next }: { s: SessionRow; catering: string[]; next?: boolean }) {
  const { t, lang } = useLang();
  return (
    <>
      <p className="flex flex-wrap items-center gap-2 text-[13px] font-bold">
        <span className={`rounded-full px-3 py-1 ${s.mode === "online" ? "bg-sky-300 text-yai-navy" : "bg-amber-300 text-yai-navy"}`}>{t(s.mode === "online" ? "ev.online" : "ev.onsite")}</span>
        {s.mode === "online" && s.place === "Teams" && <TeamsIcon className="h-9 w-9" />}
        {s.mode === "onsite" && /\bCGTI\b/i.test(s.place) && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src="/cgti-icon.png" alt="CGTI" className="h-9 w-9 rounded-full" />
        )}
        {next && <span className="rounded-full bg-yai-orange px-3 py-1 text-white">{t("ev.nextup")}</span>}
        {s.over && <span className="rounded-full border border-white/40 px-3 py-1 text-white/90">{t("ev.finished")}</span>}
      </p>
      <h3 className="mt-2 text-[18px] font-extrabold leading-snug text-white">{dateIn(lang, s)}</h3>
      <p className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-[14px] text-white/85">
        {s.time && <span>🕘 {s.time}</span>}
        {s.place && <span>{s.mode === "online" ? "💻" : "📍"} {s.place}</span>}
        {!s.over && s.mode === "onsite" && cateringItems(catering).map((c) => <span key={c.value}>{c.icon} {t(`ev.${c.value}`)}</span>)}
      </p>
    </>
  );
}

export default function EventsList({ events }: { events: EventRow[] }) {
  const { t, lang, picked } = useLang();
  return (
    <main className="relative min-h-screen overflow-hidden mesh-hero grain text-white px-4 py-6 sm:px-6 sm:py-10">
      <div className="relative mx-auto max-w-5xl pb-20">
        <div className="flex flex-wrap items-center gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/images/yai-logo.jpg" alt="Yai" className="h-9 w-auto rounded-md shadow" />
          <h1 className="text-2xl font-extrabold text-white">{t("nav.events")}</h1>
          <div className="sm:ml-auto"><LangFlags big /></div>
        </div>

        {events.length === 0 && <p className="mt-5 rounded-2xl border border-white/15 bg-white/5 p-8 text-white/80">{t("ev.none")}</p>}

        {events.map((e, n) => {
          // Coming days first, the nearest on top; then what is over, the latest first and the oldest at the bottom.
          const byDate = [...e.sessions].sort((a, b) => a.date.localeCompare(b.date));
          const coming = byDate.filter((s) => !s.over);
          const over = byDate.filter((s) => s.over).reverse();
          const title = lang === "zh" && e.titleZh ? e.titleZh : e.titleEn;
          return (
            <section key={e.id} className="mt-8">
              {/* The organiser writes the titles: the Khmer one shows for Khmer and before a flag is picked. */}
              {e.titleKm && (!picked || lang === "km") && <p lang="km" className="text-[19px] font-bold leading-relaxed text-white">{e.titleKm}</p>}
              <h2 className="text-[19px] font-extrabold leading-snug text-white sm:text-[22px]">{title}</h2>

              {coming.length > 0 && (
                <ul className="mt-5 grid gap-3 md:grid-cols-2">
                  {coming.map((s, i) => (
                    // The very next day we meet glows; events come sorted, so it is the first of the first.
                    <li key={s.no} className={`flex items-stretch overflow-hidden rounded-2xl border ${n === 0 && i === 0 ? "event-next border-yai-amber bg-white/20" : "border-white/20 bg-white/10"}`}>
                      <div className="min-w-0 flex-1 p-5"><Details s={s} catering={e.catering} next={n === 0 && i === 0} /></div>
                      <Link href={e.href} className="flex min-w-[120px] flex-col items-center justify-center bg-yai-orange px-4 text-center text-white transition hover:brightness-110">
                        {!picked && <span lang="km" className="text-[15px] font-bold leading-tight">{PAGES["ev.register"][1]}</span>}
                        <span className="mt-0.5 text-[19px] font-extrabold leading-tight">{t("ev.register")} →</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}

              {over.some((s) => s.photos.length > 0) && (
                <p className="mt-7 text-[17px] font-bold text-yai-amber">
                  {!picked && <span lang="km">{PAGES["ev.highlights"][1]} · </span>}{t("ev.highlights")}
                </p>
              )}
              {over.length > 0 && (
                <div className="mt-3 grid items-start gap-3 md:grid-cols-2">
                  {over.map((s) => (
                    <article key={s.no} className={`overflow-hidden rounded-2xl border border-white/20 ${s.photos.length ? "bg-white/10" : "bg-black/20"}`}>
                      {s.photos.length > 0 && <PhotoSlideshow photos={s.photos} label={`${title} · ${dateIn(lang, s)}`} />}
                      <div className="p-5"><Details s={s} catering={e.catering} /></div>
                    </article>
                  ))}
                </div>
              )}
            </section>
          );
        })}

        <Link href="/" className="mt-8 inline-block text-[15px] font-semibold text-white/80 underline hover:text-white">{t("back.home")}</Link>
      </div>
    </main>
  );
}
