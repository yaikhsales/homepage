/* /api/benefit-profiles
 *
 *   GET  ?employee_no=EMP-YYYY-NNNN  [&month=YYYY-MM, default this month]
 *        Personal changes from YHR → Benefit Profile (Mongo hr_benefit_overrides) that are
 *        in force by the end of that month (effective ≤ month end) are applied on top:
 *        basic → base_salary_usd, attendance / transport / meal allowances → their fields.
 *        Same item shape as before, plus `personal_applied: [{ field, from, to, reason, effective }]`
 *        and `stored_base_salary_usd` when the basic was changed. The stored rows are not edited.
 *
 *   POST { employee_no, base_salary_usd, attendance_bonus_usd?, seniority_usd?,
 *          transport_usd?, meal_usd?, rice_allowance_usd?, effective_from, effective_to? }
 *        → creates a benefit profile snapshot, auto-generates BP-YYYY-NNN number
 *
 * Minimum wage: a base_salary_usd below the garment minimum in force at month end ($210 in 2026,
 * $212 from 1 Jan 2027 — lib/hr-pay MIN_WAGE) is raised to it; `min_wage_applied: { from, to }`.
 *
 * Cambodia garment factory context (old note): minimum wage for garment workers. Typical add-ons: attendance bonus $10 (paid only if 0 absences),
 * seniority $2/year, transport $7, meal $0.50/day, rice allowance $5.
 *
 * A worker can have multiple records over time — the active one is the most
 * recent where effective_to is null or in the future.
 *
 * Records live in Mongo collection `benefit_profiles`. Owned by HR PA.
 */

import { NextResponse } from "next/server";
import { getDb } from "@/lib/mongo";
import { defaultProfile, minWageOn, titleKeyFor } from "@/lib/hr-pay";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const COLLECTION = "benefit_profiles";

type Hist = { field: string; new: unknown; reason: string; effective: string; at?: Date | string };
const FIELD_MAP: Record<string, string> = {
  basic: "base_salary_usd",
  "allowance:attendance": "attendance_bonus_usd",
  "allowance:transport": "transport_usd",
  "allowance:meal": "meal_usd",
};

function monthEnd(month: string | null) {
  const m = /^(\d{4})-(\d{2})$/.exec(month || "");
  const d = m ? new Date(Date.UTC(+m[1], +m[2], 0)) : new Date(Date.UTC(new Date().getUTCFullYear(), new Date().getUTCMonth() + 1, 0));
  return d.toISOString().slice(0, 10);
}

/* One source of truth for the basic (Gamini 2026-12-17): the job title's profile in HR Settings →
 * Pay & benefits (Mongo hr_pay_profiles), then the person's own raises (hr_benefit_overrides) in force
 * by month end, then the minimum wage. The stored row's basic is kept as stored_base_salary_usd only.
 * Same rule as /api/hr-benefit-people, which Payroll, the payslip and Performance raises read. */
async function titleBasics(db: Awaited<ReturnType<typeof getDb>>, nos: string[]) {
  const [emps, titles, profiles] = await Promise.all([
    db.collection("workforce_master").find({ no: { $in: nos } }, { projection: { _id: 0, no: 1, position: 1, skill_grade: 1, section: 1 } }).toArray(),
    db.collection("job_titles").find({}, { projection: { _id: 0, key: 1, en: 1 } }).toArray(),
    db.collection("hr_pay_profiles").find({}, { projection: { _id: 0, key: 1, basic: 1 } }).toArray(),
  ]);
  const byEn = new Map(titles.map((t) => [String(t.en).toLowerCase(), String(t.key)]));
  const prof = new Map(profiles.map((p) => [String(p.key), Number(p.basic)]));
  const out = new Map<string, { key: string; basic: number }>();
  for (const e of emps) {
    const key = titleKeyFor(String(e.position || e.skill_grade || ""), String(e.section || ""), byEn);
    if (!key) continue;
    const basic = prof.has(key) ? prof.get(key)! : defaultProfile(key).basic;
    if (basic > 0) out.set(String(e.no), { key, basic });
  }
  return out;
}

/* The latest profile of each person: title basic, then the personal changes in force by month end. */
async function applyOverrides(db: Awaited<ReturnType<typeof getDb>>, docs: Record<string, unknown>[], end: string) {
  const latest = new Map<string, Record<string, unknown>>();
  for (const d of docs) {
    const k = String(d.employee_no), p = latest.get(k);
    if (!p || String(d.effective_from || "") > String(p.effective_from || "")) latest.set(k, d);
  }
  if (!latest.size) return docs;
  const tb = await titleBasics(db, [...latest.keys()]);
  for (const [no, doc] of latest) {
    const t = tb.get(no);
    if (!t) continue;
    if (Number(doc.base_salary_usd) !== t.basic) doc.stored_base_salary_usd = doc.base_salary_usd;
    doc.base_salary_usd = t.basic;
    doc.title_key = t.key;
  }
  const ovs = await db.collection("hr_benefit_overrides").find({ employee_no: { $in: [...latest.keys()] } }, { projection: { _id: 0, employee_no: 1, history: 1 } }).toArray();
  for (const o of ovs) {
    const doc = latest.get(String(o.employee_no));
    if (!doc) continue;
    const rows = ((o.history || []) as Hist[])
      .filter((h) => FIELD_MAP[h.field] && /^\d{4}-\d{2}-\d{2}$/.test(String(h.effective)) && h.effective <= end)
      .sort((a, b) => a.effective.localeCompare(b.effective) || String(a.at || "").localeCompare(String(b.at || "")));
    const inForce = new Map<string, Hist>();
    rows.forEach((h) => inForce.set(h.field, h));
    const applied: unknown[] = [];
    for (const [field, h] of inForce) {
      if (h.reason === "Reset to title default" || typeof h.new !== "number") continue;
      const key = FIELD_MAP[field];
      if (key === "base_salary_usd" && doc.stored_base_salary_usd === undefined) doc.stored_base_salary_usd = doc[key];
      applied.push({ field, from: doc[key], to: h.new, reason: h.reason, effective: h.effective });
      doc[key] = h.new;
    }
    if (applied.length) doc.personal_applied = applied;
  }
  const floor = minWageOn(end);
  for (const doc of latest.values()) {
    const b = Number(doc.base_salary_usd);
    if (b > 0 && b < floor) {
      if (doc.stored_base_salary_usd === undefined) doc.stored_base_salary_usd = b;
      doc.min_wage_applied = { from: b, to: floor };
      doc.base_salary_usd = floor;
    }
  }
  return docs;
}

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const employee_no = searchParams.get("employee_no");

    const db = await getDb();
    const filter: Record<string, unknown> = {};
    if (employee_no) filter.employee_no = employee_no;

    const docs = await db
      .collection(COLLECTION)
      .find(filter)
      .sort({ effective_from: -1, no: -1 })
      .limit(2000)
      .toArray();

    const end = monthEnd(searchParams.get("month"));
    await applyOverrides(db, docs as Record<string, unknown>[], end);
    return NextResponse.json({ ok: true, count: docs.length, month_end: end, items: docs });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ ok: false, error: msg }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const {
      employee_no, base_salary_usd, attendance_bonus_usd, seniority_usd,
      transport_usd, meal_usd, rice_allowance_usd, effective_from, effective_to,
    } = body ?? {};

    if (!employee_no || typeof base_salary_usd !== "number" || !effective_from) {
      return NextResponse.json(
        { ok: false, error: "employee_no, base_salary_usd, effective_from are required" },
        { status: 400 }
      );
    }

    const db = await getDb();
    const col = db.collection(COLLECTION);

    const year = new Date().getFullYear();
    const last = await col
      .find({ no: { $regex: `^BP-${year}-` } })
      .sort({ no: -1 })
      .limit(1)
      .toArray();
    const lastNum = last[0]?.no?.match(/(\d+)$/)?.[1];
    const nextNum = String((lastNum ? parseInt(lastNum, 10) : 0) + 1).padStart(3, "0");
    const no = `BP-${year}-${nextNum}`;

    const now = new Date();
    const doc = {
      no,
      employee_no,
      base_salary_usd,
      attendance_bonus_usd: attendance_bonus_usd ?? 10,
      seniority_usd: seniority_usd ?? 0,
      transport_usd: transport_usd ?? 7,
      meal_usd: meal_usd ?? 0,
      rice_allowance_usd: rice_allowance_usd ?? 5,
      effective_from,
      effective_to: effective_to ?? null,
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
