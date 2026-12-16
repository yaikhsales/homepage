/* YHR Payroll (Direct / Indirect) + Payroll Bill — demo TEST FACTORY CO LTD, fake people (Gamini 2026-12-16).
 *
 * Groups come from HR Settings → Departments (group direct | indirect) via each person's job title (same split as
 * Benefits Direct / Indirect, /api/hr-benefit-people). Gamini's rules 12-16:
 *   INDIRECT = office, paid ONCE on the 10th of next month: Management, Shipping, Planning, Merchandising (Team 1-3),
 *              Quality, Admin, HR, Compliance, Accounting, IT, Maintenance, Security, Production Office (Production Manager, Assistant PM,
 *              Senior Supervisor, Cutting Manager), Mechanic Office, Warehouse Office, Packing Office.
 *   DIRECT   = production supervisors and below (supervisors, leaders, workers): Production, Cutting, Sewing (by line),
 *              Packing & Finishing, Warehouse — paid TWICE: $100 advance by the 25th,
 *              the balance (net − $100) on the 10th of next month.
 *
 * Pay schedule per group is a SETTING (Gamini said both "direct paid twice" and "direct is monthly"):
 *   twice   → p1 = first payment (advance) by the 25th of the month, p2 = balance on the 10th of next month
 *   monthly → m  = one payment (default day: 10th of next month)
 * Cambodia: Labour Law Art. 116 — labourers at least twice a month (≤16-day gap); Prakas 442 (2018) extends
 * twice-monthly pay (half of base in the 2nd week, balance in the 4th) to all employees under the Labour Law.
 * Sources: wageindicator.org/en-kh/work-in-cambodia/labour-law/work-and-wages ·
 *          tilleke.com/insights/cambodia-implementing-guidelines-provide-new-details-labor-law-amendments
 *
 * Mongo `payroll_runs` (new docs have kind "dept" | "group"; older single-month docs with `period` are legacy):
 *   kind "dept":  { ym, group, period: p1|p2|m, dept, status: draft|checked|approved, lines[], totals,
 *                   checked_by, checked_at, approved_by, approved_at, history[] }
 *   kind "group": { ym, group, period, status: approved, approved_by, approved_at, depts[] }
 * Mongo `payroll_bills`: { no: PB-YYYY-MM, ym, payments: { "<group>:<period>": { status: draft|sent, due, totals (frozen when
 *                   sent), salary_bill_no, sent_by, sent_at, history[] } } }
 *   "Send to Accounting" creates a `salary_bills` record (SAL-YYYY-MM-D1 | D2 | IN, status "Submitted") — the
 *   HR · Salary Bill column of Accounting: Verify Request → Approve → Cashier payout. The bill shows that status.
 * Mongo `payroll_settings`: one doc { _id: "settings", schedule, advance, days, rate, allowances, ot }.
 * The line items are calculated in yaikh-dashboard/src/salary-bill/payroll-lines.js (on top of yhr/payroll-calc.js)
 * and frozen into the run when the clerk checks a department — the payslip reads those frozen lines.
 */
import type { Db, Document } from "mongodb";

export const RUNS = "payroll_runs";
export const BILLS = "payroll_bills";
export const SETTINGS = "payroll_settings";

export type Group = "direct" | "indirect";
export type Period = "p1" | "p2" | "m";
export type Settings = {
  schedule: Record<Group, "twice" | "monthly">;
  advance: { mode: "pct" | "fixed"; pct: number; fixed_usd: number };
  days: { p1: number; p2: number; m: number }; // p1 = day of the month; p2 and m = day of the NEXT month
  rate: number;
  allowances: Record<Group, string[]>; // Pay & benefits allowance keys this tab pays (amounts come from the title profile)
  ot: Record<Group, "eligible" | "none">; // eligible = OT for OT-eligible titles (from attendance); none = no OT
};

export const DEFAULT_SETTINGS: Settings = {
  schedule: { direct: "twice", indirect: "monthly" },
  advance: { mode: "fixed", pct: 50, fixed_usd: 100 }, // Gamini 12-16: $100 to each direct worker by the 25th
  days: { p1: 25, p2: 10, m: 10 },
  rate: 4100,
  allowances: {
    direct: ["attendance", "transport", "transport_temp", "seniority", "ot_meal", "meal", "dorm", "child", "skill", "position"],
    indirect: ["travel", "phone", "position", "meal", "dorm", "seniority", "child", "skill"],
  },
  ot: { direct: "eligible", indirect: "eligible" },
};
export const ALLOWANCE_KEYS = ["attendance", "transport", "transport_temp", "seniority", "ot_meal", "meal", "travel", "dorm", "phone", "child", "position", "skill"];

export const GROUPS: Group[] = ["direct", "indirect"];
export const periodsOf = (s: Settings, g: Group): Period[] => (s.schedule[g] === "twice" ? ["p1", "p2"] : ["m"]);
export const payKey = (g: string, p: string) => `${g}:${p}`;

const pad = (n: number) => String(n).padStart(2, "0");
export function nextYm(ym: string) {
  const y = Number(ym.slice(0, 4)), m = Number(ym.slice(5, 7));
  return m === 12 ? `${y + 1}-01` : `${y}-${pad(m + 1)}`;
}
export function dueOf(s: Settings, ym: string, p: Period) {
  if (p === "p1") return `${ym}-${pad(s.days.p1)}`;
  return `${nextYm(ym)}-${pad(p === "p2" ? s.days.p2 : s.days.m)}`;
}
export function paymentsOf(s: Settings, ym: string) {
  return GROUPS.flatMap((g) => periodsOf(s, g).map((p) => ({ key: payKey(g, p), group: g, period: p, due: dueOf(s, ym, p) })));
}

export function mergeSettings(doc: Partial<Settings> | null | undefined): Settings {
  const d = doc || {};
  return {
    schedule: { ...DEFAULT_SETTINGS.schedule, ...(d.schedule || {}) },
    advance: { ...DEFAULT_SETTINGS.advance, ...(d.advance || {}) },
    days: { ...DEFAULT_SETTINGS.days, ...(d.days || {}) },
    rate: Number(d.rate) > 0 ? Number(d.rate) : DEFAULT_SETTINGS.rate,
    allowances: { ...DEFAULT_SETTINGS.allowances, ...(d.allowances || {}) },
    ot: { ...DEFAULT_SETTINGS.ot, ...(d.ot || {}) },
  };
}

export const TOTAL_KEYS = ["people", "gross", "total_ded", "advance", "net", "nssf_emp", "nssf_er", "tos", "ot_pay", "allow_total", "bank_net", "bank_people", "cash_net", "cash_people"] as const;
export type Totals = Record<(typeof TOTAL_KEYS)[number], number>;
export function cleanTotals(t: unknown): Totals {
  const o = (t && typeof t === "object" ? t : {}) as Record<string, unknown>;
  return Object.fromEntries(TOTAL_KEYS.map((k) => [k, Math.round((Number(o[k]) || 0) * 100) / 100])) as Totals;
}
export function addTotals(list: Totals[]): Totals {
  const z = cleanTotals({});
  list.forEach((t) => TOTAL_KEYS.forEach((k) => { z[k] = Math.round((z[k] + (Number(t[k]) || 0)) * 100) / 100; }));
  return z;
}

export const SALARY_BILLS = "salary_bills";
export const SAL_SUFFIX: Record<string, string> = { "direct:p1": "D1", "direct:p2": "D2", "direct:m": "DM", "indirect:m": "IN", "indirect:p1": "I1", "indirect:p2": "I2" };

/** Where a bill payment stands: draft (not sent) or the Accounting status of its salary bill. Locked = sent and not rejected. */
export async function paymentState(db: Db, ym: string, key: string) {
  const bill = await db.collection(BILLS).findOne({ ym });
  const st = (bill?.payments?.[key] || {}) as Document;
  if (st.status !== "sent" || !st.salary_bill_no) return { status: "draft", acct: null as string | null, locked: false, st };
  const sal = await db.collection(SALARY_BILLS).findOne({ no: st.salary_bill_no }, { projection: { status: 1 } });
  const acct = String(sal?.status || "Submitted");
  return { status: "sent", acct, locked: acct !== "Rejected", st };
}

export async function loadSettings(db: Db): Promise<Settings> {
  const doc = await db.collection(SETTINGS).findOne({ _id: "settings" as unknown as Document["_id"] });
  return mergeSettings(doc as Partial<Settings> | null);
}
