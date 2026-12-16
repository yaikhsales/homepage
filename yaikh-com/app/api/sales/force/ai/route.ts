/* /api/sales/force/ai — M4 notes for one Sales Force meeting (same flow as /api/interviews/ai).
 *   GET ?no=SFM-… → { ok, transcript, ai, audio, enabled } and, while the M4 job runs, polls it and stores the notes.
 *   POST { no }   → (re)queue the stored recording on the M4.
 */
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { COOKIE_NAME, verifySession } from "@/lib/auth";
import { getDb } from "@/lib/mongo";
import { aiEnabled, guardM4Job, pollM4 } from "@/lib/interview-ai";
import { SF_MEETING_NO, meetingTranscript, queueMeetingOnM4 } from "@/lib/sales-force-ai";
import { SF_COLLECTIONS } from "@/lib/sales-force";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const BUSY = ["queued", "transcribing", "summarising"];

export async function GET(req: Request) {
  const no = new URL(req.url).searchParams.get("no") || "";
  if (!SF_MEETING_NO.test(no)) return NextResponse.json({ ok: false, error: "Bad meeting number." }, { status: 400 });
  const col = (await getDb()).collection(SF_COLLECTIONS.meetings);
  const m = await col.findOne({ no }, { projection: { transcript: 1, ai: 1, audio: 1 } });
  if (!m) return NextResponse.json({ ok: false, error: "Meeting not found." }, { status: 404 });
  let { ai, transcript } = m as { ai?: Record<string, unknown>; transcript?: unknown };
  if (aiEnabled() && ai?.id && BUSY.includes(String(ai.status))) {
    const s = await pollM4(String(ai.id));
    if (s) {
      ai = { ...ai, status: s.status, progress: s.progress ?? null, at: new Date() };
      const set: Record<string, unknown> = { ai };
      if (s.status === "done" && s.transcript) set.transcript = transcript = meetingTranscript(s.transcript);
      await col.updateOne({ no }, { $set: set });
    }
  }
  return NextResponse.json({ ok: true, transcript: transcript || null, ai: ai || null, audio: m.audio ? { size: m.audio.size, at: m.audio.at } : null, enabled: aiEnabled() });
}

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const no = String(body?.no || "");
  if (!SF_MEETING_NO.test(no)) return NextResponse.json({ ok: false, error: "Bad meeting number." }, { status: 400 });
  if (!aiEnabled()) return NextResponse.json({ ok: false, error: "The M4 notes service is not switched on yet." }, { status: 503 });
  const db = await getDb();
  const col = db.collection(SF_COLLECTIONS.meetings);
  const m = await col.findOne({ no });
  if (!m?.audio?.key) return NextResponse.json({ ok: false, error: "Record the meeting first." }, { status: 400 });
  const staff = !!verifySession(cookies().get(COOKIE_NAME)?.value);
  const blocked = await guardM4Job(req, col, m, staff);
  if (blocked) return NextResponse.json({ ok: false, error: blocked.error }, { status: blocked.status });
  const co = await db.collection(SF_COLLECTIONS.companies).findOne({ code: m.company }, { projection: { name: 1 } });
  const q = await queueMeetingOnM4(no, m.kind, co?.name || m.company);
  const ai = "id" in q ? { id: q.id, status: "queued", progress: 0, at: new Date() } : { id: null, status: "failed", error: q.error, at: new Date() };
  await col.updateOne({ no }, { $set: { ai } });
  return NextResponse.json({ ok: "id" in q, ai });
}
