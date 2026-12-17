/* YHR Leave — apply, approve, record (Gamini 2026-12-16). Demo company TEST FACTORY CO LTD, fake people only.
 *
 * Mongo `hr_leave_requests`, one record per application:
 *   { no: LV-YYYY-NNNN, employee_no, name_en, name_kh, sex, department, line, position,
 *     type, from, to, half_day: null|"am"|"pm", days, reason, attachment?: { name, size, kind },
 *     status: pending_supervisor | pending_hr | approved | rejected | cancelled,
 *     chain: [{ step: "employee"|"supervisor"|"hr", role, by, at, action, note }],
 *     supervisor: { no, name }, demo, createdAt, updatedAt }
 * Mongo `hr_leave_balances`, one per person per year: { employee_no, year, opening_annual_used, opening_sick_used, note }
 *   (leave taken before the requests in hr_leave_requests began — the demo seeds Jan–Aug 2026 as one lump).
 *
 * Cambodia Labour Law (1997) — summary used by the demo; HR should check before going live:
 *   Annual leave  Art. 166–167: 1.5 working days per month of continuous service = 18 days a year,
 *                 plus 1 day for every 3 years of seniority. Public holidays and sick days do not count as annual leave.
 *   Special leave Art. 171: up to 7 days for events directly affecting the family (wedding, birth, death);
 *                 may be deducted from annual leave (Prakas on special leave 267/2001).
 *   Sick leave    Art. 71–72: up to 6 months with a medical certificate, the job is kept; pay follows company
 *                 policy / Ministry guidance (the demo pays it, certificate required).
 *   Maternity     Art. 182–183: 90 days; half wage from the employer after 1 year of service; NSSF maternity
 *                 allowance on top (to confirm the current rate with NSSF).
 *   Unpaid leave  by agreement; deduction = basic ÷ working days in the month × unpaid days.
 * Sources: Labour Law 1997 via Better Work Cambodian Labour Law Guide 2020
 *   (betterwork.org/wp-content/uploads/Cambodian-Labour-Law-Guide_FINAL-2020_16-07-2020.pdf),
 *   wageindicator.org/en-kh/work-in-cambodia/labour-law (annual leave, sick leave, maternity).
 * Working week: Mon–Sat (48 h), Sunday off; public holidays from the shared YHR holiday list.
 */
import { HR_HOLIDAYS } from "@/lib/hr-holidays";

export const LEAVES = "hr_leave_requests";
export const BALANCES = "hr_leave_balances";

export type LeaveType = { key: string; en: string; km: string; zh: string; paid: boolean; cert?: boolean; max?: number; law: string; color: string };

export const LEAVE_TYPES: LeaveType[] = [
  { key: "annual", en: "Annual leave", km: "ច្បាប់ប្រចាំឆ្នាំ", zh: "年假", paid: true, law: "Art. 166–167 · 18 days/yr + 1 per 3 yrs", color: "indigo" },
  { key: "sick", en: "Sick leave", km: "ច្បាប់ឈឺ", zh: "病假", paid: true, cert: true, law: "Art. 71–72 · medical certificate", color: "amber" },
  { key: "special", en: "Special leave (family)", km: "ច្បាប់ពិសេស (គ្រួសារ)", zh: "特别假（家事）", paid: true, max: 7, law: "Art. 171 · up to 7 days", color: "violet" },
  { key: "maternity", en: "Maternity leave", km: "ច្បាប់សម្រាលកូន", zh: "产假", paid: true, cert: true, max: 90, law: "Art. 182–183 · 90 days", color: "pink" },
  { key: "unpaid", en: "Unpaid leave", km: "ច្បាប់គ្មានប្រាក់ឈ្នួល", zh: "无薪假", paid: false, law: "By agreement · pay deducted", color: "rose" },
];
export const TYPE_KEYS = LEAVE_TYPES.map((t) => t.key);

export const STATUSES = ["pending_supervisor", "pending_hr", "approved", "rejected", "cancelled"] as const;
export type Status = (typeof STATUSES)[number];

const D = (s: string) => Date.parse(`${s}T00:00:00Z`);
export const iso = (t: number) => new Date(t).toISOString().slice(0, 10);
export const addDays = (s: string, n: number) => iso(D(s) + n * 864e5);

export type Holiday = { date: string; en: string; km?: string; to_confirm?: boolean };
export const HOLIDAYS: Holiday[] = HR_HOLIDAYS.map((h) => ({ date: h.date, en: h.en, km: h.km, to_confirm: !!h.to_confirm }));
const HOLI = new Set(HOLIDAYS.map((h) => h.date));
export const isHolidayDate = (s: string) => HOLI.has(s);
export const isSunday = (s: string) => new Date(D(s)).getUTCDay() === 0;
export const isWorkday = (s: string) => !isSunday(s) && !HOLI.has(s);

/** Working days (Mon–Sat, not a public holiday) from..to inclusive; half day = 0.5. */
export function leaveDays(from: string, to: string, half_day?: string | null): number {
  if (half_day) return isWorkday(from) ? 0.5 : 0;
  let n = 0;
  for (let t = D(from); t <= D(to); t += 864e5) if (isWorkday(iso(t))) n++;
  return n;
}
export function workingDaysInMonth(ym: string): number {
  const [y, m] = ym.split("-").map(Number);
  const last = new Date(Date.UTC(y, m, 0)).getUTCDate();
  return leaveDays(`${ym}-01`, `${ym}-${String(last).padStart(2, "0")}`);
}
/** Working days of [from,to] that fall inside the month ym (half day counts 0.5). */
export function daysInMonth(r: { from: string; to: string; half_day?: string | null }, ym: string): { days: number; dates: string[] } {
  const dates: string[] = [];
  for (let t = D(r.from); t <= D(r.to); t += 864e5) { const s = iso(t); if (s.startsWith(ym) && isWorkday(s)) dates.push(s); }
  return { days: r.half_day ? (dates.length ? 0.5 : 0) : dates.length, dates };
}

/** Annual leave entitlement for a calendar year: 1.5/month of service in that year (max 18) + 1 day per full 3 years. */
export function annualEntitlement(hire: string | undefined | null, year: number, today: string) {
  const start = `${year}-01-01`; const end = `${year}-12-31`;
  if (!hire || hire > end) return { entitled: 0, accrued: 0, seniority_extra: 0, years: 0 };
  const from = hire > start ? hire : start;
  const months = (s: string, e: string) => Math.max(0, (Number(e.slice(0, 4)) - Number(s.slice(0, 4))) * 12 + Number(e.slice(5, 7)) - Number(s.slice(5, 7)) + (Number(e.slice(8, 10)) >= Number(s.slice(8, 10)) ? 1 : 0));
  const yearsAtEnd = Math.floor((D(end) - D(hire)) / (365.25 * 864e5));
  const seniority_extra = Math.floor(yearsAtEnd / 3);
  const entitled = Math.min(18, 1.5 * months(from, end)) + seniority_extra;
  const upto = today < end ? today : end;
  const accrued = upto < from ? 0 : Math.min(18, 1.5 * Math.max(0, months(from, upto) - 1)) + (today >= end ? seniority_extra : 0);
  return { entitled, accrued, seniority_extra, years: Math.max(0, Math.floor((D(upto) - D(hire)) / (365.25 * 864e5))) };
}

export const label = (k: string) => LEAVE_TYPES.find((t) => t.key === k)?.en || k;

/* ---------------- demo seed (fake people from workforce_master) ---------------- */
type P = { no: string; name_en?: string; name_kh?: string; sex?: string; section?: string; line?: string | null; position?: string | null; hire_date?: string };

function rng(seed: string) {
  let h = 2166136261;
  for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => { h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
}
const SUP = /(supervisor|manager|head|leader|chief)/i;

/** The approver for a person: a supervisor/manager in the same department (not themself), else the GM. */
export function supervisorFor(p: P, all: P[]): { no: string; name: string } | null {
  const same = all.filter((q) => q.no !== p.no && q.section === p.section && SUP.test(q.position || ""));
  const pick = same.find((q) => q.line && q.line === p.line) || same.find((q) => /manager|head/i.test(q.position || "")) || same[0]
    || all.find((q) => q.no !== p.no && /general manager/i.test(q.position || ""));
  return pick ? { no: pick.no, name: pick.name_en || pick.no } : null;
}

const REASONS: Record<string, string[]> = {
  annual: ["Visit family in the province", "Personal matters", "Rest day after peak season", "Wedding of a relative (travel)", "Children's school meeting"],
  sick: ["Fever, clinic visit", "Stomach illness", "Flu", "Dental treatment", "Back pain, doctor's advice"],
  special: ["Sister's wedding", "Death in the family", "Wife gave birth", "Father in hospital"],
  unpaid: ["Harvest at home village", "Family emergency, no annual leave left", "Personal travel", "Moving house"],
  maternity: ["Maternity leave — expected delivery"],
};

export function seedLeave(people: P[], today: string, startSeq = 0, all: P[] = people): { requests: Record<string, unknown>[]; balances: Record<string, unknown>[] } {
  const start = addDays(today, -92); const end = addDays(today, 46);
  const requests: Record<string, unknown>[] = []; const balances: Record<string, unknown>[] = [];
  const year = Number(today.slice(0, 4));
  let seq = startSeq;
  const now = new Date();
  const sorted = [...people].sort((a, b) => a.no.localeCompare(b.no));
  let maternityLeft = 2;
  const hrName = all.find((q) => q.section === "HR")?.name_en || "HR officer";
  for (const p of sorted) {
    if (!p.hire_date || p.hire_date > today) continue;
    const r = rng(`leave:${p.no}`);
    const sup = supervisorFor(p, all);
    if (p.hire_date < `${year}-01-01`) balances.push({ employee_no: p.no, year, opening_annual_used: Math.floor(r() * 9), opening_sick_used: r() < 0.4 ? 1 + Math.floor(r() * 3) : 0, note: "Leave taken Jan–Aug before the system (demo)", demo: true });
    const n = Math.floor(r() * 4.2); // 0..4 requests
    let cursor = p.hire_date > start ? p.hire_date : start;
    const want: string[] = [];
    if (p.sex === "F" && maternityLeft > 0 && r() < 0.03) { want.push("maternity"); maternityLeft--; }
    for (let i = 0; i < n; i++) { const x = r(); want.push(x < 0.45 ? "annual" : x < 0.7 ? "sick" : x < 0.8 ? "special" : "unpaid"); }
    for (const type of want) {
      cursor = addDays(cursor, 3 + Math.floor(r() * 30));
      while (!isWorkday(cursor)) cursor = addDays(cursor, 1);
      if (cursor > end) break;
      const len = type === "maternity" ? 90 : type === "sick" ? 1 + Math.floor(r() * 2) : type === "special" ? 1 + Math.floor(r() * 3) : type === "unpaid" ? 1 + Math.floor(r() * 3) : 1 + Math.floor(r() * 4);
      const half = type !== "maternity" && len === 1 && r() < 0.2 ? (r() < 0.5 ? "am" : "pm") : null;
      let to = cursor; let k = 1;
      while (k < len) { to = addDays(to, 1); if (type === "maternity" || isWorkday(to)) k++; }
      const from = cursor; cursor = to;
      const past = to < today; const future = from > today;
      const roll = r();
      let status: Status = "approved";
      if (future) status = roll < 0.35 ? "pending_supervisor" : roll < 0.6 ? "pending_hr" : roll < 0.95 ? "approved" : "rejected";
      else if (past) status = roll < 0.08 ? "rejected" : roll < 0.11 ? "cancelled" : "approved";
      else status = "approved";
      if (type === "maternity") status = "approved";
      const asked = addDays(from, -(type === "sick" ? 0 : 3 + Math.floor(r() * 10)));
      const applied = asked < today ? asked : addDays(today, -1 - Math.floor(r() * 3));
      const at = (s: string, h: number) => `${s}T0${h}:${String(10 + Math.floor(r() * 49))}:00+07:00`;
      const chain: Record<string, unknown>[] = [{ step: "employee", role: "Employee", by: p.name_en, at: at(applied, 7), action: "applied" }];
      const supName = sup?.name || "Department head";
      if (status !== "pending_supervisor" && status !== "cancelled") chain.push({ step: "supervisor", role: "Supervisor / head", by: supName, at: at(applied <= today ? addDays(applied, 1) : applied, 8), action: status === "rejected" && roll < 0.05 ? "rejected" : "approved", ...(status === "rejected" && roll < 0.05 ? { note: "Line short-staffed that week" } : {}) });
      if (status === "approved" || (status === "rejected" && chain.at(-1)?.action === "approved")) chain.push({ step: "hr", role: "HR", by: hrName, at: at(applied <= today ? addDays(applied, 2) : applied, 9), action: status === "approved" ? "recorded" : "rejected", ...(status === "rejected" ? { note: type === "unpaid" ? "Peak shipment week — please choose other dates" : "No certificate attached" } : {}) });
      if (status === "cancelled") chain.push({ step: "employee", role: "Employee", by: p.name_en, at: at(applied, 9), action: "cancelled" });
      const reasons = REASONS[type];
      seq++;
      requests.push({
        no: `LV-${from.slice(0, 4)}-${String(seq).padStart(4, "0")}`, employee_no: p.no, name_en: p.name_en, name_kh: p.name_kh, sex: p.sex,
        department: p.section || "Other", line: p.line || null, position: p.position || null,
        type, from, to, half_day: half, days: type === "maternity" ? 90 : leaveDays(from, to, half),
        reason: reasons[Math.floor(r() * reasons.length)],
        attachment: (type === "sick" || type === "maternity") && r() < 0.85 ? { name: type === "sick" ? "medical-certificate.jpg" : "doctor-letter.pdf", size: 180000 + Math.floor(r() * 400000), kind: "certificate" } : null,
        status, chain, supervisor: sup, demo: true, createdAt: now, updatedAt: now,
      });
    }
  }
  return { requests, balances };
}
