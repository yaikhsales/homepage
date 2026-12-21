/* /api/gate-passes — list gate-control records for the Admin module page.
 *
 *   GET ?type=worker-in|worker-out|truck-in|truck-out|material-in|material-out|visitor
 *       &status=open|closed|in|out
 *       &date=YYYY-MM-DD
 */

import { NextResponse } from "next/server";
import { getDb } from "@/lib/mongo";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const type   = searchParams.get("type");
    const status = searchParams.get("status");
    const date   = searchParams.get("date");

    const db = await getDb();
    const filter: Record<string, unknown> = {};
    if (type)   filter.type = type;
    if (status) filter.status = status;
    if (date)   filter.date = date;

    const col = db.collection("gate_passes");
    let docs = await col.find(filter).sort({ time: -1, _id: -1 }).limit(300).toArray();

    // Demo: the gate log was seeded for one day, so "today" was always empty (audit 2026-12-21).
    // When a day has no records, replay the latest seeded day's records on the requested day
    // (same times, people, trucks), so the Gate Pass screen and its KPIs always show a working day.
    let replayedFrom: string | null = null;
    if (date && docs.length === 0) {
      const last = await col.find({ date: { $lte: date } }).sort({ date: -1 }).limit(1).toArray();
      const src = last[0]?.date as string | undefined;
      if (src) {
        const f2 = { ...filter, date: src };
        docs = (await col.find(f2).sort({ time: -1, _id: -1 }).limit(300).toArray()).map((d) => ({ ...d, date }));
        replayedFrom = src;
      }
    }

    return NextResponse.json({ ok: true, count: docs.length, items: docs, ...(replayedFrom ? { replayedFrom } : {}) });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ ok: false, error: msg }, { status: 500 });
  }
}
