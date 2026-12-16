// TOS — Tax on Salary (Cambodia) rules. The TOS page itself is ./tos-bill.js (Gamini 2026-12-17).
// Payroll (yhr/payroll-calc.js), Monthly salary and the payslip import tosKhr from here, so the scale lives in one place.
//
// Resident monthly scale (KHR), Law on Taxation + Instruction 017 MEF (27 Dec 2022):
//   0 – 1,500,000 → 0% · 1,500,001 – 2,000,000 → 5% · 2,000,001 – 8,500,000 → 10% · 8,500,001 – 12,500,000 → 15% · above → 20%
// Allowance KHR 150,000 a month for a non-working spouse and each minor / dependent child. Non-residents: flat 20%.
// Source: PwC Worldwide Tax Summaries — Cambodia, Taxes on personal income
//         (https://taxsummaries.pwc.com/cambodia/individual/taxes-on-personal-income); KPMG Cambodia TU on Instruction 017.

export const BANDS = [
  [1500000, 0],
  [2000000, 0.05],
  [8500000, 0.1],
  [12500000, 0.15],
  [Infinity, 0.2],
];
export const DEPENDANT_KHR = 150000; // per dependent spouse / child, per month
export const NON_RESIDENT_RATE = 0.2;
export const THRESHOLD_KHR = 1500000;

export function tosKhr(grossKhr, dependants = 0) {
  const base = Math.max(0, grossKhr - dependants * DEPENDANT_KHR);
  let tax = 0;
  let lower = 0;
  for (const [upper, rate] of BANDS) {
    if (base > lower) tax += (Math.min(base, upper) - lower) * rate;
    lower = upper;
  }
  return Math.round(tax / 100) * 100; // to the nearest 100 riel
}

/** Highest band a taxable base reaches: { rate, label }. */
export function bandOf(baseKhr) {
  let lower = 0;
  for (const [upper, rate] of BANDS) {
    if (baseKhr <= upper) return { rate, label: rate === 0 ? "0% (≤ 1.5M)" : `${rate * 100}%`, lower, upper };
    lower = upper;
  }
  return { rate: 0.2, label: "20%", lower: 12500000, upper: Infinity };
}
