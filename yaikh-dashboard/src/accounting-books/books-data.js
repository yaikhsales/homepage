/* Books & Tax Reports — TEST FACTORY CO., LTD. (fake demo company), November 2026.
 * Every figure that also lives elsewhere in the demo is taken from there, so the reports tie out:
 *   • payroll  = the November YHR payroll bills (Salary Bill / i Accounting · HR·Salary Bill):
 *                SAL-2026-11-D1 $26,200 · SAL-2026-11-D2 $46,754.50 · SAL-2026-11-IN $51,447.87 → net $124,402.37
 *   • ToS      = D2 $306.76 + IN $2,596.47 = $2,903.23 = TX-2026-002 (i Accounting · Tax & Accounting)
 *   • VAT      = output $6,245 − input $1,385 = $4,860 = TX-2026-001
 *   • ToI 1%   = 1% × turnover $474,750 = $4,747.50 = TX-2026-003
 *   • WHT 10%  = 10% × rent $4,500 = $450 = TX-2026-004
 *   • rent / electricity / repairs / bank interest = vouchers AV-2026-003 / AV-2026-002 / SR-2026-006 / AV-2026-012
 *   • receivables include INV-2026-118 Nordic Basics (demo) $48,250 and INV-2026-112 Bluewave Retail (demo) $36,410
 *     (both received in December: AV-2026-010 / AV-2026-011).
 * The P&L, Balance Sheet and Trial Balance are built from ONE account list, so they always agree. */

export const PERIOD = { label: "November 2026", km: "ខែវិច្ឆិកា ២០២៦", end: "30 Nov 2026" };
export const COMPANY = "TEST FACTORY CO., LTD.";

const r2 = (n) => Math.round(n * 100) / 100;

/* ---- payroll (ToS summary) ---- */
export const PAYROLL = [
  { no: "SAL-2026-11-D1", what: "Direct payroll · Payment 1 (advance, 22 Nov)", people: 267, net: 26200, nssf: 0, tos: 0, paid: "Paid 22 Nov" },
  { no: "SAL-2026-11-D2", what: "Direct payroll · Payment 2 (balance, 6 Dec)", people: 267, net: 46754.5, nssf: 1409.94, tos: 306.76, paid: "Accrued at 30 Nov · paid 6 Dec" },
  { no: "SAL-2026-11-IN", what: "Indirect payroll · monthly (6 Dec)", people: 81, net: 51447.87, nssf: 543.23, tos: 2596.47, paid: "Accrued at 30 Nov · paid 6 Dec" },
].map((p) => ({ ...p, gross: r2(p.net + p.nssf + p.tos) }));
const sum = (xs, k) => r2(xs.reduce((n, x) => n + (k ? x[k] : x), 0));
export const PAYROLL_TOTAL = { net: sum(PAYROLL, "net"), nssf: sum(PAYROLL, "nssf"), tos: sum(PAYROLL, "tos"), gross: sum(PAYROLL, "gross") };
const directGross = r2(PAYROLL[0].gross + PAYROLL[1].gross);
const indirectGross = PAYROLL[2].gross;
const accruedSalaries = r2(PAYROLL[1].net + PAYROLL[2].net);

/* ---- VAT ---- */
export const VAT = {
  sales: [
    { what: "Export sales (0%)", base: 412300, rate: 0 },
    { what: "Local taxable sales (10%)", base: 62450, rate: 0.1 },
  ],
  purchases: [
    { what: "Local taxable purchases — fabric, trims, thread (10%)", base: 13850, rate: 0.1 },
  ],
  ref: "TX-2026-001",
};
VAT.output = sum(VAT.sales.map((s) => s.base * s.rate));
VAT.input = sum(VAT.purchases.map((s) => s.base * s.rate));
VAT.payable = r2(VAT.output - VAT.input);
export const TURNOVER = sum(VAT.sales, "base");
export const TOI_PREPAY = r2(TURNOVER * 0.01);
export const RENT = 4500;
export const WHT_RENT = r2(RENT * 0.1);

/* ---- one account list: type A asset · C contra-asset · L liability · E equity · R revenue · X expense ---- */
const ACC = [
  // revenue
  { code: "4000", name: "Sales — export", type: "R", amount: VAT.sales[0].base },
  { code: "4010", name: "Sales — local", type: "R", amount: VAT.sales[1].base },
  { code: "4900", name: "Bank interest", type: "R", other: true, amount: 18.6, ref: "AV-2026-012" },
  // cost of sales
  { code: "5000", name: "Raw materials used (fabric, trims, thread)", type: "X", cos: true, amount: 214600 },
  { code: "5100", name: "Direct labour — direct payroll (gross)", type: "X", cos: true, amount: directGross, ref: "SAL-2026-11-D1 + D2" },
  { code: "5200", name: "Electricity (EDC)", type: "X", cos: true, amount: 6830, ref: "AV-2026-002" },
  { code: "5210", name: "Factory rent", type: "X", cos: true, amount: RENT, ref: "AV-2026-003" },
  { code: "5220", name: "Repairs & maintenance", type: "X", cos: true, amount: 260, ref: "SR-2026-006" },
  // operating expenses
  { code: "6000", name: "Salaries — indirect staff (gross)", type: "X", amount: indirectGross, ref: "SAL-2026-11-IN" },
  { code: "6100", name: "Freight & export handling", type: "X", amount: 9840 },
  { code: "6200", name: "Depreciation", type: "X", amount: 8500 },
  { code: "6300", name: "Office & administration", type: "X", amount: 3210 },
  { code: "6400", name: "Bank charges", type: "X", amount: 125 },
  // assets
  { code: "1000", name: "Cash on hand", type: "A", amount: 6420 },
  { code: "1010", name: "Bank — ABA (USD)", type: "A", amount: 318560.4 },
  { code: "1100", name: "Accounts receivable", type: "A", amount: 129890, ref: "incl. INV-2026-118 $48,250 · INV-2026-112 $36,410" },
  { code: "1200", name: "Inventory — fabric, trims, WIP, finished goods", type: "A", amount: 186300 },
  { code: "1300", name: "Prepaid Tax on Income (1% prepayment)", type: "A", amount: TOI_PREPAY, ref: "TX-2026-003" },
  { code: "1500", name: "Machinery & equipment — cost", type: "A", amount: 1020000 },
  { code: "1510", name: "Accumulated depreciation", type: "C", amount: 306000 },
  // liabilities
  { code: "2000", name: "Accounts payable — suppliers", type: "L", amount: 98460 },
  { code: "2100", name: "Salaries payable (Nov balance, paid 6 Dec)", type: "L", amount: accruedSalaries, ref: "SAL-2026-11-D2 + IN" },
  { code: "2110", name: "NSSF payable (employee share)", type: "L", amount: PAYROLL_TOTAL.nssf },
  { code: "2200", name: "Tax on Salary payable", type: "L", amount: PAYROLL_TOTAL.tos, ref: "TX-2026-002" },
  { code: "2210", name: "VAT payable", type: "L", amount: VAT.payable, ref: "TX-2026-001" },
  { code: "2220", name: "Prepayment of ToI payable", type: "L", amount: TOI_PREPAY, ref: "TX-2026-003" },
  { code: "2230", name: "Withholding tax payable (rent 10%)", type: "L", amount: WHT_RENT, ref: "TX-2026-004" },
  // equity
  { code: "3000", name: "Share capital", type: "E", amount: 1000000 },
];

const of = (t) => ACC.filter((a) => a.type === t);
export const PL = (() => {
  const revenue = of("R").filter((a) => !a.other);
  const other = of("R").filter((a) => a.other);
  const cos = of("X").filter((a) => a.cos);
  const opex = of("X").filter((a) => !a.cos);
  const totalRevenue = sum(revenue, "amount");
  const totalCos = sum(cos, "amount");
  const gross = r2(totalRevenue - totalCos);
  const totalOpex = sum(opex, "amount");
  const operating = r2(gross - totalOpex);
  const otherIncome = sum(other, "amount");
  const profit = r2(operating + otherIncome);
  return { revenue, other, cos, opex, totalRevenue, totalCos, gross, totalOpex, operating, otherIncome, profit };
})();

export const BS = (() => {
  const assets = of("A");
  const contra = of("C");
  const liabilities = of("L");
  const totalAssets = r2(sum(assets, "amount") - sum(contra, "amount"));
  const totalLiabilities = sum(liabilities, "amount");
  const capital = sum(of("E"), "amount");
  // retained earnings brought forward = what the books held before November
  const retainedBF = r2(totalAssets - totalLiabilities - capital - PL.profit);
  const totalEquity = r2(capital + retainedBF + PL.profit);
  return { assets, contra, liabilities, totalAssets, totalLiabilities, capital, retainedBF, totalEquity };
})();

export const TB = (() => {
  const rows = [
    ...ACC.filter((a) => a.type === "A").map((a) => ({ ...a, dr: a.amount, cr: 0 })),
    ...ACC.filter((a) => a.type === "C").map((a) => ({ ...a, dr: 0, cr: a.amount })),
    ...ACC.filter((a) => a.type === "L").map((a) => ({ ...a, dr: 0, cr: a.amount })),
    ...ACC.filter((a) => a.type === "E").map((a) => ({ ...a, dr: 0, cr: a.amount })),
    { code: "3100", name: "Retained earnings brought forward", type: "E", dr: 0, cr: BS.retainedBF },
    ...ACC.filter((a) => a.type === "R").map((a) => ({ ...a, dr: 0, cr: a.amount })),
    ...ACC.filter((a) => a.type === "X").map((a) => ({ ...a, dr: a.amount, cr: 0 })),
  ].sort((a, b) => a.code.localeCompare(b.code));
  return { rows, dr: sum(rows, "dr"), cr: sum(rows, "cr") };
})();

/* Tie-outs shown under the reports (each one is a check the page computes, not a typed claim). */
export const TIES = [
  { what: "Net payroll Nov = SAL-2026-11-D1 + D2 + IN", value: PAYROLL_TOTAL.net, expect: 124402.37 },
  { what: "Tax on Salary = TX-2026-002", value: PAYROLL_TOTAL.tos, expect: 2903.23 },
  { what: "VAT payable = TX-2026-001", value: VAT.payable, expect: 4860 },
  { what: "ToI 1% prepayment = TX-2026-003", value: TOI_PREPAY, expect: 4747.5 },
  { what: "WHT on rent = TX-2026-004", value: WHT_RENT, expect: 450 },
  { what: "Payroll gross in P&L = ToS summary gross", value: r2(directGross + indirectGross), expect: PAYROLL_TOTAL.gross },
  { what: "Trial balance: debits = credits", value: TB.dr, expect: TB.cr },
  { what: "Balance sheet: assets = liabilities + equity", value: BS.totalAssets, expect: r2(BS.totalLiabilities + BS.totalEquity) },
].map((t) => ({ ...t, ok: Math.abs(t.value - t.expect) < 0.005 }));
