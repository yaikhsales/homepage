/* /api/interviews/audio — the interview recording (YHR → Interview → Notes).
 *
 *   POST multipart {no, consent:"yes", file (audio/webm;codecs=opus, ≤15 MB / 35 min)}
 *        Demo interviews: anyone; real ones: staff only. Rate-limited (guardM4Job).
 *        → stores the audio in the site file store (interviews/audio/<no>-<uuid>.webm),
 *          sets `audio` on the interview, transcript {status:"pending"} and,
 *          when INTERVIEW_AI_ENABLED=1, queues it on the M4 (`ai`).
 *   GET  ?no=INT-…           → the audio (signed-in staff; demo interviews open)
 *   GET  ?no=…&exp=…&sig=…   → the same through a 1-hour signed URL (for the M4)
 *   GET  ?no=…&signed=1      → staff: { url } — a fresh 1-hour signed URL
 */
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { randomUUID } from "crypto";
import { getDb } from "@/lib/mongo";
import { r2Configured, r2Get, r2Put } from "@/lib/r2";
import { COOKIE_NAME, verifySession } from "@/lib/auth";
import { AUDIO_MAX, MAX_MINUTES, aiEnabled, audioSigOk, guardM4Job, queueOnM4, signedAudioUrl } from "@/lib/interview-ai";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const NO = /^INT-\d{4}-\d{3,5}$/;

export async function POST(req: Request) {
  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return NextResponse.json({ ok: false, error: "Bad upload." }, { status: 400 });
  }
  const no = String(form.get("no") || "");
  const file = form.get("file");
  if (!NO.test(no) || !(file instanceof Blob)) return NextResponse.json({ ok: false, error: "Bad upload." }, { status: 400 });
  if (String(form.get("consent")) !== "yes") return NextResponse.json({ ok: false, error: "The applicant must agree to the recording first." }, { status: 400 });
  if (file.size < 1000) return NextResponse.json({ ok: false, error: "The recording is empty." }, { status: 400 });
  if (file.size > AUDIO_MAX) return NextResponse.json({ ok: false, error: `The recording is too big (over 15 MB). Keep recordings under ${MAX_MINUTES} minutes.` }, { status: 413 });

  const db0 = await getDb();
  const iv0 = await db0.collection("interviews").findOne({ no }, { projection: { demo: 1, ai: 1 } });
  if (!iv0) return NextResponse.json({ ok: false, error: "Interview not found." }, { status: 404 });
  const staff = !!verifySession(cookies().get(COOKIE_NAME)?.value);
  const blocked = await guardM4Job(req, db0.collection("interviews"), iv0, staff);
  if (blocked) return NextResponse.json({ ok: false, error: blocked.error }, { status: blocked.status });

  const buf = Buffer.from(await file.arrayBuffer());
  // WebM/Matroska (1A 45 DF A3) or Ogg (OggS) — Safari's mp4 recordings too.
  const head = buf.subarray(0, 12);
  const kind = head[0] === 0x1a && head[1] === 0x45 ? "webm" : head.subarray(0, 4).toString() === "OggS" ? "ogg" : head.subarray(4, 8).toString() === "ftyp" ? "m4a" : null;
  if (!kind) return NextResponse.json({ ok: false, error: "Please record with the Record button (WebM / Opus)." }, { status: 415 });
  if (!r2Configured()) return NextResponse.json({ ok: false, error: "File storage is not available right now." }, { status: 503 });

  const db = await getDb();
  const col = db.collection("interviews");
  const iv = await col.findOne({ no });
  if (!iv) return NextResponse.json({ ok: false, error: "Interview not found." }, { status: 404 });

  const type = kind === "webm" ? "audio/webm" : kind === "ogg" ? "audio/ogg" : "audio/mp4";
  const key = `interviews/audio/${no}-${randomUUID()}.${kind}`;
  await r2Put(key, buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength) as ArrayBuffer, type);
  const now = new Date();
  const set: Record<string, unknown> = {
    audio: { key, type, size: buf.length, at: now, by: String(form.get("by") || "").slice(0, 80) || null, consent: { at: now, by_applicant: true } },
    updatedAt: now,
  };
  if (iv.outcome === "pass" || iv.outcome === "fail") set.audioDeleteAfter = new Date(Date.now() + 90 * 864e5);
  if (iv.transcript?.status !== "ready") set.transcript = { status: "pending" };
  if (aiEnabled()) {
    const q = await queueOnM4(no, iv.position || null);
    set.ai = "id" in q ? { id: q.id, status: "queued", progress: 0, at: now } : { id: null, status: "failed", error: q.error, at: now };
  } else {
    set.ai = { id: null, status: "waiting_m4", at: now };
  }
  await col.updateOne({ no }, { $set: set });
  return NextResponse.json({ ok: true, audio: { size: buf.length, at: now }, ai: set.ai, transcript: set.transcript || iv.transcript });
}

export async function GET(req: Request) {
  const sp = new URL(req.url).searchParams;
  const no = sp.get("no") || "";
  if (!NO.test(no)) return NextResponse.json({ ok: false, error: "Not found." }, { status: 404 });
  const db = await getDb();
  const iv = await db.collection("interviews").findOne({ no }, { projection: { audio: 1, demo: 1 } });
  if (!iv?.audio?.key) return NextResponse.json({ ok: false, error: "No recording." }, { status: 404 });
  const staff = verifySession(cookies().get(COOKIE_NAME)?.value);
  const signed = audioSigOk(no, sp.get("exp"), sp.get("sig"));
  if (!staff && !signed && !iv.demo) return NextResponse.json({ ok: false, error: "Sign in to open interview recordings." }, { status: 401 });
  if (sp.get("signed") === "1") {
    if (!staff) return NextResponse.json({ ok: false, error: "Staff only." }, { status: 401 });
    return NextResponse.json({ ok: true, url: signedAudioUrl(no) });
  }
  const r = await r2Get(iv.audio.key);
  if (!r.ok) return NextResponse.json({ ok: false, error: "Not found." }, { status: 404 });
  return new Response(r.body, {
    headers: { "Content-Type": iv.audio.type, "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" },
  });
}
