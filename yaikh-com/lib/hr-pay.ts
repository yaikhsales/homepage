/* HR Settings → Pay & benefits (Gamini 2026-12-16).
 *
 * One pay profile per job title: basic salary, OT, night/shift, and an
 * allowances list (by law vs company policy), plus the title's org level and
 * who it reports to. Employees start from their title's profile; personal
 * changes live in hr_benefit_overrides and never touch the title profile.
 *
 * TRAINING FIGURES for TEST FACTORY CO LTD — confirm with HR / tax agent.
 */

export type Basis = "law" | "policy";
export type Unit = "month" | "day" | "ot_day" | "year" | "auto";
export type Allowance = {
  key: string; en: string; km: string; zh: string;
  amount: number; unit: Unit; basis: Basis; rule: string; on: boolean; custom?: boolean;
};
export type PayProfile = {
  key: string;            // job title key
  level: string;          // corporate | gm | management | supervisory | leader | staff | worker
  reportsTo: string;      // job title key, "" for the top
  basic: number;          // USD / month
  currency: "USD" | "KHR";
  ot: { eligible: boolean; normal: number; night: number; restDay: number };
  night: { eligible: boolean; premium: number };
  shiftAllowance: number; // USD / month
  allowances: Allowance[];
};

export const LEVELS = ["corporate", "gm", "management", "supervisory", "leader", "staff", "worker"] as const;

/* Allowance catalogue. Law items follow the garment/footwear sector Prakas and
 * the Labour Law; policy items are company choices. */
const A = (key: string, en: string, km: string, zh: string, amount: number, unit: Unit, basis: Basis, rule: string) =>
  ({ key, en, km, zh, amount, unit, basis, rule });

export const ALLOWANCES = [
  A("attendance", "Attendance bonus", "ប្រាក់រង្វាន់វត្តមាន", "全勤奖", 10, "month", "law",
    "$10/month when the worker has no unauthorised absence (garment sector Prakas)."),
  A("transport", "Transport / accommodation", "ប្រាក់ធ្វើដំណើរ ឬស្នាក់នៅ", "交通/住宿补贴", 7, "month", "law",
    "$7/month transport or accommodation allowance (garment sector Prakas)."),
  A("transport_temp", "Temporary transport top-up", "ប្រាក់ធ្វើដំណើរបន្ថែមបណ្ដោះអាសន្ន", "临时交通补贴", 2.5, "month", "law",
    "$2.50/month temporary transport & accommodation top-up (government decision of 20 Mar 2026, continues in 2027 per KPMG). Check before relying on it."),
  A("seniority", "Seniority bonus", "ប្រាក់អតីតភាពការងារ", "工龄奖", 0, "auto", "law",
    "Monthly: $2 in the 2nd year of service, +$1 each year, up to $11 from the 11th year. Worked out per person from the join date."),
  A("seniority_indemnity", "Seniority indemnity (UDC)", "ប្រាក់បំណាច់អតីតភាព", "工龄补偿金", 15, "year", "law",
    "15 days' wages a year for UDC staff, paid 7.5 days in June and 7.5 days in December (Labour Law, Prakas 443/18 and later instructions)."),
  A("ot_meal", "OT meal", "ប្រាក់អាហារថែមម៉ោង", "加班餐补", 0.5, "ot_day", "law",
    "$0.50 per OT day, or one free meal, on days with overtime (garment sector Prakas)."),
  A("meal", "Meal / factory food", "ប្រាក់អាហារ ឬអាហាររោងចក្រ", "餐补/工厂伙食", 0, "month", "policy",
    "Company policy: cash meal allowance, or free factory food (amount 0 = food given, no cash)."),
  A("travel", "Travel allowance", "ប្រាក់ធ្វើដំណើរការងារ", "差旅补贴", 0, "month", "policy",
    "Company policy: for staff who travel for work (drivers, merchandisers, managers)."),
  A("dorm", "Accommodation / dorm room", "បន្ទប់ស្នាក់នៅ", "宿舍住宿", 0, "month", "policy",
    "Company policy: a dorm room on site, or a cash housing amount."),
  A("phone", "Communication / phone", "ប្រាក់ទូរស័ព្ទ", "通讯补贴", 0, "month", "policy",
    "Company policy: phone and data for staff who must be reachable."),
  A("child", "Child / milk allowance", "ប្រាក់ទឹកដោះគោកូន", "育儿/奶粉补贴", 9, "month", "policy",
    "Company policy (common in the sector): $9/month per young child — switch on per person in Benefit Profile. Not found in the law itself — confirm."),
  A("position", "Position allowance", "ប្រាក់មុខតំណែង", "职务津贴", 0, "month", "policy",
    "Company policy: extra for responsibility (leaders, supervisors, managers)."),
  A("skill", "Skill allowance", "ប្រាក់ជំនាញ", "技能津贴", 0, "month", "policy",
    "Company policy: extra for a skill grade or a licence (mechanic, electrician, forklift)."),
];

/* Garment-sector minimum wage (USD / month), by start date. 2027 confirmed by Gamini 2026-12-17.
 * minWageOn(date) gives the one in force; Benefit People / Benefit Profiles raise any basic below it. */
export const MIN_WAGE = [
  { from: "2026-01-01", usd: 210, ref: "Prakas 214/25" },
  { from: "2027-01-01", usd: 212, ref: "Prakas 226/26" },
] as const;
export function minWageOn(date: string): number {
  let w = 0;
  for (const m of MIN_WAGE) if (m.from <= date) w = m.usd;
  return w;
}
/* Month end (YYYY-MM-DD) of "YYYY-MM", or today's date in Phnom Penh. */
export function asOfDate(month?: string | null): string {
  if (month && /^\d{4}-\d{2}$/.test(month)) {
    const [y, m] = month.split("-").map(Number);
    return new Date(Date.UTC(y, m, 0)).toISOString().slice(0, 10);
  }
  return new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10);
}

/* Rules that are not monthly amounts — shown on the page as notes. */
export const LAW_NOTES = [
  { en: "Minimum wage 2026 (garment, textile, footwear, travel goods, bags): $210/month regular, $208 probation — Prakas 214/25.", km: "ប្រាក់ឈ្នួលអប្បបរមា ២០២៦៖ $២១០", zh: "2026 最低工资：$210/月" },
  { en: "Minimum wage 2027: $212/month from 1 Jan 2027 — Prakas 226/26. Confirmed by HR 2026-12-17. Anyone below $212 is raised to $212 from January 2027 pay.", km: "ប្រាក់ឈ្នួលអប្បបរមា ២០២៧៖ $២១២ ចាប់ពី ១ មករា ២០២៧", zh: "2027 最低工资：$212/月，2027年1月1日起" },
  { en: "Overtime: 150% by day on working days; 200% at night (22:00–05:00) and on the weekly day off. Labour Law §139, Prakas 112/25.", km: "ថែមម៉ោង ១៥០% / ២០០%", zh: "加班 150% / 200%" },
  { en: "Night work (not overtime): 130% of the day hourly rate.", km: "ការងារពេលយប់ ១៣០%", zh: "夜班 130%" },
  { en: "Maternity: 90 calendar days; employer pays 50% of wages (before leave starts, Instruction 015/25) and NSSF pays 70% if 9 months' contributions.", km: "ច្បាប់សម្រាកលំហែមាតុភាព ៩០ ថ្ងៃ", zh: "产假 90 天" },
  { en: "Nursing: two paid 30-minute breaks a day until the child is 12 months old.", km: "ពេលបំបៅដោះកូន ២ × ៣០ នាទី", zh: "哺乳 2×30 分钟" },
  { en: "Annual leave: 1.5 days per month of service (18 days/year), +1 day per 3 years' service. Check against the current Labour Law.", km: "ច្បាប់ឈប់សម្រាកប្រចាំឆ្នាំ ១៨ ថ្ងៃ", zh: "年假 18 天" },
];

export const SOURCES = [
  { name: "KPMG Cambodia — New Minimum Wage for 2027 (Prakas 226/26)", url: "https://kpmg.com/kh/en/insights/2026/11/New-Minimum-Wage-for-2027.html" },
  { name: "KPMG Cambodia — Minimum wage 2026 (Prakas 214/25)", url: "https://kpmg.com/kh/en/home/insights/2025/10/kpmg-technical-update-october-2025.html" },
  { name: "DFDL — Minimum wage 2026, garment & textile", url: "https://www.dfdl.com/insights/legal-and-tax-updates/cambodia-minimum-wage-2026-garment-textile-social-security/" },
  { name: "Tilleke & Gibbins — Overtime, paid holidays and days off (Prakas 112/25)", url: "https://www.tilleke.com/insights/cambodia-issues-new-work-regulations-on-overtime-paid-holidays-and-weekly-days-off/" },
  { name: "WageIndicator — Compensation & working time; Maternity", url: "https://wageindicator.org/en-kh/work-in-cambodia/labour-law/maternity-and-work" },
  { name: "Deloitte / DFDL — Seniority payments (Prakas 443/18, Instructions 042/19, 057/19)", url: "https://www.dfdl.com/insights/legal-and-tax-updates/cambodia-legal-alert-provision-of-seniority-payments-wage-payments/" },
];
export const LAST_CHECKED = "2026-12-16";

/* Org chart: level + reports-to for every default job title. */
export const ORG: Record<string, [string, string]> = {
  "general-manager": ["gm", ""],
  "factory-manager": ["gm", "general-manager"],
  "production-manager": ["management", "factory-manager"],
  "assistant-production-manager": ["management", "production-manager"],
  "production-supervisor": ["supervisory", "production-manager"],
  "sewing-supervisor": ["supervisory", "production-manager"],
  "sewing-leader": ["leader", "sewing-supervisor"],
  "sewing-operator": ["worker", "sewing-leader"],
  "cutting-manager": ["management", "production-manager"],
  "cutting-supervisor": ["supervisory", "cutting-manager"],
  "cutting-leader": ["leader", "cutting-supervisor"],
  "cutter": ["worker", "cutting-leader"],
  "qc-supervisor": ["supervisory", "quality-manager"],
  "quality-manager": ["management", "factory-manager"],
  "quality-coordinator": ["staff", "quality-manager"],
  "quality-leader": ["leader", "qc-supervisor"],
  "checker": ["worker", "quality-leader"],
  "planning-manager": ["management", "factory-manager"],
  "planning-officer": ["staff", "planning-manager"],
  "quality-controller": ["staff", "qc-supervisor"],
  "packing-manager": ["management", "production-manager"],
  "packing-supervisor": ["supervisory", "packing-manager"],
  "finishing-supervisor": ["supervisory", "packing-manager"],
  "packing-worker": ["worker", "packing-supervisor"],
  "warehouse-supervisor": ["supervisory", "factory-manager"],
  "warehouse-leader": ["leader", "warehouse-supervisor"],
  "warehouse-worker": ["worker", "warehouse-leader"],
  "maintenance-manager": ["management", "factory-manager"],
  "maintenance-supervisor": ["supervisory", "maintenance-manager"],
  "electrician": ["staff", "maintenance-supervisor"],
  "plumber": ["staff", "maintenance-supervisor"],
  "carpenter": ["staff", "maintenance-supervisor"],
  "mechanic-manager": ["management", "factory-manager"],
  "mechanic-supervisor": ["supervisory", "mechanic-manager"],
  "mechanic": ["staff", "mechanic-supervisor"],
  "merchandising-manager": ["management", "general-manager"],
  "merchandising-supervisor": ["supervisory", "merchandising-manager"],
  "merchandiser": ["staff", "merchandising-supervisor"],
  "purchasing-officer": ["staff", "merchandising-supervisor"],
  "junior-merchandiser": ["staff", "merchandiser"],
  "merchandising-clerk": ["staff", "merchandiser"],
  "hr-manager": ["management", "general-manager"],
  "hr-officer": ["staff", "hr-manager"],
  "junior-hr-officer": ["staff", "hr-officer"],
  "recruiter": ["staff", "hr-manager"],
  "payroll-officer": ["staff", "hr-manager"],
  "finishing-worker": ["worker", "finishing-supervisor"],
  "export-warehouse-worker": ["worker", "packing-supervisor"],
  "admin-manager": ["management", "general-manager"],
  "admin-executive": ["management", "admin-manager"],
  "admin-supervisor": ["supervisory", "admin-manager"],
  "admin-officer": ["staff", "admin-supervisor"],
  "junior-admin-officer": ["staff", "admin-officer"],
  "senior-driver": ["staff", "admin-supervisor"],
  "driver": ["staff", "senior-driver"],
  "cleaner": ["worker", "admin-supervisor"],
  "it-manager": ["management", "general-manager"],
  "it-executive": ["management", "it-manager"],
  "it-officer": ["staff", "it-executive"],
  "junior-it-officer": ["staff", "it-officer"],
  "compliance-manager": ["management", "general-manager"],
  "compliance-supervisor": ["supervisory", "compliance-manager"],
  "compliance-officer": ["staff", "compliance-supervisor"],
  "junior-compliance-officer": ["staff", "compliance-officer"],
  "shipping-manager": ["management", "general-manager"],
  "shipping-officer": ["staff", "shipping-manager"],
  "junior-shipping-officer": ["staff", "shipping-officer"],
  "accounting-manager": ["management", "general-manager"],
  "accountant": ["staff", "accounting-manager"],
  "junior-accountant": ["staff", "accountant"],
  "security-in-charge": ["supervisory", "admin-manager"],
  "security-supervisor": ["supervisory", "security-in-charge"],
  "security-leader": ["leader", "security-supervisor"],
  "security-male": ["worker", "security-leader"],
  "security-female": ["worker", "security-leader"],
};

/* Demo basic salary (USD/month) per title — Gamini: leader ≈ $350,
 * supervisor ≈ $700, managers higher; operators on the minimum wage. */
const BASIC: Record<string, number> = {
  "general-manager": 3500, "factory-manager": 2500, "production-manager": 1500, "assistant-production-manager": 1100,
  "cutting-manager": 1200, "packing-manager": 1200, "maintenance-manager": 1200, "mechanic-manager": 1200,
  "merchandising-manager": 1500, "hr-manager": 1200, "admin-manager": 1100, "it-manager": 1300, "compliance-manager": 1200,
  "shipping-manager": 1100, "accounting-manager": 1300, "admin-executive": 900, "it-executive": 900,
  "merchandising-supervisor": 850, "purchasing-officer": 480, "quality-manager": 1200, "quality-coordinator": 450,
  "quality-leader": 350, "checker": 230, "planning-manager": 1200, "planning-officer": 480,
  "merchandiser": 600, "junior-merchandiser": 400, "merchandising-clerk": 380,
  "hr-officer": 450, "admin-officer": 420, "it-officer": 500, "compliance-officer": 450, "shipping-officer": 450, "accountant": 550,
  "recruiter": 400, "payroll-officer": 420, "finishing-worker": 210, "export-warehouse-worker": 215,
  "junior-hr-officer": 320, "junior-admin-officer": 300, "junior-it-officer": 350, "junior-compliance-officer": 320,
  "junior-shipping-officer": 320, "junior-accountant": 350,
  "quality-controller": 300, "electrician": 380, "plumber": 330, "carpenter": 330, "mechanic": 400,
  "driver": 300, "cleaner": 210, "senior-driver": 380, "security-in-charge": 600,
};
const LEVEL_BASIC: Record<string, number> = { gm: 2500, management: 1200, supervisory: 700, leader: 350, staff: 400, worker: 210, corporate: 3000 };

const on = (keys: string[]) => (a: (typeof ALLOWANCES)[number]): Allowance => ({ ...a, on: keys.includes(a.key) });

export function defaultProfile(key: string, levelHint?: string): PayProfile {
  const [level, reportsTo] = ORG[key] || [levelHint && (LEVELS as readonly string[]).includes(levelHint) ? levelHint : "staff", ""];
  const basic = BASIC[key] ?? LEVEL_BASIC[level] ?? 400;
  const law = ["attendance", "transport", "transport_temp", "seniority", "seniority_indemnity", "ot_meal"];
  let keys: string[];
  const amounts: Record<string, number> = {};
  if (level === "worker" || level === "leader") {
    keys = [...law, "meal"];
    if (level === "leader") { keys.push("position"); amounts.position = 20; }
  } else if (level === "staff") {
    keys = [...law, "meal"];
  } else if (level === "supervisory") {
    keys = ["seniority", "seniority_indemnity", "meal", "phone", "position"];
    amounts.phone = 15; amounts.position = 50;
  } else {
    keys = ["seniority_indemnity", "phone", "position", "travel"];
    amounts.phone = 30; amounts.position = level === "gm" ? 300 : 150; amounts.travel = 100;
  }
  if (["mechanic", "electrician", "plumber", "carpenter"].includes(key)) { keys.push("skill"); amounts.skill = 20; }
  if (["driver", "senior-driver", "merchandiser", "junior-merchandiser", "shipping-officer"].includes(key)) { keys.push("travel"); amounts.travel = 30; }
  if (["general-manager", "factory-manager"].includes(key)) { keys.push("dorm"); amounts.dorm = 0; }
  const ot = ["worker", "leader", "staff"].includes(level);
  const nightTitles = ["security-male", "security-female", "security-leader", "mechanic", "electrician"];
  return {
    key, level, reportsTo, basic, currency: "USD",
    ot: { eligible: ot, normal: 150, night: 200, restDay: 200 },
    night: { eligible: ot || nightTitles.includes(key), premium: 130 },
    shiftAllowance: key.startsWith("security") ? 10 : 0,
    allowances: ALLOWANCES.map(on(keys)).map((a) => (a.key in amounts ? { ...a, amount: amounts[a.key] } : a)),
  };
}

/* Monthly package: basic + monthly allowances that are on (+ seniority by years). */
export function monthlyTotal(p: Pick<PayProfile, "basic" | "shiftAllowance" | "allowances">, seniorityYears = 0): number {
  let t = Number(p.basic || 0) + Number(p.shiftAllowance || 0);
  for (const a of p.allowances || []) {
    if (!a.on) continue;
    if (a.unit === "month") t += Number(a.amount || 0);
    if (a.unit === "auto" && a.key === "seniority") t += seniorityBonus(seniorityYears);
  }
  return Math.round(t * 100) / 100;
}

/* $2 in the 2nd year of service … $11 from the 11th year. */
export function seniorityBonus(completedYears: number): number {
  if (!(completedYears >= 1)) return 0;
  return Math.min(Math.floor(completedYears) + 1, 11);
}

/* Map a workforce record's position (+ section) to a job title key. */
export function titleKeyFor(position: string, section: string, titleByEn: Map<string, string>): string {
  const p = String(position || "").trim().toLowerCase();
  const s = String(section || "").trim().toLowerCase();
  const hit = titleByEn.get(p);
  if (hit) return hit;
  const map: Record<string, string> = {
    operator: s === "cutting" ? "cutter" : s === "finishing" ? "packing-worker" : s === "warehouse" ? "warehouse-worker" : "sewing-operator",
    helper: "sewing-operator",
    line_leader: s === "cutting" ? "cutting-leader" : "sewing-leader",
    supervisor: s === "hr" ? "hr-officer" : s === "cutting" ? "cutting-supervisor" : s === "qc" ? "qc-supervisor" : s === "warehouse" ? "warehouse-supervisor" : s === "finishing" ? "packing-supervisor" : "sewing-supervisor",
    manager: s === "qc" ? "qc-supervisor" : s === "hr" ? "hr-manager" : s === "merchandising" ? "merchandising-manager" : "production-manager",
  };
  return map[p] || "";
}

export function yearsSince(date: string | undefined | null): number {
  if (!date) return 0;
  const d = new Date(String(date));
  if (isNaN(d.getTime())) return 0;
  return (Date.now() - d.getTime()) / (365.25 * 86400000);
}
