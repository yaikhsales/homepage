/* POST /api/join/profile — "Create profile" in JOIN Yai.
 *
 * Body { phone?, telegram?, email?, website? (honeypot) }. Finds the applicant
 * profile (applicant_profiles, AP-YYYY-NNN) by any of the three, or creates it.
 *
 * Privacy: the answer never contains the stored phone, Telegram, email or any
 * other detail — only a first name (if one is on file) and the job posts this
 * person already applied to. Lookups are rate-limited per IP.
 */
import { NextResponse } from "next/server";
import { getDb } from "@/lib/mongo";
import { cleanContact } from "@/lib/job-post";
import { addContacts, createProfile, findProfile, rateOk } from "@/lib/join-server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Bad request." }, { status: 400 });
  }
  if (!rateOk(req, "join-profile", 12, 10 * 60e3))
    return NextResponse.json({ ok: false, error: "Too many tries. Please wait a few minutes. · សូមរង់ចាំបន្តិច" }, { status: 429 });
  if (String(body.website || "").trim()) return NextResponse.json({ ok: true, known: false, first_name: null, applied: [] });

  const c = cleanContact(body);
  if (typeof c === "string") return NextResponse.json({ ok: false, error: c }, { status: 400 });

  try {
    const db = await getDb();
    let p = await findProfile(db, c);
    const known = !!p;
    if (p) await addContacts(db, p, c);
    else p = await createProfile(db, c);

    const apps = await db
      .collection("candidates")
      .find({ profile_no: p.no }, { projection: { job_posting_no: 1, position: 1, stage: 1 } })
      .sort({ submitted_at: -1 })
      .limit(20)
      .toArray();
    return NextResponse.json({
      ok: true,
      known,
      first_name: known ? p.first_name || null : null,
      applied: apps.map((a) => ({ post_no: a.job_posting_no, position: a.position })),
    });
  } catch (e) {
    console.error("[join/profile]", e);
    return NextResponse.json({ ok: false, error: "Could not reach the server. Please try again." }, { status: 500 });
  }
}
