/* /api/meeting-rooms — read meeting-room bookings for the Admin module page */

import { NextResponse } from "next/server";
import { getDb } from "@/lib/mongo";
import { rebaseSeedDates, dateQuery } from "@/lib/demo-rebase";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const room     = searchParams.get("room");
    const category = searchParams.get("category");
    const status   = searchParams.get("status");
    const date     = searchParams.get("date");

    const db = await getDb();
    const filter: Record<string, unknown> = {};
    if (room)     filter.room = room;
    if (category) filter.category = category;
    if (status)   filter.status = status;
    if (date)     filter.date = dateQuery(date);

    const docs = await db
      .collection("meeting_rooms")
      .find(filter)
      .sort({ date: 1, start: 1 })
      .limit(200)
      .toArray();

    let items = rebaseSeedDates(docs as Record<string, unknown>[]);
    if (date) items = items.filter((d) => d.date === date);
    items.sort((a, b) => String(a.date).localeCompare(String(b.date)) || String(a.start).localeCompare(String(b.start)));
    return NextResponse.json({ ok: true, count: items.length, items });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ ok: false, error: msg }, { status: 500 });
  }
}
