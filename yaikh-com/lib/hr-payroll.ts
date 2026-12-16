/* YHR pay inputs shared by Benefit & Deduction Entry and NSSF (Gamini 2026-12-16),
 * modelled on the TexLink HR admin with its bugs left out.
 *
 * Mongo `hr_pay_adjustments`, one per person per month (Benefit & Deduction Entry →
 *   Manual adjustments): { ym, employee_no, one_time_bonus, retro_hours, mid_advance,
 *   other_deduction, unpaid_hours, union_fee_1..3, note, by, updatedAt }
 * Mongo `hr_nssf_months`, one per month (NSSF → Monthly contributions):
 *   { ym, status: pending|paid, paid_at?, receipt?, by?, updatedAt }
 * The payroll lines themselves are calculated in yaikh-dashboard/src/yhr/payroll-calc.js.
 */
export const ADJUSTMENTS = "hr_pay_adjustments";
export const NSSF_MONTHS = "hr_nssf_months";

/** NSSF (Cambodia). Contributable wage floor/ceiling from the November 2026 contribution
 *  period: Prakas 234 (19 Oct 2026) + NSSF notification 3135/26 — KHR 600,000 – 1,500,000
 *  (was 400,000 – 1,200,000). Pension 4% (2% employer + 2% employee) until Oct 2027 (then 8%).
 *  Occupational risk 0.8% and health care 2.6% are employer only. Filed by the 15th. */
export const NSSF = {
  floor_khr: 600_000,
  ceiling_khr: 1_500_000,
  pension_employee: 0.02,
  pension_employer: 0.02,
  occupational_risk: 0.008,
  health_care: 0.026,
  checked: "2026-12-16",
};

export const ADJ_FIELDS = ["one_time_bonus", "retro_hours", "mid_advance", "other_deduction", "unpaid_hours", "union_fee_1", "union_fee_2", "union_fee_3"] as const;
