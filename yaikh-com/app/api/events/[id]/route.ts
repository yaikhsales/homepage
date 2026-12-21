/* PATCH /api/events/<id> — set the Khmer / Chinese title, or replace the
 * sessions (days, on-site or online, join links) of one of our events.
 * Session-gated, and limited to events we created (origin "manual"): the
 * scout's rows are somebody else's and are not ours to rewrite. */
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { ObjectId } from "mongodb";
import { verifySession, COOKIE_NAME } from "@/lib/auth";
import { getDb } from "@/lib/mongo";
import { parseSessions, deriveFromSessions } from "@/lib/event-sessions";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function PATCH(request: Request, { params }: { params: { id: string } }) {
  if (!verifySession(cookies().get(COOKIE_NAME)?.value)) {
    return NextResponse.json({ ok: false, error: "unauthorized" }, { status: 401 });
  }
  if (!ObjectId.isValid(params.id)) {
    return NextResponse.json({ ok: false, error: "Unknown event." }, { status: 404 });
  }
  // Only the titles sent are changed, so saving one never blanks the other.
  const set: Record<string, unknown> = {};
  try {
    const body = await request.json();
    if (typeof body?.titleKm === "string") set.titleKm = body.titleKm.trim().slice(0, 300);
    if (typeof body?.titleZh === "string") set.titleZh = body.titleZh.trim().slice(0, 300);
    if (body?.sessions !== undefined) {
      const parsed = parseSessions(body.sessions);
      if ("error" in parsed) return NextResponse.json({ ok: false, error: parsed.error }, { status: 400 });
      Object.assign(set, deriveFromSessions(parsed.sessions), { sessions: parsed.sessions });
    }
  } catch { /* fall through */ }
  if (!Object.keys(set).length) {
    return NextResponse.json({ ok: false, error: "Nothing to save." }, { status: 400 });
  }
  if (typeof set.titleKm === "string" && set.titleKm && !/[ក-៿]/.test(set.titleKm)) {
    return NextResponse.json({ ok: false, error: "That does not look like Khmer." }, { status: 400 });
  }
  if (typeof set.titleZh === "string" && set.titleZh && !/[\u4e00-\u9fff]/.test(set.titleZh)) {
    return NextResponse.json({ ok: false, error: "That does not look like Chinese." }, { status: 400 });
  }
  const db = await getDb();
  const res = await db
    .collection("task_events")
    .updateOne({ _id: new ObjectId(params.id), origin: "manual" }, { $set: set });
  if (!res.matchedCount) {
    return NextResponse.json({ ok: false, error: "Unknown event." }, { status: 404 });
  }
  return NextResponse.json({ ok: true, ...set });
}
