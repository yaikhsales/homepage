/* /api/hr-pay-grades — HR Settings → Pay grades (demo copy of Yai Cloud's).
 *
 *   GET                         → { ok, items } (fake demo grades G1–G4 loaded on first use)
 *   POST { code, en, ... }      → new grade
 *   PATCH { code, ...fields }   → edit (newCode renames)
 *   DELETE ?code=               → remove
 *
 * Grade: { code "G1", en, km, zh, from, to (monthly), currency "USD"|"KHR",
 *          levels [corporate|gm|management|supervisory|leader|staff|worker], titles [job_titles key] }
 * Rules: from ≤ to; code unique. A job title sits in one grade (adding it to
 * a grade takes it off the others). Mongo collection `hr_pay_grades`.
 * Demo: open to everyone; on Yai Cloud only the unit admin / HR Settings holders.
 */
import { NextResponse } from "next/server";
import { getDb } from "@/lib/mongo";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const LEVELS = ["corporate", "gm", "management", "supervisory", "leader", "staff", "worker"];
const SEED = [
  { code: "G1", en: "Operator", km: "ប្រតិបត្តិករ", zh: "操作工", from: 212, to: 260, // from = garment minimum wage 2027 ($212, Prakas 226/26)
    levels: ["worker"],
    titles: ["sewing-operator", "cutter", "warehouse-worker", "security-male", "security-female", "driver"] },
  { code: "G2", en: "Leader", km: "ប្រធានក្រុម", zh: "组长", from: 260, to: 350, levels: ["leader", "staff"],
    titles: ["sewing-leader", "cutting-leader", "warehouse-leader", "security-leader", "quality-controller", "merchandising-clerk", "electrician", "plumber", "carpenter"] },
  { code: "G3", en: "Supervisor", km: "អ្នកគ្រប់គ្រងផ្នែក", zh: "主管", from: 350, to: 600, levels: ["supervisory", "staff"],
    titles: ["sewing-supervisor", "cutting-supervisor", "production-supervisor", "qc-supervisor", "warehouse-supervisor", "packing-supervisor", "finishing-supervisor", "compliance-supervisor", "security-supervisor", "merchandiser", "hr-officer", "admin-officer", "it-officer", "compliance-officer", "shipping-officer"] },
  { code: "G4", en: "Manager", km: "អ្នកគ្រប់គ្រង", zh: "经理", from: 600, to: 1500, levels: ["management", "gm"],
    titles: ["general-manager", "factory-manager", "production-manager", "assistant-production-manager", "cutting-manager", "it-manager", "hr-manager", "compliance-manager", "admin-manager", "packing-manager", "shipping-manager", "it-executive", "admin-executive", "security-in-charge"] },
];

const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const list = (v: unknown, max: number) =>
  Array.isArray(v) ? [...new Set(v.filter((x) => typeof x === "string" && x.trim()).map((x) => (x as string).trim().slice(0, 100)))].slice(0, max) : [];
const CODE = /^[A-Za-z0-9-]{1,8}$/;

type Grade = { code: string; en: string; km: string; zh: string; from: number; to: number; currency: "USD" | "KHR"; levels: string[]; titles: string[] };

function clean(b: Record<string, unknown>, partial: boolean): Partial<Grade> | string {
  const out: Partial<Grade> = {};
  for (const k of ["en", "km", "zh"] as const) if (!partial || k in b) out[k] = str(b[k], k === "en" ? 60 : 80);
  if (!partial && !out.en) return "Give the grade a name.";
  for (const k of ["from", "to"] as const)
    if (!partial || k in b) {
      const n = Number(b[k]);
      if (!Number.isFinite(n) || n < 0 || n > 1e9) return "Salary must be a number.";
      out[k] = Math.round(n);
    }
  if (!partial || "currency" in b) out.currency = b.currency === "KHR" ? "KHR" : "USD";
  if (!partial || "levels" in b) out.levels = LEVELS.filter((l) => list(b.levels, 7).includes(l));
  if (!partial || "titles" in b) out.titles = list(b.titles, 200);
  return out;
}

async function col() {
  const c = (await getDb()).collection<Grade & { order?: number; createdAt?: Date; updatedAt?: Date }>("hr_pay_grades");
  if ((await c.estimatedDocumentCount()) === 0) {
    const now = new Date();
    await c.bulkWrite(SEED.map((g, i) => ({
      updateOne: { filter: { code: g.code }, update: { $setOnInsert: { ...g, currency: "USD" as const, order: i, demo: true, createdAt: now, updatedAt: now } }, upsert: true },
    })));
  }
  return c;
}

const bad = (error: string, status = 400) => NextResponse.json({ ok: false, error }, { status });
const fail = (err: unknown) => bad(err instanceof Error ? err.message : String(err), 500);

export async function GET() {
  try {
    const items = await (await col()).find({}, { projection: { _id: 0 } }).sort({ from: 1, code: 1 }).toArray();
    return NextResponse.json({ ok: true, items });
  } catch (err) { return fail(err); }
}

export async function POST(req: Request) {
  let b: Record<string, unknown>;
  try { b = await req.json(); } catch { return bad("Bad request."); }
  const code = str(b.code, 8).toUpperCase();
  if (!CODE.test(code)) return bad("Give a short code, e.g. G5.");
  const g = clean(b, false);
  if (typeof g === "string") return bad(g);
  if ((g.from ?? 0) > (g.to ?? 0)) return bad("Salary From must not be more than To.");
  try {
    const c = await col();
    if (await c.findOne({ code })) return bad(`Code ${code} is already used.`, 409);
    if (g.titles?.length) await c.updateMany({ code: { $ne: code } }, { $pull: { titles: { $in: g.titles } } } as never);
    const now = new Date();
    const doc = { ...(g as Grade), code, createdAt: now, updatedAt: now };
    await c.insertOne({ ...doc });
    return NextResponse.json({ ok: true, item: doc });
  } catch (err) { return fail(err); }
}

export async function PATCH(req: Request) {
  let b: Record<string, unknown>;
  try { b = await req.json(); } catch { return bad("Bad request."); }
  const code = str(b.code, 8).toUpperCase();
  const g = clean(b, true);
  if (typeof g === "string") return bad(g);
  if ("en" in g && !g.en) return bad("Give the grade a name.");
  try {
    const c = await col();
    const cur = await c.findOne({ code });
    if (!cur) return bad("Grade not found.", 404);
    const from = g.from ?? cur.from, to = g.to ?? cur.to;
    if (from > to) return bad("Salary From must not be more than To.");
    const set: Record<string, unknown> = { ...g, updatedAt: new Date() };
    if ("newCode" in b) {
      const nc = str(b.newCode, 8).toUpperCase();
      if (!CODE.test(nc)) return bad("Give a short code, e.g. G5.");
      if (nc !== code && (await c.findOne({ code: nc }))) return bad(`Code ${nc} is already used.`, 409);
      set.code = nc;
    }
    if (g.titles?.length) await c.updateMany({ code: { $ne: code } }, { $pull: { titles: { $in: g.titles } } } as never);
    await c.updateOne({ code }, { $set: set });
    return NextResponse.json({ ok: true });
  } catch (err) { return fail(err); }
}

export async function DELETE(req: Request) {
  const code = str(new URL(req.url).searchParams.get("code"), 8).toUpperCase();
  if (!code) return bad("Bad request.");
  try {
    const r = await (await col()).deleteOne({ code });
    return NextResponse.json({ ok: r.deletedCount === 1 });
  } catch (err) { return fail(err); }
}
