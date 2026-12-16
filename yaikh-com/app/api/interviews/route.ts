/* /api/interviews
 *
 *   GET  ?candidate_no=CAN-YYYY-NNN&outcome=pending|pass|fail
 *        → old shape (up to 200, newest first) — Recruitment uses this.
 *
 *   GET  ?tab=upcoming|waiting|passed|failed|all&limit=25&cursor=…
 *        &q=<name or phone>&position=…&from=YYYY-MM-DD&to=YYYY-MM-DD
 *        &result=pass|hold|fail|pending
 *        → YHR → Interview page, paged for 1,000+ interviews:
 *          { ok, items (each with `cand` = applicant name/phone/photo),
 *            next_cursor | null, counts {upcoming,waiting,passed,failed,all},
 *            positions [] }. Upcoming is oldest-first, the rest newest-first.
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
 *   PATCH { no, resend_invite: true } → send the interview invite again.
 *
 *   PATCH { no, result: { interviewer, scores: {experience, skills,
 *           communication, attitude, language} (1–5), overall?, notes?,
 *           recommendation: pass|hold|fail } }
 *        → YHR → Interview result form (after the interview). Stores
 *          `result {…, at}`, marks the interview done and sets outcome
 *          (pass / fail; hold stays pending). The page then moves the
 *          candidate (pass → onboarding, fail → talent_pool or archived).
 *
 * Cambodia garment factory context: interviews are usually done at the factory
 * by the line leader / production supervisor for sewing operators; HR-only for
 * office roles. Walk-in candidates often interview same-day.
 *
 * Booking also sends the applicant an invite (lib/interview-invite.ts) on the
 * channel they gave at JOIN (email / Telegram), stored as `invite`.
 * Audio + co-pilot notes: /api/interviews/audio and /api/interviews/ai;
 * the interview keeps `audio`, `audioDeleteAfter`, `ai` and `transcript`.
 *
 * Records live in Mongo collection `interviews`. Owned by HR PA.
 */

import { NextResponse } from "next/server";
import type { Db, Document, Filter } from "mongodb";
import { getDb } from "@/lib/mongo";
import { sendInterviewInvite } from "@/lib/interview-invite";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const COLLECTION = "interviews";

let indexed = false;
async function ensureIndexes(db: Db) {
  if (indexed) return;
  indexed = true;
  const col = db.collection(COLLECTION);
  await Promise.all([
    col.createIndex({ scheduled_at: -1, no: -1 }),
    col.createIndex({ status: 1, outcome: 1, scheduled_at: -1 }),
    col.createIndex({ position: 1, scheduled_at: -1 }),
    col.createIndex({ candidate_no: 1 }),
  ]).catch(() => {
    indexed = false;
  });
}

const TABS = ["upcoming", "waiting", "passed", "failed", "all"] as const;
type Tab = (typeof TABS)[number];
const LIVE = { status: { $nin: ["cancelled", "rescheduled", "archived"] } };

function tabFilter(tab: Tab, nowIso: string): Filter<Document> {
  switch (tab) {
    case "upcoming":
      return { status: "scheduled", outcome: { $nin: ["pass", "fail"] }, "result.recommendation": { $ne: "hold" }, scheduled_at: { $gt: nowIso } };
    case "waiting":
      return {
        ...LIVE,
        outcome: { $nin: ["pass", "fail"] },
        $or: [{ status: { $ne: "scheduled" } }, { scheduled_at: { $lte: nowIso } }, { "result.recommendation": "hold" }],
      };
    case "passed":
      return { ...LIVE, outcome: "pass" };
    case "failed":
      return { ...LIVE, outcome: "fail" };
    default:
      return {};
  }
}

const reEsc = (v: string) => v.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const enc = (o: unknown) => Buffer.from(JSON.stringify(o)).toString("base64url");
const dec = (v: string) => {
  try {
    return JSON.parse(Buffer.from(v, "base64url").toString()) as { s: string; n: string };
  } catch {
    return null;
  }
};

async function pagedList(db: Db, sp: URLSearchParams) {
  await ensureIndexes(db);
  const col = db.collection(COLLECTION);
  const tab = (TABS as readonly string[]).includes(sp.get("tab") || "") ? (sp.get("tab") as Tab) : "all";
  const limit = Math.min(100, Math.max(5, Number(sp.get("limit")) || 25));
  const nowIso = new Date().toISOString();

  // Filters shared by the list and the tab counts.
  const base: Filter<Document>[] = [];
  const q = (sp.get("q") || "").trim().slice(0, 60);
  if (q) {
    const digits = q.replace(/\D/g, "");
    const or: Filter<Document>[] = [{ candidate_name: { $regex: reEsc(q), $options: "i" } }, { no: q.toUpperCase() }, { candidate_no: q.toUpperCase() }];
    if (digits.length >= 3) or.push({ candidate_phone: { $regex: digits.split("").join("\\D*") } });
    base.push({ $or: or });
  }
  const position = (sp.get("position") || "").slice(0, 80);
  if (position) base.push({ position });
  const from = sp.get("from"), to = sp.get("to");
  if (from && /^\d{4}-\d{2}-\d{2}$/.test(from)) base.push({ scheduled_at: { $gte: new Date(`${from}T00:00:00+07:00`).toISOString() } });
  if (to && /^\d{4}-\d{2}-\d{2}$/.test(to)) base.push({ scheduled_at: { $lte: new Date(`${to}T23:59:59+07:00`).toISOString() } });
  const result = sp.get("result");
  if (result === "pass" || result === "fail") base.push({ outcome: result });
  else if (result === "hold") base.push({ "result.recommendation": "hold" });
  else if (result === "pending") base.push({ result: null, outcome: { $nin: ["pass", "fail"] } });

  const and = (extra: Filter<Document>) => {
    const parts = [...base, extra].filter((f) => Object.keys(f).length);
    return parts.length ? { $and: parts } : {};
  };

  const asc = tab === "upcoming";
  const cur = sp.get("cursor") ? dec(sp.get("cursor") as string) : null;
  const page: Filter<Document> = cur
    ? {
        $or: [
          { scheduled_at: { [asc ? "$gt" : "$lt"]: cur.s } },
          { scheduled_at: cur.s, no: { [asc ? "$gt" : "$lt"]: cur.n } },
        ],
      }
    : {};
  const listFilter = and({ ...tabFilter(tab, nowIso), ...(cur ? { $and: [page] } : {}) });
  const docs = await col
    .find(listFilter, { projection: { result: 1, no: 1, candidate_no: 1, candidate_name: 1, candidate_phone: 1, position: 1, job_posting_no: 1, mode: 1, location: 1, meeting_link: 1, scheduled_at: 1, duration_min: 1, status: 1, outcome: 1, line_leader: 1, created_by: 1, invite: 1, ai: 1, "transcript.status": 1, "audio.at": 1, "audio.size": 1, audioDeleteAfter: 1, demo: 1 } })
    .sort({ scheduled_at: asc ? 1 : -1, no: asc ? 1 : -1 })
    .limit(limit + 1)
    .toArray();
  const more = docs.length > limit;
  const items = docs.slice(0, limit);
  const last = items[items.length - 1];

  // The applicant's name / phone / photo for the page, in one query.
  const nos = Array.from(new Set(items.map((d) => d.candidate_no).filter(Boolean)));
  const cands = nos.length
    ? await db
        .collection("candidates")
        .find({ no: { $in: nos } }, { projection: { _id: 0, no: 1, name_en: 1, name_kh: 1, phone: 1, email: 1, telegram: 1, photo_id: 1, photo_url: 1, position: 1, stage: 1, demo: 1 } })
        .toArray()
    : [];
  const byNo = new Map(cands.map((c) => [c.no, c]));

  const counts: Record<string, number> = {};
  if (!cur) {
    await Promise.all(TABS.map(async (t) => (counts[t] = await col.countDocuments(and(tabFilter(t, nowIso))))));
  }
  const positions = !cur ? (await col.distinct("position", { position: { $nin: [null, ""] } })).sort() : undefined;

  return {
    ok: true,
    tab,
    items: items.map((d) => ({ ...d, cand: byNo.get(d.candidate_no) || null })),
    next_cursor: more && last ? enc({ s: last.scheduled_at, n: last.no }) : null,
    ...(cur ? {} : { counts, positions }),
  };
}

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const db = await getDb();
    if (searchParams.has("tab") || searchParams.has("limit")) return NextResponse.json(await pagedList(db, searchParams));

    const candidate_no = searchParams.get("candidate_no");
    const outcome = searchParams.get("outcome");
    const filter: Record<string, unknown> = {};
    if (candidate_no) filter.candidate_no = candidate_no;
    if (outcome) filter.outcome = outcome;

    const docs = await db
      .collection(COLLECTION)
      .find(filter, { projection: { transcript: 0 } })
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
      candidate_phone: cand.phone || null,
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

const CRITERIA = ["experience", "skills", "communication", "attitude", "language"];
const RECS = ["pass", "hold", "fail"];

/** Interviewer's result form → stored shape, or an error message. */
function cleanResult(v: unknown) {
  if (!v || typeof v !== "object") return "Bad result.";
  const b = v as Record<string, unknown>;
  const interviewer = String(b.interviewer || "").trim().slice(0, 80);
  if (!interviewer) return "Give the interviewer's name.";
  const recommendation = String(b.recommendation || "");
  if (!RECS.includes(recommendation)) return "Pick Pass, Hold or Fail.";
  const raw = (b.scores && typeof b.scores === "object" ? b.scores : {}) as Record<string, unknown>;
  const scores: Record<string, number> = {};
  for (const k of CRITERIA) {
    const n = Math.round(Number(raw[k]));
    if (!(n >= 1 && n <= 5)) return `Score ${k} from 1 to 5.`;
    scores[k] = n;
  }
  const avg = Math.round((CRITERIA.reduce((a, k) => a + scores[k], 0) / CRITERIA.length) * 10) / 10;
  const o = Number(b.overall);
  const overall = o >= 1 && o <= 5 ? Math.round(o * 10) / 10 : avg;
  return { interviewer, scores, overall, notes: String(b.notes || "").slice(0, 1000) || null, recommendation, at: new Date() };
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
    if (body.result !== undefined) {
      const r = cleanResult(body.result);
      if (typeof r === "string") return NextResponse.json({ ok: false, error: r }, { status: 400 });
      set.result = r;
      set.score = r.overall;
      set.line_leader = r.interviewer;
      set.status = "done";
      set.outcome = r.recommendation === "hold" ? "pending" : r.recommendation;
    }
    const db = await getDb();
    if (body.resend_invite === true) {
      const iv = await db.collection(COLLECTION).findOne({ no });
      if (!iv) return NextResponse.json({ ok: false, error: "Interview not found." }, { status: 404 });
      const cand = await db.collection("candidates").findOne({ no: iv.candidate_no });
      if (!cand) return NextResponse.json({ ok: false, error: "Candidate not found." }, { status: 404 });
      set.invite = await sendInterviewInvite(db, iv as never, cand as never);
    }
    // Audio is kept 90 days after the hire / no-hire decision, then deleted.
    if (set.outcome === "pass" || set.outcome === "fail") set.audioDeleteAfter = new Date(Date.now() + 90 * 864e5);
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
