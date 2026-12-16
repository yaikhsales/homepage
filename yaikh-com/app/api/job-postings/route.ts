/* /api/job-postings
 *
 *   GET  ?status=open|closed|filled
 *        → list of job postings (optionally filtered)
 *
 *   POST { title, dept, line, headcount_target, channel, status?, posted_at?, closing_at?, jd_url? }
 *        → creates a new job posting, auto-generates JP-YYYY-NNN number
 *
 * Cambodia garment factory context: postings come from FB pages,
 * Khmer job sites (CamHR, BongThom), or referral networks. headcount_target
 * is per production line/section.
 *
 * Poster posts (YHR → Recruitment → Create Post, 2026-12-16):
 *   GET  ?no=JP-YYYY-NNN       → one post
 *   GET  ?kind=poster&status=open → the posts shown in JOIN Yai on yaikh.com
 *   POST { template, lang?(km|zh), titles[{km,en,zh?}], salary{show,min,max}, closing_at }
 *        → saves a poster post (kind "poster", company TEST FACTORY CO LTD)
 *          and returns its share link https://yaikh.com/join/<no>
 *   PATCH { no, status: open|closed } → open or close a post
 *
 * Records live in Mongo collection `job_postings`. Owned by HR PA.
 */

import { NextResponse } from "next/server";
import { getDb } from "@/lib/mongo";
import { COMPANY, JP_NO, cleanPost, joinUrl } from "@/lib/job-post";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const COLLECTION = "job_postings";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const status = searchParams.get("status");
    const no = searchParams.get("no");
    const kind = searchParams.get("kind");

    const db = await getDb();
    if (no) {
      const doc = JP_NO.test(no) ? await db.collection(COLLECTION).findOne({ no }) : null;
      return doc
        ? NextResponse.json({ ok: true, item: doc })
        : NextResponse.json({ ok: false, error: "Post not found." }, { status: 404 });
    }
    const filter: Record<string, unknown> = {};
    if (status) filter.status = status;
    if (kind) filter.kind = kind;

    const docs = await db
      .collection(COLLECTION)
      .find(filter)
      .sort({ posted_at: -1, no: -1 })
      .limit(200)
      .toArray();

    return NextResponse.json({ ok: true, count: docs.length, items: docs });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ ok: false, error: msg }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    if (body && Array.isArray(body.titles)) return createPosterPost(body);
    const { title, dept, line, headcount_target, channel, status, posted_at, closing_at, jd_url } = body ?? {};

    if (!title || !dept || typeof headcount_target !== "number" || !channel) {
      return NextResponse.json(
        { ok: false, error: "title, dept, headcount_target, channel are required" },
        { status: 400 }
      );
    }

    const db = await getDb();
    const col = db.collection(COLLECTION);

    const year = new Date().getFullYear();
    const last = await col
      .find({ no: { $regex: `^JP-${year}-` } })
      .sort({ no: -1 })
      .limit(1)
      .toArray();
    const lastNum = last[0]?.no?.match(/(\d+)$/)?.[1];
    const nextNum = String((lastNum ? parseInt(lastNum, 10) : 0) + 1).padStart(3, "0");
    const no = `JP-${year}-${nextNum}`;

    const now = new Date();
    const doc = {
      no,
      title,
      dept,
      line: line ?? null,
      headcount_target,
      channel,
      status: status ?? "open",
      posted_at: posted_at ?? now.toISOString().slice(0, 10),
      closing_at: closing_at ?? null,
      jd_url: jd_url ?? null,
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

async function nextNo(col: import("mongodb").Collection) {
  const year = new Date().getFullYear();
  const last = await col.find({ no: { $regex: `^JP-${year}-` } }).sort({ no: -1 }).limit(1).toArray();
  const lastNum = last[0]?.no?.match(/(\d+)$/)?.[1];
  return `JP-${year}-${String((lastNum ? parseInt(lastNum, 10) : 0) + 1).padStart(3, "0")}`;
}

/* Create Post from the Recruitment panel: a poster post with a share link. */
async function createPosterPost(body: Record<string, unknown>) {
  const post = cleanPost(body);
  if (typeof post === "string") return NextResponse.json({ ok: false, error: post }, { status: 400 });
  const db = await getDb();
  const col = db.collection(COLLECTION);
  const now = new Date();
  // Two people pressing Generate at once could pick the same number: retry on the unique clash.
  for (let i = 0; i < 4; i++) {
    const no = await nextNo(col);
    const doc = {
      no,
      kind: "poster",
      company: COMPANY.name,
      template: post.template,
      lang: post.lang || "km",
      titles: post.titles,
      salary: post.salary,
      title: post.titles.map((t) => t.en || t.km).join(" · "),
      dept: "Production",
      line: null,
      headcount_target: post.titles.length,
      channel: "Yai link",
      status: "open",
      posted_at: now.toISOString().slice(0, 10),
      closing_at: post.closing_at,
      jd_url: null,
      link: joinUrl(no),
      created_by: String(body.created_by || "").slice(0, 80) || null,
      demo: body.demo === true,
      createdAt: now,
      updatedAt: now,
    };
    if (await col.findOne({ no }, { projection: { _id: 1 } })) continue;
    const r = await col.insertOne(doc);
    return NextResponse.json({ ok: true, id: r.insertedId, item: doc, link: doc.link });
  }
  return NextResponse.json({ ok: false, error: "Could not number the post. Please try again." }, { status: 500 });
}

export async function PATCH(req: Request) {
  try {
    const body = (await req.json()) as { no?: string; status?: string };
    if (!body?.no || !JP_NO.test(body.no) || !["open", "closed"].includes(String(body.status))) {
      return NextResponse.json({ ok: false, error: "no and status (open|closed) are required" }, { status: 400 });
    }
    const db = await getDb();
    const r = await db.collection(COLLECTION).updateOne({ no: body.no }, { $set: { status: body.status, updatedAt: new Date() } });
    if (!r.matchedCount) return NextResponse.json({ ok: false, error: "Post not found." }, { status: 404 });
    return NextResponse.json({ ok: true });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ ok: false, error: msg }, { status: 500 });
  }
}
