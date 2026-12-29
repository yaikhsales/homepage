/* /events — the public list of events we are running, and highlights of the finished ones.
 *
 * This is what the Events link in the site header points at. It is NOT the
 * /task board: that one is internal, gated, and full of the Telegram scout's
 * feed. A visitor should see only the events we host and a way into the
 * sign-up form.
 *
 * Shows our own events (origin "manual") with every session. A finished session
 * that has photos (Team calendar → Yai events → Photos) becomes a slideshow. An
 * event that is completely over stays only when it has photos to show.
 */
import { getDb } from "@/lib/mongo";
import { backfillEventNumbers } from "@/lib/event-number";
import { formatTimeRange, cateringItems } from "@/lib/event-format";
import { dayIsOver, sessionPlatform, type EventSessionDoc } from "@/lib/event-sessions";
import type { EventFile } from "@/lib/event-files";
import { LangProvider } from "../i18n";
import EventsList, { type EventRow } from "./events-list";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const metadata = {
  title: "Events",
  description: "Workshops, trainings and meetings hosted by Yai, and photos of the finished ones.",
};

const text = (v: unknown) => (v ? String(v) : undefined);

function toRow(e: Record<string, unknown>): EventRow {
  const id = String(e._id);
  const files = (Array.isArray(e.files) ? e.files : []) as EventFile[];
  const when = { date: String(e.date), endDate: text(e.endDate), startTime: text(e.startTime), endTime: text(e.endTime), time: text(e.time) };
  const sessions = Array.isArray(e.sessions) && e.sessions.length
    ? (e.sessions as EventSessionDoc[])
    : [{ no: 1, date: when.date, endDate: when.endDate, mode: "onsite" as const, venue: text(e.venue) ?? "", time: formatTimeRange(when) }];
  return {
    id,
    href: e.slug ? `/${String(e.slug)}` : `/e/${id}`,
    titleEn: String(e.titleEn || e.title), titleKm: text(e.titleKm), titleZh: text(e.titleZh),
    catering: cateringItems(e.catering).map((c) => c.value),
    // The join link stays on the server: this page is public.
    sessions: sessions.map((s, i) => ({
      no: s.no ?? i + 1, date: s.date, endDate: s.endDate, time: s.time || formatTimeRange(when), mode: s.mode,
      place: s.mode === "online" ? sessionPlatform(("join" in s && s.join?.link) || "") : s.venue,
      over: dayIsOver(s.endDate || s.date, { time: when.time, endTime: when.endTime, sessions }),
      photos: files.filter((f) => f.kind === "photo" && f.day === s.date).map((f) => `/api/events/${id}/files/${f.id}`),
    })),
  };
}

export default async function EventsPage() {
  let events: EventRow[] = [];
  try {
    const db = await getDb();
    await backfillEventNumbers(db);
    const rows = await db.collection("task_events").find({ origin: "manual" }).sort({ date: -1 }).limit(100).toArray();
    events = rows.map(toRow).filter((e) => e.sessions.some((s) => !s.over || s.photos.length > 0));
    // Something to register for comes first, the nearest day on top; then what is over, the latest on top.
    const next = (e: EventRow) => e.sessions.find((s) => !s.over)?.date ?? "";
    events.sort((a, b) => (next(a) && next(b) ? next(a).localeCompare(next(b)) : next(a) ? -1 : next(b) ? 1 : 0));
  } catch (error) {
    console.error("[events] could not load:", error);
  }
  return <LangProvider remember><EventsList events={events} /></LangProvider>;
}
