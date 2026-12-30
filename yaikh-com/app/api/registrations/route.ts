/* GET /api/registrations — the Event Registry feed.
 *
 * Session-gated, unlike the sign-up route that writes these rows: they hold
 * guests' names and contact details, so only signed-in staff read them back.
 *
 * Optional ?eventId=<id> narrows to one event.
 *
 * POST { id, channel: "email" | "telegram" }: a person sent the thank-you by hand. Its copy in the automatic queue
 * (lib/outbox.ts) is closed too, so nobody gets it twice.
 */
import { ObjectId } from "mongodb";
import { outbox } from "@/lib/outbox";
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { verifySession, COOKIE_NAME } from "@/lib/auth";
import { getDb } from "@/lib/mongo";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const viewer = verifySession(cookies().get(COOKIE_NAME)?.value);
  if (!viewer) {
    return NextResponse.json({ ok: false, error: "unauthorized" }, { status: 401 });
  }

  const eventId = new URL(request.url).searchParams.get("eventId") || "";

  try {
    const db = await getDb();
    const rows = await db
      .collection("event_registrations")
      .find(eventId ? { eventId } : {})
      .sort({ createdAt: -1 })
      .limit(1000)
      .toArray();

    const registrations = rows.map((r) => ({
      id: String(r._id),
      eventId: r.eventId,
      eventTitle: r.eventTitle || "",
      name: r.name || "",
      email: r.email || "",
      phone: r.phone || "",
      telegram: r.telegram || "",
      contactMethod: r.contactMethod || "email",
      contactVia: Array.isArray(r.contactVia) && r.contactVia.length ? r.contactVia : [r.contactMethod || "email"],
      chosenDate: r.chosenDate || "",
      attendDays: Array.isArray(r.attendDays) && r.attendDays.length ? r.attendDays : r.chosenDate ? [r.chosenDate] : [],
      note: r.note || "",
      checkInCode: r.checkInCode || "",
      emailStatus: r.confirmEmail?.sentAt ? "sent" : r.confirmEmail?.error || "",
      telegramStatus: r.confirmTelegram?.sentAt ? "sent" : r.confirmTelegram?.error || "",
      status: r.status || "new",
      createdAt: r.createdAt ? new Date(r.createdAt).toISOString() : "",
    }));

    return NextResponse.json({ ok: true, count: registrations.length, registrations });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : String(err) },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  const viewer = verifySession(cookies().get(COOKIE_NAME)?.value);
  if (!viewer) return NextResponse.json({ ok: false, error: "unauthorized" }, { status: 401 });
  const body = await request.json().catch(() => null);
  const channel = body?.channel;
  if (!ObjectId.isValid(String(body?.id)) || (channel !== "email" && channel !== "telegram")) {
    return NextResponse.json({ ok: false, error: "bad request" }, { status: 400 });
  }
  try {
    const sentAt = new Date();
    const id = String(body.id);
    const r = await (await getDb()).collection("event_registrations").updateOne(
      { _id: new ObjectId(id) },
      { $set: { [channel === "email" ? "confirmEmail" : "confirmTelegram"]: { sentAt, byHand: viewer } } },
    );
    if (!r.matchedCount) return NextResponse.json({ ok: false, error: "not found" }, { status: 404 });
    await (await outbox()).updateOne(
      { key: `event:${id}:${channel}`, status: { $in: ["waiting", "failed", "stopped"] } },
      { $set: { status: "sent", sentAt, byHand: viewer, updatedAt: sentAt }, $unset: { error: "" } },
    );
    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error("[registrations]", e instanceof Error ? e.message : e);
    return NextResponse.json({ ok: false, error: "server" }, { status: 503 });
  }
}
