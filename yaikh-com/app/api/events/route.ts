/* /api/events — upcoming task events.
 *
 * GET  lists events dated today or later, plus all of our own, sorted by
 *      date ascending, capped at 500.
 * POST creates one of our own events. Scout-ingested rows carry
 *      origin "telegram"; ours carry origin "manual" and the viewer's
 *      name in createdBy, so the two never get confused.
 *
 * Both read/write Mongo collection `yaikh.task_events`. The scout
 * (_strategy-board/telegram/scout.py) populates the telegram rows.
 *
 * Requires a valid yai_session cookie — same gate as the /task page.
 */
import { parseSessions, deriveFromSessions, type EventSessionDoc } from "@/lib/event-sessions";
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { verifySession, COOKIE_NAME } from "@/lib/auth";
import { getDb } from "@/lib/mongo";
import { nextEventNo, eventSlug, backfillEventNumbers } from "@/lib/event-number";
import { publicFile, type EventFile } from "@/lib/event-files";
import { r2Configured } from "@/lib/r2";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const viewer = verifySession(cookies().get(COOKIE_NAME)?.value);
  if (!viewer) {
    return NextResponse.json({ ok: false, error: "unauthorized" }, { status: 401 });
  }

  try {
    const db = await getDb();
    // Events of ours saved before running numbers existed get theirs here,
    // once — the guard inside makes every later call a no-op.
    await backfillEventNumbers(db);
    const today = new Date();
    const iso = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
    const rows = await db
      .collection("task_events")
      // Our own events stay after they are over: their photos are added then.
      .find({ $or: [{ date: { $gte: iso } }, { endDate: { $gte: iso } }, { origin: "manual" }] })
      .sort({ date: 1 })
      .limit(500)
      .toArray();

    const events = rows.map((r) => {
      const slug: string = r.sourceSlug || "";
      return {
        id: String(r._id),
        date: r.date,
        dates: Array.isArray(r.dates) && r.dates.length ? r.dates : [r.date],
        endDate: r.endDate || r.date,
        startTime: r.startTime || "",
        endTime: r.endTime || "",
        mapUrl: r.mapUrl || "",
        eventNo: typeof r.eventNo === "number" ? r.eventNo : undefined,
        slug: r.slug || "",
        catering: Array.isArray(r.catering) ? r.catering : [],
        titleKm: r.titleKm || "",
        titleZh: r.titleZh || "",
        files: Array.isArray(r.files) ? (r.files as EventFile[]).map(publicFile) : [],
        sessions: Array.isArray(r.sessions) ? r.sessions : [],
        title: r.titleEn || r.title,       // prefer EN; fallback to original
        titleOriginal: r.title,            // keep the KM original around
        kind: r.kind,
        source: r.source,
        sourceSlug: slug,
        logo: slug ? `/task-logos/${slug}.jpg` : "",
        status: r.status || "proposed",
        venue: r.venue || "",
        time: r.time || "",
        link: r.link || "",
        origin: r.origin || "telegram",
      };
    });

    return NextResponse.json(
      { ok: true, count: events.length, events, filesReady: r2Configured() },
      { headers: { "Cache-Control": "private, max-age=30" } }
    );
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : String(err) },
      { status: 500 }
    );
  }
}

/* An organiser name becomes the sourceSlug the filter chips group by, so
 * "BritCham" and "britcham " land on the same chip instead of two. The
 * scout slugifies the same way, which is what lets a manual event sit on
 * an existing chip rather than creating a duplicate beside it. */
function slugify(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

const KINDS = ["workshop", "funding", "expo", "meeting", "training", "tender", "other"] as const;

function clean(value: unknown, max: number): string {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

export async function POST(request: Request) {
  const viewer = verifySession(cookies().get(COOKIE_NAME)?.value);
  if (!viewer) {
    return NextResponse.json({ ok: false, error: "unauthorized" }, { status: 401 });
  }

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Bad request." }, { status: 400 });
  }

  const date = clean(body.date, 10);
  const title = clean(body.title, 200);
  const source = clean(body.source, 80);

  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(Date.parse(date))) {
    return NextResponse.json({ ok: false, error: "Pick a valid date." }, { status: 400 });
  }
  if (title.length < 2) {
    return NextResponse.json({ ok: false, error: "Give the event a title." }, { status: 400 });
  }
  if (source.length < 2) {
    return NextResponse.json({ ok: false, error: "Say who is organising it." }, { status: 400 });
  }

  // Sessions (each a day on-site or online) replace the plain date range
  // when given; the event-level fields are then derived from them.
  let sessionDocs: EventSessionDoc[] | null = null;
  if (Array.isArray(body.sessions) && body.sessions.length) {
    const parsed = parseSessions(body.sessions);
    if ("error" in parsed) return NextResponse.json({ ok: false, error: parsed.error }, { status: 400 });
    sessionDocs = parsed.sessions;
  }

  // An event runs on one day, or across a from–to range of days. It is one
  // event either way; registrants sign up for it rather than choosing a day.
  const endInput = clean(body.endDate, 10) || date;
  const endDate =
    /^\d{4}-\d{2}-\d{2}$/.test(endInput) && !Number.isNaN(Date.parse(endInput)) && endInput >= date
      ? endInput
      : date;
  const spanDays = Math.round((Date.parse(endDate) - Date.parse(date)) / 86_400_000) + 1;
  if (spanDays > 31) {
    return NextResponse.json({ ok: false, error: "An event can run for at most 31 days." }, { status: 400 });
  }

  const startTime = /^\d{2}:\d{2}$/.test(clean(body.startTime, 5)) ? clean(body.startTime, 5) : "";
  const endTime = /^\d{2}:\d{2}$/.test(clean(body.endTime, 5)) ? clean(body.endTime, 5) : "";
  if (startTime && endTime && endTime <= startTime) {
    return NextResponse.json({ ok: false, error: "The end time must be after the start time." }, { status: 400 });
  }
  // Kept as one display string too, because the Task tab and older rows
  // read `time`.
  const time = startTime && endTime ? `${startTime}–${endTime}` : startTime || clean(body.time, 40);

  // Only an https link — it is shown to the public as "View on map".
  const mapInput = clean(body.mapUrl, 500);
  if (mapInput && !/^https:\/\//i.test(mapInput)) {
    return NextResponse.json({ ok: false, error: "The map link must start with https://" }, { status: 400 });
  }

  const CATERING_VALUES = ["morning", "lunch", "afternoon"];
  const catering = Array.isArray(body.catering)
    ? CATERING_VALUES.filter((v) => (body.catering as unknown[]).includes(v))
    : [];

  const kindInput = clean(body.kind, 20);
  const kind = (KINDS as readonly string[]).includes(kindInput) ? kindInput : "other";
  const sourceSlug = slugify(source);
  if (!sourceSlug) {
    return NextResponse.json({ ok: false, error: "Say who is organising it." }, { status: 400 });
  }

  const link = clean(body.link, 500);
  if (link && !/^https?:\/\//i.test(link)) {
    return NextResponse.json({ ok: false, error: "The link must start with http:// or https://" }, { status: 400 });
  }

  const derived = sessionDocs ? deriveFromSessions(sessionDocs) : null;
  const doc = {
    date,
    endDate,
    dates: [date],
    startTime,
    endTime,
    mapUrl: mapInput,
    ...(derived && sessionDocs ? { ...derived, sessions: sessionDocs } : {}),
    catering,
    // Khmer title, checked by whoever saved it (Gemini draft, editable).
    titleKm: /[\u1780-\u17FF]/.test(clean(body.titleKm, 300)) ? clean(body.titleKm, 300) : "",
    title,
    titleEn: title,
    kind,
    source,
    sourceSlug,
    // Ours by definition, so it starts as a commitment rather than a
    // proposal the team still has to triage.
    status: "go" as const,
    venue: derived ? derived.venue : clean(body.venue, 200),
    time: derived ? derived.time : time,
    link,
    origin: "manual" as const,
    createdBy: viewer,
    createdAt: new Date(),
  };

  try {
    const db = await getDb();
    const eventNo = await nextEventNo(db);
    const slug = eventSlug(eventNo);
    const result = await db.collection("task_events").insertOne({ ...doc, eventNo, slug });
    return NextResponse.json({
      ok: true,
      event: {
        id: String(result.insertedId),
        date: doc.date,
        endDate: doc.endDate,
        dates: doc.dates,
        startTime: doc.startTime,
        endTime: doc.endTime,
        mapUrl: doc.mapUrl,
        sessions: sessionDocs || [],
        catering: doc.catering,
        titleKm: doc.titleKm,
        eventNo,
        slug,
        title: doc.title,
        titleOriginal: doc.title,
        kind: doc.kind,
        source: doc.source,
        sourceSlug: doc.sourceSlug,
        // Only a slug the scout has already downloaded a photo for has a
        // logo on disk; a brand-new organiser shows the grey circle until
        // someone drops /public/task-logos/<slug>.jpg in.
        logo: `/task-logos/${doc.sourceSlug}.jpg`,
        status: doc.status,
        venue: doc.venue,
        time: doc.time,
        link: doc.link,
        origin: doc.origin,
      },
    });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : String(err) },
      { status: 500 }
    );
  }
}
