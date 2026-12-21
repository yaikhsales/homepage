/* /e/<id> — the public event page a QR code leads to.
 *
 * Deliberately outside the /task gate: the people arriving here scanned a
 * printed handout and have no access code. It shows only what an invitation
 * would show, and the sign-up form posts to the one public route in this
 * feature.
 */
import { notFound } from "next/navigation";
import { ObjectId } from "mongodb";
import { getDb } from "@/lib/mongo";
import { backfillEventNumbers } from "@/lib/event-number";
import { EventView } from "@/components/event/EventView";
import { publicFile, slidesWindow, type EventFile } from "@/lib/event-files";
import { formatTimeRange, cateringItems } from "@/lib/event-format";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export default async function EventPage({ params }: { params: { id: string } }) {
  // Reached either as /e/<id> or, through the /event001 rewrite, as
  // /e/001 — digits mean a running number.
  const byNumber = /^\d{1,6}$/.test(params.id);
  if (!byNumber && !ObjectId.isValid(params.id)) notFound();

  const db = await getDb();
  const find = () =>
    db.collection("task_events")
      .findOne(byNumber ? { eventNo: Number(params.id), origin: "manual" } : { _id: new ObjectId(params.id) });
  let event = await find();
  // An event saved before running numbers existed has none until the first
  // backfill — number them now rather than 404 a printed link.
  if (!event && byNumber) {
    await backfillEventNumbers(db);
    event = await find();
  }
  if (!event) notFound();

  const dates: string[] =
    Array.isArray(event.dates) && event.dates.length ? event.dates : [event.date];

  const when = {
    date: String(event.date),
    endDate: event.endDate ? String(event.endDate) : undefined,
    startTime: event.startTime ? String(event.startTime) : undefined,
    endTime: event.endTime ? String(event.endTime) : undefined,
    time: event.time ? String(event.time) : undefined,
  };
  const provided = cateringItems(event.catering);
  const mapUrl =
    typeof event.mapUrl === "string" && /^https:\/\//i.test(event.mapUrl) ? event.mapUrl : "";

  return (
    <main className="relative min-h-screen overflow-hidden mesh-hero grain text-white px-4 py-5 sm:px-6 sm:py-16">
      <div className="relative mx-auto grid max-w-5xl gap-5 lg:grid-cols-2 lg:grid-rows-[auto_1fr] lg:gap-x-12 lg:gap-y-6">
        <EventView
          ev={{
            id: String(event._id),
            title: String(event.titleEn || event.title),
            titleKm: typeof event.titleKm === "string" ? event.titleKm : "",
            titleZh: typeof event.titleZh === "string" ? event.titleZh : "",
            date: when.date,
            endDate: when.endDate,
            time: formatTimeRange(when),
            venue: event.venue ? String(event.venue) : "",
            mapUrl,
            catering: provided.map((c) => c.value),
            dates,
            sessions: Array.isArray(event.sessions)
              ? (event.sessions as Record<string, unknown>[]).map((s) => ({
                  no: typeof s.no === "number" ? s.no : undefined,
                  date: String(s.date || ""),
                  endDate: typeof s.endDate === "string" ? s.endDate : undefined,
                  mode: s.mode === "online" || s.mode === "onsite" ? s.mode : undefined,
                  venue: typeof s.venue === "string" ? s.venue : undefined,
                  mapUrl: typeof s.mapUrl === "string" ? s.mapUrl : undefined,
                  time: typeof s.time === "string" ? s.time : undefined,
                  join: s.join && typeof s.join === "object"
                    ? {
                        link: String((s.join as Record<string, unknown>).link || ""),
                        meetingId: typeof (s.join as Record<string, unknown>).meetingId === "string"
                          ? String((s.join as Record<string, unknown>).meetingId) : undefined,
                        passcode: typeof (s.join as Record<string, unknown>).passcode === "string"
                          ? String((s.join as Record<string, unknown>).passcode) : undefined,
                      }
                    : undefined,
                }))
              : undefined,
            files: (Array.isArray(event.files) ? (event.files as EventFile[]) : []).map(publicFile),
            slides: slidesWindow(when.date, when.endDate),
          }}
        />
      </div>
    </main>
  );
}
