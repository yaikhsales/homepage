/* YHR Incentive (Gamini 2026-12-17) — demo TEST FACTORY CO LTD.
 *
 * 1. Production line incentive: earned hours per person per day (Mon–Sat) × the line's rate ($ per earned
 *    hour, set per line / section in HR Settings → Pay & benefits → Incentive & special allowance rates).
 *    One Mongo doc per person per week (kind "line").
 * 2. Indirect special allowances (kind "driver" | "maintenance" | "waste"): one doc per entry.
 * Every doc: status pending → released → paid, with who / when / amount for each step (history).
 * Released + paid entries feed Payroll: GET /api/hr-incentives?payroll=YYYY-MM (key "incentive").
 * Rates are company policy, not law — demo figures for training.
 */
export const INCENTIVES = "hr_incentives";
export const INCENTIVE_RATES = "hr_incentive_rates";
export const DAYS = ["mon", "tue", "wed", "thu", "fri", "sat"] as const;
export type Status = "pending" | "released" | "paid";
export type Kind = "line" | "driver" | "maintenance" | "waste";

export type Rates = {
  line: { default: number; overrides: Record<string, number> }; // key "Sewing|Team 1" or "Cutting|Preparation"
  driver: { long_km: number; long_flat: number; per_km_over: number; vip: number; customer: number };
  maintenance: { holiday_hour: number; offpeak_hour: number; meal: number };
  waste: { per_task: number; hazardous_extra: number };
  updatedAt?: string;
  by?: string;
};

export const DEFAULT_RATES: Rates = {
  line: { default: 0.05, overrides: {} },
  driver: { long_km: 80, long_flat: 5, per_km_over: 0.05, vip: 3, customer: 3 },
  maintenance: { holiday_hour: 1.5, offpeak_hour: 1, meal: 2 },
  waste: { per_task: 1.5, hazardous_extra: 1 },
};

export const RATE_LABELS = {
  line: "Earned-hour incentive · $ per earned hour",
  driver: "Driver: long-distance trip (≥ km) flat $ + $ per km over, VIP / customer passenger $ per trip",
  maintenance: "Maintenance / electric: holiday or off-peak work $ per hour + meal $ per shift",
  waste: "Cleaners: waste handling $ per task (+ hazardous waste extra)",
};

export const r2 = (n: number) => Math.round((Number(n) || 0) * 100) / 100;

export function lineRate(rates: Rates, dept: string, team: string, sub: string) {
  const o = rates.line.overrides || {};
  return Number(o[`${dept}|${team}`] ?? o[`${dept}|${sub}`] ?? o[dept] ?? rates.line.default) || 0;
}

export type DriverIn = { km: number; passenger: "staff" | "VIP" | "customer" | "goods" };
export function driverAmount(r: Rates, d: DriverIn) {
  const km = Math.max(0, Number(d.km) || 0);
  const long = km >= r.driver.long_km ? r.driver.long_flat + (km - r.driver.long_km) * r.driver.per_km_over : 0;
  const pax = d.passenger === "VIP" ? r.driver.vip : d.passenger === "customer" ? r.driver.customer : 0;
  return r2(long + pax);
}
export function maintenanceAmount(r: Rates, m: { hours: number; when: "holiday" | "offpeak"; meal: boolean }) {
  const rate = m.when === "holiday" ? r.maintenance.holiday_hour : r.maintenance.offpeak_hour;
  return r2((Number(m.hours) || 0) * rate + (m.meal ? r.maintenance.meal : 0));
}
export function wasteAmount(r: Rates, w: { tasks: number; hazardous: boolean }) {
  return r2((Number(w.tasks) || 1) * (r.waste.per_task + (w.hazardous ? r.waste.hazardous_extra : 0)));
}

/** Monday (YYYY-MM-DD) of the week that holds `date`. */
export function mondayOf(date: string) {
  const d = new Date(`${date}T00:00:00Z`);
  const dow = (d.getUTCDay() + 6) % 7;
  d.setUTCDate(d.getUTCDate() - dow);
  return d.toISOString().slice(0, 10);
}
export function addDays(date: string, n: number) {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
/** The pay month of a line week = the month of its Saturday. */
export const payMonthOfWeek = (week: string) => addDays(week, 5).slice(0, 7);

export function hash(s: string) { let h = 7; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h; }

/** DEMO earned hours: an 8-hour day at 65–125% efficiency, stable per person + day; Sunday off; future days empty. */
export function demoEarned(no: string, day: string, today: string) {
  if (day > today) return null;
  const h = hash(`${no}|${day}`);
  if (h % 23 === 0) return 0; // absent
  return r2((8 * (65 + (h % 61))) / 100);
}
