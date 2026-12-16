/* /api/hr-resign-payments — YHR Resign Payment: the final pay for every leaver on the Resign list.
 * Rules, record shape and sources: lib/hr-resign-pay.ts.
 *
 *   GET                       → { ok, today, items, rules, sources, last_checked }
 *                               (every hr_resignations record gets a payment record; pending ones are
 *                                re-worked when the resignation changed)
 *   GET ?paid_month=YYYY-MM   → { ok, month, count, total, items } paid in that month — for Payroll / Payroll Bill
 *   PATCH { no, action: "approve"|"pay"|"reopen"|"edit"|"recalc", other?, other_note?, deductions?, deduction_note?,
 *           paid_date?, by? }
 * Every change is copied to the leaver's hr_resignations.final_pay { status, amount, paid_date }.
 */
import { NextResponse } from "next/server";
import { getDb } from "@/lib/mongo";
import { todayPP } from "@/lib/contracts";
import { RESIGNS } from "@/lib/hr-resign";
import { BALANCES, LEAVES } from "@/lib/hr-leave";
import { defaultProfile, monthlyTotal, titleKeyFor, type PayProfile } from "@/lib/hr-pay";
import { RESIGN_PAYS, RULES, SOURCES, LAST_CHECKED, computePay, totalOf } from "@/lib/hr-resign-pay";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const bad = (error: string, status = 400) => NextResponse.json({ ok: false, error }, { status });
const fail = (e: unknown) => NextResponse.json({ ok: false, error: e instanceof Error ? e.message : String(e) }, { status: 500 });
const str = (v: unknown, n: number) => (typeof v === "string" ? v.trim().slice(0, n) : "");
const money = (v: unknown) => { const n = Number(v); return Number.isFinite(n) && n >= 0 && n < 1e6 ? Math.round(n * 100) / 100 : null; };
const DAY = /^\d{4}-\d{2}-\d{2}$/;
type Db = Awaited<ReturnType<typeof getDb>>;
type Doc = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any

const iso = (t: number) => new Date(t).toISOString().slice(0, 10);
const hash = (s: string) => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return (h >>> 0) / 4294967296; };

async function context(db: Db, nos: string[]) {
  const [titles, profiles, overrides, contracts, balances, leaves] = await Promise.all([
    db.collection("job_titles").find({}, { projection: { _id: 0, key: 1, en: 1 } }).toArray(),
    db.collection<PayProfile>("hr_pay_profiles").find({}, { projection: { _id: 0 } }).toArray(),
    db.collection("hr_benefit_overrides").find({ employee_no: { $in: nos } }, { projection: { _id: 0, employee_no: 1, values: 1 } }).toArray(),
    db.collection("contracts").find({ employee_no: { $in: nos } }, { projection: { _id: 0, employee_no: 1, type: 1, start: 1 } }).toArray(),
    db.collection(BALANCES).find({ employee_no: { $in: nos } }, { projection: { _id: 0 } }).toArray(),
    db.collection(LEAVES).find({ employee_no: { $in: nos }, type: "annual", status: "approved" }, { projection: { _id: 0, employee_no: 1, from: 1, days: 1 } }).toArray(),
  ]);
  return {
    titleByEn: new Map(titles.map((t) => [String(t.en).toLowerCase(), String(t.key)])),
    profByKey: new Map(profiles.map((p) => [p.key, p])),
    ovByNo: new Map(overrides.map((o) => [String(o.employee_no), (o.values || {}) as Doc])),
    ctByNo: new Map(contracts.map((c) => [String(c.employee_no), c as Doc])),
    balances, leaves,
  };
}

function build(r: Doc, c: Awaited<ReturnType<typeof context>>, existing?: Doc) {
  const year = String(r.last_day).slice(0, 4);
  // wage: personal basic (Benefit Profile) → job title pay profile → default for the title
  const titleKey = titleKeyFor(r.position || "", r.department || "", c.titleByEn) || "sewing-operator";
  const prof: PayProfile = JSON.parse(JSON.stringify(c.profByKey.get(titleKey) || defaultProfile(titleKey)));
  const ov = c.ovByNo.get(r.employee_no) || {};
  let wage_source = c.profByKey.has(titleKey) ? "title" : "default";
  if ("basic" in ov) { prof.basic = Number(ov.basic); wage_source = "personal"; }
  const years = Math.max(0, (r.tenure_days || 0) / 365.25);
  const monthly = monthlyTotal(prof, years);
  // contract type
  const ct = c.ctByNo.get(r.employee_no);
  let contract_type: "udc" | "fdc" | "probation";
  let contract_source = "contract";
  if (ct && ["udc", "fdc", "probation"].includes(ct.type)) contract_type = ct.type;
  else {
    contract_source = "assumed";
    contract_type = ["contract_ended", "not_renewed"].includes(r.type) ? "fdc" : (r.tenure_days || 0) < 60 ? "probation" : (r.tenure_days || 0) > 730 || hash(r.employee_no) < 0.35 ? "udc" : "fdc";
  }
  // annual leave already taken this year: opening balance + approved requests; demo leavers without a history get a share
  const bal = c.balances.find((b) => b.employee_no === r.employee_no && String(b.year) === year);
  const req = c.leaves.filter((l) => l.employee_no === r.employee_no && String(l.from).startsWith(year) && String(l.from) <= r.last_day).reduce((s, l) => s + Number(l.days || 0), 0);
  const known = !!bal || req > 0;
  const p0 = computePay({ type: r.type, reason: r.reason, notice_given: r.notice_given, join_date: r.join_date, last_day: r.last_day, tenure_days: r.tenure_days, contract_type, contract_start: ct?.start || null, monthly, leave_used: 0 });
  const leave_used = known ? Number(bal?.opening_annual_used || 0) + req : Math.floor((p0.al_days * (0.35 + hash(r.employee_no + "al") * 0.55)) * 2) / 2;
  const p = computePay({ type: r.type, reason: r.reason, notice_given: r.notice_given, join_date: r.join_date, last_day: r.last_day, tenure_days: r.tenure_days, contract_type, contract_start: ct?.start || null, monthly, leave_used });
  if (!known) p.notes.push(`Leave taken this year estimated at ${leave_used} days (no leave record).`);
  if (contract_source === "assumed") p.to_confirm.push(`Contract type ${contract_type.toUpperCase()} assumed — no contract on file.`);
  if (wage_source !== "personal") p.notes.push(`Wage from the ${wage_source === "title" ? "job title pay profile" : "default pay for the title"} (${titleKey}).`);
  const prevB = existing?.breakdown || {};
  const breakdown = {
    final_days: p.final_days, final_salary: p.final_salary, al_days: p.al_days, al_pay: p.al_pay,
    seniority_days: p.seniority_days, seniority: p.seniority, notice_days: p.notice_days, notice_pay: p.notice_pay,
    other: Number(prevB.other || 0), other_note: prevB.other_note || "", deductions: Number(prevB.deductions || 0), deduction_note: prevB.deduction_note || "",
  };
  return {
    no: `RP-${String(r.no).slice(3)}`, resign_no: r.no, employee_no: r.employee_no, name_en: r.name_en, name_kh: r.name_kh, sex: r.sex,
    department: r.department, line: r.line || null, position: r.position, type: r.type, reason: r.reason,
    join_date: r.join_date, last_day: r.last_day, tenure_days: r.tenure_days, notice_given: !!r.notice_given,
    contract_type, contract_source, title_key: titleKey, monthly_wage: monthly, wage_source, daily: p.daily,
    breakdown, total: totalOf(breakdown), notes: p.notes, to_confirm: p.to_confirm, computed_at: new Date(), demo: !!r.demo,
  };
}

/* Demo: what a payment would look like had HR worked it — old ones paid, recent ones pending / approved,
 * a few with an advance or an unreturned uniform deducted and a pro-rata attendance bonus. */
function demoStatus(doc: Doc, today: string) {
  const h = hash(doc.employee_no + "st");
  const age = (Date.parse(`${today}T00:00:00Z`) - Date.parse(`${doc.last_day}T00:00:00Z`)) / 864e5;
  const b = doc.breakdown;
  if (h < 0.22) { b.deductions = 20 + Math.round(h * 100); b.deduction_note = "Salary advance not yet repaid"; }
  else if (doc.type === "abandoned") { b.deductions = 8; b.deduction_note = "Uniform and ID card not returned"; }
  if (doc.type === "resigned" && doc.notice_given && h > 0.6) { b.other = 10; b.other_note = "Attendance bonus (full month)"; }
  doc.total = totalOf(b);
  if (age > 21) return { status: "paid", approved_at: new Date(Date.parse(`${doc.last_day}T00:00:00Z`) + 3 * 864e5), approved_by: "HR Manager", paid_date: iso(Date.parse(`${doc.last_day}T00:00:00Z`) + (7 + Math.floor(h * 7)) * 864e5) };
  if (age > 7) return { status: "approved", approved_at: new Date(Date.parse(`${doc.last_day}T00:00:00Z`) + 3 * 864e5), approved_by: "HR Manager", paid_date: null };
  return { status: "pending", approved_at: null, approved_by: null, paid_date: null };
}

async function syncResign(db: Db, d: Doc) {
  await db.collection(RESIGNS).updateOne({ no: d.resign_no }, { $set: { final_pay: { status: d.status, amount: d.total, paid_date: d.paid_date || null, no: d.no } } });
}

async function ensure(db: Db, today: string) {
  const resigns = await db.collection(RESIGNS).find({}, { projection: { _id: 0 } }).toArray();
  const pays = await db.collection(RESIGN_PAYS).find({}, { projection: { _id: 0 } }).toArray();
  const byResign = new Map(pays.map((p) => [String(p.resign_no), p]));
  const todo = resigns.filter((r) => { const p = byResign.get(String(r.no)); return !p || (p.status === "pending" && r.updatedAt && new Date(r.updatedAt) > new Date(p.computed_at)); });
  if (!todo.length) return;
  const c = await context(db, todo.map((r) => String(r.employee_no)));
  const now = new Date();
  for (const r of todo) {
    const old = byResign.get(String(r.no));
    const doc: Doc = build(r, c, old);
    if (old) {
      doc.total = totalOf(doc.breakdown);
      await db.collection(RESIGN_PAYS).updateOne({ no: old.no }, { $set: { ...doc, updatedAt: now } });
      await syncResign(db, { ...old, ...doc });
    } else {
      const st = doc.demo && r.by === "HR" && /^EMP-\d{4}-3\d{3}$/.test(String(r.employee_no)) ? demoStatus(doc, today) : { status: "pending", approved_at: null, approved_by: null, paid_date: null };
      const full = { ...doc, ...st, createdAt: now, updatedAt: now };
      await db.collection(RESIGN_PAYS).updateOne({ no: doc.no }, { $setOnInsert: full }, { upsert: true });
      await syncResign(db, full);
    }
  }
}

export async function GET(req: Request) {
  try {
    const sp = new URL(req.url).searchParams;
    const db = await getDb();
    const today = todayPP();
    await ensure(db, today);
    const paidMonth = str(sp.get("paid_month"), 7);
    if (paidMonth) {
      if (!/^\d{4}-\d{2}$/.test(paidMonth)) return bad("paid_month must be YYYY-MM.");
      const items = await db.collection(RESIGN_PAYS).find({ status: "paid", paid_date: { $regex: `^${paidMonth}` } }, { projection: { _id: 0, notes: 0, to_confirm: 0 } }).sort({ paid_date: 1 }).toArray();
      const total = Math.round(items.reduce((s, i) => s + Number(i.total || 0), 0) * 100) / 100;
      return NextResponse.json({ ok: true, month: paidMonth, count: items.length, total, items });
    }
    const items = await db.collection(RESIGN_PAYS).find({}, { projection: { _id: 0 } }).sort({ last_day: -1 }).toArray();
    return NextResponse.json({ ok: true, today, items, rules: RULES, sources: SOURCES, last_checked: LAST_CHECKED });
  } catch (e) {
    return fail(e);
  }
}

export async function PATCH(req: Request) {
  let b: Record<string, unknown>;
  try { b = await req.json(); } catch { return bad("Bad request."); }
  try {
    const no = str(b.no, 20);
    if (!/^RP-\d{4}-\d{3,4}$/.test(no)) return bad("Bad payment number.");
    const action = str(b.action, 10);
    const db = await getDb();
    const cur = await db.collection(RESIGN_PAYS).findOne({ no }, { projection: { _id: 0 } });
    if (!cur) return bad("Not found.", 404);
    const by = str(b.by, 60) || "HR";
    const now = new Date();
    const set: Doc = { updatedAt: now };
    if (action === "edit" || action === "recalc") {
      if (cur.status === "paid") return bad("Already paid — reopen it first.");
      const bd = { ...cur.breakdown };
      for (const k of ["other", "deductions"]) if (b[k] !== undefined) { const m = money(b[k]); if (m === null) return bad(`Bad amount for ${k}.`); bd[k] = m; }
      if (b.other_note !== undefined) bd.other_note = str(b.other_note, 200);
      if (b.deduction_note !== undefined) bd.deduction_note = str(b.deduction_note, 200);
      if (action === "recalc") {
        const r = await db.collection(RESIGNS).findOne({ no: cur.resign_no }, { projection: { _id: 0 } });
        if (!r) return bad("The resignation record is gone.", 404);
        const c = await context(db, [String(cur.employee_no)]);
        Object.assign(set, build(r, c, { breakdown: bd }));
      } else set.breakdown = bd;
      set.total = totalOf(set.breakdown || bd);
      if (cur.status === "approved") Object.assign(set, { status: "pending", approved_at: null, approved_by: null });
    } else if (action === "approve") {
      if (cur.status !== "pending") return bad("Only a pending payment can be approved.");
      Object.assign(set, { status: "approved", approved_at: now, approved_by: by });
    } else if (action === "pay") {
      if (cur.status !== "approved") return bad("Approve the payment first.");
      const pd = str(b.paid_date, 10) || todayPP();
      if (!DAY.test(pd)) return bad("Bad paid date.");
      Object.assign(set, { status: "paid", paid_date: pd, paid_by: by });
    } else if (action === "reopen") {
      Object.assign(set, { status: "pending", approved_at: null, approved_by: null, paid_date: null });
    } else return bad("Unknown action.");
    await db.collection(RESIGN_PAYS).updateOne({ no }, { $set: set });
    const next = { ...cur, ...set };
    await syncResign(db, next);
    return NextResponse.json({ ok: true, item: next });
  } catch (e) {
    return fail(e);
  }
}
