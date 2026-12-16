/* /api/hr-departments — departments, Direct / Indirect, and teams.
 *   GET                      → { ok, items: [{ name, km, zh, group, teams, order, unsure?, custom?, titles }] }
 *   GET ?name=Sewing         → { ok, item }
 *   GET ?title=sewing-leader → { ok, item } (the department of that job title — onboarding uses this
 *                              to default the induction "worker type" Direct / Indirect)
 *   PUT { name, group?, teams?, km?, zh? } → change one department (group "direct" | "indirect")
 *   POST { name, km, zh, group }           → add an own department
 * Mongo `hr_departments`; defaults are seeded for the demo (lib/hr-departments.ts).
 */
import { NextResponse } from "next/server";
import { getDb } from "@/lib/mongo";
import { DEFAULT_DEPARTMENTS, type Department } from "@/lib/hr-departments";
import { DEFAULT_JOB_TITLES } from "@/lib/job-titles";

export const dynamic = "force-dynamic";
const bad = (error: string, status = 400) => NextResponse.json({ ok: false, error }, { status });
const str = (v: unknown, n: number) => String(v ?? "").trim().slice(0, n);
const GROUPS = ["direct", "indirect"];

async function col() {
  const c = (await getDb()).collection<Department & { createdAt?: Date }>("hr_departments");
  if ((await c.countDocuments({ custom: { $ne: true } })) < DEFAULT_DEPARTMENTS.length) {
    await c.bulkWrite(DEFAULT_DEPARTMENTS.map((d) => ({ updateOne: { filter: { name: d.name }, update: { $setOnInsert: { ...d, demo: true, createdAt: new Date() } }, upsert: true } })));
  }
  return c;
}

async function deptForTitle(key: string) {
  const db = await getDb();
  const t = (await db.collection("job_titles").findOne({ key })) || DEFAULT_JOB_TITLES.find((x) => x.key === key);
  return t ? String(t.dept || "") : "";
}

export async function GET(req: Request) {
  try {
    const c = await col();
    const sp = new URL(req.url).searchParams;
    let name = str(sp.get("name"), 40);
    const title = str(sp.get("title"), 80);
    if (title) name = await deptForTitle(title);
    if (name) {
      const item = await c.findOne({ name }, { projection: { _id: 0 } });
      return item ? NextResponse.json({ ok: true, item }) : bad("Department not found.", 404);
    }
    const items = await c.find({}, { projection: { _id: 0 } }).sort({ order: 1, name: 1 }).toArray();
    const titles = await (await getDb()).collection("job_titles").aggregate([{ $match: { active: { $ne: false } } }, { $group: { _id: "$dept", n: { $sum: 1 } } }]).toArray();
    const n = new Map(titles.map((x) => [x._id, x.n]));
    return NextResponse.json({ ok: true, items: items.map((x) => ({ ...x, titles: n.get(x.name) || 0 })) });
  } catch (e) {
    return bad(e instanceof Error ? e.message : "Server error", 500);
  }
}

export async function PUT(req: Request) {
  try {
    const b = await req.json().catch(() => ({}));
    const name = str(b.name, 40);
    if (!name) return bad("Which department?");
    const set: Record<string, unknown> = { updatedAt: new Date() };
    if (b.group !== undefined) { if (!GROUPS.includes(b.group)) return bad("Group is direct or indirect."); set.group = b.group; set.unsure = false; }
    if (Array.isArray(b.teams)) set.teams = [...new Set(b.teams.map((t: unknown) => str(t, 30)).filter(Boolean))].slice(0, 30);
    if (b.km !== undefined) set.km = str(b.km, 80);
    if (b.zh !== undefined) set.zh = str(b.zh, 40);
    const c = await col();
    const r = await c.findOneAndUpdate({ name }, { $set: set }, { returnDocument: "after", projection: { _id: 0 } });
    return r ? NextResponse.json({ ok: true, item: r }) : bad("Department not found.", 404);
  } catch (e) {
    return bad(e instanceof Error ? e.message : "Server error", 500);
  }
}

export async function POST(req: Request) {
  try {
    const b = await req.json().catch(() => ({}));
    const name = str(b.name, 40), km = str(b.km, 80), zh = str(b.zh, 40), group = b.group;
    if (!name || !km || !zh) return bad("Name in English, Khmer and Chinese, please.");
    if (!GROUPS.includes(group)) return bad("Direct or Indirect?");
    const c = await col();
    if (await c.findOne({ name })) return bad("That department is already there.");
    const item = { name, km, zh, group, teams: [] as string[], order: 500, custom: true };
    await c.insertOne({ ...item, createdAt: new Date() });
    return NextResponse.json({ ok: true, item });
  } catch (e) {
    return bad(e instanceof Error ? e.message : "Server error", 500);
  }
}
