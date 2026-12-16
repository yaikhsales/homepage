/* /api/hr-benefit-people — YHR Benefit Profile: who gets which benefits.
 *
 * Each person starts from their job title's profile (HR Settings → Pay &
 * benefits, /api/hr-pay-profiles). Personal changes (annual increment,
 * performance, promotion, correction) are stored per person in Mongo
 * `hr_benefit_overrides` and NEVER change the title profile.
 *
 *   GET [?group=direct|indirect] → { ok, departments: [{ dept, km, zh, group, teams, count, people: [{ no, name, title, titleKey, line, basic, total, personal }] }] }
 *       dept = the job title's department (HR Settings → departments, Mongo hr_departments); line = sewing line or team.
 *   GET ?no=EMP-…       → { ok, person, titleProfile, resolved, personal: {field: true}, history }
 *   PATCH { no, field, value, reason, effective, by }   → personal change (+ history row)
 *   PATCH { no, field, reset: true, by }                → back to the title default (+ history row)
 *       field: "basic" | "shiftAllowance" | "otEligible" | "allowance:<key>" (amount) | "allowanceOn:<key>" (true/false)
 *   POST { action: "bulk", nos?: [], dept?: "", mode: "pct"|"usd", value, effective, reason, by, preview }
 *       → bulk increment of basic salary; preview: true returns the rows without saving.
 *
 * Minimum wage: GET [&month=YYYY-MM] (default today) raises any basic below the garment minimum in force
 * then (lib/hr-pay MIN_WAGE: $210 in 2026, $212 from 1 Jan 2027); the person gets `minWage: true`.
 *
 * Payroll and TOS read /api/benefit-profiles, which applies these personal changes
 * once they are in force (effective ≤ month end). The stored benefit_profiles rows are not edited.
 */
import { NextResponse } from "next/server";
import { getDb } from "@/lib/mongo";
import { DEFAULT_DEPARTMENTS, SECTION_TO_DEPT, type Department } from "@/lib/hr-departments";
import { asOfDate, defaultProfile, minWageOn, monthlyTotal, seniorityBonus, titleKeyFor, yearsSince, type PayProfile } from "@/lib/hr-pay";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const REASONS = ["Annual increment", "Performance", "Promotion", "Correction"];
const bad = (error: string, status = 400) => NextResponse.json({ ok: false, error }, { status });
const fail = (err: unknown) => bad(err instanceof Error ? err.message : String(err), 500);
const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const money = (n: number) => Math.round(n * 100) / 100;

type Emp = { no: string; name_en?: string; name_kh?: string; position?: string; skill_grade?: string; section?: string; line?: string; hire_date?: string; status?: string; sex?: string };
type Override = { employee_no: string; values: Record<string, unknown>; history: Hist[] };
type Hist = { field: string; label: string; old: unknown; new: unknown; reason: string; effective: string; by: string; at: Date };

async function ctx() {
  const db = await getDb();
  const [emps, titles, profiles, overrides, depts] = await Promise.all([
    db.collection<Emp>("workforce_master").find({ status: "active" }, { projection: { _id: 0 } }).toArray(),
    db.collection("job_titles").find({}, { projection: { _id: 0, key: 1, en: 1, km: 1, zh: 1, dept: 1 } }).toArray(),
    db.collection<PayProfile>("hr_pay_profiles").find({}, { projection: { _id: 0 } }).toArray(),
    db.collection<Override>("hr_benefit_overrides").find({}, { projection: { _id: 0 } }).toArray(),
    db.collection<Department>("hr_departments").find({}, { projection: { _id: 0 } }).toArray(),
  ]);
  const deptByName = new Map<string, Department>(DEFAULT_DEPARTMENTS.map((d) => [d.name, d]));
  depts.forEach((d) => deptByName.set(d.name, d));
  const titleByEn = new Map(titles.map((t) => [String(t.en).toLowerCase(), String(t.key)]));
  const titleByKey = new Map(titles.map((t) => [String(t.key), t]));
  const profByKey = new Map(profiles.map((p) => [p.key, p]));
  const ovByNo = new Map(overrides.map((o) => [o.employee_no, o]));
  return { db, emps, titleByEn, titleByKey, profByKey, ovByNo, deptByName };
}

/* Title profile + personal values → what this person actually gets. */
/* Personal values in force on a date (for ?month=): replay the history up to that date, so a raise
 * effective next month is not paid this month. Same rule as /api/benefit-profiles?month=. */
function valuesAsOf(o: Override | undefined, asOf: string): Record<string, unknown> {
  if (!o) return {};
  const v: Record<string, unknown> = { ...(o.values || {}) };
  const hist = [...(o.history || [])].sort((a, b) => String(a.effective || "").localeCompare(String(b.effective || "")) || String(a.at || "").localeCompare(String(b.at || "")));
  const seen = new Set(hist.map((h) => h.field));
  for (const f of seen) delete v[f]; // fields with a history are rebuilt from it below
  for (const h of hist) {
    const eff = /^\d{4}-\d{2}-\d{2}$/.test(String(h.effective)) ? String(h.effective) : new Date(h.at || 0).toISOString().slice(0, 10);
    if (eff > asOf) continue;
    if (h.reason === "Reset to title default" || h.new === null || h.new === undefined) delete v[h.field];
    else v[h.field] = h.new;
  }
  return v;
}

function resolve(e: Emp, c: Awaited<ReturnType<typeof ctx>>, asOf = asOfDate(), dated = false) {
  const titleKey = titleKeyFor(e.position || e.skill_grade || "", e.section || "", c.titleByEn);
  const title = c.profByKey.get(titleKey) || defaultProfile(titleKey || "staff");
  const v = dated ? valuesAsOf(c.ovByNo.get(e.no), asOf) : c.ovByNo.get(e.no)?.values || {};
  const personal: Record<string, boolean> = {};
  const r: PayProfile = JSON.parse(JSON.stringify(title));
  if ("basic" in v) { r.basic = Number(v.basic); personal.basic = true; }
  if ("shiftAllowance" in v) { r.shiftAllowance = Number(v.shiftAllowance); personal.shiftAllowance = true; }
  if ("otEligible" in v) { r.ot.eligible = v.otEligible === true; personal.otEligible = true; }
  for (const a of r.allowances) {
    if (`allowance:${a.key}` in v) { a.amount = Number(v[`allowance:${a.key}`]); personal[`allowance:${a.key}`] = true; }
    if (`allowanceOn:${a.key}` in v) { a.on = v[`allowanceOn:${a.key}`] === true; personal[`allowanceOn:${a.key}`] = true; }
  }
  const floor = minWageOn(asOf);
  const minWage = Number(r.basic) > 0 && Number(r.basic) < floor;
  if (minWage) r.basic = floor;
  const years = yearsSince(e.hire_date);
  return { titleKey, title, resolved: r, personal, years, minWage, seniority: seniorityBonus(years), total: monthlyTotal(r, years) };
}

/* The person's department = their job title's department; old records without a title use the section. */
const deptOf = (e: Emp, titleDept?: string) => {
  if (titleDept) return titleDept;
  const s = String(e.section || "").trim();
  return SECTION_TO_DEPT[s.toLowerCase()] || s || "Other";
};

export async function GET(req: Request) {
  try {
    const c = await ctx();
    const month = new URL(req.url).searchParams.get("month");
    const asOf = asOfDate(month);
    const dated = !!month && /^\d{4}-\d{2}$/.test(month);
    const no = str(new URL(req.url).searchParams.get("no"), 40);
    if (no) {
      const e = c.emps.find((x) => x.no === no);
      if (!e) return bad("Person not found.", 404);
      const r = resolve(e, c, asOf, dated);
      const t = c.titleByKey.get(r.titleKey);
      return NextResponse.json({
        ok: true,
        person: { no: e.no, name: e.name_en || e.name_kh, nameKh: e.name_kh, sex: e.sex, line: e.line, dept: deptOf(e, t?.dept as string), group: c.deptByName.get(deptOf(e, t?.dept as string))?.group || "direct", hireDate: e.hire_date, title: t?.en || e.position, titleKey: r.titleKey },
        titleProfile: { ...r.title, total: monthlyTotal(r.title, r.years) },
        resolved: r.resolved, personal: r.personal, minWage: r.minWage, years: Math.floor(r.years * 10) / 10, seniority: r.seniority, total: r.total,
        history: [...(c.ovByNo.get(no)?.history || [])].reverse(),
      });
    }
    const want = str(new URL(req.url).searchParams.get("group"), 10);
    const groups = new Map<string, { dept: string; km: string; zh: string; group: string; teams: string[]; order: number; count: number; people: unknown[] }>();
    for (const e of c.emps) {
      const r = resolve(e, c, asOf, dated);
      const t = c.titleByKey.get(r.titleKey);
      const dept = deptOf(e, t?.dept as string);
      const d = c.deptByName.get(dept);
      const group = d?.group || "direct";
      if (want && want !== group) continue;
      if (!groups.has(dept)) groups.set(dept, { dept, km: d?.km || "", zh: d?.zh || "", group, teams: d?.teams || [], order: d?.order ?? 999, count: 0, people: [] });
      const g = groups.get(dept)!;
      g.count++;
      g.people.push({ no: e.no, name: e.name_en || e.name_kh, title: t?.en || e.position, titleKey: r.titleKey, line: e.line || "", basic: r.resolved.basic, total: r.total, personal: Object.keys(r.personal).length > 0, minWage: r.minWage });
    }
    const departments = [...groups.values()].sort((a, b) => a.order - b.order || a.dept.localeCompare(b.dept));
    return NextResponse.json({ ok: true, departments, reasons: REASONS, asOf, minWage: minWageOn(asOf) });
  } catch (err) { return fail(err); }
}

function fieldLabel(field: string, title: PayProfile) {
  if (field === "basic") return "Basic salary";
  if (field === "shiftAllowance") return "Shift allowance";
  if (field === "otEligible") return "OT eligible";
  const [kind, key] = field.split(":");
  const a = title.allowances.find((x) => x.key === key);
  return kind === "allowanceOn" ? `${a?.en || key} (on/off)` : a?.en || key;
}
function currentValue(field: string, r: PayProfile) {
  if (field === "basic") return r.basic;
  if (field === "shiftAllowance") return r.shiftAllowance;
  if (field === "otEligible") return r.ot.eligible;
  const [kind, key] = field.split(":");
  const a = r.allowances.find((x) => x.key === key);
  return kind === "allowanceOn" ? a?.on : a?.amount;
}
const FIELD = /^(basic|shiftAllowance|otEligible|allowance:[\w-]{1,40}|allowanceOn:[\w-]{1,40})$/;

export async function PATCH(req: Request) {
  let b: Record<string, unknown>;
  try { b = await req.json(); } catch { return bad("Bad request."); }
  const no = str(b.no, 40), field = str(b.field, 60), by = str(b.by, 60) || "HR";
  if (!no || !FIELD.test(field)) return bad("Bad request.");
  try {
    const c = await ctx();
    const e = c.emps.find((x) => x.no === no);
    if (!e) return bad("Person not found.", 404);
    const r = resolve(e, c);
    if (field.includes(":") && !r.title.allowances.some((a) => a.key === field.split(":")[1])) return bad("No such allowance.");
    const old = currentValue(field, r.resolved);
    const col = c.db.collection<Override>("hr_benefit_overrides");
    const at = new Date();
    if (b.reset === true) {
      const back = currentValue(field, r.title);
      const hist: Hist = { field, label: fieldLabel(field, r.title), old, new: back, reason: "Reset to title default", effective: at.toISOString().slice(0, 10), by, at };
      await col.updateOne({ employee_no: no }, { $unset: { [`values.${field}`]: "" }, $push: { history: hist } }, { upsert: true });
      return NextResponse.json({ ok: true });
    }
    const reason = REASONS.includes(String(b.reason)) ? String(b.reason) : "";
    if (!reason) return bad("Pick a reason: " + REASONS.join(" / ") + ".");
    const effective = /^\d{4}-\d{2}-\d{2}$/.test(String(b.effective)) ? String(b.effective) : "";
    if (!effective) return bad("Give the effective date.");
    let value: unknown;
    if (field === "otEligible" || field.startsWith("allowanceOn:")) value = b.value === true;
    else { const n = Number(b.value); if (!Number.isFinite(n) || n < 0 || n > 1e7) return bad("Amount must be a number."); value = money(n); }
    const hist: Hist = { field, label: fieldLabel(field, r.title), old, new: value, reason, effective, by, at };
    await col.updateOne({ employee_no: no }, { $set: { [`values.${field}`]: value, updatedAt: at }, $push: { history: hist } }, { upsert: true });
    return NextResponse.json({ ok: true });
  } catch (err) { return fail(err); }
}

export async function POST(req: Request) {
  let b: Record<string, unknown>;
  try { b = await req.json(); } catch { return bad("Bad request."); }
  if (b.action !== "bulk") return bad("Bad request.");
  const mode = b.mode === "usd" ? "usd" : "pct";
  const value = Number(b.value);
  if (!Number.isFinite(value) || value <= 0 || (mode === "pct" ? value > 100 : value > 5000)) return bad(mode === "pct" ? "Give a % between 0 and 100." : "Give a $ amount.");
  const reason = REASONS.includes(String(b.reason)) ? String(b.reason) : "Annual increment";
  const effective = /^\d{4}-\d{2}-\d{2}$/.test(String(b.effective)) ? String(b.effective) : "";
  if (!effective) return bad("Give the effective date.");
  const by = str(b.by, 60) || "HR";
  try {
    const c = await ctx();
    const nos = Array.isArray(b.nos) ? new Set((b.nos as unknown[]).map(String)) : null;
    const dept = str(b.dept, 60);
    const pick = c.emps.filter((e) => (nos ? nos.has(e.no) : dept ? deptOf(e, c.titleByKey.get(resolve(e, c).titleKey)?.dept as string) === dept : false));
    if (!pick.length) return bad("Pick a department or people.");
    const rows = pick.map((e) => {
      const r = resolve(e, c);
      const old = r.resolved.basic;
      const nw = money(mode === "pct" ? old * (1 + value / 100) : old + value);
      return { no: e.no, name: e.name_en || e.name_kh, title: c.titleByKey.get(r.titleKey)?.en || e.position, old, new: nw };
    });
    if (b.preview !== false) return NextResponse.json({ ok: true, preview: true, rows, total: money(rows.reduce((s, x) => s + x.new - x.old, 0)) });
    const col = c.db.collection<Override>("hr_benefit_overrides");
    const at = new Date();
    await col.bulkWrite(rows.map((x) => ({
      updateOne: {
        filter: { employee_no: x.no },
        update: { $set: { "values.basic": x.new, updatedAt: at }, $push: { history: { field: "basic", label: "Basic salary", old: x.old, new: x.new, reason, effective, by, at, bulk: `${mode === "pct" ? value + "%" : "$" + value}` } } },
        upsert: true,
      },
    })));
    return NextResponse.json({ ok: true, saved: rows.length });
  } catch (err) { return fail(err); }
}
