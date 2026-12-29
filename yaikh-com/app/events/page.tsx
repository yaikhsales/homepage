/* /events — the public list of events we are running.
 *
 * This is what the Events link in the site header points at. It is NOT the
 * /task board: that one is internal, gated, and full of the Telegram scout's
 * feed. A visitor should see only the events we host and a way into the
 * sign-up form.
 *
 * Shows our own events (origin "manual") dated today or later.
 */
import { getDb } from "@/lib/mongo";
import { backfillEventNumbers } from "@/lib/event-number";
import { cateringItems } from "@/lib/event-format";
import { LangProvider } from "../i18n";
import EventsList, { type EventRow } from "./events-list";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const metadata = {
  title: "Events · Yai",
  description: "Workshops, trainings and meetings hosted by Yai.",
};

export default async function EventsPage() {
  const today = new Date();
  const iso = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;

  let events: Array<Record<string, unknown>> = [];
  try {
    const db = await getDb();
    await backfillEventNumbers(db);
    events = await db
      .collection("task_events")
      .find({ origin: "manual", $or: [{ date: { $gte: iso } }, { endDate: { $gte: iso } }] })
      .sort({ date: 1 })
      .limit(100)
      .toArray();
  } catch {
    events = [];
  }

  const text = (v: unknown) => (v ? String(v) : undefined);
  const rows: EventRow[] = events.map((e) => ({
    id: String(e._id),
    href: e.slug ? `/${String(e.slug)}` : `/e/${String(e._id)}`,
    titleEn: String(e.titleEn || e.title), titleKm: text(e.titleKm), venue: text(e.venue),
    catering: cateringItems(e.catering).map((c) => c.value),
    date: String(e.date), endDate: text(e.endDate), startTime: text(e.startTime), endTime: text(e.endTime), time: text(e.time),
  }));
  return <LangProvider remember><EventsList events={rows} /></LangProvider>;
}
