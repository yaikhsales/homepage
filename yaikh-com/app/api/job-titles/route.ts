/* /api/job-titles — HR Settings → Job titles (Khmer · English · Chinese).
 *
 *   GET                       → { ok, items } (defaults are loaded on first use)
 *   POST { km, en, zh, dept, level? } → add an own title (level as on mac.tl)
 *   PATCH { key, active }     → hide / show a title
 *
 * Mongo collection `job_titles`. Demo: everyone may edit (Gamini 2026-12-16,
 * "for the demo, we show all"); on Yai Cloud only the unit admin can.
 */
import { NextResponse } from "next/server";
import { getDb } from "@/lib/mongo";
import { DEFAULT_JOB_TITLES } from "@/lib/job-titles";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const clean = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

async function col() {
  const c = (await getDb()).collection("job_titles");
  // Load defaults on first use, and again whenever new defaults are added to
  // lib/job-titles.ts (upsert only fills missing keys; own edits are kept).
  if ((await c.countDocuments({ custom: { $ne: true } })) < DEFAULT_JOB_TITLES.length) {
    const now = new Date();
    await c.bulkWrite(
      DEFAULT_JOB_TITLES.map((t, i) => ({
        updateOne: { filter: { key: t.key }, update: { $setOnInsert: { ...t, order: i, active: true, custom: false, createdAt: now } }, upsert: true },
      }))
    );
  }
  return c;
}

export async function GET() {
  try {
    const items = await (await col()).find({}, { projection: { _id: 0 } }).sort({ custom: 1, order: 1, createdAt: 1 }).toArray();
    return NextResponse.json({ ok: true, items });
  } catch (err) {
    return NextResponse.json({ ok: false, error: err instanceof Error ? err.message : String(err) }, { status: 500 });
  }
}

export async function POST(req: Request) {
  let b: Record<string, unknown>;
  try { b = await req.json(); } catch { return NextResponse.json({ ok: false, error: "Bad request." }, { status: 400 }); }
  const en = clean(b.en, 80), km = clean(b.km, 120), zh = clean(b.zh, 60), dept = clean(b.dept, 40) || "Other", level = clean(b.level, 30);
  if (!en || !km || !zh) return NextResponse.json({ ok: false, error: "Give the title in Khmer, English and Chinese." }, { status: 400 });
  const key = en.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || `t-${Date.now()}`;
  try {
    const c = await col();
    if (await c.findOne({ key })) return NextResponse.json({ ok: false, error: "That English title already exists." }, { status: 409 });
    const doc = { key, dept, en, km, zh, ...(level ? { level } : {}), custom: true, active: true, order: 1000, createdAt: new Date() };
    await c.insertOne({ ...doc });
    return NextResponse.json({ ok: true, item: doc });
  } catch (err) {
    return NextResponse.json({ ok: false, error: err instanceof Error ? err.message : String(err) }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  let b: Record<string, unknown>;
  try { b = await req.json(); } catch { return NextResponse.json({ ok: false, error: "Bad request." }, { status: 400 }); }
  const key = clean(b.key, 100);
  if (!key || typeof b.active !== "boolean") return NextResponse.json({ ok: false, error: "Bad request." }, { status: 400 });
  try {
    const r = await (await col()).updateOne({ key }, { $set: { active: b.active, updatedAt: new Date() } });
    return NextResponse.json({ ok: r.matchedCount === 1 });
  } catch (err) {
    return NextResponse.json({ ok: false, error: err instanceof Error ? err.message : String(err) }, { status: 500 });
  }
}
