/* POST /api/join/apply — the first application (one short step) for a shared
 * job post (yaikh.com/join/<no>).
 *
 * Body { post_no, phone?, telegram?, email?, answers{…FORM_FIELDS}, cv_id?,
 *        photo_id?, consent: true, website? (honeypot) }
 *
 * The person must already have a profile (POST /api/join/profile); it is
 * found again by the contact they typed. Only now do they land in
 * `candidates` (stage "received") = YHR → Recruitment → Received Applicants,
 * linked to the profile and the post. Sending again for the same post
 * updates that application instead of adding a second one.
 */
import { NextResponse } from "next/server";
import { getDb } from "@/lib/mongo";
import { COMPANY, FORM_VERSION, JP_NO, cleanAnswers, cleanContact } from "@/lib/job-post";
import { FILES, addContacts, findProfile, nextNo, rateOk, PROFILES } from "@/lib/join-server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const UUID = /^[0-9a-f-]{36}$/;

/** The name to greet with. Khmer, Chinese and Vietnamese names are written
 * family name first ("Sok Dara" → "Dara"); others given name first. */
function givenName(full: string, nationality: string): string | null {
  const w = full.trim().split(/\s+/).filter(Boolean);
  if (!w.length) return null;
  return ["Cambodian", "Chinese", "Vietnamese"].includes(nationality) ? w[w.length - 1] : w[0];
}

export async function POST(req: Request) {
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Bad request." }, { status: 400 });
  }
  if (String(body.website || "").trim()) return NextResponse.json({ ok: true, no: "CAN-0000-000" });
  if (!rateOk(req, "join-apply", 8, 10 * 60e3))
    return NextResponse.json({ ok: false, error: "Too many tries. Please wait a few minutes." }, { status: 429 });

  const post_no = String(body.post_no || "");
  if (!JP_NO.test(post_no)) return NextResponse.json({ ok: false, error: "This job post was not found." }, { status: 400 });
  if (body.consent !== true)
    return NextResponse.json({ ok: false, error: "Please tick the box to agree. · សូមធីកយល់ព្រម" }, { status: 400 });
  const c = cleanContact(body);
  if (typeof c === "string") return NextResponse.json({ ok: false, error: c }, { status: 400 });

  try {
    const db = await getDb();
    const post = await db.collection("job_postings").findOne({ no: post_no });
    if (!post) return NextResponse.json({ ok: false, error: "This job post was not found." }, { status: 404 });
    if (post.status !== "open") return NextResponse.json({ ok: false, error: "This job post is closed. · ការជ្រើសរើសនេះបានបិទហើយ" }, { status: 410 });

    const positions = (post.titles || []).map((t: { en?: string; km?: string; zh?: string }) => t.en || t.km || t.zh || "");
    const a = cleanAnswers((body.answers || {}) as Record<string, unknown>, positions);
    if (typeof a === "string") return NextResponse.json({ ok: false, error: a }, { status: 400 });

    const profile = await findProfile(db, c);
    if (!profile) return NextResponse.json({ ok: false, error: "Please create your profile first." }, { status: 400 });
    await addContacts(db, profile, c);

    // Files must be fresh uploads of the right kind, not yet used by someone else.
    const fileOk = async (id: unknown, kind: string) => {
      if (typeof id !== "string" || !UUID.test(id)) return null;
      const f = await db.collection(FILES).findOne({ id, kind });
      return f ? id : null;
    };
    const cv_id = await fileOk(body.cv_id, "cv");
    const photo_id = await fileOk(body.photo_id, "photo");

    const now = new Date();
    const fields = {
      name_kh: a.name_kh || "",
      name_en: a.name_en,
      sex: a.sex,
      dob: a.dob,
      nationality: a.nationality,
      phone: c.phone ? `+855 ${c.phone}` : null,
      telegram: c.telegram || null,
      email: c.email || null,
      position: a.position,
      form: a,
      form_version: FORM_VERSION,
      cv_id,
      photo_id,
      consent: true,
      updatedAt: now,
    };

    const existing = await db.collection("candidates").findOne({ profile_no: profile.no, job_posting_no: post_no });
    let no: string;
    if (existing) {
      no = existing.no;
      await db.collection("candidates").updateOne(
        { _id: existing._id },
        { $set: fields, $push: { history: { stage: existing.stage, at: now, note: "Applicant sent the form again", by: null } } as never },
      );
    } else {
      no = "";
      for (let i = 0; i < 4 && !no; i++) {
        const n = await nextNo(db, "candidates", "CAN");
        try {
          await db.collection("candidates").insertOne({
            no: n,
            ...fields,
            profile_no: profile.no,
            job_posting_no: post_no,
            company: post.company || COMPANY.name,
            source: "Yai link",
            stage: "received",
            submitted_at: now,
            history: [{ stage: "received", at: now, note: "Applied on yaikh.com/join", by: null }],
            createdAt: now,
          });
          no = n;
        } catch (e) {
          if (!String((e as Error).message).includes("E11000")) throw e;
        }
      }
      if (!no) throw new Error("numbering");
    }

    const ids = [cv_id, photo_id].filter(Boolean);
    if (ids.length) await db.collection(FILES).updateMany({ id: { $in: ids }, used_by: null }, { $set: { used_by: no } });
    await db.collection(PROFILES).updateOne(
      { no: profile.no },
      {
        $set: { first_name: givenName(String(a.name_en || ""), String(a.nationality || "")), name_en: a.name_en, updatedAt: now },
        $addToSet: { posts: post_no },
      },
    );
    return NextResponse.json({ ok: true, no, updated: !!existing });
  } catch (e) {
    console.error("[join/apply]", e);
    return NextResponse.json({ ok: false, error: "Could not send. Please try again." }, { status: 500 });
  }
}
