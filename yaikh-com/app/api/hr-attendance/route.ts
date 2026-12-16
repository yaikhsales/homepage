/* /api/hr-attendance — YHR My Attendance (demo TEST FACTORY CO LTD, fake people). Spec in lib/hr-attendance.ts.
 *
 *   GET ?employee_no=EMP-…&from=YYYY-MM-DD&to=YYYY-MM-DD   (or &month=YYYY-MM, or &date=YYYY-MM-DD)
 *       → { ok, today, person, shift, machines: { in, out }, supervisor, days: [...], totals, fixes, holidays, since }
 *   GET ?inbox=supervisor|hr|all → correction requests waiting (oldest first)
 *   GET ?payroll=YYYY-MM         → { ok, month, items: [{ employee_no, name_en, department, line, workdays, present,
 *                                     late, absent, leave, worked_h, late_min, early_min, ot_h, missing }] } — every active person
 *   POST  { employee_no, date, kind: missing_in|missing_out|wrong_time, which?: in|out, time: "HH:MM", reason, attachment? }
 *   PATCH { no, action: approve|reject|cancel, note?, by? }
 *         pending_supervisor → pending_hr → approved: the day gets the corrected time, `corrected: true`, `fix_no`.
 */
import { NextResponse } from "next/server";
import { getDb } from "@/lib/mongo";
import { todayPP } from "@/lib/contracts";
import { HR_HOLIDAYS } from "@/lib/hr-holidays";
import { LEAVES, supervisorFor } from "@/lib/hr-leave";
import {
  DAYS_COL, FIXES_COL, ATT_FROM, FALLBACK_SHIFTS, shiftFor, machinesFor, makeDay, measure, totals, addDays, toMin,
  type Shift, type Machine, type Person, type Leave,
} from "@/lib/hr-attendance";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const bad = (error: string, status = 400) => NextResponse.json({ ok: false, error }, { status });
const fail = (e: unknown) => NextResponse.json({ ok: false, error: e instanceof Error ? e.message : String(e) }, { status: 500 });
const str = (v: unknown, n: number) => (typeof v === "string" ? v.trim().slice(0, n) : "");
const DAY = /^\d{4}-\d{2}-\d{2}$/;
const YM = /^\d{4}-\d{2}$/;
const HM = /^([01]\d|2[0-3]):[0-5]\d$/;
const EMP = /^[A-Z]{2,5}-\d{4}-\d{3,5}$/;
const PROJ = { _id: 0, no: 1, name_en: 1, name_kh: 1, sex: 1, section: 1, line: 1, position: 1, hire_date: 1, status: 1 };
type Db = Awaited<ReturnType<typeof getDb>>;
const HOLI = new Map(HR_HOLIDAYS.map((h) => [h.date, h.en]));

function nowPP(): number { const d = new Date(Date.now() + 7 * 3600e3); return d.getUTCHours() * 60 + d.getUTCMinutes(); }
const monthEnd = (ym: string) => `${ym}-${String(new Date(Date.UTC(Number(ym.slice(0, 4)), Number(ym.slice(5, 7)), 0)).getUTCDate()).padStart(2, "0")}`;

async function context(db: Db) {
  const shifts = (await db.collection<Shift>("hr_shifts").find({}, { projection: { _id: 0 } }).toArray()) as Shift[];
  const machines = (await db.collection<Machine>("hr_face_machines").find({}, { projection: { _id: 0 } }).toArray()) as Machine[];
  return { shifts: shifts.length ? shifts : FALLBACK_SHIFTS, machines };
}

/** Days for these people in [from,to]: stored ones, plus any missing past days made now and stored. Today is live, not stored. */
async function daysFor(db: Db, people: Person[], from: string, to: string, ctx: { shifts: Shift[]; machines: Machine[] }) {
  const today = todayPP(); const now = nowPP();
  const col = db.collection(DAYS_COL);
  const nos = people.map((p) => p.no);
  const stored = await col.find({ employee_no: { $in: nos }, date: { $gte: from, $lte: to } }, { projection: { _id: 0 } }).toArray();
  const have = new Set(stored.map((d) => `${d.employee_no}|${d.date}`));
  const leaves = (await db.collection(LEAVES).find({ employee_no: { $in: nos }, status: "approved", from: { $lte: to }, to: { $gte: from } }, { projection: { _id: 0, no: 1, employee_no: 1, type: 1, from: 1, to: 1, half_day: 1, status: 1 } }).toArray()) as unknown as (Leave & { employee_no: string })[];
  const fresh: Record<string, unknown>[] = []; const live: Record<string, unknown>[] = [];
  for (const p of people) {
    const shift = shiftFor(p, ctx.shifts); const mach = machinesFor(p, ctx.machines);
    const mine = leaves.filter((l) => l.employee_no === p.no);
    const start = [from, ATT_FROM, p.hire_date || ATT_FROM].sort().at(-1) as string;
    const end = to < today ? to : today;
    for (let d = start; d <= end; d = addDays(d, 1)) {
      if (have.has(`${p.no}|${d}`)) continue;
      const day = makeDay(p, d, shift, mach, HOLI, mine, today, now);
      if (!day) continue;
      if (d === today) live.push({ ...day, today: true }); else fresh.push(day);
    }
  }
  if (fresh.length) await col.insertMany(fresh.map((x) => ({ ...x })), { ordered: false }).catch(() => undefined);
  return [...stored, ...fresh, ...live];
}

let indexed = false;
async function ensureIndex(db: Db) {
  if (indexed) return;
  await db.collection(DAYS_COL).createIndex({ employee_no: 1, date: 1 }, { unique: true }).catch(() => undefined);
  await db.collection(FIXES_COL).createIndex({ no: 1 }, { unique: true }).catch(() => undefined);
  indexed = true;
}

/** Demo corrections: some missed punches already fixed (approved), a few waiting. Made once per person. */
async function seedFixes(db: Db, p: Person, days: Record<string, unknown>[], sup: { no: string; name: string } | null) {
  const fx = db.collection(FIXES_COL);
  if (await fx.countDocuments({ employee_no: p.no }, { limit: 1 })) return;
  const today = todayPP();
  const miss = days.filter((d) => d.missing && !d.corrected && String(d.date) < today).sort((a, b) => String(a.date).localeCompare(String(b.date)));
  const hrName = (await db.collection<Person>("workforce_master").findOne({ section: "HR", status: "active" }, { projection: PROJ }))?.name_en || "HR officer";
  let i = 0;
  for (const d of miss) {
    const recent = String(d.date) >= addDays(today, -10);
    if (!recent && i % 3 === 2) { i++; continue; } // a few stay unfixed
    const sh = d.shift as { start: string; end: string };
    const which = d.missing === "in" ? "in" : "out";
    const time = which === "in" ? addMin(sh.start, -7) : addMin(sh.end, 3);
    const status = recent ? (i % 2 ? "pending_hr" : "pending_supervisor") : "approved";
    const at = `${addDays(String(d.date), 1)}T08:1${i % 10}:00+07:00`;
    const chain: Record<string, unknown>[] = [{ step: "employee", role: "Employee", by: p.name_en, at, action: "applied" }];
    if (status !== "pending_supervisor") chain.push({ step: "supervisor", role: "Supervisor / head", by: sup?.name || "Supervisor", at: at.replace("T08", "T10"), action: "approved" });
    if (status === "approved") chain.push({ step: "hr", role: "HR", by: hrName, at: at.replace("T08", "T14"), action: "recorded" });
    const no = await nextNo(db, String(d.date).slice(0, 4));
    await fx.insertOne({ no, employee_no: p.no, name_en: p.name_en, department: p.section || "Other", line: p.line || null, date: d.date, kind: which === "in" ? "missing_in" : "missing_out", which, time, was: null, reason: which === "in" ? "Face scanner did not read my face at the gate" : "Forgot to scan out, left with the line", attachment: null, status, chain, supervisor: sup, demo: true, createdAt: new Date(at), updatedAt: new Date(at) });
    if (status === "approved") await applyFix(db, { employee_no: p.no, date: String(d.date), which, time, no });
    i++;
  }
}
const addMin = (t: string, n: number) => { const m = ((toMin(t) + n) % 1440 + 1440) % 1440; return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`; };
async function nextNo(db: Db, y: string) {
  const last = await db.collection(FIXES_COL).find({ no: new RegExp(`^AF-${y}-`) }, { projection: { no: 1 } }).sort({ no: -1 }).limit(1).toArray();
  return `AF-${y}-${String((last[0] ? Number(String(last[0].no).slice(8)) : 0) + 1).padStart(4, "0")}`;
}
async function applyFix(db: Db, f: { employee_no: string; date: string; which: string; time: string; no: string }) {
  const col = db.collection(DAYS_COL);
  const d = await col.findOne({ employee_no: f.employee_no, date: f.date });
  if (!d) return;
  const inT = f.which === "in" ? f.time : d.in; const outT = f.which === "out" ? f.time : d.out;
  const full = (await db.collection<Shift>("hr_shifts").findOne({ id: (d.shift as Shift).id }, { projection: { _id: 0 } })) as Shift | null;
  const shift = { ...(FALLBACK_SHIFTS.find((x) => x.id === (d.shift as Shift).id) || {}), ...(full || {}), ...(d.shift as Shift), breaks: full?.breaks || FALLBACK_SHIFTS.find((x) => x.id === (d.shift as Shift).id)?.breaks || [] } as Shift;
  const m = measure(shift, inT, outT);
  const status = d.status === "absent" || d.status === "present" || d.status === "late" ? (inT && m.late_min ? "late" : "present") : d.status;
  await col.updateOne({ _id: d._id }, { $set: { in: inT, out: outT, ...m, status, missing: !inT ? "in" : !outT ? "out" : null, corrected: true, fix_no: f.no, [`${f.which}_machine`]: "HR correction" } });
}

export async function GET(req: Request) {
  try {
    const sp = new URL(req.url).searchParams;
    const db = await getDb();
    await ensureIndex(db);
    const today = todayPP();
    const wf = db.collection<Person>("workforce_master");

    const inbox = sp.get("inbox");
    if (inbox) {
      const st = inbox === "supervisor" ? ["pending_supervisor"] : inbox === "hr" ? ["pending_hr"] : ["pending_supervisor", "pending_hr"];
      const items = await db.collection(FIXES_COL).find({ status: { $in: st } }, { projection: { _id: 0 } }).sort({ createdAt: 1 }).limit(1000).toArray();
      return NextResponse.json({ ok: true, today, items });
    }

    const payroll = sp.get("payroll");
    if (payroll) {
      if (!YM.test(payroll)) return bad("payroll must be YYYY-MM");
      const people = (await wf.find({ status: "active" }, { projection: PROJ }).toArray()) as Person[];
      const ctx = await context(db);
      const days = await daysFor(db, people, `${payroll}-01`, monthEnd(payroll), ctx);
      const by = new Map<string, Record<string, unknown>[]>();
      for (const d of days) { const k = String(d.employee_no); if (!by.has(k)) by.set(k, []); by.get(k)!.push(d); }
      const items = people.map((p) => { const t = totals(by.get(p.no) || []); return { employee_no: p.no, name_en: p.name_en, department: p.section || "Other", line: p.line || null, workdays: t.workdays, present: t.present + t.late, late: t.late, absent: t.absent, leave: t.leave, worked_h: t.worked_h, late_min: t.late_min, early_min: t.early_min, ot_h: t.ot_h, missing: t.missing }; });
      return NextResponse.json({ ok: true, month: payroll, through: monthEnd(payroll) < today ? monthEnd(payroll) : today, items });
    }

    const emp = sp.get("employee_no");
    if (!emp) return NextResponse.json({ ok: true, today, since: ATT_FROM, holidays: HR_HOLIDAYS });
    if (!EMP.test(emp)) return bad("bad employee_no");
    const person = (await wf.findOne({ no: emp }, { projection: PROJ })) as Person | null;
    if (!person) return bad("person not found", 404);
    let from = sp.get("from") || ""; let to = sp.get("to") || "";
    const month = sp.get("month"); const date = sp.get("date");
    if (month && YM.test(month)) { from = `${month}-01`; to = monthEnd(month); }
    if (date && DAY.test(date)) { from = date; to = date; }
    if (!DAY.test(from) || !DAY.test(to)) { from = `${today.slice(0, 7)}-01`; to = monthEnd(today.slice(0, 7)); }
    if (to < from) [from, to] = [to, from];
    if (Date.parse(to) - Date.parse(from) > 400 * 864e5) return bad("pick at most about a year");
    const ctx = await context(db);
    const all = (await wf.find({ status: "active", section: person.section }, { projection: PROJ }).toArray()) as Person[];
    const gm = (await wf.find({ status: "active", position: /general manager/i }, { projection: PROJ }).limit(1).toArray()) as Person[];
    const sup = supervisorFor(person, [...all, ...gm]);
    // seed demo corrections over the whole history once, then read the asked period
    if (!(await db.collection(FIXES_COL).countDocuments({ employee_no: emp }, { limit: 1 }))) {
      const hist = await daysFor(db, [person], ATT_FROM, today, ctx);
      await seedFixes(db, person, hist, sup);
    }
    const days = (await daysFor(db, [person], from, to, ctx)).sort((a, b) => String(a.date).localeCompare(String(b.date)));
    const own = shiftFor(person, ctx.shifts);
    for (const d of days) {
      if (!d.corrected || !d.in || !d.out) continue;
      const m = measure({ ...own, ...(d.shift as Shift), breaks: own.breaks }, String(d.in), String(d.out));
      if (m.worked_h !== d.worked_h || m.ot_h !== d.ot_h) { Object.assign(d, m); await db.collection(DAYS_COL).updateOne({ employee_no: emp, date: d.date }, { $set: m }); }
    }
    const fixes = await db.collection(FIXES_COL).find({ employee_no: emp }, { projection: { _id: 0 } }).sort({ date: -1 }).limit(200).toArray();
    return NextResponse.json({
      ok: true, today, since: ATT_FROM, person, supervisor: sup, shift: shiftFor(person, ctx.shifts), machines: machinesFor(person, ctx.machines),
      from, to, days, totals: totals(days.filter((d) => !d.today)), fixes, holidays: HR_HOLIDAYS.filter((h) => h.date >= from && h.date <= to),
    });
  } catch (e) {
    return fail(e);
  }
}

export async function POST(req: Request) {
  try {
    const b = await req.json().catch(() => ({}));
    const employee_no = str(b.employee_no, 20); const date = str(b.date, 10); const kind = str(b.kind, 20);
    const time = str(b.time, 5); const reason = str(b.reason, 500);
    const which = kind === "missing_in" ? "in" : kind === "missing_out" ? "out" : b.which === "in" || b.which === "out" ? b.which : "";
    if (!EMP.test(employee_no)) return bad("bad employee_no");
    if (!DAY.test(date)) return bad("pick the day");
    if (!["missing_in", "missing_out", "wrong_time"].includes(kind) || !which) return bad("choose missing in, missing out or wrong time (in/out)");
    if (!HM.test(time)) return bad("enter the correct time as HH:MM");
    if (!reason) return bad("give a reason");
    const today = todayPP();
    if (date >= today) return bad("corrections are for past days");
    const db = await getDb();
    const p = (await db.collection<Person>("workforce_master").findOne({ no: employee_no }, { projection: PROJ })) as Person | null;
    if (!p) return bad("person not found", 404);
    const day = await db.collection(DAYS_COL).findOne({ employee_no, date });
    if (!day) return bad("no attendance for that day yet — open the day first");
    if (["holiday", "dayoff", "leave"].includes(String(day.status))) return bad(`that day is ${day.status}`);
    const open = await db.collection(FIXES_COL).findOne({ employee_no, date, which, status: { $in: ["pending_supervisor", "pending_hr"] } });
    if (open) return bad(`already asked: ${open.no}`);
    const wf = db.collection<Person>("workforce_master");
    const all = (await wf.find({ status: "active", section: p.section }, { projection: PROJ }).toArray()) as Person[];
    const gm = (await wf.find({ status: "active", position: /general manager/i }, { projection: PROJ }).limit(1).toArray()) as Person[];
    const now = new Date();
    const att = b.attachment && typeof b.attachment === "object" && str(b.attachment.name, 120) ? { name: str(b.attachment.name, 120), size: Number(b.attachment.size) || 0 } : null;
    const item = {
      no: await nextNo(db, date.slice(0, 4)), employee_no, name_en: p.name_en, department: p.section || "Other", line: p.line || null,
      date, kind, which, time, was: day[which] || null, reason, attachment: att, status: "pending_supervisor",
      chain: [{ step: "employee", role: "Employee", by: p.name_en, at: now.toISOString(), action: "applied" }],
      supervisor: supervisorFor(p, [...all, ...gm]), demo: true, createdAt: now, updatedAt: now,
    };
    await db.collection(FIXES_COL).insertOne({ ...item });
    return NextResponse.json({ ok: true, item });
  } catch (e) {
    return fail(e);
  }
}

export async function PATCH(req: Request) {
  try {
    const b = await req.json().catch(() => ({}));
    const no = str(b.no, 20); const action = str(b.action, 10); const note = str(b.note, 300);
    if (!/^AF-\d{4}-\d{4,6}$/.test(no)) return bad("bad request no");
    const db = await getDb();
    const col = db.collection(FIXES_COL);
    const it = await col.findOne({ no });
    if (!it) return bad("not found", 404);
    const now = new Date().toISOString();
    let status: string; let step: Record<string, unknown>;
    if (action === "cancel") {
      if (!String(it.status).startsWith("pending")) return bad(`cannot cancel a ${it.status} request`);
      status = "cancelled"; step = { step: "employee", role: "Employee", by: it.name_en, at: now, action: "cancelled", note };
    } else if (action === "approve" || action === "reject") {
      if (action === "reject" && !note) return bad("give a reason for rejecting");
      if (it.status === "pending_supervisor") { status = action === "approve" ? "pending_hr" : "rejected"; step = { step: "supervisor", role: "Supervisor / head", by: str(b.by, 80) || it.supervisor?.name || "Supervisor", at: now, action: action === "approve" ? "approved" : "rejected", note }; }
      else if (it.status === "pending_hr") { status = action === "approve" ? "approved" : "rejected"; step = { step: "hr", role: "HR", by: str(b.by, 80) || "HR", at: now, action: action === "approve" ? "recorded" : "rejected", note }; }
      else return bad(`already ${it.status}`);
    } else return bad("action must be approve, reject or cancel");
    await col.updateOne({ no }, { $set: { status, updatedAt: new Date() }, $push: { chain: step } } as never);
    if (status === "approved") await applyFix(db, { employee_no: it.employee_no, date: it.date, which: it.which, time: it.time, no });
    return NextResponse.json({ ok: true, item: await col.findOne({ no }, { projection: { _id: 0 } }) });
  } catch (e) {
    return fail(e);
  }
}
