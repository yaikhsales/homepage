/* /api/hr-leave — YHR Leave (demo TEST FACTORY CO LTD, fake people). Spec in lib/hr-leave.ts.
 *
 *   GET ?employee_no=EMP-…[&year=YYYY][&month=YYYY-MM]
 *       → { ok, today, person, supervisor, balance: { year, annual: { entitled, accrued, seniority_extra, years,
 *              opening_used, used, pending, remaining }, sick_used, special_used, maternity_used, unpaid_used },
 *            month: { ym, working_days, unpaid_days, unpaid_dates, leave_days }, items, types, holidays }
 *   GET ?from=YYYY-MM-DD&to=YYYY-MM-DD[&dept=][&status=approved,pending]
 *       → { ok, today, items (requests overlapping the range, not cancelled/rejected unless asked),
 *            headcount: { total, byDept }, departments, holidays, types }        — leave calendar / My Team
 *   GET ?inbox=supervisor|hr|all  → { ok, items } waiting for that step (oldest first)
 *   GET ?register=YYYY             → { ok, today, year, items (all requests touching the year + every pending one), balances (every active
 *                                     person: annual accrued/taken/deductions/pending/available, sick/special/maternity/unpaid used) } — Leave Management
 *   GET ?unpaid=YYYY-MM           → { ok, month, working_days, items: [{ employee_no, name_en, department,
 *                                     unpaid_days, dates, requests }] }                    — for payroll
 *   POST  { employee_no, type, from, to?, half_day?: "am"|"pm", reason, attachment?: { name, size } }
 *         → { ok, item } status pending_supervisor
 *   PATCH { no, action: "approve"|"reject"|"cancel", by?, note? }
 *         pending_supervisor → approve → pending_hr → approve → approved (HR records); reject at either step.
 */
import { NextResponse } from "next/server";
import { getDb } from "@/lib/mongo";
import { todayPP } from "@/lib/contracts";
import {
  LEAVES, BALANCES, LEAVE_TYPES, TYPE_KEYS, HOLIDAYS, leaveDays, workingDaysInMonth, daysInMonth, annualEntitlement, seedLeave, supervisorFor,
} from "@/lib/hr-leave";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const bad = (error: string, status = 400) => NextResponse.json({ ok: false, error }, { status });
const fail = (e: unknown) => NextResponse.json({ ok: false, error: e instanceof Error ? e.message : String(e) }, { status: 500 });
const str = (v: unknown, n: number) => (typeof v === "string" ? v.trim().slice(0, n) : "");
const DAY = /^\d{4}-\d{2}-\d{2}$/;
const YM = /^\d{4}-\d{2}$/;
const EMP = /^[A-Z]{2,5}-\d{4}-\d{3,5}$/;

type Person = { no: string; name_en?: string; name_kh?: string; sex?: string; section?: string; line?: string | null; position?: string | null; hire_date?: string; status?: string };
type Db = Awaited<ReturnType<typeof getDb>>;
const PROJ = { _id: 0, no: 1, name_en: 1, name_kh: 1, sex: 1, section: 1, line: 1, position: 1, hire_date: 1, status: 1 };

let seeding: Promise<void> | null = null;
let toppedUp = 0;
/** People added to the demo workforce after the first seed get their own fake leave history too (once each). */
async function topUp(db: Db) {
  if (Date.now() - toppedUp < 10 * 60e3) return;
  toppedUp = Date.now();
  const meta = db.collection<{ _id: string; nos: string[] }>("hr_leave_meta");
  let m = await meta.findOne({ _id: "seeded" });
  if (!m) {
    const nos = [...new Set([...(await db.collection(LEAVES).distinct("employee_no")), ...(await db.collection(BALANCES).distinct("employee_no"))].map(String))];
    await meta.updateOne({ _id: "seeded" }, { $setOnInsert: { nos } }, { upsert: true });
    m = await meta.findOne({ _id: "seeded" });
  }
  const done = new Set(m?.nos || []);
  const all = await db.collection<Person>("workforce_master").find({ status: "active" }, { projection: PROJ }).toArray();
  const fresh = all.filter((p) => !done.has(p.no));
  if (!fresh.length) return;
  // claim them first so two requests never seed the same people
  const r = await meta.updateOne({ _id: "seeded", nos: { $nin: fresh.map((p) => p.no) } }, { $addToSet: { nos: { $each: fresh.map((p) => p.no) } } });
  if (!r.modifiedCount) return;
  const nums = (await db.collection(LEAVES).find({}, { projection: { no: 1 } }).toArray()).map((d) => Number(String(d.no).slice(8)) || 0);
  const { requests, balances } = seedLeave(fresh, todayPP(), Math.max(0, ...nums), all);
  if (requests.length) await db.collection(LEAVES).insertMany(requests, { ordered: false }).catch(() => undefined);
  if (balances.length) await db.collection(BALANCES).insertMany(balances, { ordered: false }).catch(() => undefined);
  // attendance days already on record for those dates become "on leave", so My Attendance and the Attendance Hub agree
  const today = todayPP();
  for (const q of requests) {
    if (q.status !== "approved" || q.half_day) continue;
    const ds: string[] = [];
    for (let t = Date.parse(`${q.from}T00:00:00Z`); t <= Date.parse(`${q.to}T00:00:00Z`); t += 864e5) { const d = new Date(t).toISOString().slice(0, 10); if (d < today) ds.push(d); }
    if (!ds.length) continue;
    await db.collection("hr_attendance_days").updateMany(
      { employee_no: q.employee_no, date: { $in: ds }, status: { $in: ["present", "late", "absent"] } },
      { $set: { status: "leave", in: null, out: null, in_machine: null, out_machine: null, worked_h: 0, late_min: 0, early_min: 0, ot_h: 0, missing: null, leave: { no: q.no, type: q.type, half_day: null } } },
    );
  }
}

async function ensureSeed(db: Db) {
  if (await db.collection(LEAVES).estimatedDocumentCount() > 0) { await topUp(db); return; }
  seeding ||= (async () => {
    const people = await db.collection<Person>("workforce_master").find({ status: "active" }, { projection: PROJ }).toArray();
    const { requests, balances } = seedLeave(people, todayPP());
    if (await db.collection(LEAVES).countDocuments({}, { limit: 1 })) return;
    if (requests.length) await db.collection(LEAVES).insertMany(requests);
    if (balances.length) await db.collection(BALANCES).insertMany(balances);
    await db.collection(LEAVES).createIndex({ employee_no: 1, from: 1 });
    await db.collection(LEAVES).createIndex({ from: 1, to: 1 });
    await db.collection(LEAVES).createIndex({ no: 1 }, { unique: true });
  })().finally(() => { seeding = null; });
  await seeding;
}

const LIVE = ["pending_supervisor", "pending_hr", "approved"];

export async function GET(req: Request) {
  try {
    const sp = new URL(req.url).searchParams;
    const db = await getDb();
    await ensureSeed(db);
    const today = todayPP();
    const col = db.collection(LEAVES);

    const unpaid = sp.get("unpaid");
    if (unpaid) {
      if (!YM.test(unpaid)) return bad("unpaid must be YYYY-MM");
      const docs = await col.find({ type: "unpaid", status: "approved", from: { $lte: `${unpaid}-31` }, to: { $gte: `${unpaid}-01` } }, { projection: { _id: 0 } }).toArray();
      const by = new Map<string, { employee_no: string; name_en: string; department: string; unpaid_days: number; dates: string[]; requests: string[] }>();
      for (const d of docs) {
        const m = daysInMonth(d as unknown as { from: string; to: string; half_day: string | null }, unpaid);
        if (!m.days) continue;
        const e = by.get(d.employee_no) || { employee_no: d.employee_no, name_en: d.name_en, department: d.department, unpaid_days: 0, dates: [] as string[], requests: [] as string[] };
        e.unpaid_days += m.days; e.dates.push(...m.dates); e.requests.push(d.no);
        by.set(d.employee_no, e);
      }
      return NextResponse.json({ ok: true, month: unpaid, working_days: workingDaysInMonth(unpaid), items: [...by.values()].sort((a, b) => a.employee_no.localeCompare(b.employee_no)) });
    }

    const inbox = sp.get("inbox");
    if (inbox) {
      const st = inbox === "supervisor" ? ["pending_supervisor"] : inbox === "hr" ? ["pending_hr"] : ["pending_supervisor", "pending_hr"];
      const items = await col.find({ status: { $in: st } }, { projection: { _id: 0 } }).sort({ createdAt: 1, from: 1 }).limit(1000).toArray();
      return NextResponse.json({ ok: true, today, items });
    }

    // Leave Management (HR side): every request of the year + every active person's balance, one call.
    const register = sp.get("register");
    if (register) {
      const year = /^\d{4}$/.test(register) ? Number(register) : Number(today.slice(0, 4));
      const asOf = today < `${year}-12-31` ? today : `${year}-12-31`;
      const [items, bals, people] = await Promise.all([
        col.find({ $or: [{ from: { $lte: `${year}-12-31` }, to: { $gte: `${year}-01-01` } }, { status: { $in: ["pending_supervisor", "pending_hr"] } }] }, { projection: { _id: 0 } }).sort({ from: -1 }).limit(8000).toArray(),
        db.collection(BALANCES).find({ year }, { projection: { _id: 0 } }).toArray(),
        db.collection<Person>("workforce_master").find({ status: "active" }, { projection: PROJ }).toArray(),
      ]);
      const opening = new Map(bals.map((b) => [String(b.employee_no), b]));
      const mine = new Map<string, Record<string, unknown>[]>();
      for (const it of items) { const k = String(it.employee_no); if (!mine.has(k)) mine.set(k, []); mine.get(k)!.push(it); }
      const inYear = (it: Record<string, unknown>) => String(it.from).startsWith(String(year));
      const balances = people.map((p) => {
        const list = (mine.get(p.no) || []).filter(inYear);
        const sum = (type: string, st: string[]) => list.filter((i) => i.type === type && st.includes(String(i.status))).reduce((a, i) => a + (Number(i.days) || 0), 0);
        const ob = opening.get(p.no);
        const ent = annualEntitlement(p.hire_date, year, asOf);
        const taken = (Number(ob?.opening_annual_used) || 0) + sum("annual", ["approved"]);
        const deductions = sum("special", ["approved"]); // Prakas 267/2001 — same rule as the Attendance daily report's card
        const onLeaveToday = (mine.get(p.no) || []).find((i) => i.status === "approved" && String(i.from) <= today && String(i.to) >= today);
        return {
          no: p.no, name_en: p.name_en, name_kh: p.name_kh, sex: p.sex, department: p.section || "Other", line: p.line || null, position: p.position || null, hire_date: p.hire_date || null,
          annual: { entitled: ent.entitled, accrued: ent.accrued, taken, deductions, pending: sum("annual", ["pending_supervisor", "pending_hr"]), available: Math.round((ent.accrued - taken - deductions) * 100) / 100 },
          sick: (Number(ob?.opening_sick_used) || 0) + sum("sick", ["approved"]), special: deductions, maternity: sum("maternity", ["approved"]), unpaid: sum("unpaid", ["approved"]),
          on_leave_today: onLeaveToday ? { type: onLeaveToday.type, no: onLeaveToday.no, to: onLeaveToday.to } : null,
        };
      });
      return NextResponse.json({ ok: true, today, year, items, balances, types: LEAVE_TYPES, holidays: HOLIDAYS });
    }

    const emp = sp.get("employee_no");
    if (emp) {
      if (!EMP.test(emp)) return bad("bad employee_no");
      const wf = db.collection<Person>("workforce_master");
      const person = await wf.findOne({ no: emp }, { projection: PROJ });
      if (!person) return bad("person not found", 404);
      const year = Number(sp.get("year")) || Number(today.slice(0, 4));
      const ym = YM.test(sp.get("month") || "") ? (sp.get("month") as string) : today.slice(0, 7);
      const items = await col.find({ employee_no: emp }, { projection: { _id: 0 } }).sort({ from: -1 }).limit(500).toArray();
      const bal = await db.collection(BALANCES).findOne({ employee_no: emp, year }, { projection: { _id: 0 } });
      const inYear = (it: Record<string, unknown>) => String(it.from).startsWith(String(year));
      const sum = (type: string, st: string[]) => items.filter((i) => i.type === type && st.includes(i.status) && inYear(i)).reduce((a, i) => a + (Number(i.days) || 0), 0);
      const ent = annualEntitlement(person.hire_date, year, today);
      const opening = Number(bal?.opening_annual_used) || 0;
      const usedA = opening + sum("annual", ["approved"]);
      const pendA = sum("annual", ["pending_supervisor", "pending_hr"]);
      let unpaidDays = 0; const unpaidDates: string[] = []; let leaveDaysMonth = 0;
      for (const it of items) {
        if (it.status !== "approved") continue;
        const m = daysInMonth(it as unknown as { from: string; to: string; half_day: string | null }, ym);
        leaveDaysMonth += m.days;
        if (it.type === "unpaid") { unpaidDays += m.days; unpaidDates.push(...m.dates); }
      }
      const all = await wf.find({ status: "active", section: person.section }, { projection: PROJ }).toArray();
      const gm = await wf.find({ status: "active", position: /general manager/i }, { projection: PROJ }).limit(1).toArray();
      return NextResponse.json({
        ok: true, today, person, supervisor: supervisorFor(person, [...all, ...gm]),
        balance: {
          year,
          annual: { ...ent, opening_used: opening, used: usedA, pending: pendA, remaining: Math.max(0, ent.entitled - usedA) },
          sick_used: (Number(bal?.opening_sick_used) || 0) + sum("sick", ["approved"]),
          special_used: sum("special", ["approved"]), maternity_used: sum("maternity", ["approved"]), unpaid_used: sum("unpaid", ["approved"]),
          pending_count: items.filter((i) => String(i.status).startsWith("pending")).length,
        },
        month: { ym, working_days: workingDaysInMonth(ym), unpaid_days: unpaidDays, unpaid_dates: unpaidDates.sort(), leave_days: leaveDaysMonth },
        items, types: LEAVE_TYPES, holidays: HOLIDAYS,
      });
    }

    const from = sp.get("from"); const to = sp.get("to");
    if (from && to) {
      if (!DAY.test(from) || !DAY.test(to)) return bad("from/to must be YYYY-MM-DD");
      const want = (sp.get("status") || "approved,pending").split(",").flatMap((s) => (s === "pending" ? ["pending_supervisor", "pending_hr"] : [s])).filter((s) => [...LIVE, "rejected", "cancelled"].includes(s));
      const q: Record<string, unknown> = { from: { $lte: to }, to: { $gte: from }, status: { $in: want.length ? want : LIVE } };
      const dept = sp.get("dept"); if (dept) q.department = dept;
      const line = sp.get("line"); if (line) q.line = line;
      const items = await col.find(q, { projection: { _id: 0, chain: 0 } }).sort({ from: 1 }).limit(5000).toArray();
      const active = await db.collection<Person>("workforce_master").find({ status: "active" }, { projection: { _id: 0, section: 1, line: 1 } }).toArray();
      const byDept: Record<string, number> = {}; const lines: Record<string, string[]> = {};
      for (const p of active) {
        const d = p.section || "Other"; byDept[d] = (byDept[d] || 0) + 1;
        if (p.line) { lines[d] ||= []; if (!lines[d].includes(p.line)) lines[d].push(p.line); }
      }
      Object.values(lines).forEach((l) => l.sort());
      return NextResponse.json({ ok: true, today, items, headcount: { total: active.length, byDept }, departments: Object.keys(byDept).sort(), lines, holidays: HOLIDAYS, types: LEAVE_TYPES });
    }

    return NextResponse.json({ ok: true, today, types: LEAVE_TYPES, holidays: HOLIDAYS });
  } catch (e) {
    return fail(e);
  }
}

export async function POST(req: Request) {
  try {
    const b = await req.json().catch(() => ({}));
    const employee_no = str(b.employee_no, 20); const type = str(b.type, 20);
    const from = str(b.from, 10); const half = b.half_day === "am" || b.half_day === "pm" ? b.half_day : null;
    const to = half ? from : str(b.to, 10) || from;
    const reason = str(b.reason, 500);
    if (!EMP.test(employee_no)) return bad("bad employee_no");
    if (!TYPE_KEYS.includes(type)) return bad("bad leave type");
    if (!DAY.test(from) || !DAY.test(to) || to < from) return bad("pick valid dates (from ≤ to)");
    if (!reason) return bad("give a reason");
    if (type !== "maternity" && !leaveDays(from, to, half)) return bad("those dates are Sundays or public holidays — no working days to take");
    const db = await getDb();
    await ensureSeed(db);
    const wf = db.collection<Person>("workforce_master");
    const p = await wf.findOne({ no: employee_no }, { projection: PROJ });
    if (!p) return bad("person not found", 404);
    const col = db.collection(LEAVES);
    const clash = await col.findOne({ employee_no, status: { $in: LIVE }, from: { $lte: to }, to: { $gte: from } }, { projection: { no: 1 } });
    if (clash) return bad(`overlaps your request ${clash.no}`);
    const all = await wf.find({ status: "active", section: p.section }, { projection: PROJ }).toArray();
    const gm = await wf.find({ status: "active", position: /general manager/i }, { projection: PROJ }).limit(1).toArray();
    const y = from.slice(0, 4);
    const last = await col.find({ no: new RegExp(`^LV-${y}-`) }, { projection: { no: 1 } }).sort({ no: -1 }).limit(1).toArray();
    const n = (last[0] ? Number(String(last[0].no).slice(8)) : 0) + 1;
    const att = b.attachment && typeof b.attachment === "object" ? { name: str(b.attachment.name, 120), size: Number(b.attachment.size) || 0, kind: type === "sick" || type === "maternity" ? "certificate" : "file" } : null;
    const now = new Date();
    const item = {
      no: `LV-${y}-${String(n).padStart(4, "0")}`, employee_no, name_en: p.name_en, name_kh: p.name_kh, sex: p.sex,
      department: p.section || "Other", line: p.line || null, position: p.position || null,
      type, from, to, half_day: half, days: type === "maternity" ? Math.round((Date.parse(to) - Date.parse(from)) / 864e5) + 1 : leaveDays(from, to, half),
      reason, attachment: att && att.name ? att : null, status: "pending_supervisor",
      chain: [{ step: "employee", role: "Employee", by: p.name_en, at: now.toISOString(), action: "applied" }],
      supervisor: supervisorFor(p, [...all, ...gm]), demo: true, createdAt: now, updatedAt: now,
    };
    await col.insertOne({ ...item });
    return NextResponse.json({ ok: true, item });
  } catch (e) {
    return fail(e);
  }
}

export async function PATCH(req: Request) {
  try {
    const b = await req.json().catch(() => ({}));
    const no = str(b.no, 20); const action = str(b.action, 10); const note = str(b.note, 300);
    if (!/^LV-\d{4}-\d{4,6}$/.test(no)) return bad("bad request no");
    const db = await getDb();
    const col = db.collection(LEAVES);
    const it = await col.findOne({ no });
    if (!it) return bad("not found", 404);
    const now = new Date();
    let status: string; let step: Record<string, unknown>;
    if (action === "cancel") {
      if (!["pending_supervisor", "pending_hr", "approved"].includes(it.status)) return bad(`cannot cancel a ${it.status} request`);
      status = "cancelled"; step = { step: "employee", role: "Employee", by: str(b.by, 80) || it.name_en, at: now.toISOString(), action: "cancelled", note };
    } else if (action === "approve" || action === "reject") {
      if (it.status === "pending_supervisor") {
        status = action === "approve" ? "pending_hr" : "rejected";
        step = { step: "supervisor", role: "Supervisor / head", by: str(b.by, 80) || it.supervisor?.name || "Supervisor", at: now.toISOString(), action: action === "approve" ? "approved" : "rejected", note };
      } else if (it.status === "pending_hr") {
        status = action === "approve" ? "approved" : "rejected";
        step = { step: "hr", role: "HR", by: str(b.by, 80) || "HR", at: now.toISOString(), action: action === "approve" ? "recorded" : "rejected", note };
      } else return bad(`already ${it.status}`);
      if (action === "reject" && !note) return bad("give a reason for rejecting");
    } else return bad("action must be approve, reject or cancel");
    await col.updateOne({ no }, { $set: { status, updatedAt: now }, $push: { chain: step } } as never);
    const item = await col.findOne({ no }, { projection: { _id: 0 } });
    return NextResponse.json({ ok: true, item });
  } catch (e) {
    return fail(e);
  }
}

