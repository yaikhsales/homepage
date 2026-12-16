/* /api/sales/force/audio — a Sales Force meeting recording (presentation / demo), same as /api/interviews/audio.
 *   POST multipart {no:SFM-…, consent:"yes", file} → file store sales/meetings/<no>-<uuid>.webm; queues the M4 when on.
 *   GET ?no=…  (demo meetings open) · ?no=…&exp=…&sig=… (1-hour signed URL for the M4)
 */
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { randomUUID } from "crypto";
import { getDb } from "@/lib/mongo";
import { r2Configured, r2Get, r2Put } from "@/lib/r2";
import { COOKIE_NAME, verifySession } from "@/lib/auth";
import { AUDIO_MAX, MAX_MINUTES, aiEnabled, guardM4Job } from "@/lib/interview-ai";
import { SF_MEETING_NO, meetingSigOk, queueMeetingOnM4 } from "@/lib/sales-force-ai";
import { SF_COLLECTIONS } from "@/lib/sales-force";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function POST(req: Request) {
  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return NextResponse.json({ ok: false, error: "Bad upload." }, { status: 400 });
  }
  const no = String(form.get("no") || "");
  const file = form.get("file");
  if (!SF_MEETING_NO.test(no) || !(file instanceof Blob)) return NextResponse.json({ ok: false, error: "Bad upload." }, { status: 400 });
  if (String(form.get("consent")) !== "yes") return NextResponse.json({ ok: false, error: "Everyone in the meeting must agree to the recording first." }, { status: 400 });
  if (file.size < 1000) return NextResponse.json({ ok: false, error: "The recording is empty." }, { status: 400 });
  if (file.size > AUDIO_MAX) return NextResponse.json({ ok: false, error: `The recording is too big. Keep recordings under ${MAX_MINUTES} minutes.` }, { status: 413 });

  const db = await getDb();
  const col = db.collection(SF_COLLECTIONS.meetings);
  const m = await col.findOne({ no });
  if (!m) return NextResponse.json({ ok: false, error: "Meeting not found." }, { status: 404 });
  const staff = !!verifySession(cookies().get(COOKIE_NAME)?.value);
  const blocked = await guardM4Job(req, col, m, staff);
  if (blocked) return NextResponse.json({ ok: false, error: blocked.error.replace(/interview/g, "meeting") }, { status: blocked.status });

  const buf = Buffer.from(await file.arrayBuffer());
  const head = buf.subarray(0, 12);
  const kind = head[0] === 0x1a && head[1] === 0x45 ? "webm" : head.subarray(0, 4).toString() === "OggS" ? "ogg" : head.subarray(4, 8).toString() === "ftyp" ? "m4a" : null;
  if (!kind) return NextResponse.json({ ok: false, error: "Please record with the Record button (WebM / Opus)." }, { status: 415 });
  if (!r2Configured()) return NextResponse.json({ ok: false, error: "File storage is not available right now." }, { status: 503 });

  const type = kind === "webm" ? "audio/webm" : kind === "ogg" ? "audio/ogg" : "audio/mp4";
  const key = `sales/meetings/${no}-${randomUUID()}.${kind}`;
  await r2Put(key, buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength) as ArrayBuffer, type);
  const now = new Date();
  const set: Record<string, unknown> = { audio: { key, type, size: buf.length, at: now, by: String(form.get("by") || "").slice(0, 80) || null, consent: { at: now } }, status: "done" };
  if (m.transcript?.status !== "ready") set.transcript = { status: "pending" };
  if (aiEnabled()) {
    const co = await db.collection(SF_COLLECTIONS.companies).findOne({ code: m.company }, { projection: { name: 1 } });
    const q = await queueMeetingOnM4(no, m.kind, co?.name || m.company);
    set.ai = "id" in q ? { id: q.id, status: "queued", progress: 0, at: now } : { id: null, status: "failed", error: q.error, at: now };
  } else set.ai = { id: null, status: "waiting_m4", at: now };
  await col.updateOne({ no }, { $set: set });
  return NextResponse.json({ ok: true, ai: set.ai });
}

export async function GET(req: Request) {
  const sp = new URL(req.url).searchParams;
  const no = sp.get("no") || "";
  if (!SF_MEETING_NO.test(no)) return NextResponse.json({ ok: false, error: "Not found." }, { status: 404 });
  const m = await (await getDb()).collection(SF_COLLECTIONS.meetings).findOne({ no }, { projection: { audio: 1, demo: 1 } });
  if (!m?.audio?.key) return NextResponse.json({ ok: false, error: "No recording." }, { status: 404 });
  const staff = verifySession(cookies().get(COOKIE_NAME)?.value);
  if (!staff && !m.demo && !meetingSigOk(no, sp.get("exp"), sp.get("sig"))) return NextResponse.json({ ok: false, error: "Sign in to open recordings." }, { status: 401 });
  const r = await r2Get(m.audio.key);
  if (!r.ok) return NextResponse.json({ ok: false, error: "Not found." }, { status: 404 });
  return new Response(r.body, { headers: { "Content-Type": m.audio.type, "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" } });
}
