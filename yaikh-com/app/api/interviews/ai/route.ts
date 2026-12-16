/* /api/interviews/ai — co-pilot notes for one interview.
 *
 *   GET  ?no=INT-…  → { ok, transcript, ai, audio:{size,at}|null, enabled }
 *                     While the M4 job is queued / transcribing / summarising
 *                     this asks the M4 for news and stores the transcript when
 *                     it is done.
 *   POST { no }     → (re)queue the stored audio on the M4
 *                     (only when INTERVIEW_AI_ENABLED=1; same guard as the upload).
 */
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { COOKIE_NAME, verifySession } from "@/lib/auth";
import { getDb } from "@/lib/mongo";
import { aiEnabled, cleanTranscript, guardM4Job, pollM4, queueOnM4 } from "@/lib/interview-ai";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const NO = /^INT-\d{4}-\d{3,5}$/;
const BUSY = ["queued", "transcribing", "summarising"];

export async function GET(req: Request) {
  const no = new URL(req.url).searchParams.get("no") || "";
  if (!NO.test(no)) return NextResponse.json({ ok: false, error: "Bad interview number." }, { status: 400 });
  const col = (await getDb()).collection("interviews");
  const iv = await col.findOne({ no }, { projection: { transcript: 1, ai: 1, audio: 1 } });
  if (!iv) return NextResponse.json({ ok: false, error: "Interview not found." }, { status: 404 });
  let { ai, transcript } = iv as { ai?: Record<string, unknown>; transcript?: unknown };
  if (aiEnabled() && ai?.id && BUSY.includes(String(ai.status))) {
    const s = await pollM4(String(ai.id));
    if (s) {
      const now = new Date();
      ai = { ...ai, status: s.status, progress: s.progress ?? null, at: now };
      const set: Record<string, unknown> = { ai };
      if (s.status === "done" && s.transcript) set.transcript = transcript = cleanTranscript(s.transcript);
      await col.updateOne({ no }, { $set: set });
    }
  }
  const audio = iv.audio ? { size: iv.audio.size, at: iv.audio.at } : null;
  return NextResponse.json({ ok: true, transcript: transcript || null, ai: ai || null, audio, enabled: aiEnabled() });
}

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const no = String(body?.no || "");
  if (!NO.test(no)) return NextResponse.json({ ok: false, error: "Bad interview number." }, { status: 400 });
  if (!aiEnabled()) return NextResponse.json({ ok: false, error: "The M4 notes service is not switched on yet." }, { status: 503 });
  const col = (await getDb()).collection("interviews");
  const iv = await col.findOne({ no }, { projection: { audio: 1, position: 1, demo: 1, ai: 1 } });
  if (!iv?.audio?.key) return NextResponse.json({ ok: false, error: "Record the interview first." }, { status: 400 });
  const staff = !!verifySession(cookies().get(COOKIE_NAME)?.value);
  const blocked = await guardM4Job(req, col, iv, staff);
  if (blocked) return NextResponse.json({ ok: false, error: blocked.error }, { status: blocked.status });
  const q = await queueOnM4(no, iv.position || null);
  const now = new Date();
  const ai = "id" in q ? { id: q.id, status: "queued", progress: 0, at: now } : { id: null, status: "failed", error: q.error, at: now };
  await col.updateOne({ no }, { $set: { ai } });
  return NextResponse.json({ ok: "id" in q, ai });
}
