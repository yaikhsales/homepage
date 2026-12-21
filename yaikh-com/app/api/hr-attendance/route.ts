/* /api/hr-attendance — YHR My Attendance (demo TEST FACTORY CO LTD, fake people). Spec in lib/hr-attendance.ts.
 *
 *   GET ?employee_no=EMP-…&from=YYYY-MM-DD&to=YYYY-MM-DD   (or &month=YYYY-MM, or &date=YYYY-MM-DD)
 *       → { ok, today, person, shift, machines: { in, out }, supervisor, days: [...], totals, fixes, holidays, since }
 *   GET ?inbox=supervisor|hr|all → correction requests waiting (oldest first)
 *   GET ?payroll=YYYY-MM         → { ok, month, items: [{ employee_no, name_en, department, line, workdays, present,
 *                                     late, absent, leave, worked_h, late_min, early_min, ot_h, missing }] } — every active person
 *   GET ?hub=1&from=&to=         → Attendance Hub: departments (direct/indirect), people with possible deduction hours,
 *                                  late / early (CCTV gate, matched to gate passes) / absent events, passes, leave, confirms
 *   GET ?daily=1&from=&to=       → AI CAM face-detection daily report: one row per person per day with the face-scan
 *                                  times (morning in, lunch out, lunch in, evening out, OT in, OT out), actual / paid / weekly
 *                                  hours, OT, and the annual-leave card (accrued, taken, deductions, available). Same days as
 *                                  the hub, so the hub's late / on-leave counts match. No flexi columns.
 *   GET ?logs=1&from=&to=        → the raw face-scan events behind it (time, person, camera, IN/OUT, match confidence).
 *   GET ?review=missed|approval&from=&to= → Attendance Review Center (HR, before payroll):
 *       missed   = missed-scan correction requests (hr_attendance_fixes; approve → the day gets the time, worked / paid hours)
 *       approval = late arrivals > 15 min and early exits without a pass (Mongo hr_attendance_reviews
 *                  { employee_no, date, kind: late|early, status: pending|approved|rejected, reason, evidence, by, at });
 *                  approved = excused → not in the possible deduction; rejected / pending → counted.
 *   POST  { action: "review", employee_no, date, kind, decision: approve|reject, note } → decide an attendance approval item
 *   POST  { action: "confirm"|"unconfirm", ym, dept, by } → HR confirms a department's possible deduction hours (Mongo
 *         hr_attendance_confirms); ?payroll= then gives deduction_h_confirmed (null until confirmed)
 *   POST  { employee_no, date, kind: missing_in|missing_out|wrong_time, which?: in|out, time: "HH:MM", reason, attachment? }
 *   PATCH { no, action: approve|reject|cancel, note?, by? }
 *         pending_supervisor → pending_hr → approved: the day gets the corrected time, `corrected: true`, `fix_no`.
 */
import { NextResponse } from "next/server";
import { getDb } from "@/lib/mongo";
import { todayPP } from "@/lib/contracts";
import { HR_HOLIDAYS } from "@/lib/hr-holidays";
import { LEAVES, BALANCES, LEAVE_TYPES, annualEntitlement, supervisorFor } from "@/lib/hr-leave";
import { loadOrg, upChain, type Org } from "@/lib/hr-org";
import { defaultProfile } from "@/lib/hr-pay";
import { PASSES, CONFIRMS, seedPasses, matchGate, isPaidReason, toMin as gpMin } from "@/lib/hr-gatepass";
import {
  DAYS_COL, FIXES_COL, ATT_FROM, GRACE, FALLBACK_SHIFTS, shiftFor, machinesFor, makeDay, measure, totals, addDays, toMin,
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
const addDaysIso = (s: string, n: number) => new Date(Date.parse(`${s}T00:00:00Z`) + n * 864e5).toISOString().slice(0, 10);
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
      // Demo sim (Gamini 2026-12-21): today is a full simulated day too — every scan of the day, the same each time.
      const day = makeDay(p, d, shift, mach, HOLI, mine, today, d === today ? 2880 : now);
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

/* ---------------- Attendance Hub (HR / management) ---------------- */
const r2 = (n: number) => Math.round(n * 100) / 100;
const shiftHours = (sh: { start: string; end: string }) => { let e = toMin(sh.end); const st = toMin(sh.start); if (e <= st) e += 1440; return Math.max(0, (e - st - 60) / 60); };

/* ---------------- One day's face scans → actual and paid hours (one rule for the daily report, hub and payroll) ----------------
 * Scans: morning IN, LUNCH OUT, LUNCH IN, evening OUT (+ OT IN / OUT). Deterministic per person + date.
 * ACTUAL = real scanned time: (lunch out − in) + (out − lunch in).
 * PAID   = time inside the shift: from the shift start (a late in within GRACE min counts from the start; later = the
 *          real in) to the evening out (capped at the shift end), minus the lunch actually taken (at least the break;
 *          a long lunch or leaving early for lunch is not paid); capped at the regular hours. Paid leave / holiday = regular
 *          hours, unpaid leave / absent = 0, a missing scan = 0 until the correction is approved. OT is separate. */
function shiftOfDay(d: Record<string, unknown>, shifts: Shift[]): Shift {
  const s = d.shift as Shift; const full = shifts.find((x) => x.id === s?.id) || FALLBACK_SHIFTS.find((x) => x.id === s?.id);
  return { ...(full || {}), ...s, breaks: full?.breaks || FALLBACK_SHIFTS.find((x) => x.id === s?.id)?.breaks || [] } as Shift;
}
function regHours(sh: Shift) { const st = toMin(sh.start); let e = toMin(sh.end); if (e <= st) e += 1440; const br = (sh.breaks || []).reduce((a, b) => a + Math.max(0, toMin(b.to) - toMin(b.from)), 0); return Math.max(0, (e - st - br) / 60); }
function scanDay(d: Record<string, unknown>, sh: Shift) {
  const r = hseed(`cam:${d.employee_no}:${d.date}`);
  const st = String(d.status); const lv = d.leave as { type: string; half_day: string | null } | null;
  const S = toMin(sh.start); const N = (m: number) => (m < S - 360 ? m + 1440 : m); // night shift: times after midnight
  const E = N(toMin(sh.end)) <= S ? N(toMin(sh.end)) + 1440 : N(toMin(sh.end)); const reg = regHours(sh);
  const T = (t: string) => N(toMin(t));
  let lunch_out: string | null = null, lunch_in: string | null = null, evening_out: string | null = (d.out as string) || null, ot_in: string | null = null, ot_out: string | null = null;
  const br = (sh.breaks || [])[0]; const bf = br ? T(br.from) : 0; const bt = br ? (T(br.to) < bf ? T(br.to) + 1440 : T(br.to)) : 0;
  const inM = d.in ? T(String(d.in)) : null;
  if (inM != null && br) {
    let lo = bf + Math.floor(r() * 7); let li = bt - 3 - Math.floor(r() * 12);
    const x = r();
    if (x < 0.13) li = bt + 3 + Math.floor(r() * 22); // came back late from lunch
    else if (x < 0.18) lo = bf - 2 - Math.floor(r() * 9); // left for lunch early
    const outM = d.out ? T(String(d.out)) : E;
    if (inM < bf && outM > bt) { lunch_out = hm(lo); lunch_in = hm(li); }
  }
  const ot = Number(d.ot_h) || 0;
  if (ot > 0 && d.out) { evening_out = hm(E + Math.floor(r() * 3)); ot_in = hm(E + 4 + Math.floor(r() * 6)); ot_out = String(d.out); }
  const eo = evening_out ? T(evening_out) : null;
  let actual = 0, paid = 0, lunch_over = 0;
  if (inM != null && eo != null) {
    actual = lunch_out && lunch_in ? (T(lunch_out) - inM) + (eo - T(lunch_in)) : eo - inM - (br && inM < bf && eo > bt ? bt - bf : 0);
    if (st === "present" || st === "late") {
      const late = inM - S;
      const startP = late > 0 && late <= GRACE ? S : Math.max(inM, S);
      const endP = Math.min(eo, E);
      let m = endP - startP;
      if (br && startP < bf && endP > bt) {
        const lo2 = lunch_out ? Math.min(T(lunch_out), bf) : bf; const li2 = lunch_in ? Math.max(T(lunch_in), bt) : bt;
        lunch_over = (li2 - lo2) - (bt - bf);
        m -= li2 - lo2;
      }
      paid = Math.min(reg, Math.max(0, m / 60));
    }
  }
  if ((st === "present" || st === "late") && lv?.half_day && PAID_LEAVE.has(lv.type)) paid = Math.min(reg, paid + reg / 2);
  else if (st === "leave" && lv && PAID_LEAVE.has(lv.type)) paid = reg;
  else if (st === "holiday") paid = reg;
  return { r, lunch_out, lunch_in, evening_out, ot_in, ot_out, actual_h: r2(Math.max(0, actual) / 60), paid_h: r2(paid), ot_h: r2(ot), lunch_over_min: Math.max(0, lunch_over), reg };
}

/** Per person over [from,to]: attendance, gate events matched to passes, leave, and the POSSIBLE deduction hours (HR to confirm). */
async function hubCompute(db: Db, org: Org, from: string, to: string, ctx: { shifts: Shift[]; machines: Machine[] }) {
  const today = todayPP();
  const people = org.people as unknown as Person[];
  const days = await daysFor(db, people, from, to, ctx);
  await seedPasses(db, org, days.filter((d) => !d.today), today);
  await matchGate(db, today);
  const passes = await db.collection(PASSES).find({ date: { $gte: from, $lte: to } }, { projection: { _id: 0 } }).toArray();
  const excused = new Set((await db.collection(REVIEWS_COL).find({ date: { $gte: from, $lte: to }, status: "approved" }, { projection: { _id: 0, employee_no: 1, date: 1, kind: 1 } }).toArray()).map((x) => `${x.employee_no}|${x.date}|${x.kind}`));
  const passBy = new Map<string, Record<string, unknown>[]>();
  for (const g of passes) { const k = `${g.employee_no}|${g.date}`; if (!passBy.has(k)) passBy.set(k, []); passBy.get(k)!.push(g); }
  const leaves = await db.collection(LEAVES).find({ from: { $lte: to }, to: { $gte: from }, status: { $nin: ["cancelled"] } }, { projection: { _id: 0, chain: 0 } }).sort({ from: 1 }).toArray();
  const yms = [...new Set([from.slice(0, 7), to.slice(0, 7)])];
  const confirms = await db.collection(CONFIRMS).find({ ym: { $in: yms } }, { projection: { _id: 0 } }).toArray();
  const confirmed = new Map<string, number>();
  for (const c of confirms) for (const [no, h] of Object.entries((c.people || {}) as Record<string, number>)) confirmed.set(`${c.ym}|${no}`, (confirmed.get(`${c.ym}|${no}`) || 0) + Number(h));
  const rows = new Map<string, Record<string, number | string | null>>();
  const late: Record<string, unknown>[] = []; const early: Record<string, unknown>[] = []; const absent: Record<string, unknown>[] = [];
  for (const d of days) {
    const p = org.byNo.get(String(d.employee_no)); if (!p) continue;
    const r = rows.get(p.no) || { days: 0, present: 0, late: 0, late_min: 0, early: 0, early_min: 0, early_no_pass: 0, absent: 0, leave: 0, ot_h: 0, worked_h: 0, late_h: 0, early_h: 0, pass_h: 0, absent_h: 0, lunch_h: 0, paid_h: 0, possible_h: 0, passes: 0 };
    rows.set(p.no, r);
    const st = String(d.status); const num = (k: string) => Number(r[k]) || 0;
    if (["present", "late", "absent", "leave"].includes(st)) r.days = num("days") + 1;
    if (st === "present" || st === "late") r.present = num("present") + 1;
    if (st === "leave") r.leave = num("leave") + 1;
    r.ot_h = num("ot_h") + (Number(d.ot_h) || 0); r.worked_h = num("worked_h") + (Number(d.worked_h) || 0);
    const sd = scanDay(d, shiftOfDay(d, ctx.shifts));
    r.paid_h = num("paid_h") + sd.paid_h;
    if (sd.lunch_over_min > 0) r.lunch_h = num("lunch_h") + sd.lunch_over_min / 60; // long lunch → possible deduction (= the paid-hours rule)
    const gps = passBy.get(`${p.no}|${d.date}`) || [];
    const ok = gps.filter((g) => g.status === "approved");
    r.passes = num("passes") + ok.length;
    const who = { no: p.no, name: p.name_en, name_kh: p.name_kh, dept: p.dept, group: p.group, line: p.line, title: p.title, date: d.date };
    if (Number(d.late_min) > 0) {
      r.late = num("late") + 1; r.late_min = num("late_min") + Number(d.late_min); if (!excused.has(`${p.no}|${d.date}|late`)) r.late_h = num("late_h") + Number(d.late_min) / 60;
      late.push({ ...who, in: d.in, shift_start: (d.shift as Shift)?.start, late_min: d.late_min, source: d.in_machine === "HR correction" ? "HR correction" : `CCTV · ${d.in_machine || "Main gate 1"}` });
    }
    if (Number(d.early_min) > 0 && d.out) {
      const g = ok.find((x) => !x.returning);
      const paid = !!g && isPaidReason(String(g.reason));
      r.early = num("early") + 1; r.early_min = num("early_min") + Number(d.early_min);
      if (!g) r.early_no_pass = num("early_no_pass") + 1;
      if (!paid && !excused.has(`${p.no}|${d.date}|early`)) r.early_h = num("early_h") + Number(d.early_min) / 60;
      early.push({ ...who, out: d.out, shift_end: (d.shift as Shift)?.end, early_min: d.early_min, source: `CCTV · ${d.out_machine || "Main gate 2"}`, pass_no: g?.no || null, reason: g?.reason || null, paid, flag: !g });
    }
    for (const g of ok) if (g.returning && !isPaidReason(String(g.reason)) && (g.gate as Record<string, string> | null)?.out_at) {
      const gt = g.gate as Record<string, string>;
      const back = gt.back_at || (d.out ? String(d.out) : null);
      if (back) r.pass_h = num("pass_h") + Math.max(0, gpMin(back) - gpMin(gt.out_at)) / 60;
    }
    if (st === "absent" && !d.pending_today) { r.absent = num("absent") + 1; r.absent_h = num("absent_h") + shiftHours(d.shift as Shift); absent.push({ ...who }); }
  }
  const out = org.people.map((p) => {
    const r = rows.get(p.no) || {};
    const n = (k: string) => r2(Number(r[k]) || 0);
    const possible = r2(n("late_h") + n("early_h") + n("pass_h") + n("absent_h") + n("lunch_h"));
    const conf = yms.reduce((a, ym) => (confirmed.has(`${ym}|${p.no}`) ? (a ?? 0) + (confirmed.get(`${ym}|${p.no}`) as number) : a), null as number | null);
    return { no: p.no, name: p.name_en, name_kh: p.name_kh, dept: p.dept, group: p.group, line: p.line, title: p.title, level: p.level,
      days: n("days"), present: n("present"), late: n("late"), late_min: n("late_min"), early: n("early"), early_min: n("early_min"), early_no_pass: n("early_no_pass"),
      absent: n("absent"), leave: n("leave"), ot_h: n("ot_h"), worked_h: n("worked_h"), passes: n("passes"),
      paid_h: n("paid_h"),
      deduction: { late_h: n("late_h"), early_h: n("early_h"), pass_h: n("pass_h"), absent_h: n("absent_h"), lunch_h: n("lunch_h"), possible_h: possible, confirmed_h: conf == null ? null : r2(conf) } };
  });
  return { people: out, late, early, absent, passes, leaves, confirms, days };
}


/* ---------------- AI CAM daily report + face-scan logs ---------------- */
function hseed(seed: string) {
  let h = 2166136261;
  for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => { h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
}
const hm = (m: number) => { const x = ((Math.round(m) % 1440) + 1440) % 1440; return `${String(Math.floor(x / 60)).padStart(2, "0")}:${String(x % 60).padStart(2, "0")}`; };
const mondayOf = (s: string) => addDaysIso(s, -((new Date(`${s}T00:00:00Z`).getUTCDay() + 6) % 7));
const weekOfMonth = (s: string) => { const first = `${s.slice(0, 8)}01`; const off = (new Date(`${first}T00:00:00Z`).getUTCDay() + 6) % 7; return Math.ceil((Number(s.slice(8, 10)) + off) / 7); };
const PAID_LEAVE = new Set(LEAVE_TYPES.filter((t) => t.paid).map((t) => t.key));

async function dailyReport(db: Db, from: string, to: string) {
  const org = await loadOrg(db);
  const ctx = await context(db);
  const people = org.people as unknown as Person[];
  const start = mondayOf(from) < from ? mondayOf(from) : from;
  const days = await daysFor(db, people, start, to, ctx);
  const weekSum = new Map<string, number>();
  const sorted = [...days].sort((a, b) => String(a.date).localeCompare(String(b.date)));
  const rows: Record<string, unknown>[] = [];
  const logs: Record<string, unknown>[] = [];
  for (const d of sorted) {
    const no = String(d.employee_no); const date = String(d.date);
    const wk = `${no}|${mondayOf(date)}`;
    const sh = shiftOfDay(d, ctx.shifts);
    const sd = scanDay(d, sh); const r = sd.r;
    const total = r2(sd.paid_h + sd.ot_h);
    weekSum.set(wk, r2((weekSum.get(wk) || 0) + total)); // weekly = paid regular + OT, Monday → this day
    if (date < from) continue;
    const st = String(d.status); const lv = d.leave as { type: string; half_day: string | null } | null;
    const { lunch_out, lunch_in, evening_out, ot_in, ot_out } = sd;
    rows.push({
      no, date, status: st, today: !!d.today, leave_type: lv?.type || null, half_day: lv?.half_day || null, holiday: d.holiday || null,
      shift: { id: sh.id, start: sh.start, end: sh.end }, in: d.in || null, lunch_out, lunch_in, out: evening_out, ot_in, ot_out,
      worked_h: sd.actual_h, paid_h: sd.paid_h, ot_h: sd.ot_h, total_h: total, week: weekOfMonth(date), week_h: weekSum.get(wk) || 0,
      late_min: Number(d.late_min) || 0, early_min: Number(d.early_min) || 0, lunch_over_min: sd.lunch_over_min, missing: d.missing || null, corrected: !!d.corrected,
    });
    const cam = (x: unknown, fb: string) => String(x || fb);
    const ev = (time: string | null, kind: string, dir: "IN" | "OUT", camera: string) => { if (time) logs.push({ date, time, no, kind, dir, camera, confidence: Math.round((93 + r() * 6.8) * 10) / 10, late: kind === "Morning in" && Number(d.late_min) > 0 }); };
    ev(d.in as string | null, "Morning in", "IN", d.in_machine === "HR correction" ? "HR correction" : cam(d.in_machine, "Main gate 1"));
    ev(lunch_out, "Lunch out", "OUT", "Canteen camera");
    ev(lunch_in, "Lunch in", "IN", "Canteen camera");
    ev(evening_out, "Evening out", "OUT", cam(d.out_machine, "Main gate 2"));
    ev(ot_in, "OT in", "IN", cam(d.out_machine, "Main gate 2"));
    ev(ot_out, "OT out", "OUT", cam(d.out_machine, "Main gate 2"));
  }
  // Annual leave card, as of `to`: accrued (1.5 d / month, Art. 166), taken (opening + approved annual), deductions (approved special leave, Prakas 267/2001).
  const year = Number(to.slice(0, 4));
  const nos = people.map((p) => p.no);
  const [lvs, bals] = await Promise.all([
    db.collection(LEAVES).find({ employee_no: { $in: nos }, status: "approved", type: { $in: ["annual", "special"] }, from: { $gte: `${year}-01-01`, $lte: to } }, { projection: { _id: 0, employee_no: 1, type: 1, days: 1 } }).toArray(),
    db.collection(BALANCES).find({ employee_no: { $in: nos }, year }, { projection: { _id: 0, employee_no: 1, opening_annual_used: 1 } }).toArray(),
  ]);
  const opening = new Map(bals.map((b) => [String(b.employee_no), Number(b.opening_annual_used) || 0]));
  const leave: Record<string, { accrued: number; taken: number; deductions: number; available: number }> = {};
  for (const p of org.people) {
    const mine = lvs.filter((l) => l.employee_no === p.no);
    const taken = (opening.get(p.no) || 0) + mine.filter((l) => l.type === "annual").reduce((a, l) => a + (Number(l.days) || 0), 0);
    const deductions = mine.filter((l) => l.type === "special").reduce((a, l) => a + (Number(l.days) || 0), 0);
    const accrued = annualEntitlement(p.hire_date, year, to).accrued;
    leave[p.no] = { accrued, taken, deductions, available: r2(accrued - taken - deductions) };
  }
  const ppl = org.people.map((p) => ({ no: p.no, name: p.name_en, name_kh: p.name_kh || null, sex: p.sex || null, dept: p.dept, group: p.group, section: p.section || null, line: p.line || null, title: p.title, hire_date: p.hire_date || null }));
  const lines: Record<string, string[]> = {};
  for (const p of org.people) if (p.line) { lines[p.dept] ||= []; if (!lines[p.dept].includes(p.line)) lines[p.dept].push(p.line); }
  const used = new Set(org.people.map((p) => p.dept));
  return { people: ppl, rows, logs, leave, departments: org.departments.filter((x) => used.has(x.name)).map((x) => ({ name: x.name, km: x.km, zh: x.zh, group: x.group, lines: (lines[x.name] || []).sort() })) };
}


/* ---------------- Attendance Review Center ---------------- */
const REVIEWS_COL = "hr_attendance_reviews";
const MISS_REASONS = ["Forgot to scan at the gate", "Camera offline at the gate", "Face not recognised (mask / helmet)", "Field work at the subcontractor", "Went out with the delivery truck", "Scanner queue too long at shift change"];
const MISS_EVIDENCE = ["Line leader confirmed on the line sheet", "Gate guard logbook", "Photo of the signed job card", "Delivery note signed out", "Supervisor message in the group", "CCTV clip checked by security"];
const LATE_REASONS = ["Moto broke down on the way", "Heavy rain, road flooded", "Took child to the clinic", "Factory bus came late", "Traffic accident on Route 4", "No reason given"];
const EARLY_REASONS = ["Felt sick, went home", "Family emergency", "Called to the bank", "Left with the supervisor's OK (no pass written)", "No reason given"];

/** Seed once per day-item: older items get decided (most approved, some rejected); the last 2 days stay pending. */
async function seedReviews(db: Db, org: Org, from: string, to: string, ctx: { shifts: Shift[]; machines: Machine[] }) {
  const today = todayPP(); const recent = addDaysIso(today, -7);
  const people = org.people as unknown as Person[];
  const days = (await daysFor(db, people, from, to, ctx)).filter((d) => !d.today);
  const fx = db.collection(FIXES_COL);
  const have = new Set((await fx.find({ date: { $gte: from, $lte: to } }, { projection: { _id: 0, employee_no: 1, date: 1, which: 1 } }).toArray()).map((x) => `${x.employee_no}|${x.date}|${x.which}`));
  const hrName = org.people.find((p) => p.dept === "HR" || /hr/i.test(String(p.section)))?.name_en || "HR officer";
  let pend = 0;
  for (const d of days.filter((x) => x.missing && !x.corrected).sort((a, b) => String(b.date).localeCompare(String(a.date)))) {
    const p = org.byNo.get(String(d.employee_no)); if (!p) continue;
    const which = d.missing === "in" ? "in" : "out";
    if (have.has(`${p.no}|${d.date}|${which}`)) continue;
    const r = hseed(`rev:${p.no}:${d.date}`);
    const sh = d.shift as { start: string; end: string };
    const time = which === "in" ? addMin(sh.start, -3 - Math.floor(r() * 10)) : addMin(sh.end, Math.floor(r() * 6));
    let status = "approved";
    if (String(d.date) >= recent && pend < 7) { status = pend % 2 ? "pending_hr" : "pending_supervisor"; pend++; }
    else if (r() < 0.15) status = "rejected";
    const at = `${addDays(String(d.date), 1)}T08:2${Math.floor(r() * 10)}:00+07:00`;
    const chain: Record<string, unknown>[] = [{ step: "employee", role: "Employee", by: p.name_en, at, action: "applied" }];
    if (status === "pending_hr" || status === "approved") chain.push({ step: "supervisor", role: "Supervisor / head", by: "Line supervisor", at: at.replace("T08", "T10"), action: "approved" });
    if (status === "approved") chain.push({ step: "hr", role: "HR", by: hrName, at: at.replace("T08", "T14"), action: "recorded" });
    if (status === "rejected") chain.push({ step: "hr", role: "HR", by: hrName, at: at.replace("T08", "T14"), action: "rejected", note: "No evidence on the line sheet" });
    const no = await nextNo(db, String(d.date).slice(0, 4));
    await fx.insertOne({ no, employee_no: p.no, name_en: p.name_en, department: p.section || "Other", line: p.line || null, date: d.date, kind: which === "in" ? "missing_in" : "missing_out", which, time, was: null, reason: MISS_REASONS[Math.floor(r() * MISS_REASONS.length)], evidence: MISS_EVIDENCE[Math.floor(r() * MISS_EVIDENCE.length)], attachment: null, status, chain, supervisor: null, demo: true, review_seed: true, createdAt: new Date(at), updatedAt: new Date(at) }).catch(() => undefined);
    if (status === "approved") await applyFix(db, { employee_no: p.no, date: String(d.date), which, time, no });
  }
  // attendance approval items
  const rv = db.collection(REVIEWS_COL);
  const seen = new Set((await rv.find({ date: { $gte: from, $lte: to } }, { projection: { _id: 0, employee_no: 1, date: 1, kind: 1 } }).toArray()).map((x) => `${x.employee_no}|${x.date}|${x.kind}`));
  const passes = await db.collection(PASSES).find({ date: { $gte: from, $lte: to }, status: "approved" }, { projection: { _id: 0, employee_no: 1, date: 1 } }).toArray();
  const passed = new Set(passes.map((g) => `${g.employee_no}|${g.date}`));
  const docs: Record<string, unknown>[] = [];
  let apend = 0;
  for (const d of [...days].sort((a, b) => String(b.date).localeCompare(String(a.date)))) {
    const p = org.byNo.get(String(d.employee_no)); if (!p) continue;
    const items: [string, number][] = [];
    if (Number(d.late_min) > 15) items.push(["late", Number(d.late_min)]);
    if (Number(d.early_min) > 0 && d.out && !passed.has(`${p.no}|${d.date}`)) items.push(["early", Number(d.early_min)]);
    for (const [kind, min] of items) {
      if (seen.has(`${p.no}|${d.date}|${kind}`)) continue;
      const r = hseed(`apr:${p.no}:${d.date}:${kind}`);
      const reasons = kind === "late" ? LATE_REASONS : EARLY_REASONS;
      const reason = reasons[Math.floor(r() * reasons.length)];
      const pending = String(d.date) >= recent && apend < 8;
      if (pending) apend++;
      const status = pending ? "pending" : reason === "No reason given" || r() < 0.2 ? "rejected" : "approved";
      docs.push({ employee_no: p.no, date: d.date, kind, minutes: min, time: kind === "late" ? d.in : d.out, reason, evidence: reason === "No reason given" ? null : MISS_EVIDENCE[Math.floor(r() * MISS_EVIDENCE.length)], status, by: pending ? null : hrName, at: pending ? null : new Date(`${addDays(String(d.date), 1)}T15:00:00+07:00`), demo: true });
    }
  }
  if (docs.length) await rv.insertMany(docs, { ordered: false }).catch(() => undefined);
}

async function reviewList(db: Db, kind: string, from: string, to: string) {
  await rv_index(db);
  const org = await orgCached(db);
  const ctx = await ctxCached(db);
  // Seeding walks every day of the range (slow) → never in the request: it runs in the background once per range
  // (idempotent; decisions already stored stay). The list below reads what is stored, on date indexes (fast).
  kickSeed(db, org, ctx, from, to);
  const ppl = (no: string) => { const p = org.byNo.get(no); return p ? { name: p.name_en, name_kh: p.name_kh || null, dept: p.dept, group: p.group, line: p.line || null, title: p.title } : { name: no }; };
  const shiftH = (no: string) => { const p = org.byNo.get(no) as unknown as Person; const sh = shiftFor(p, ctx.shifts); return Math.max(0, (toMin(sh.end) - toMin(sh.start) - (sh.breaks || []).reduce((a, b) => a + toMin(b.to) - toMin(b.from), 0)) / 60); };
  const [fixes, revs] = await Promise.all([
    db.collection(FIXES_COL).find({ date: { $gte: from, $lte: to } }, { projection: { _id: 0 } }).sort({ date: -1 }).limit(3000).toArray(),
    db.collection(REVIEWS_COL).find({ date: { $gte: from, $lte: to } }, { projection: { _id: 0 } }).sort({ date: -1 }).limit(3000).toArray(),
  ]);
  const st = (s: string) => (String(s).startsWith("pending") ? "pending" : s === "approved" ? "approved" : s === "rejected" ? "rejected" : "other");
  const missed = fixes.filter((f) => org.byNo.has(String(f.employee_no))).map((f) => ({ id: f.no, type: "missed", employee_no: f.employee_no, ...ppl(String(f.employee_no)), date: f.date, period: f.which === "in" ? "morning" : "evening", missing: f.which === "in" ? "IN" : "OUT", time: f.time, hours: r2(shiftH(String(f.employee_no))), reason: f.reason, evidence: f.evidence || (f.attachment ? `Attachment: ${f.attachment.name}` : null), status: st(String(f.status)), raw_status: f.status }));
  const approval = revs.filter((x) => org.byNo.has(String(x.employee_no))).map((x) => ({ id: `${x.employee_no}|${x.date}|${x.kind}`, type: "approval", employee_no: x.employee_no, ...ppl(String(x.employee_no)), date: x.date, kind: x.kind, period: x.kind === "late" ? "morning" : "evening", missing: null, time: x.time, minutes: x.minutes, hours: r2(Number(x.minutes) / 60), reason: x.reason, evidence: x.evidence, status: st(String(x.status)), by: x.by || null }));
  const count = (xs: { status: string }[]) => ({ pending: xs.filter((x) => x.status === "pending").length, approved: xs.filter((x) => x.status === "approved").length, rejected: xs.filter((x) => x.status === "rejected").length });
  const lines: Record<string, string[]> = {};
  for (const p of org.people) if (p.line) { lines[p.dept] ||= []; if (!lines[p.dept].includes(p.line)) lines[p.dept].push(p.line); }
  const used = new Set(org.people.map((p) => p.dept));
  return { items: kind === "approval" ? approval : missed, counts: { missed: count(missed), approval: count(approval) }, departments: org.departments.filter((x) => used.has(x.name)).map((x) => ({ name: x.name, lines: (lines[x.name] || []).sort() })) };
}
const SEEDED = new Map<string, number>();
const SEEDING = new Set<string>();
function kickSeed(db: Db, org: Org, ctx: { shifts: Shift[]; machines: Machine[] }, from: string, to: string) {
  const key = `${from}|${to}`;
  if (SEEDING.has(key) || Date.now() - (SEEDED.get(key) || 0) < 3600_000) return;
  SEEDING.add(key);
  seedReviews(db, org, from, to, ctx).then(() => SEEDED.set(key, Date.now())).catch(() => undefined).finally(() => SEEDING.delete(key));
}
let ORG_C: { at: number; org: Org } | null = null;
async function orgCached(db: Db) { if (!ORG_C || Date.now() - ORG_C.at > 600_000) ORG_C = { at: Date.now(), org: await loadOrg(db) }; return ORG_C.org; }
let CTX_C: { at: number; ctx: { shifts: Shift[]; machines: Machine[] } } | null = null;
async function ctxCached(db: Db) { if (!CTX_C || Date.now() - CTX_C.at > 600_000) CTX_C = { at: Date.now(), ctx: await context(db) }; return CTX_C.ctx; }
/** Warm-up (first request after a deploy): org + the default 14-day review set, in the background. */
let warmed = false;
function warmUp(db: Db) {
  if (warmed) return; warmed = true;
  (async () => { await rv_index(db); const org = await orgCached(db); const ctx = await ctxCached(db); const t = todayPP(); kickSeed(db, org, ctx, addDaysIso(t, -13), t); await dailyCached(db, t, t); await otView(db, `${t.slice(0, 7)}-01`, addDaysIso(t, 2)); })().catch(() => { warmed = false; });
}
let rvIndexed = false;
async function rv_index(db: Db) {
  if (rvIndexed) return;
  await Promise.all([
    db.collection(REVIEWS_COL).createIndex({ employee_no: 1, date: 1, kind: 1 }, { unique: true }),
    db.collection(REVIEWS_COL).createIndex({ date: -1 }),
    db.collection(FIXES_COL).createIndex({ date: -1 }),
  ]).catch(() => undefined);
  rvIndexed = true;
}
const DAILY_CACHE = new Map<string, { at: number; rep: Awaited<ReturnType<typeof dailyReport>> }>();
async function dailyCached(db: Db, from: string, to: string) {
  const k = `${from}|${to}`; const hit = DAILY_CACHE.get(k);
  if (hit && Date.now() - hit.at < 300_000) return hit.rep;
  const rep = await dailyReport(db, from, to);
  DAILY_CACHE.set(k, { at: Date.now(), rep });
  if (DAILY_CACHE.size > 40) DAILY_CACHE.delete(DAILY_CACHE.keys().next().value as string);
  return rep;
}

/* ---------------- OT Management (Gamini 2026-12-21) ----------------
 * Actual OT = the same face-scan days as the Daily report (d.ot_h, OT in / out from scanDay), so hours match the report and
 * the payroll month (?payroll= sums the same ot_h). Cost = ot_h × basic ÷ 208 × rate; rate 150% on working days,
 * 200% on the night shift, the weekly rest day (Sunday) and public holidays (Labour Law Art. 139, Prakas 112/25).
 * Requests live in Mongo hr_ot_requests { no, employee_no, date, start, end, planned_h, reason, requested_by, status,
 * decided_by, decided_at, note, demo }; each date is seeded once from the actual OT (most approved, a few rejected or
 * missing, the last day or two pending) plus planned line OT for the next 2 days. Demo cap: 2 h a day. */
const OT_COL = "hr_ot_requests";
const OT_SEEDED = "hr_ot_seeded";
const OT_CAP = 2;
const OT_REASONS = ["Shipment deadline", "Rework", "Line balancing", "Urgent sample", "Inventory count", "Machine breakdown catch-up"];
type OtAct = { no: string; date: string; ot_in: string | null; ot_out: string | null; ot_h: number; rate: number; rate_why: string; cost: number; shift: string };
let otIndexed = false;
async function otIndex(db: Db) {
  if (otIndexed) return;
  await Promise.all([
    db.collection(OT_COL).createIndex({ employee_no: 1, date: 1 }, { unique: true }),
    db.collection(OT_COL).createIndex({ date: 1, status: 1 }),
    db.collection(OT_SEEDED).createIndex({ date: 1 }, { unique: true }),
  ]).catch(() => undefined);
  otIndexed = true;
}
let BASIC_C: { at: number; m: Map<string, number> } | null = null;
async function basicMap(db: Db, org: Org) {
  if (BASIC_C && Date.now() - BASIC_C.at < 600_000) return BASIC_C.m;
  const today = todayPP();
  const bp = await db.collection("benefit_profiles").find({ effective_from: { $lte: today } }, { projection: { _id: 0, employee_no: 1, base_salary_usd: 1, effective_from: 1 } }).sort({ effective_from: 1 }).toArray();
  const m = new Map<string, number>();
  for (const p of org.people) m.set(p.no, defaultProfile(p.titleKey, p.level).basic);
  for (const b of bp) if (Number(b.base_salary_usd) > 0) m.set(String(b.employee_no), Number(b.base_salary_usd));
  BASIC_C = { at: Date.now(), m };
  return m;
}
const OT_CACHE = new Map<string, { at: number; rows: OtAct[] }>();
async function otActuals(db: Db, from: string, to: string): Promise<OtAct[]> {
  const today = todayPP(); if (to > today) to = today;
  if (from > to) return [];
  const k = `${from}|${to}`; const hit = OT_CACHE.get(k);
  if (hit && Date.now() - hit.at < 300_000) return hit.rows;
  const org = await orgCached(db); const ctx = await ctxCached(db);
  const days = await daysFor(db, org.people as unknown as Person[], from, to, ctx);
  const basic = await basicMap(db, org);
  const rows: OtAct[] = [];
  for (const d of days) {
    const ot = Number(d.ot_h) || 0; if (ot <= 0) continue;
    const sh = shiftOfDay(d, ctx.shifts); const sd = scanDay(d, sh);
    const date = String(d.date); const dow = new Date(`${date}T00:00:00Z`).getUTCDay();
    const why = HOLI.has(date) || d.holiday ? "holiday" : dow === 0 ? "rest day" : sh.night ? "night" : "normal";
    const rate = why === "normal" ? 1.5 : 2;
    const hourly = (basic.get(String(d.employee_no)) || 210) / 208;
    rows.push({ no: String(d.employee_no), date, ot_in: sd.ot_in, ot_out: sd.ot_out, ot_h: r2(ot), rate, rate_why: why, cost: r2(ot * hourly * rate), shift: String(sh.id || "") });
  }
  rows.sort((a, b) => a.date.localeCompare(b.date) || a.no.localeCompare(b.no));
  OT_CACHE.set(k, { at: Date.now(), rows });
  if (OT_CACHE.size > 20) OT_CACHE.delete(OT_CACHE.keys().next().value as string);
  return rows;
}
const otNo = (emp: string, date: string) => `OT-${date.slice(2).replace(/-/g, "")}-${emp.replace(/\D/g, "").slice(-6)}`;
const otAdd = (t: string, n: number) => hm(toMin(t) + n);
/** Seed the requests behind each date once (idempotent per date). */
async function otSeed(db: Db, org: Org, dates: string[], acts: OtAct[]) {
  const done = new Set((await db.collection(OT_SEEDED).find({ date: { $in: dates } }, { projection: { _id: 0, date: 1 } }).toArray()).map((x) => String(x.date)));
  const todo = dates.filter((d) => !done.has(d)); if (!todo.length) return;
  const today = todayPP(); const ctx = await ctxCached(db);
  const docs: Record<string, unknown>[] = []; const now = new Date();
  const boss = (p: (typeof org.people)[number]) => { const u = upChain(org, p)[0]; return u ? { no: u.no, name: u.name_en, title: u.title } : { no: "", name: "Line supervisor", title: "Supervisor" }; };
  for (const date of todo) {
    if (date > today) {
      // Planned OT for the coming days: 2–3 sewing lines ask for the evening, all pending.
      const r = hseed(`otplan:${date}`);
      const lines = [...new Set(org.people.filter((p) => p.line).map((p) => String(p.line)))].sort();
      const pick = lines.filter(() => r() < 0.4).slice(0, 3);
      for (const ln of pick.length ? pick : lines.slice(0, 2)) {
        const hrs = r() < 0.2 ? 3 : r() < 0.6 ? 2 : 1.5; const reason = OT_REASONS[Math.floor(r() * 3)];
        for (const p of org.people.filter((x) => x.line === ln)) {
          if (r() > 0.7) continue;
          const sh = shiftFor(p as unknown as Person, ctx.shifts); const start = otAdd(sh.end, 5);
          docs.push({ no: otNo(p.no, date), employee_no: p.no, date, start, end: otAdd(start, hrs * 60), planned_h: hrs, reason, requested_by: boss(p), status: "pending", demo: true, createdAt: now });
        }
      }
      continue;
    }
    for (const a of acts.filter((x) => x.date === date)) {
      const p = org.byNo.get(a.no); if (!p) continue;
      const r = hseed(`otreq:${a.no}:${date}`); const x = r();
      if (x < 0.05) continue; // worked OT with no request → compliance alert
      const planned = x < 0.12 ? Math.max(0.5, a.ot_h - 0.5) : x < 0.2 ? a.ot_h + 0.5 : a.ot_h;
      const start = a.ot_in || "16:05";
      const recent = date >= addDaysIso(today, -1);
      const status = recent ? (r() < 0.3 ? "pending" : "approved") : r() < 0.04 ? "rejected" : "approved";
      const reason = OT_REASONS[Math.floor(r() * OT_REASONS.length)];
      docs.push({
        no: otNo(a.no, date), employee_no: a.no, date, start, end: otAdd(start, planned * 60), planned_h: planned, reason, requested_by: boss(p), status,
        decided_by: status === "pending" ? null : "HR officer", decided_at: status === "pending" ? null : new Date(`${date}T09:30:00+07:00`),
        note: status === "rejected" ? "Not needed — line on target" : null, demo: true, createdAt: new Date(`${date}T08:15:00+07:00`),
      });
    }
  }
  if (docs.length) await db.collection(OT_COL).insertMany(docs, { ordered: false }).catch(() => undefined);
  await db.collection(OT_SEEDED).insertMany(todo.map((date) => ({ date, at: now })), { ordered: false }).catch(() => undefined);
}
const datesIn = (from: string, to: string) => { const o: string[] = []; for (let d = from; d <= to; d = addDaysIso(d, 1)) o.push(d); return o; };
const OT_RESP = new Map<string, { at: number; body: Awaited<ReturnType<typeof otViewRaw>> }>();
async function otView(db: Db, from: string, to: string) {
  const k = `${from}|${to}`; const hit = OT_RESP.get(k);
  if (hit && Date.now() - hit.at < 60_000) return hit.body;
  const body = await otViewRaw(db, from, to);
  OT_RESP.set(k, { at: Date.now(), body }); if (OT_RESP.size > 20) OT_RESP.delete(OT_RESP.keys().next().value as string);
  return body;
}
async function otViewRaw(db: Db, from: string, to: string) {
  await otIndex(db);
  const today = todayPP(); const ms = `${today.slice(0, 7)}-01`; const plan2 = addDaysIso(today, 2);
  const org = await orgCached(db);
  const lo = from < ms ? from : ms; const hiAct = to < today ? to : today;
  const acts = await otActuals(db, lo, today);
  await otSeed(db, org, datesIn(lo, to > plan2 ? to : plan2), acts);
  const reqs = await db.collection(OT_COL).find({ date: { $gte: from, $lte: to } }, { projection: { _id: 0 } }).toArray();
  const allReq = new Map((await db.collection(OT_COL).find({ date: { $gte: lo, $lte: hiAct } }, { projection: { _id: 0, employee_no: 1, date: 1, status: 1, planned_h: 1, start: 1, end: 1 } }).toArray()).map((x) => [`${x.employee_no}|${x.date}`, x]));
  // KPIs (fixed to today, whatever the range)
  const mon = mondayOf(today);
  const sum = (l: OtAct[]) => r2(l.reduce((a, x) => a + x.ot_h, 0));
  const month = acts.filter((a) => a.date >= ms && a.date <= today);
  const workdays = new Set(month.map((a) => a.date)).size || 1;
  // near the cap = at the full 2 h daily cap on 5+ days this month
  const capDays = new Map<string, number>(); month.forEach((a) => { if (a.ot_h >= OT_CAP) capDays.set(a.no, (capDays.get(a.no) || 0) + 1); });
  const nearCap = [...capDays.values()].filter((n) => n >= 5).length;
  const pendingAll = await db.collection(OT_COL).countDocuments({ status: "pending" });
  const kpi = {
    week_h: sum(acts.filter((a) => a.date >= mon && a.date <= today)), month_h: sum(month), today_staff: acts.filter((a) => a.date === today).length,
    pending: pendingAll, month_cost: r2(month.reduce((a, x) => a + x.cost, 0)), near_cap: nearCap, cap_month_h: OT_CAP * workdays, workdays,
  };
  // Alerts over the range
  const inRange = acts.filter((a) => a.date >= from && a.date <= to);
  const alerts: Record<string, unknown>[] = [];
  for (const a of inRange) {
    const rq = allReq.get(`${a.no}|${a.date}`);
    if (a.ot_h > OT_CAP) alerts.push({ kind: "over_cap", no: a.no, date: a.date, hours: a.ot_h, detail: `Worked ${a.ot_h} h OT (cap ${OT_CAP} h a day)` });
    if (!rq || rq.status !== "approved") alerts.push({ kind: "no_request", no: a.no, date: a.date, hours: a.ot_h, detail: rq ? `Request ${rq.status}, OT worked anyway` : "No OT request on file" });
  }
  for (const q of reqs) if (q.status !== "rejected" && Number(q.planned_h) > OT_CAP) alerts.push({ kind: "over_cap", no: q.employee_no, date: q.date, hours: q.planned_h, detail: `Planned ${q.planned_h} h (${q.status}) — over the ${OT_CAP} h daily cap` });
  const byP = new Map<string, OtAct[]>(); inRange.forEach((a) => { if (!byP.has(a.no)) byP.set(a.no, []); byP.get(a.no)!.push(a); });
  for (const [no, l] of byP) {
    let run: OtAct[] = [];
    const flush = () => { if (run.length >= 3) alerts.push({ kind: "streak", no, date: run[0].date, to: run[run.length - 1].date, hours: sum(run), detail: `${run.length} days in a row with ${OT_CAP} h+ OT` }); run = []; };
    for (const a of l) { if (a.ot_h >= OT_CAP && (!run.length || addDaysIso(run[run.length - 1].date, 1) === a.date || (addDaysIso(run[run.length - 1].date, 2) === a.date && new Date(`${addDaysIso(run[run.length - 1].date, 1)}T00:00:00Z`).getUTCDay() === 0))) run.push(a); else { flush(); if (a.ot_h >= OT_CAP) run.push(a); } }
    flush();
  }
  const used = new Set(org.people.map((p) => p.dept));
  return {
    today, from, to, kpi, cap_h: OT_CAP, near_cap_rule: `At the ${OT_CAP} h daily cap on 5+ days this month`,
    people: org.people.map((p) => ({ no: p.no, name: p.name_en, name_kh: p.name_kh || null, dept: p.dept, group: p.group, section: p.section || null, line: p.line || null, title: p.title })),
    departments: org.departments.filter((d) => used.has(d.name)).map((d) => ({ name: d.name, km: d.km, zh: d.zh })),
    requests: reqs.sort((a, b) => String(b.date).localeCompare(String(a.date)) || String(a.employee_no).localeCompare(String(b.employee_no))),
    actuals: inRange.map((a) => { const rq = allReq.get(`${a.no}|${a.date}`); return { ...a, planned_h: rq?.planned_h ?? null, req_status: rq?.status || null, planned_window: rq ? `${rq.start}–${rq.end}` : null }; }),
    alerts,
  };
}

const PAYROLL_CACHE = new Map<string, { at: number; body: Record<string, unknown> }>();
const PAYROLL_TTL = 60_000;

export async function GET(req: Request) {
  try {
    const sp = new URL(req.url).searchParams;
    const db = await getDb();
    await ensureIndex(db);
    warmUp(db);
    const today = todayPP();
    const wf = db.collection<Person>("workforce_master");

    const inbox = sp.get("inbox");
    if (inbox) {
      const st = inbox === "supervisor" ? ["pending_supervisor"] : inbox === "hr" ? ["pending_hr"] : ["pending_supervisor", "pending_hr"];
      const items = await db.collection(FIXES_COL).find({ status: { $in: st } }, { projection: { _id: 0 } }).sort({ createdAt: 1 }).limit(1000).toArray();
      return NextResponse.json({ ok: true, today, items });
    }

    if (sp.get("hub")) {
      let from = sp.get("from") || today; let to = sp.get("to") || from;
      if (!DAY.test(from) || !DAY.test(to)) return bad("from/to must be YYYY-MM-DD");
      if (to < from) [from, to] = [to, from];
      if (Date.parse(to) - Date.parse(from) > 40 * 864e5) return bad("pick a day, a week or a month");
      const org = await loadOrg(db);
      const ctx = await context(db);
      const h = await hubCompute(db, org, from, to, ctx);
      const lines: Record<string, string[]> = {};
      for (const p of org.people) if (p.line) { lines[p.dept] ||= []; if (!lines[p.dept].includes(p.line)) lines[p.dept].push(p.line); }
      Object.values(lines).forEach((l) => l.sort());
      const used = new Set(org.people.map((p) => p.dept));
      return NextResponse.json({
        ok: true, today, from, to,
        departments: org.departments.filter((d) => used.has(d.name)).map((d) => ({ name: d.name, km: d.km, zh: d.zh, group: d.group, lines: lines[d.name] || [], headcount: org.people.filter((p) => p.dept === d.name).length })),
        people: h.people, late: h.late, early: h.early, absent: h.absent, passes: h.passes, leaves: h.leaves, confirms: h.confirms,
        rules: "Possible deduction = late minutes + early-out minutes without a pass or with a not-paid reason + time out on a not-paid returning pass + absent days × shift hours. HR confirms before payroll uses it.",
      });
    }

    if (sp.get("ot")) {
      let from = sp.get("from") || `${today.slice(0, 7)}-01`; let to = sp.get("to") || addDaysIso(today, 2);
      if (!DAY.test(from) || !DAY.test(to)) return bad("from/to must be YYYY-MM-DD");
      if (to < from) [from, to] = [to, from];
      if (Date.parse(to) - Date.parse(from) > 45 * 864e5) return bad("pick at most about 6 weeks");
      return NextResponse.json({ ok: true, ...(await otView(db, from, to)) });
    }

    const review = sp.get("review");
    if (review) {
      let from = sp.get("from") || addDaysIso(today, -13); let to = sp.get("to") || today;
      if (!DAY.test(from) || !DAY.test(to)) return bad("from/to must be YYYY-MM-DD");
      if (to < from) [from, to] = [to, from];
      if (Date.parse(to) - Date.parse(from) > 31 * 864e5) return bad("pick at most a month");
      const out = await reviewList(db, review, from, to);
      return NextResponse.json({ ok: true, today, from, to, ...out });
    }

    if (sp.get("daily") || sp.get("logs")) {
      let from = sp.get("from") || today; let to = sp.get("to") || from;
      if (!DAY.test(from) || !DAY.test(to)) return bad("from/to must be YYYY-MM-DD");
      if (to < from) [from, to] = [to, from];
      if (to > today) to = today;
      if (from > to) from = to;
      if (Date.parse(to) - Date.parse(from) > 31 * 864e5) return bad("pick at most a month");
      const rep = await dailyCached(db, from, to);
      if (sp.get("logs")) return NextResponse.json({ ok: true, today, from, to, people: rep.people, departments: rep.departments, logs: rep.logs.sort((a, b) => `${b.date} ${b.time}`.localeCompare(`${a.date} ${a.time}`)) });
      return NextResponse.json({ ok: true, today, from, to, people: rep.people, departments: rep.departments, rows: rep.rows, leave: rep.leave });
    }

    const payroll = sp.get("payroll");
    if (payroll) {
      if (!YM.test(payroll)) return bad("payroll must be YYYY-MM");
      // The month build takes ~5 s; Payroll, Payroll Bill, TOS and payslips all ask for it (audit 2026-12-21).
      const hit = PAYROLL_CACHE.get(payroll);
      if (hit && Date.now() - hit.at < PAYROLL_TTL) return NextResponse.json(hit.body);
      const people = (await wf.find({ status: "active" }, { projection: PROJ }).toArray()) as Person[];
      const ctx = await context(db);
      const days = await daysFor(db, people, `${payroll}-01`, monthEnd(payroll), ctx);
      const by = new Map<string, Record<string, unknown>[]>();
      for (const d of days) { const k = String(d.employee_no); if (!by.has(k)) by.set(k, []); by.get(k)!.push(d); }
      const org = await loadOrg(db);
      const hub = await hubCompute(db, org, `${payroll}-01`, monthEnd(payroll), ctx);
      const ded = new Map(hub.people.map((x) => [x.no, x]));
      const items = people.map((p) => { const t = totals(by.get(p.no) || []); const h = ded.get(p.no); return { employee_no: p.no, name_en: p.name_en, department: h?.dept || p.section || "Other", group: h?.group || null, line: p.line || null, workdays: t.workdays, present: t.present + t.late, late: t.late, absent: t.absent, leave: t.leave, worked_h: t.worked_h, late_min: t.late_min, early_min: t.early_min, ot_h: t.ot_h, missing: t.missing, early_no_pass: h?.early_no_pass || 0, paid_h: h?.paid_h ?? null, possible_deduction_h: h?.deduction.possible_h || 0, deduction_h_confirmed: h?.deduction.confirmed_h ?? null }; });
      const body = { ok: true, month: payroll, through: monthEnd(payroll) < today ? monthEnd(payroll) : today, items };
      PAYROLL_CACHE.set(payroll, { at: Date.now(), body });
      return NextResponse.json(body);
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
    await matchGate(db, today);
    const passes = await db.collection(PASSES).find({ employee_no: emp, date: { $gte: from, $lte: to } }, { projection: { _id: 0 } }).sort({ date: 1, time_out: 1 }).toArray();
    return NextResponse.json({
      ok: true, today, since: ATT_FROM, person, supervisor: sup, shift: shiftFor(person, ctx.shifts), machines: machinesFor(person, ctx.machines),
      from, to, days, totals: totals(days.filter((d) => !d.today)), fixes, passes, holidays: HR_HOLIDAYS.filter((h) => h.date >= from && h.date <= to),
    });
  } catch (e) {
    return fail(e);
  }
}

export async function POST(req: Request) {
  try {
    const b = await req.json().catch(() => ({}));
    if (b.action === "ot_decide" || b.action === "ot_plan") return await otPost(b);
    PAYROLL_CACHE.clear(); DAILY_CACHE.clear(); // a confirm / fix / decision changes the month's figures
    if (b.action === "review") {
      const employee_no = str(b.employee_no, 20); const date = str(b.date, 10); const kind = str(b.kind, 10);
      if (!EMP.test(employee_no) || !DAY.test(date) || !["late", "early"].includes(kind)) return bad("bad review item");
      if (!["approve", "reject"].includes(b.decision)) return bad("decision must be approve or reject");
      const db = await getDb();
      const res = await db.collection(REVIEWS_COL).updateOne({ employee_no, date, kind }, { $set: { status: b.decision === "approve" ? "approved" : "rejected", by: str(b.by, 80) || "HR", note: str(b.note, 300) || null, at: new Date() } });
      if (!res.matchedCount) return bad("not found", 404);
      return NextResponse.json({ ok: true });
    }
    if (b.action === "confirm" || b.action === "unconfirm") {
      // HR confirms a department's possible deduction hours for a month → payroll reads deduction_h_confirmed.
      const ym = str(b.ym, 7); const dept = str(b.dept, 60); const by = str(b.by, 80) || "HR";
      if (!YM.test(ym) || !dept) return bad("give ym and dept");
      const db = await getDb();
      if (b.action === "unconfirm") { await db.collection(CONFIRMS).deleteOne({ ym, dept }); return NextResponse.json({ ok: true }); }
      const today = todayPP(); const end = monthEnd(ym) < today ? monthEnd(ym) : addDaysIso(today, -1);
      const org = await loadOrg(db);
      const h = await hubCompute(db, org, `${ym}-01`, end, await context(db));
      const people: Record<string, number> = {};
      for (const x of h.people) if (x.dept === dept && x.deduction.possible_h > 0) people[x.no] = x.deduction.possible_h;
      const doc = { ym, dept, through: end, people, total_h: r2(Object.values(people).reduce((a, n) => a + n, 0)), by, at: new Date() };
      await db.collection(CONFIRMS).updateOne({ ym, dept }, { $set: doc }, { upsert: true });
      return NextResponse.json({ ok: true, confirm: doc });
    }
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

/** OT Management writes: decide pending requests (bulk), or plan OT for a line (creates pending requests). */
async function otPost(b: Record<string, unknown>) {
  OT_RESP.clear();
  const db = await getDb(); await otIndex(db);
  const by = str(b.by, 80) || "HR officer";
  if (b.action === "ot_decide") {
    const nos = (Array.isArray(b.nos) ? b.nos : []).map((x) => str(x, 24)).filter((x) => /^OT-\d{6}-\d{1,6}$/.test(x)).slice(0, 500);
    if (!nos.length) return bad("pick at least one request");
    if (!["approve", "reject"].includes(String(b.decision))) return bad("decision must be approve or reject");
    const status = b.decision === "approve" ? "approved" : "rejected";
    const res = await db.collection(OT_COL).updateMany({ no: { $in: nos }, status: "pending" }, { $set: { status, decided_by: by, decided_at: new Date(), note: str(b.note, 300) || null } });
    return NextResponse.json({ ok: true, updated: res.modifiedCount, status });
  }
  const line = str(b.line, 30); const date = str(b.date, 10); const start = str(b.start, 5); const end = str(b.end, 5); const reason = str(b.reason, 200) || "Shipment deadline";
  if (!line || !DAY.test(date)) return bad("pick the line and the date");
  if (!HM.test(start) || !HM.test(end)) return bad("OT window must be HH:MM – HH:MM");
  let mins = toMin(end) - toMin(start); if (mins <= 0) mins += 1440;
  if (mins < 30 || mins > 360) return bad("OT window must be 30 min to 6 h");
  if (date < todayPP()) return bad("plan OT for today or a later day");
  const org = await orgCached(db);
  const want = new Set((Array.isArray(b.employee_nos) ? b.employee_nos : []).map((x) => str(x, 20)));
  const staff = org.people.filter((p) => p.line === line && (!want.size || want.has(p.no)));
  if (!staff.length) return bad("no staff picked on that line");
  const have = new Set((await db.collection(OT_COL).find({ date, employee_no: { $in: staff.map((p) => p.no) }, status: { $ne: "rejected" } }, { projection: { _id: 0, employee_no: 1 } }).toArray()).map((x) => String(x.employee_no)));
  const u = staff[0] ? upChain(org, staff[0])[0] : null;
  const now = new Date(); const planned_h = r2(mins / 60);
  const docs = staff.filter((p) => !have.has(p.no)).map((p) => ({ no: otNo(p.no, date), employee_no: p.no, date, start, end, planned_h, reason, requested_by: u ? { no: u.no, name: u.name_en, title: u.title } : { no: "", name: by, title: "HR" }, status: "pending", demo: true, planned_by: by, createdAt: now }));
  if (docs.length) {
    // a rejected request for the same person and day is re-opened with the new plan (no deletes)
    await db.collection(OT_COL).bulkWrite(docs.map((d) => ({ updateOne: { filter: { employee_no: d.employee_no, date }, update: { $set: d, $unset: { decided_by: "", decided_at: "", note: "" } }, upsert: true } })), { ordered: false });
  }
  return NextResponse.json({ ok: true, created: docs.length, skipped: staff.length - docs.length, items: docs });
}

export async function PATCH(req: Request) {
  PAYROLL_CACHE.clear(); DAILY_CACHE.clear();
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
