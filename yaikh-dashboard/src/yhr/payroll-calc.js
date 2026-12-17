/* YHR payroll calculation — shared by Benefit & Deduction Entry and NSSF; offered to Payroll
 * (owned by the Payroll fork). Line items follow the TexLink payslip (Gamini 2026-12-16):
 *   earnings  basic · OT 150% / Sunday 200% / Holiday 200% / Night 200% · attendance bonus ·
 *             seniority · transport & housing · meal · rice · other allowances · one-time bonus ·
 *             retro pay (hours × basic ÷ 208)
 *   deductions absence (days × basic ÷ 26) · late/early (minutes × basic ÷ 208 ÷ 60) · unpaid hours ·
 *             NSSF pension 2% (wage clamped KHR 600,000–1,500,000 from Nov 2026) · tax on salary ·
 *             union fees 1–3 · other deduction · advance paid on the 25th / mid-month advance
 * Inputs: workforce_master person, its benefit profile for the month (from
 * /api/benefit-profiles?month, personal raises already applied), that month's manual
 * adjustments (/api/hr-pay-adjustments) and the exchange rate.
 * Attendance (absent days, late minutes, OT hours) is DEMO data, seeded from the person + month
 * so it is the same every time — the demo has no scan data behind payroll yet.
 */
import { tosKhr } from "../salary-bill/tax-on-salary";

export const BASE_DAYS = 26;
export const BASE_HOURS = 208;
export const DEFAULT_RATE = 4100;
export const NSSF = { floor_khr: 600000, ceiling_khr: 1500000, pension_employee: 0.02, pension_employer: 0.02, occupational_risk: 0.008, health_care: 0.026 };
export const r2 = (n) => Math.round((Number(n) || 0) * 100) / 100;
export const money = (n) => `$${Number(n || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
/** Contributable wage bounds for a month: KHR 600,000–1,500,000 from the November 2026 period
 *  (Prakas 234), KHR 400,000–1,200,000 before. */
export const nssfBounds = (ym) => (!ym || ym >= "2026-11" ? { floor: NSSF.floor_khr, ceiling: NSSF.ceiling_khr } : { floor: 400000, ceiling: 1200000 });
/** NSSF on one month's wage (USD): the contributable wage in KHR clamped to the floor/ceiling,
 *  employee pension 2% (deducted on the payslip) and the employer's 2% + 0.8% + 2.6%. */
export function nssfFor(wageUsd, rate = DEFAULT_RATE, ym = "") {
  const b = nssfBounds(ym);
  const insurable = Math.min(Math.max((Number(wageUsd) || 0) * rate, b.floor), b.ceiling);
  const emp = r2((insurable * NSSF.pension_employee) / rate);
  const pensionEr = r2((insurable * NSSF.pension_employer) / rate);
  const risk = r2((insurable * NSSF.occupational_risk) / rate);
  const health = r2((insurable * NSSF.health_care) / rate);
  return { wage_khr: Math.round(insurable), emp, pension_er: pensionEr, risk, health, er: r2(pensionEr + risk + health), total: r2(emp + pensionEr + risk + health), total_khr: Math.round(insurable * (NSSF.pension_employee + NSSF.pension_employer + NSSF.occupational_risk + NSSF.health_care)) };
}
export const khr = (n) => `៛ ${Math.round(Number(n) || 0).toLocaleString("en-US")}`;

const OT_SECTIONS = ["Sewing", "Cutting", "Finishing", "QC", "Warehouse", "Production", "Maintenance", "Packing", "Shipping"];

function seeded(str) {
  let h = 1779033703 ^ str.length;
  for (let i = 0; i < str.length; i++) { h = Math.imul(h ^ str.charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19); }
  return () => { h = Math.imul(h ^ (h >>> 16), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
}

/** Demo attendance for one person in one month (stable). */
export function demoAttendance(person, ym) {
  const rnd = seeded(`${person.no}|${ym}`);
  const pick = (arr) => arr[Math.floor(rnd() * arr.length)];
  const absent = pick([0, 0, 0, 0, 0, 0, 0.5, 1, 1, 2]);
  const late = pick([0, 0, 0, 0, 5, 12, 20, 35, 60]);
  const early = pick([0, 0, 0, 0, 0, 0, 10, 30]);
  const ot = OT_SECTIONS.includes(person.section) && !["manager", "management", "gm"].includes(person.role);
  return {
    absent_days: absent,
    late_min: late,
    early_min: early,
    ot150_h: ot ? pick([0, 6, 10, 14, 18, 22, 26]) : 0,
    ot_sun_h: ot ? pick([0, 0, 0, 8, 8, 16]) : 0,
    ot_hol_h: ot ? pick([0, 0, 0, 0, 8]) : 0,
    ot_night_h: ot ? pick([0, 0, 0, 0, 0, 4]) : 0,
  };
}

/** The benefit profile in force for each person (latest effective_from), from /api/benefit-profiles items. */
export function latestProfiles(items) {
  const m = new Map();
  (items || []).forEach((x) => { const p = m.get(x.employee_no); if (!p || (x.effective_from || "") > (p.effective_from || "")) m.set(x.employee_no, x); });
  return m;
}

const lastDayOf = (ym) => new Date(Number(ym.slice(0, 4)), Number(ym.slice(5, 7)), 0).getDate();

/** One person's payroll line. period: "advance" (25th, half the basic) | "final" (10th, everything else). */
export function payLine(person, bp, adj, ym, rate = DEFAULT_RATE, period = "final") {
  const a = adj || {};
  const basic = Number(bp?.base_salary_usd || 0);
  const end = `${ym}-${String(lastDayOf(ym)).padStart(2, "0")}`;
  const hire = person.hire_date || "";
  const joinedThisMonth = hire.slice(0, 7) === ym;
  const factor = joinedThisMonth ? (lastDayOf(ym) - Number(hire.slice(8, 10)) + 1) / lastDayOf(ym) : 1;
  const baseDays = r2(BASE_DAYS * factor);
  const daily = basic / BASE_DAYS, hourly = basic / BASE_HOURS;
  const att = a.att || demoAttendance(person, ym); // a.att = the month's scan totals from /api/hr-attendance?payroll= (Payroll passes it)
  const absentDays = Math.min(att.absent_days, baseDays);
  const head = {
    employee_no: person.no, name_en: person.name_en || "", name_kh: person.name_kh || "", sex: person.sex || "",
    dept: person.section || "—", line: person.line || "", position: person.position || "", nationality: person.nationality || "KH",
    nssf_no: person.nssf_no || "", hire_date: hire, contract: basic, daily: r2(daily),
    base_days: baseDays, worked_days: r2(baseDays - absentDays), joined_this_month: joinedThisMonth,
    personal_raise: Array.isArray(bp?.personal_applied) && bp.personal_applied.length > 0,
  };
  if (period === "advance") {
    const adv = joinedThisMonth && Number(hire.slice(8, 10)) > 15 ? 0 : r2(basic * 0.5);
    return { ...head, gross: adv, total_ded: 0, net: adv, net_khr: Math.round(adv * rate), advance_pay: adv };
  }
  const basicPeriod = r2(basic * factor);
  const ot150 = r2(att.ot150_h * hourly * 1.5), otSun = r2(att.ot_sun_h * hourly * 2), otHol = r2(att.ot_hol_h * hourly * 2), otNight = r2(att.ot_night_h * hourly * 2);
  const otPay = r2(ot150 + otSun + otHol + otNight);
  const attBonus = absentDays === 0 && att.late_min < 30 ? Number(bp?.attendance_bonus_usd || 0) : 0;
  const allow = {
    att_bonus: attBonus,
    seniority: Number(bp?.seniority_usd || 0),
    transport: Number(bp?.transport_usd || 0),
    meal: Number(bp?.meal_usd || 0),
    rice: Number(bp?.rice_allowance_usd || 0),
    other_allow: Number(bp?.other_usd || 0),
  };
  const allowTotal = r2(Object.values(allow).reduce((s, v) => s + v, 0));
  const bonus = Number(a.one_time_bonus || 0);
  const incentive = r2(Number(a.incentive_usd || 0)); // released / paid incentives (/api/hr-incentives?payroll=)
  const retro = r2(Number(a.retro_hours || 0) * hourly);
  const gross = r2(basicPeriod + otPay + allowTotal + bonus + incentive + retro);
  // Scan attendance (Payroll passes a.ded_h_confirmed): late / early-out / not-paid pass time is deducted only
  // as the hours HR confirmed in the Attendance Hub — those hours already include absent days, so no separate
  // absence deduction then. Not confirmed yet (null) → no late/early deduction, absent days as before.
  const scan = a.ded_h_confirmed !== undefined;
  const confH = scan && a.ded_h_confirmed !== null ? Number(a.ded_h_confirmed) || 0 : null;
  const absenceDed = confH !== null ? 0 : r2(absentDays * daily);
  const lateDed = confH !== null ? r2(confH * hourly) : scan ? 0 : r2(((att.late_min + att.early_min) / 60) * hourly);
  const unpaidDed = r2(Number(a.unpaid_hours || 0) * hourly);
  const wageKhr = (gross - absenceDed - lateDed - unpaidDed) * rate;
  const ns = nssfFor(wageKhr / rate, rate, ym);
  const insurable = ns.wage_khr, nssfEmp = ns.emp, nssfEr = ns.er;
  const taxKhr = tosKhr(Math.max(0, wageKhr - nssfEmp * rate), 0);
  const tos = r2(taxKhr / rate);
  const unions = r2(Number(a.union_fee_1 || 0) + Number(a.union_fee_2 || 0) + Number(a.union_fee_3 || 0));
  const otherDed = Number(a.other_deduction || 0);
  const advance = r2((joinedThisMonth && Number(hire.slice(8, 10)) > 15 ? 0 : basic * 0.5) + Number(a.mid_advance || 0));
  const totalDed = r2(absenceDed + lateDed + unpaidDed + nssfEmp + tos + unions + otherDed);
  const net = r2(gross - totalDed - advance);
  return {
    ...head, basic: basicPeriod,
    late_min: att.late_min, early_min: att.early_min, absent_days: absentDays,
    ot150_h: att.ot150_h, ot_sun_h: att.ot_sun_h, ot_hol_h: att.ot_hol_h, ot_night_h: att.ot_night_h,
    ot150, ot_sun: otSun, ot_hol: otHol, ot_night: otNight, ot_pay: otPay,
    ...allow, allow_total: allowTotal, one_time_bonus: bonus, incentive, retro_hours: Number(a.retro_hours || 0), retro_pay: retro,
    att_confirm: scan ? (confH !== null ? "confirmed" : "awaiting") : "", ded_h_confirmed: confH, possible_ded_h: scan ? Number(a.possible_ded_h || 0) : null,
    gross, absence_ded: absenceDed, late_ded: lateDed, unpaid_hours: Number(a.unpaid_hours || 0), unpaid_ded: unpaidDed,
    nssf_wage_khr: Math.round(insurable), nssf_emp: nssfEmp, nssf_er: nssfEr, tos, tos_khr: Math.round(taxKhr),
    union_fee_1: Number(a.union_fee_1 || 0), union_fee_2: Number(a.union_fee_2 || 0), union_fee_3: Number(a.union_fee_3 || 0), union_fees: unions,
    other_ded: otherDed, total_ded: totalDed, advance, mid_advance: Number(a.mid_advance || 0), net, net_khr: Math.round(net * rate),
    note: a.note || "", until: end,
  };
}

export function totalsOf(lines) {
  const keys = ["gross", "ot_pay", "allow_total", "total_ded", "advance", "net", "nssf_emp", "nssf_er", "tos", "absence_ded", "late_ded"];
  const t = Object.fromEntries(keys.map((k) => [k, 0]));
  lines.forEach((l) => keys.forEach((k) => { t[k] += Number(l[k] || 0); }));
  Object.keys(t).forEach((k) => { t[k] = r2(t[k]); });
  t.people = lines.length;
  return t;
}

/** Everyone to pay in a month: active staff hired by month end, with their profile + adjustments. */
export async function buildLines(ym, period, rate) {
  const [wf, bp, adj] = await Promise.all([
    fetch("/api/workforce-master?status=active").then((r) => r.json()),
    fetch(`/api/benefit-profiles?month=${ym}`).then((r) => r.json()),
    fetch(`/api/hr-pay-adjustments?ym=${ym}`).then((r) => r.json()),
  ]);
  if (!wf?.ok || !bp?.ok || !adj?.ok) throw new Error("Could not load staff, benefit profiles or adjustments.");
  const prof = latestProfiles(bp.items);
  const adjBy = new Map((adj.items || []).map((x) => [x.employee_no, x]));
  const end = `${ym}-${String(lastDayOf(ym)).padStart(2, "0")}`;
  return (wf.items || [])
    .filter((p) => p.status === "active" && (!p.hire_date || p.hire_date <= end) && prof.get(p.no))
    .sort((a, b) => String(a.section).localeCompare(String(b.section)) || String(a.line || "").localeCompare(String(b.line || "")) || String(a.name_en).localeCompare(String(b.name_en)))
    .map((p) => payLine(p, prof.get(p.no), adjBy.get(p.no), ym, rate, period));
}
