/* YHR My Attendance (Gamini 2026-12-16), demo TEST FACTORY CO LTD, fake people only.
 *
 * Mongo `hr_attendance_days`, one per person per calendar day (from ATT_FROM or the hire date, up to today):
 *   { employee_no, date, shift: { id, en, start, end, night }, status: present|late|absent|leave|holiday|dayoff,
 *     in, out ("HH:MM" | null), in_machine, out_machine, worked_h, late_min, early_min, ot_h,
 *     missing: null|"in"|"out", leave: { no, type, half_day } | null, holiday: string | null,
 *     corrected: bool, fix_no?, generated: true }
 *   Days are made the first time they are read (demo punches follow the person's shift from hr_shifts
 *   and the machines in hr_face_machines; approved leave from hr_leave_requests becomes "leave").
 * Mongo `hr_attendance_fixes`, correction requests:
 *   { no: AF-YYYY-NNNN, employee_no, name_en, department, line, date, kind: missing_in|missing_out|wrong_time,
 *     which: in|out, time "HH:MM", was, reason, attachment, status: pending_supervisor|pending_hr|approved|rejected,
 *     chain [...], supervisor, createdAt }  — HR approval rewrites the day and marks it corrected.
 * Rules: late = clock-in more than GRACE minutes after shift start; early out = clock-out before shift end;
 * OT = time after shift end, in whole half hours, from 30 minutes; worked = in→out minus breaks, capped at the shift.
 */
export const DAYS_COL = "hr_attendance_days";
export const FIXES_COL = "hr_attendance_fixes";
export const ATT_FROM = "2026-09-01";
export const GRACE = 5;

export type Shift = { id: string; en: string; km?: string; start: string; end: string; night?: boolean; breaks?: { from: string; to: string }[]; days?: string[]; departments?: string[]; people?: string[] };
export type Machine = { id: string; name: string; direction: string; status?: string; departments?: string[]; people?: string[] };
export type Person = { no: string; name_en?: string; name_kh?: string; sex?: string; section?: string; line?: string | null; position?: string | null; hire_date?: string };
export type Leave = { no: string; type: string; from: string; to: string; half_day?: string | null; status: string };

const DIRECT = ["Sewing", "Cutting", "QC", "Production", "Finishing", "Warehouse", "Maintenance"];
const DOW = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];
export const FALLBACK_SHIFTS: Shift[] = [
  { id: "day", en: "Day shift", start: "07:00", end: "16:00", breaks: [{ from: "11:00", to: "12:00" }], days: DOW.slice(1), departments: ["Sewing", "Cutting", "QC", "Production"] },
  { id: "office", en: "Office hours", start: "08:00", end: "17:00", breaks: [{ from: "12:00", to: "13:00" }], days: DOW.slice(1), departments: ["HR"] },
];

export const toMin = (t: string) => { const [h, m] = t.split(":").map(Number); return h * 60 + m; };
export const toHHMM = (m: number) => { const x = ((Math.round(m) % 1440) + 1440) % 1440; return `${String(Math.floor(x / 60)).padStart(2, "0")}:${String(x % 60).padStart(2, "0")}`; };
const D = (s: string) => Date.parse(`${s}T00:00:00Z`);
export const iso = (t: number) => new Date(t).toISOString().slice(0, 10);
export const addDays = (s: string, n: number) => iso(D(s) + n * 864e5);

/** A person's own shift beats their department's; then direct departments → day shift, others → office hours. */
export function shiftFor(p: Person, shifts: Shift[]): Shift {
  const list = shifts.length ? shifts : FALLBACK_SHIFTS;
  return list.find((s) => (s.people || []).includes(p.no))
    || list.find((s) => (s.departments || []).includes(p.section || ""))
    || list.find((s) => s.id === (DIRECT.includes(p.section || "") ? "day" : "office"))
    || list[0];
}
export function machinesFor(p: Person, ms: Machine[]): { in: string; out: string } {
  const live = ms.filter((m) => m.status !== "off");
  const mine = live.filter((m) => (m.people || []).includes(p.no));
  const dept = live.filter((m) => (m.departments || []).includes(p.section || ""));
  const pool = mine.length ? mine : dept.length ? dept : live.filter((m) => /office/i.test(m.name)).length ? live.filter((m) => /office/i.test(m.name)) : live;
  const inM = pool.find((m) => m.direction === "in") || pool.find((m) => m.direction === "both") || pool[0];
  const outM = pool.find((m) => m.direction === "out") || pool.find((m) => m.direction === "both") || pool[0];
  return { in: inM?.name || "Face scan", out: outM?.name || "Face scan" };
}

/** Recompute worked / late / early / OT / status from the in and out times. */
export function measure(shift: Shift, inT: string | null, outT: string | null) {
  const s = toMin(shift.start); let e = toMin(shift.end); if (e <= s) e += 1440;
  const br = (shift.breaks || []).reduce((a, b) => { let f = toMin(b.from), t = toMin(b.to); if (f < s) f += 1440; if (t <= f) t += 1440; return a + (t - f); }, 0);
  const late_min = inT ? Math.max(0, norm(toMin(inT), s) - s) : 0;
  let worked_h = 0, early_min = 0, ot_h = 0;
  if (inT && outT) {
    const i = norm(toMin(inT), s); let o = norm(toMin(outT), s); if (o < i) o += 1440;
    early_min = Math.max(0, e - o);
    const within = Math.max(0, Math.min(o, e) - Math.max(i, s) - br);
    worked_h = Math.round((within / 60) * 100) / 100;
    const after = o - e; ot_h = after >= 30 ? Math.floor(after / 30) / 2 : 0;
  }
  return { worked_h, late_min: late_min > GRACE ? late_min : 0, early_min, ot_h };
}
/** Put a clock time on the shift's day (handles night shifts crossing midnight). */
function norm(m: number, start: number) { return m < start - 360 ? m + 1440 : m; }

function rng(seed: string) {
  let h = 2166136261;
  for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => { h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
}

/** The demo day for one person: deterministic, so re-making it gives the same punches. */
export function makeDay(p: Person, date: string, shift: Shift, mach: { in: string; out: string }, holidays: Map<string, string>, leaves: Leave[], today: string, nowMin: number) {
  const r = rng(`att:${p.no}:${date}`);
  const dow = DOW[new Date(D(date)).getUTCDay()];
  const base = { employee_no: p.no, date, shift: { id: shift.id, en: shift.en, start: shift.start, end: shift.end, night: !!shift.night }, in: null as string | null, out: null as string | null, in_machine: null as string | null, out_machine: null as string | null, worked_h: 0, late_min: 0, early_min: 0, ot_h: 0, missing: null as string | null, leave: null as { no: string; type: string; half_day: string | null } | null, holiday: null as string | null, corrected: false, generated: true };
  const hol = holidays.get(date);
  if (hol) return { ...base, status: "holiday", holiday: hol };
  if (!(shift.days || DOW.slice(1)).includes(dow)) return { ...base, status: "dayoff" };
  const lv = leaves.find((l) => l.status === "approved" && l.from <= date && l.to >= date);
  if (lv && !lv.half_day) return { ...base, status: "leave", leave: { no: lv.no, type: lv.type, half_day: null } };
  const direct = DIRECT.includes(p.section || "");
  const s = toMin(shift.start); let e = toMin(shift.end); if (e <= s) e += 1440;
  // unannounced absence ~1.5%
  if (!lv && r() < 0.015) return { ...base, status: "absent" };
  const x = r();
  let inM = s - 4 - Math.floor(r() * 22);
  if (x < 0.07) inM = s + GRACE + 1 + Math.floor(r() * 35); // late
  let outM = e + Math.floor(r() * 9);
  const ot = direct ? r() < 0.55 : r() < 0.12;
  if (ot) outM = e + (r() < 0.6 ? 60 : 120) + Math.floor(r() * 9);
  if (r() < 0.012) outM = e - 30 - Math.floor(r() * 90); // early out
  if (lv?.half_day === "am") inM = s + 300 - 4; // came after lunch
  if (lv?.half_day === "pm") outM = s + 240 + 2;
  const mr = r();
  let missing: string | null = mr < 0.012 ? "in" : mr < 0.035 ? "out" : null;
  let inT: string | null = toHHMM(inM); let outT: string | null = toHHMM(outM);
  // today: only what has happened so far (Phnom Penh clock)
  if (date === today) { if (nowMin < inM) return { ...base, status: "absent", pending_today: true }; if (nowMin < outM) { outT = null; missing = null; } }
  if (date > today) return null;
  if (missing === "in") inT = null;
  if (missing === "out") outT = null;
  const m = measure(shift, inT, outT);
  return {
    ...base, in: inT, out: outT, in_machine: inT ? mach.in : null, out_machine: outT ? mach.out : null,
    ...m, missing, leave: lv ? { no: lv.no, type: lv.type, half_day: lv.half_day || null } : null,
    status: inT && m.late_min ? "late" : "present",
  };
}

export const STATUS_LABEL: Record<string, { en: string; km: string }> = {
  present: { en: "Present", km: "មានវត្តមាន" }, late: { en: "Late", km: "យឺត" }, absent: { en: "Absent", km: "អវត្តមាន" },
  leave: { en: "On leave", km: "ច្បាប់" }, holiday: { en: "Holiday", km: "ថ្ងៃបុណ្យ" }, dayoff: { en: "Day off", km: "ថ្ងៃសម្រាក" },
};

export function totals(days: Record<string, unknown>[]) {
  const t = { days: days.length, workdays: 0, present: 0, late: 0, absent: 0, leave: 0, holiday: 0, dayoff: 0, worked_h: 0, late_min: 0, early_min: 0, ot_h: 0, missing: 0, corrected: 0 };
  for (const d of days) {
    const st = String(d.status) as keyof typeof t;
    if (st in t) (t[st] as number)++;
    if (["present", "late", "absent", "leave"].includes(String(d.status))) t.workdays++;
    t.worked_h += Number(d.worked_h) || 0; t.late_min += Number(d.late_min) || 0; t.early_min += Number(d.early_min) || 0; t.ot_h += Number(d.ot_h) || 0;
    if (d.missing) t.missing++; if (d.corrected) t.corrected++;
  }
  t.worked_h = Math.round(t.worked_h * 100) / 100;
  return t;
}
