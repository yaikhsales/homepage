/* /api/hr-skills — HR Settings → Skills (demo copy of Yai Cloud's).
 *
 *   GET                      → { ok, items, cats, standardCount }
 *   POST { standard: true }  → add the standard skills (skips ones already there;
 *                              tags a few demo workers on first add)
 *   POST { en, km, zh, cat, people }   → new skill
 *   PATCH { key, ...fields } → edit
 *   DELETE ?key=             → remove
 *
 * One company-wide list. Skill: { key, en, km, zh, cat, people [EMP no] }.
 * cat is a standard category id or a typed new category name.
 * Mongo collection `hr_skills`. Demo: open to everyone.
 */
import { NextResponse } from "next/server";
import { getDb } from "@/lib/mongo";
import { DEFAULT_SKILLS, SKILL_CATS } from "@/lib/hr-skills";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const list = (v: unknown, max: number) =>
  Array.isArray(v) ? [...new Set(v.filter((x) => typeof x === "string" && x.trim()).map((x) => (x as string).trim().slice(0, 60)))].slice(0, max) : [];
const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

type Skill = { key: string; en: string; km: string; zh: string; cat: string; people: string[] };

async function col() {
  return (await getDb()).collection<Skill & { order?: number; createdAt?: Date; updatedAt?: Date }>("hr_skills");
}
const bad = (error: string, status = 400) => NextResponse.json({ ok: false, error }, { status });
const fail = (err: unknown) => bad(err instanceof Error ? err.message : String(err), 500);

function clean(b: Record<string, unknown>, partial: boolean): Partial<Skill> | string {
  const out: Partial<Skill> = {};
  for (const k of ["en", "km", "zh"] as const) if (!partial || k in b) out[k] = str(b[k], k === "en" ? 60 : 80);
  if (!partial && !out.en) return "Give the skill a name.";
  if (!partial || "cat" in b) out.cat = str(b.cat, 40) || "Other";
  if (!partial || "people" in b) out.people = list(b.people, 2000);
  return out;
}

/** Demo tags on first standard load: a few real demo workers per skill. */
async function demoTags(): Promise<Record<string, string[]>> {
  const w = await (await getDb()).collection("workforce_master").find({ status: "active" }, { projection: { no: 1, section: 1 } }).toArray();
  const of = (sec: string) => w.filter((x) => x.section === sec).map((x) => String(x.no));
  const sew = of("Sewing"), cut = of("Cutting"), qc = of("QC"), prod = of("Production"), hr = of("HR");
  return {
    "single-needle-lockstitch": sew.slice(0, 5), overlock: sew.slice(2, 5), "double-needle": sew.slice(0, 2), bartack: sew.slice(5, 6),
    "straight-knife-cutting": cut, "fabric-spreading": cut, "inline-inspection": qc, "final-inspection": qc, "measurement-check": qc,
    english: [...hr, ...prod], chinese: prod, khmer: [...hr, ...qc], "first-aid": hr, "computer-excel": [...hr, ...prod],
  };
}

export async function GET() {
  try {
    const items = await (await col()).find({}, { projection: { _id: 0 } }).sort({ order: 1, createdAt: 1 }).toArray();
    const std = new Set(SKILL_CATS.map((c) => c.id));
    const extra = [...new Set(items.map((s) => s.cat).filter((c) => c && !std.has(c)))].map((c) => ({ id: c, en: c, km: "", zh: "" }));
    return NextResponse.json({ ok: true, items, cats: [...SKILL_CATS, ...extra], standardCount: DEFAULT_SKILLS.length });
  } catch (err) { return fail(err); }
}

export async function POST(req: Request) {
  let b: Record<string, unknown>;
  try { b = await req.json(); } catch { return bad("Bad request."); }
  try {
    const c = await col();
    const now = new Date();
    if (b.standard === true) {
      const tags = (await c.estimatedDocumentCount()) === 0 ? await demoTags() : {};
      let added = 0;
      for (const [i, s] of DEFAULT_SKILLS.entries()) {
        const r = await c.updateOne({ key: s.key }, { $setOnInsert: { ...s, people: tags[s.key] || [], order: i, createdAt: now, updatedAt: now } }, { upsert: true });
        added += r.upsertedCount;
      }
      return NextResponse.json({ ok: true, added });
    }
    const s = clean(b, false);
    if (typeof s === "string") return bad(s);
    let key = slug(s.en!) || `skill-${now.getTime().toString(36)}`;
    if (await c.findOne({ key })) {
      if (await c.findOne({ key, en: s.en })) return bad("That skill already exists.", 409);
      key = `${key}-${now.getTime().toString(36)}`;
    }
    const doc = { ...(s as Skill), key, order: 1000, createdAt: now, updatedAt: now };
    await c.insertOne({ ...doc });
    return NextResponse.json({ ok: true, item: doc });
  } catch (err) { return fail(err); }
}

export async function PATCH(req: Request) {
  let b: Record<string, unknown>;
  try { b = await req.json(); } catch { return bad("Bad request."); }
  const key = str(b.key, 100);
  if (!key) return bad("Bad request.");
  const s = clean(b, true);
  if (typeof s === "string") return bad(s);
  if ("en" in s && !s.en) return bad("Give the skill a name.");
  try {
    const r = await (await col()).updateOne({ key }, { $set: { ...s, updatedAt: new Date() } });
    return NextResponse.json({ ok: r.matchedCount === 1 });
  } catch (err) { return fail(err); }
}

export async function DELETE(req: Request) {
  const key = str(new URL(req.url).searchParams.get("key"), 100);
  if (!key) return bad("Bad request.");
  try {
    const r = await (await col()).deleteOne({ key });
    return NextResponse.json({ ok: r.deletedCount === 1 });
  } catch (err) { return fail(err); }
}
