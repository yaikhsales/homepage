/* POST /api/join/apply — a guest applies to a shared job post (yaikh.com/join/<no>).
 *
 * No session: whoever taps the Facebook / Telegram link is a guest. Everything
 * is treated as untrusted and length-capped; a honeypot field catches bots.
 * The applicant lands in `candidates` with stage "received", which is the
 * Received Applicants tab of YHR → Recruitment.
 */
import { NextResponse } from "next/server";
import { getDb } from "@/lib/mongo";
import { JP_NO } from "@/lib/job-post";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const clean = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

export async function POST(req: Request) {
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Bad request." }, { status: 400 });
  }
  if (clean(body.website, 80)) return NextResponse.json({ ok: true, no: "CAN-0000-000" });

  const post_no = clean(body.post_no, 20);
  const name_kh = clean(body.name_kh, 120);
  const name_en = clean(body.name_en, 120);
  const sex = clean(body.sex, 1).toUpperCase();
  const phone = clean(body.phone, 40);
  const email = clean(body.email, 200).toLowerCase();
  const telegram = clean(body.telegram, 80).replace(/^@/, "");
  const position = clean(body.position, 80);
  const note = clean(body.note, 500);

  if (!JP_NO.test(post_no)) return NextResponse.json({ ok: false, error: "Unknown job post." }, { status: 404 });
  if ((name_kh || name_en).length < 2) return NextResponse.json({ ok: false, error: "Please write your name." }, { status: 400 });
  if (!["M", "F"].includes(sex)) return NextResponse.json({ ok: false, error: "Please choose male or female." }, { status: 400 });
  if (phone.replace(/\D/g, "").length < 8) return NextResponse.json({ ok: false, error: "Please write your phone number." }, { status: 400 });
  if (email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return NextResponse.json({ ok: false, error: "That email does not look right." }, { status: 400 });
  if (body.consent !== true) return NextResponse.json({ ok: false, error: "Please tick that we may contact you." }, { status: 400 });

  try {
    const db = await getDb();
    const post = await db.collection("job_postings").findOne({ no: post_no });
    if (!post) return NextResponse.json({ ok: false, error: "Unknown job post." }, { status: 404 });
    if (post.status !== "open") return NextResponse.json({ ok: false, error: "This job post is closed." }, { status: 410 });
    const titles: { en?: string; km?: string }[] = Array.isArray(post.titles) ? post.titles : [];
    const allowed = titles.map((t) => t.en || t.km || "");
    const pos = allowed.includes(position) ? position : allowed[0] || String(post.title || "");

    const col = db.collection("candidates");
    // Same phone on the same post = the same person sending again: update, don't duplicate.
    const existing = await col.findOne({ job_posting_no: post_no, phone }, { projection: { no: 1 } });
    const now = new Date();
    const fields = {
      name_kh: name_kh || name_en,
      name_en: name_en || null,
      sex,
      phone,
      email: email || null,
      telegram: telegram || null,
      position: pos,
      note: note || null,
      job_posting_no: post_no,
      source: "Yai link",
      company: post.company || null,
      consent: true,
      updatedAt: now,
    };
    if (existing?.no) {
      await col.updateOne({ _id: existing._id }, { $set: fields });
      return NextResponse.json({ ok: true, no: existing.no, again: true });
    }
    const year = now.getFullYear();
    for (let i = 0; i < 4; i++) {
      const last = await col.find({ no: { $regex: `^CAN-${year}-` } }).sort({ no: -1 }).limit(1).toArray();
      const lastNum = last[0]?.no?.match(/(\d+)$/)?.[1];
      const no = `CAN-${year}-${String((lastNum ? parseInt(lastNum, 10) : 0) + 1).padStart(3, "0")}`;
      if (await col.findOne({ no }, { projection: { _id: 1 } })) continue;
      await col.insertOne({
        no,
        ...fields,
        stage: "received",
        submitted_at: now,
        history: [{ stage: "received", at: now, note: "Applied through the Yai link", by: null }],
        createdAt: now,
      });
      return NextResponse.json({ ok: true, no });
    }
    return NextResponse.json({ ok: false, error: "Please try again." }, { status: 500 });
  } catch (err) {
    return NextResponse.json({ ok: false, error: err instanceof Error ? err.message : String(err) }, { status: 500 });
  }
}
