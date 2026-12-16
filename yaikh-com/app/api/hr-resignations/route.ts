/* /api/hr-resignations — YHR Resign: master list, dashboard data, adding a departure.
 *
 *   GET                 → { ok, items, headcount: { total, byDept: {Dept: n}, byLine: {"Dept|Line": n} },
 *                           reasons, types, provinces, today }
 *   GET ?people=1       → { ok, people } active staff to pick from (province from their induction)
 *   POST { employee_no, last_day, type, reason, note?, province?, notice_given?, exit_notes? }
 *        → RS-YYYY-NNN; workforce → resigned, contract closed, induction status updated
 *   PATCH { no, …same fields, final_pay_status? } → edit a record
 * Demo site (TEST FACTORY CO LTD): open like the other YHR demo APIs.
 * Harassment records carry `confidential: true` — the page shows them locked.
 */
import { NextResponse } from "next/server";
import { getDb } from "@/lib/mongo";
import { CONTRACTS, todayPP } from "@/lib/contracts";
import {
  RESIGNS, RESIGN_REASONS, RESIGN_TYPES, PROVINCES, TYPE_KEYS, REASON_KEYS, PROVINCE_KEYS, INDUCTION_STATUS, tenureDays,
} from "@/lib/hr-resign";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const bad = (error: string, status = 400) => NextResponse.json({ ok: false, error }, { status });
const fail = (e: unknown) => NextResponse.json({ ok: false, error: e instanceof Error ? e.message : String(e) }, { status: 500 });
const str = (v: unknown, n: number) => (typeof v === "string" ? v.trim().slice(0, n) : "");
const DAY = /^\d{4}-\d{2}-\d{2}$/;
const EMP = /^[A-Z]{2,5}-\d{4}-\d{3,5}$/;

type Person = { no: string; name_en?: string; name_kh?: string; sex?: string; section?: string; line?: string | null; position?: string; hire_date?: string; status?: string };

async function homeProvince(db: Awaited<ReturnType<typeof getDb>>, employee_no: string): Promise<string> {
  const ind = await db.collection("inductions").findOne({ employee_no }, { projection: { data: 1 } });
  const d = (ind?.data || {}) as Record<string, { province?: string } | undefined>;
  return d.pob?.province || d.permanent?.province || d.present?.province || "";
}

export async function GET(req: Request) {
  try {
    const sp = new URL(req.url).searchParams;
    const db = await getDb();
    const wf = db.collection<Person>("workforce_master");
    if (sp.get("people")) {
      const docs = await wf.find({ status: "active" }, { projection: { _id: 0, no: 1, name_en: 1, name_kh: 1, section: 1, line: 1, position: 1, hire_date: 1 } }).sort({ section: 1, line: 1, name_en: 1 }).limit(2000).toArray();
      const inds = await db.collection("inductions").find({ employee_no: { $in: docs.map((p) => p.no) } }, { projection: { employee_no: 1, data: 1 } }).toArray();
      const prov = new Map(inds.map((i) => { const d = (i.data || {}) as Record<string, { province?: string } | undefined>; return [String(i.employee_no), d.pob?.province || d.permanent?.province || d.present?.province || ""]; }));
      return NextResponse.json({ ok: true, people: docs.map((p) => ({ ...p, province: prov.get(p.no) || "" })) });
    }
    const items = await db.collection(RESIGNS).find({}, { projection: { _id: 0 } }).sort({ last_day: -1 }).limit(5000).toArray();
    const active = await wf.find({ status: "active" }, { projection: { _id: 0, section: 1, line: 1 } }).toArray();
    const byDept: Record<string, number> = {}; const byLine: Record<string, number> = {};
    for (const p of active) {
      const d = p.section || "Other";
      byDept[d] = (byDept[d] || 0) + 1;
      if (p.line) byLine[`${d}|${p.line}`] = (byLine[`${d}|${p.line}`] || 0) + 1;
    }
    return NextResponse.json({
      ok: true, today: todayPP(), items,
      headcount: { total: active.length, byDept, byLine },
      reasons: RESIGN_REASONS, types: RESIGN_TYPES, provinces: PROVINCES,
    });
  } catch (e) {
    return fail(e);
  }
}

function fields(b: Record<string, unknown>) {
  const out: Record<string, unknown> = {};
  if (b.last_day !== undefined) { const v = str(b.last_day, 10); if (!DAY.test(v)) throw new Error("Give the last working day."); out.last_day = v; }
  if (b.type !== undefined) { const v = str(b.type, 30); if (!TYPE_KEYS.includes(v)) throw new Error("Pick a type."); out.type = v; }
  if (b.reason !== undefined) { const v = str(b.reason, 30); if (!REASON_KEYS.includes(v)) throw new Error("Pick a reason."); out.reason = v; out.confidential = v === "harassment"; }
  if (b.province !== undefined) { const v = str(b.province, 40); if (v && !PROVINCE_KEYS.includes(v)) throw new Error("Unknown province."); out.province = v; }
  if (b.note !== undefined) out.note = str(b.note, 600);
  if (b.exit_notes !== undefined) out.exit_notes = str(b.exit_notes, 2000);
  if (b.notice_given !== undefined) out.notice_given = b.notice_given === true;
  if (b.final_pay_status !== undefined) out["final_pay.status"] = b.final_pay_status === "paid" ? "paid" : "pending";
  return out;
}

export async function POST(req: Request) {
  let b: Record<string, unknown>;
  try { b = await req.json(); } catch { return bad("Bad request."); }
  try {
    const employee_no = str(b.employee_no, 30);
    if (!EMP.test(employee_no)) return bad("Pick the person who left.");
    if (!b.last_day) return bad("Give the last working day.");
    if (!b.type) return bad("Pick a type.");
    if (!b.reason) return bad("Pick a reason.");
    let f: Record<string, unknown>;
    try { f = fields({ last_day: b.last_day, type: b.type, reason: b.reason, province: b.province ?? "", note: b.note ?? "", exit_notes: b.exit_notes ?? "", notice_given: b.notice_given === true }); }
    catch (e) { return bad((e as Error).message); }
    const db = await getDb();
    const wf = db.collection<Person>("workforce_master");
    const p = await wf.findOne({ no: employee_no });
    if (!p) return bad("That person is not in the workforce list.", 404);
    if (await db.collection(RESIGNS).findOne({ employee_no })) return bad("This person is already on the resign list.", 409);
    const now = new Date();
    const year = String(f.last_day).slice(0, 4);
    const last = await db.collection(RESIGNS).find({ no: new RegExp(`^RS-${year}-`) }).sort({ no: -1 }).limit(1).toArray();
    const seq = last.length ? Number(String(last[0].no).split("-")[2]) + 1 : 1;
    const no = `RS-${year}-${String(seq).padStart(3, "0")}`;
    const province = (f.province as string) || (await homeProvince(db, employee_no));
    const doc = {
      no, employee_no, name_en: p.name_en || "", name_kh: p.name_kh || "", sex: p.sex || "",
      department: p.section || "Other", line: p.line || null, position: p.position || "",
      join_date: p.hire_date || null, ...f, province,
      tenure_days: tenureDays(p.hire_date, String(f.last_day)),
      final_pay: { status: "pending" }, by: str(b.by, 60) || "HR", demo: true, createdAt: now, updatedAt: now,
    };
    await db.collection(RESIGNS).insertOne({ ...doc });
    // Keep the rest of YHR in step.
    await wf.updateOne({ no: employee_no }, { $set: { status: "resigned", resigned_at: f.last_day, updatedAt: now } });
    const closing = f.type === "not_renewed" ? { last_action: "not_renewed" } : { last_action: "left", left: { type: f.type, last_day: f.last_day } };
    await db.collection(CONTRACTS).updateOne({ employee_no }, {
      $set: { ...closing, last_action_at: now, renewal: null },
      $push: { history: { action: f.type, at: now, by: doc.by, note: `Left on ${f.last_day} (${f.type})` } } as never,
    });
    await db.collection("inductions").updateOne({ employee_no }, { $set: { "data.emp_status": INDUCTION_STATUS[String(f.type)] || "Resigned", updatedAt: now } });
    return NextResponse.json({ ok: true, item: doc });
  } catch (e) {
    return fail(e);
  }
}

export async function PATCH(req: Request) {
  let b: Record<string, unknown>;
  try { b = await req.json(); } catch { return bad("Bad request."); }
  try {
    const no = str(b.no, 20);
    if (!/^RS-\d{4}-\d{3,4}$/.test(no)) return bad("Bad record number.");
    let f: Record<string, unknown>;
    try { f = fields(b); } catch (e) { return bad((e as Error).message); }
    if (!Object.keys(f).length) return bad("Nothing to change.");
    const db = await getDb();
    const cur = await db.collection(RESIGNS).findOne({ no });
    if (!cur) return bad("Not found.", 404);
    if (f.last_day) f.tenure_days = tenureDays(cur.join_date, String(f.last_day));
    await db.collection(RESIGNS).updateOne({ no }, { $set: { ...f, updatedAt: new Date() } });
    if (f.type) await db.collection("inductions").updateOne({ employee_no: cur.employee_no }, { $set: { "data.emp_status": INDUCTION_STATUS[String(f.type)] || "Resigned" } });
    return NextResponse.json({ ok: true });
  } catch (e) {
    return fail(e);
  }
}
