/* YHR → Resign Payment (Gamini 2026-12-17): the final payment for everyone on the
 * Resign list (hr_resignations). One record per leaver in Mongo `hr_resign_payments`:
 *
 *   { no: RP-YYYY-NNN (same number as the RS- record), resign_no, employee_no, name_en, name_kh, sex,
 *     department, line, position, type, reason, join_date, last_day, tenure_days,
 *     contract_type: udc|fdc|probation, contract_source: "contract"|"assumed",
 *     monthly_wage, wage_source: "personal"|"title"|"default", daily,
 *     breakdown: { final_days, final_salary, al_days, al_pay, seniority_days, seniority, notice_days, notice_pay,
 *                  other, other_note, deductions, deduction_note },
 *     total, status: pending|approved|paid, approved_at, approved_by, paid_date,
 *     notes[], to_confirm[], computed_at, demo, createdAt, updatedAt }
 *
 * Payroll reads the paid ones by month: GET /api/hr-resign-payments?paid_month=YYYY-MM.
 *
 * Cambodian rules used (TRAINING FIGURES for TEST FACTORY CO LTD — HR / the tax agent must confirm):
 *  1 Final salary: wage for the working days (Mon–Sat, not public holidays) worked in the last month.
 *    Daily rate = monthly wage ÷ 26 (to confirm).
 *  2 Unused annual leave: 1.5 days per month of service (+1 day per 3 years), not taken in the leaving year,
 *    paid out on leaving — Labour Law Art. 166–167.
 *  3 Seniority indemnity (UDC): 15 days' wages a year, paid in June and December (Law amending the Labour
 *    Law 2018, Prakas 443/18). On leaving we pay the share for the months since the last June/December
 *    payment. For a resignation this is not clear in the law (DFDL) → to confirm. A worker who resigns
 *    loses unpaid pre-2019 back pay (Tilleke & Gibbins); terminated workers keep it (max 6 months' wages).
 *  4 FDC severance: at least 5% of the wages paid over the contract, when the contract ends or is not renewed
 *    — Labour Law Art. 73.
 *  5 Notice: an employer that ends a UDC without notice pays the notice period instead — 7 days (≤6 months'
 *    service), 15 days (6 months–2 years), 1 month (2–5 years), 2 months (5–10 years, to confirm),
 *    3 months (10+ years, to confirm) — Art. 75. FDC not renewed: 10 days' notice if the contract is over
 *    6 months, 15 days if over a year (WageIndicator). Workers who resign or abandon: no notice pay.
 */
import { annualEntitlement, isWorkday } from "@/lib/hr-leave";

export const RESIGN_PAYS = "hr_resign_payments";
export const PAY_STATUSES = ["pending", "approved", "paid"] as const;

export const RULES = [
  { key: "final_salary", en: "Final salary", km: "ប្រាក់ខែថ្ងៃចុងក្រោយ", zh: "最后工资", rule: "Working days worked in the last month × daily rate (monthly ÷ 26).", to_confirm: "Daily rate ÷ 26" },
  { key: "al_pay", en: "Unused annual leave", km: "ច្បាប់ប្រចាំឆ្នាំមិនទាន់ប្រើ", zh: "未休年假", rule: "1.5 days per month of service in the leaving year (+1 per 3 years) minus leave taken × daily rate. Art. 166–167.", to_confirm: "" },
  { key: "seniority", en: "Seniority indemnity", km: "ប្រាក់បំណាច់អតីតភាព", zh: "工龄补偿", rule: "UDC: 15 days' wages a year, paid June and December; on leaving, the share since the last payment. FDC: 5% of wages over the contract (Art. 73). Prakas 443/18.", to_confirm: "Share for a worker who resigns; garment back pay (pre-2019)" },
  { key: "notice_pay", en: "Notice pay", km: "ប្រាក់ជំនួសការជូនដំណឹង", zh: "代通知金", rule: "Only when the employer ends the job without notice: 7 d / 15 d / 1 mo / 2 mo / 3 mo by service (Art. 75). FDC not renewed: 10 or 15 days.", to_confirm: "2- and 3-month tiers for 5+ years" },
  { key: "other", en: "Other", km: "ផ្សេងៗ", zh: "其他", rule: "Pro-rata attendance bonus, OT not yet paid, etc. — entered by HR.", to_confirm: "" },
  { key: "deductions", en: "Deductions", km: "ការកាត់", zh: "扣款", rule: "Salary advance, uniform / ID card not returned, loan — entered by HR.", to_confirm: "" },
];

export const SOURCES = [
  { name: "DFDL — Seniority payments & wage payments (Prakas 443/18)", url: "https://www.dfdl.com/insights/legal-and-tax-updates/cambodia-legal-alert-provision-of-seniority-payments-wage-payments/" },
  { name: "Tilleke & Gibbins — Implementing guidelines for the labour law amendments (back pay, resignation)", url: "https://www.tilleke.com/insights/cambodia-implementing-guidelines-provide-new-details-labor-law-amendments/" },
  { name: "Deloitte — Seniority indemnity payment", url: "https://www.deloitte.com/content/dam/Deloitte/kh/Documents/tax/kh-tax-seniority-indemnity-pmt.pdf" },
  { name: "WageIndicator — Notice and severance (Art. 73–86)", url: "https://wageindicator.org/en-kh/work-in-cambodia/labour-law/contracts-and-dismissals/notice-and-severance" },
  { name: "Tilleke & Gibbins — Compensation due on contract termination (2024 notification)", url: "https://www.tilleke.com/insights/cambodia-clarifies-compensation-due-for-employment-contract-termination/" },
];
export const LAST_CHECKED = "2026-12-17";

const r2 = (n: number) => Math.round(n * 100) / 100;
const D = (s: string) => Date.parse(`${s}T00:00:00Z`);
const iso = (t: number) => new Date(t).toISOString().slice(0, 10);

/** Working days (Mon–Sat, not public holidays) from `from` to `to`, both included. */
export function workdays(from: string, to: string): number {
  let n = 0;
  for (let t = D(from); t <= D(to); t += 864e5) if (isWorkday(iso(t))) n++;
  return n;
}

/** Notice days an employer owes when ending a UDC (Art. 75). */
export function noticeDaysUdc(tenureDays: number): number {
  if (tenureDays <= 183) return 7;
  if (tenureDays <= 730) return 15;
  if (tenureDays <= 1826) return 30;
  if (tenureDays <= 3652) return 60;
  return 90;
}

export type PayInput = {
  type: string; reason?: string; notice_given?: boolean;
  join_date?: string | null; last_day: string; tenure_days?: number | null;
  contract_type: "udc" | "fdc" | "probation"; contract_start?: string | null;
  monthly: number; leave_used: number;
};

export function computePay(i: PayInput) {
  const notes: string[] = [];
  const to_confirm: string[] = [];
  const daily = r2(i.monthly / 26);
  const join = i.join_date || i.last_day;
  const tenure = i.tenure_days ?? Math.max(0, Math.round((D(i.last_day) - D(join)) / 864e5));

  // 1 final salary
  const monthStart = `${i.last_day.slice(0, 7)}-01`;
  const final_days = workdays(join > monthStart ? join : monthStart, i.last_day);
  const final_salary = r2(Math.min(i.monthly, final_days * daily));

  // 2 unused annual leave
  const year = Number(i.last_day.slice(0, 4));
  const ent = annualEntitlement(join, year, i.last_day);
  const al_days = Math.max(0, Math.floor((ent.accrued - i.leave_used) * 2) / 2);
  const al_pay = r2(al_days * daily);

  // 3 seniority / FDC severance
  let seniority_days = 0, seniority = 0;
  if (i.contract_type === "udc") {
    if (i.type === "abandoned") {
      to_confirm.push("Abandoned job: no seniority share paid — confirm with HR.");
    } else {
      const half = Number(i.last_day.slice(5, 7)) <= 6 ? `${year}-01-01` : `${year}-07-01`;
      const from = join > half ? join : half;
      const days = Math.max(0, (D(i.last_day) - D(from)) / 864e5 + 1);
      seniority_days = Math.round(((15 * days) / 365) * 10) / 10;
      seniority = r2(seniority_days * daily);
      notes.push(`Seniority share since ${from}: ${seniority_days} days (15 days a year).`);
      if (i.type === "resigned") to_confirm.push("Seniority share for a worker who resigns (law unclear — DFDL).");
      if (join < "2019-01-01") {
        if (i.type === "terminated") { to_confirm.push("Pre-2019 seniority back pay still owed (max 6 months' wages) — add under Other."); }
        else notes.push("Pre-2019 seniority back pay not due on resignation (Tilleke & Gibbins).");
      }
    }
  } else if (i.contract_type === "fdc") {
    if (["contract_ended", "not_renewed", "terminated"].includes(i.type)) {
      const start = i.contract_start && i.contract_start > join ? i.contract_start : join;
      const months = Math.min(24, Math.max(0, (D(i.last_day) - D(start)) / (30.44 * 864e5)));
      seniority = r2(0.05 * i.monthly * months);
      notes.push(`FDC severance 5% of wages over ${months.toFixed(1)} months (Art. 73).`);
      if (i.type === "terminated") to_confirm.push("FDC ended early by the employer: wages to the contract end may also be due (Art. 73).");
    } else {
      notes.push("FDC left early by the worker: no 5% severance.");
      to_confirm.push("Worker breaking an FDC early: confirm no severance and no damages.");
    }
  } else {
    notes.push("Probation: no seniority or notice.");
  }

  // 5 notice pay
  let notice_days = 0;
  if (!i.notice_given) {
    if (i.type === "terminated" && i.contract_type === "udc") notice_days = noticeDaysUdc(tenure);
    if (i.type === "not_renewed" && i.contract_type === "fdc" && tenure > 183) notice_days = tenure > 365 ? 15 : 10;
  }
  if (notice_days >= 60) to_confirm.push(`${notice_days / 30}-month notice tier — sources differ, confirm with Art. 75.`);
  const notice_pay = r2((i.monthly * notice_days) / 30);
  if (notice_days) notes.push(`No notice given by the employer: ${notice_days} days' wages instead.`);
  if (i.type === "resigned" && !i.notice_given) notes.push("Resigned without notice: no notice pay to the worker.");

  notes.unshift(`Daily rate ${daily} = monthly ${r2(i.monthly)} ÷ 26.`);
  to_confirm.unshift("Daily rate ÷ 26.");
  return { daily, final_days, final_salary, al_days, al_pay, seniority_days, seniority, notice_days, notice_pay, notes, to_confirm };
}

export const totalOf = (b: { final_salary: number; al_pay: number; seniority: number; notice_pay: number; other?: number; deductions?: number }) =>
  r2(b.final_salary + b.al_pay + b.seniority + b.notice_pay + Number(b.other || 0) - Number(b.deductions || 0));
