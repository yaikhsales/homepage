/* /api/interviews
 *
 *   GET  ?candidate_no=CAN-YYYY-NNN&outcome=pending|pass|fail
 *
 *   POST { candidate_no, scheduled_at, line_leader, location?, outcome?, score?, notes? }
 *        → creates an interview record, auto-generates INT-YYYY-NNN number
 *
 *   POST { candidate_no, mode: onsite|teams|zoom, scheduled_at (ISO),
 *          location? (onsite), meeting_link? (teams/zoom), duration_min?, by? }
 *        → YHR → Recruitment "Interview" button: books a call-in or online
 *          interview (status "scheduled"), sets the candidate's stage to
 *          "interview" and marks any earlier booking "rescheduled".
 *
 *   PATCH { no, status?: scheduled|done|cancelled, outcome?: pass|fail,
 *           meeting_link?, notes? }
 *
 * Cambodia garment factory context: interviews are usually done at the factory
 * by the line leader / production supervisor for sewing operators; HR-only for
 * office roles. Walk-in candidates often interview same-day.
 *
 * Records live in Mongo collection `interviews`. Owned by HR PA.
 */

import { NextResponse } from "next/server";
import { getDb } from "@/lib/mongo";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const COLLECTION = "interviews";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const candidate_no = searchParams.get("candidate_no");
    const outcome = searchParams.get("outcome");

    const db = await getDb();
    const filter: Record<string, unknown> = {};
    if (candidate_no) filter.candidate_no = candidate_no;
    if (outcome) filter.outcome = outcome;

    const docs = await db
      .collection(COLLECTION)
      .find(filter)
      .sort({ scheduled_at: -1, no: -1 })
      .limit(200)
      .toArray();

    return NextResponse.json({ ok: true, count: docs.length, items: docs });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ ok: false, error: msg }, { status: 500 });
  }
}

const MODES = ["onsite", "teams", "zoom"];
const DEFAULT_OFFICE = "TEST FACTORY CO LTD office, Phnom Penh";
const httpsUrl = (v: unknown) => {
  const s = String(v || "").trim();
  if (!s) return null;
  try {
    const u = new URL(s);
    return u.protocol === "https:" ? u.toString().slice(0, 500) : null;
  } catch {
    return null;
  }
};

async function nextIntNo(col: import("mongodb").Collection): Promise<string> {
  const year = new Date().getFullYear();
  const last = await col.find({ no: { $regex: `^INT-${year}-` } }).sort({ no: -1 }).limit(1).toArray();
  const n = Number(String(last[0]?.no || "").match(/(\d+)$/)?.[1] || 0) + 1;
  return `INT-${year}-${String(n).padStart(3, "0")}`;
}

/** Recruitment panel booking: call-in or Teams / Zoom. */
async function book(body: Record<string, unknown>) {
  const candidate_no = String(body.candidate_no || "");
  const mode = String(body.mode || "");
  const when = new Date(String(body.scheduled_at || ""));
  if (!/^CAN-\d{4}-\d{3,5}$/.test(candidate_no)) return NextResponse.json({ ok: false, error: "Bad candidate." }, { status: 400 });
  if (!MODES.includes(mode)) return NextResponse.json({ ok: false, error: "Pick call-in, Teams or Zoom." }, { status: 400 });
  if (Number.isNaN(when.getTime())) return NextResponse.json({ ok: false, error: "Pick the date and time." }, { status: 400 });
  const location = mode === "onsite" ? String(body.location || DEFAULT_OFFICE).trim().slice(0, 200) || DEFAULT_OFFICE : null;
  const rawLink = String(body.meeting_link || "").trim();
  const meeting_link = mode === "onsite" ? null : httpsUrl(rawLink);
  if (rawLink && mode !== "onsite" && !meeting_link) return NextResponse.json({ ok: false, error: "The meeting link must start with https://" }, { status: 400 });
  const duration_min = Math.min(240, Math.max(10, Math.round(Number(body.duration_min) || 30)));
  const by = String(body.by || "").slice(0, 80) || null;

  const db = await getDb();
  const cand = await db.collection("candidates").findOne({ no: candidate_no });
  if (!cand) return NextResponse.json({ ok: false, error: "Candidate not found." }, { status: 404 });
  const col = db.collection(COLLECTION);
  const now = new Date();
  await col.updateMany({ candidate_no, status: "scheduled" }, { $set: { status: "rescheduled", updatedAt: now } });
  let doc: Record<string, unknown> | null = null;
  for (let i = 0; i < 4 && !doc; i++) {
    const d = {
      no: await nextIntNo(col),
      candidate_no,
      candidate_name: cand.name_en || cand.name_kh || null,
      position: cand.position || null,
      job_posting_no: cand.job_posting_no || null,
      mode,
      location,
      meeting_link,
      scheduled_at: when.toISOString(),
      duration_min,
      status: "scheduled",
      outcome: "pending",
      line_leader: null,
      score: null,
      notes: null,
      created_by: by,
      demo: !!cand.demo,
      createdAt: now,
      updatedAt: now,
    };
    try {
      await col.insertOne(d);
      doc = d;
    } catch (e) {
      if (!String((e as Error).message).includes("E11000")) throw e;
    }
  }
  if (!doc) throw new Error("Could not number the interview.");
  const where = mode === "onsite" ? location : mode === "teams" ? "Microsoft Teams" : "Zoom";
  await db.collection("candidates").updateOne(
    { no: candidate_no },
    {
      $set: { stage: "interview", interview_no: doc.no, updatedAt: now },
      $push: { history: { stage: "interview", at: now, note: `Interview ${doc.no}: ${where}, ${when.toISOString()}`, by } } as never,
    },
  );
  return NextResponse.json({ ok: true, item: doc });
}

export async function PATCH(req: Request) {
  try {
    const body = await req.json();
    const no = String(body?.no || "");
    if (!/^INT-\d{4}-\d{3,5}$/.test(no)) return NextResponse.json({ ok: false, error: "Bad interview number." }, { status: 400 });
    const set: Record<string, unknown> = { updatedAt: new Date() };
    if (body.status !== undefined) {
      if (!["scheduled", "done", "cancelled"].includes(body.status)) return NextResponse.json({ ok: false, error: "Bad status." }, { status: 400 });
      set.status = body.status;
    }
    if (body.outcome !== undefined) {
      if (!["pass", "fail", "pending"].includes(body.outcome)) return NextResponse.json({ ok: false, error: "Bad outcome." }, { status: 400 });
      set.outcome = body.outcome;
      if (body.outcome !== "pending") set.status = "done";
    }
    if (body.meeting_link !== undefined) {
      const link = httpsUrl(body.meeting_link);
      if (body.meeting_link && !link) return NextResponse.json({ ok: false, error: "The meeting link must start with https://" }, { status: 400 });
      set.meeting_link = link;
    }
    if (typeof body.notes === "string") set.notes = body.notes.slice(0, 1000);
    const db = await getDb();
    const r = await db.collection(COLLECTION).findOneAndUpdate({ no }, { $set: set }, { returnDocument: "after" });
    if (!r) return NextResponse.json({ ok: false, error: "Interview not found." }, { status: 404 });
    return NextResponse.json({ ok: true, item: r });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ ok: false, error: msg }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    if (body && body.mode) return await book(body);
    const { candidate_no, scheduled_at, line_leader, location, outcome, score, notes } = body ?? {};

    if (!candidate_no || !scheduled_at || !line_leader) {
      return NextResponse.json(
        { ok: false, error: "candidate_no, scheduled_at, line_leader are required" },
        { status: 400 }
      );
    }

    const db = await getDb();
    const col = db.collection(COLLECTION);

    const year = new Date().getFullYear();
    const last = await col
      .find({ no: { $regex: `^INT-${year}-` } })
      .sort({ no: -1 })
      .limit(1)
      .toArray();
    const lastNum = last[0]?.no?.match(/(\d+)$/)?.[1];
    const nextNum = String((lastNum ? parseInt(lastNum, 10) : 0) + 1).padStart(3, "0");
    const no = `INT-${year}-${nextNum}`;

    const now = new Date();
    const doc = {
      no,
      candidate_no,
      scheduled_at,
      line_leader,
      location: location ?? "Factory floor",
      outcome: outcome ?? "pending",
      score: typeof score === "number" ? score : null,
      notes: notes ?? null,
      createdAt: now,
      updatedAt: now,
    };

    const r = await col.insertOne(doc);
    return NextResponse.json({ ok: true, id: r.insertedId, item: doc });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ ok: false, error: msg }, { status: 500 });
  }
}
