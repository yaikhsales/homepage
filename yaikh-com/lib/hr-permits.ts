/* YHR → Permit Management (Gamini 2026-12-17), demo company TEST FACTORY CO LTD.
 * A company-wide register of permits. Each department applies for its own; HR / payroll see all.
 *
 *   hr_permit_types  configurable types { key, en, km, zh, dept, authority, kind, months, fee, link? }
 *   hr_permits       one doc per permit (see Permit below)
 *
 * Status kept in Mongo: draft | applied | approved | rejected | renewed.
 * "expiring" (approved, ends in ≤ 60 days) and "expired" (approved, end date passed) are worked out on read.
 * OT and holiday-working permits carry scope { from, to, departments[], lines[], headcount } — payroll asks
 * GET /api/hr-permits?ot=1&date=…&dept=…&line=… whether OT on that day is covered.
 * Authorities are generic; no real company names. Fees are demo figures.
 */
import type { Db } from "mongodb";

export const PERMITS = "hr_permits";
export const PERMIT_TYPES = "hr_permit_types";

export const PERMIT_DEPTS = ["HR", "Compliance", "Admin", "Maintenance"] as const;
export const STATUSES = ["draft", "applied", "approved", "rejected", "expiring", "expired", "renewed"] as const;

export type PermitType = {
  key: string; en: string; km: string; zh: string; dept: string; authority: string;
  kind: "ot" | "holiday" | "worker" | "foreigner" | "approval" | "certificate";
  months: number | null; fee: number; link?: { label: string; to: string };
};
export type Scope = { from: string; to: string; departments: string[]; lines: string[]; headcount: number; note?: string };
export type Permit = {
  no: string; type: string; dept: string; authority: string; title: string; ref_no: string;
  applied_on: string | null; approved_on: string | null; valid_from: string | null; valid_to: string | null;
  fee: number; status: "draft" | "applied" | "approved" | "rejected" | "renewed"; responsible: string; notes: string;
  scope?: Scope; documents: { name: string; kind: string }[]; renewal_of?: string; renewed_by?: string;
  history: { at: string; by: string; action: string; note?: string }[]; demo?: boolean;
};

export const DEFAULT_TYPES: PermitType[] = [
  { key: "ot", en: "OT permit", km: "លិខិតអនុញ្ញាតម៉ោងបន្ថែម", zh: "加班许可", dept: "HR", authority: "MoLVT — Labour Inspection", kind: "ot", months: 3, fee: 0 },
  { key: "holiday", en: "Holiday-working permit", km: "លិខិតអនុញ្ញាតធ្វើការថ្ងៃបុណ្យ", zh: "节假日工作许可", dept: "HR", authority: "MoLVT — Labour Inspection", kind: "holiday", months: null, fee: 0 },
  { key: "worker-reg", en: "Worker registration (hire / leave declaration)", km: "ការចុះបញ្ជីកម្មករ", zh: "工人登记", dept: "HR", authority: "MoLVT — LACMS", kind: "worker", months: 1, fee: 0, link: { label: "Ministry Tasks", to: "/dashboard/hr-compliance-hub?ministry=lacms" } },
  { key: "nssf-reg", en: "NSSF registration", km: "ការចុះបញ្ជី ប.ស.ស", zh: "社保登记", dept: "HR", authority: "NSSF", kind: "worker", months: 1, fee: 0, link: { label: "NSSF agent", to: "/dashboard/gov-agent/nssf" } },
  { key: "foreign-quota", en: "Foreign employment quota", km: "កូតាពលករបរទេស", zh: "外籍员工配额", dept: "HR", authority: "MoLVT — FWCMS", kind: "foreigner", months: 12, fee: 0, link: { label: "Ministry Tasks", to: "/dashboard/hr-compliance-hub?ministry=fwcms" } },
  { key: "work-permits", en: "Foreigner work permits / employment cards", km: "ប័ណ្ណការងារជនបរទេស", zh: "外籍工作证", dept: "HR", authority: "MoLVT — FWCMS", kind: "foreigner", months: 12, fee: 100, link: { label: "Ministry Tasks", to: "/dashboard/hr-compliance-hub?ministry=fwcms" } },
  { key: "molvt-approval", en: "MoLVT approval", km: "ការអនុម័តពីក្រសួងការងារ", zh: "劳工部批准", dept: "HR", authority: "MoLVT", kind: "approval", months: null, fee: 0 },
  { key: "fire", en: "Fire safety certificate", km: "វិញ្ញាបនបត្រសុវត្ថិភាពអគ្គិភ័យ", zh: "消防安全证书", dept: "Compliance", authority: "Fire Police (provincial)", kind: "certificate", months: 12, fee: 150 },
  { key: "hazardous", en: "Hazardous materials / waste permit", km: "លិខិតអនុញ្ញាតសារធាតុគ្រោះថ្នាក់", zh: "危险物品/废物许可", dept: "Compliance", authority: "Ministry of Environment", kind: "certificate", months: 12, fee: 220 },
  { key: "environment", en: "Environmental compliance certificate", km: "វិញ្ញាបនបត្របរិស្ថាន", zh: "环境合规证书", dept: "Compliance", authority: "Ministry of Environment", kind: "certificate", months: 24, fee: 400 },
  { key: "signboard", en: "Signboard licence", km: "អាជ្ញាប័ណ្ណស្លាកយីហោ", zh: "招牌许可", dept: "Admin", authority: "Commune / district office", kind: "certificate", months: 12, fee: 60 },
  { key: "generator", en: "Generator / boiler operating permit", km: "លិខិតអនុញ្ញាតម៉ាស៊ីនភ្លើង/ឡចំហាយ", zh: "发电机/锅炉运行许可", dept: "Maintenance", authority: "Ministry of Industry", kind: "certificate", months: 12, fee: 180 },
];

const D = (s: string) => new Date(`${s}T00:00:00Z`);
export const daysBetween = (a: string, b: string) => Math.round((D(b).getTime() - D(a).getTime()) / 864e5);
export const addDays = (s: string, n: number) => new Date(D(s).getTime() + n * 864e5).toISOString().slice(0, 10);

/** draft/applied/rejected/renewed as stored; approved → expiring (≤60 days) or expired (past). */
export function liveStatus(p: Pick<Permit, "status" | "valid_to">, today: string): string {
  if (p.status !== "approved" || !p.valid_to) return p.status;
  const left = daysBetween(today, p.valid_to);
  return left < 0 ? "expired" : left <= 60 ? "expiring" : "approved";
}

/** Is OT (or holiday work) on `date` for this department/line covered by an approved permit? */
export function coverFor(permits: Permit[], kind: "ot" | "holiday", date: string, dept: string, line: string) {
  const ok = permits.find((p) => p.type === kind && (p.status === "approved") && p.scope
    && p.scope.from <= date && p.scope.to >= date
    && (!dept || p.scope.departments.includes(dept))
    && (!line || !p.scope.lines.length || p.scope.lines.includes(line)));
  return ok || null;
}

const H = (at: string, action: string, by = "HR", note?: string) => ({ at, by, action, ...(note ? { note } : {}) });

type Seed = Omit<Permit, "documents" | "history" | "fee" | "authority" | "dept"> & { fee?: number; docs?: string[] };
const SEW = ["Line-1", "Line-2", "Line-3", "Line-4", "Line-5"];
const HR1 = "Sok Dara (HR Officer)", HR2 = "Chea Malis (HR Manager)", CP = "Chan Sophea (Compliance Officer)", AD = "Pen Rathana (Admin Officer)", MT = "Heng Visal (Maintenance Supervisor)";

const SEED: Seed[] = [
  // ---- OT permits
  { no: "PM-2026-001", type: "ot", title: "OT permit Q4 — Sewing & Finishing", ref_no: "DEMO-LI-OT-4471", applied_on: "2026-09-10", approved_on: "2026-09-24", valid_from: "2026-10-01", valid_to: "2026-12-31", status: "approved", responsible: HR1, notes: "Up to 2 h/day, Mon–Sat. Renewal for Q1 2027 already applied (PM-2026-021).", scope: { from: "2026-10-01", to: "2026-12-31", departments: ["Sewing", "Finishing"], lines: [...SEW, "F-Line-1", "F-Line-2"], headcount: 96 }, renewed_by: "PM-2026-021" },
  { no: "PM-2026-002", type: "ot", title: "OT permit — Cutting & Warehouse (peak season)", ref_no: "DEMO-LI-OT-4520", applied_on: "2026-10-15", approved_on: "2026-10-28", valid_from: "2026-11-01", valid_to: "2027-01-31", status: "approved", responsible: HR1, notes: "Peak season orders.", scope: { from: "2026-11-01", to: "2027-01-31", departments: ["Cutting", "Warehouse"], lines: [], headcount: 14 } },
  { no: "PM-2026-003", type: "ot", title: "OT permit Q3 — Sewing & Finishing", ref_no: "DEMO-LI-OT-4102", applied_on: "2026-06-12", approved_on: "2026-06-26", valid_from: "2026-07-01", valid_to: "2026-09-30", status: "renewed", responsible: HR1, notes: "Replaced by PM-2026-001.", scope: { from: "2026-07-01", to: "2026-09-30", departments: ["Sewing", "Finishing"], lines: [...SEW, "F-Line-1", "F-Line-2"], headcount: 92 }, renewed_by: "PM-2026-001" },
  { no: "PM-2026-004", type: "ot", title: "OT permit — Shipping & QC", ref_no: "DEMO-LI-OT-4188", applied_on: "2026-08-20", approved_on: "2026-09-02", valid_from: "2026-09-01", valid_to: "2026-11-30", status: "approved", responsible: HR1, notes: "Ended 30 Nov — not renewed yet. OT in Shipping / QC is NOT covered now.", scope: { from: "2026-09-01", to: "2026-11-30", departments: ["Shipping", "QC"], lines: [], headcount: 11 } },
  { no: "PM-2026-021", type: "ot", title: "OT permit Q1 2027 — Sewing & Finishing", ref_no: "", applied_on: "2026-12-08", approved_on: null, valid_from: "2027-01-01", valid_to: "2027-03-31", status: "applied", responsible: HR1, notes: "Waiting for the labour inspector's visit.", scope: { from: "2027-01-01", to: "2027-03-31", departments: ["Sewing", "Finishing"], lines: [...SEW, "F-Line-1", "F-Line-2"], headcount: 98 }, renewal_of: "PM-2026-001" },
  // ---- holiday work
  { no: "PM-2026-005", type: "holiday", title: "Holiday work — Water Festival (Shipping, Warehouse)", ref_no: "DEMO-LI-HW-0931", applied_on: "2026-10-20", approved_on: "2026-10-30", valid_from: "2026-11-05", valid_to: "2026-11-07", status: "approved", responsible: HR1, notes: "Double pay on holiday hours.", scope: { from: "2026-11-05", to: "2026-11-07", departments: ["Shipping", "Warehouse"], lines: [], headcount: 9 } },
  { no: "PM-2026-022", type: "holiday", title: "Holiday work — International New Year (Shipping)", ref_no: "", applied_on: "2026-12-12", approved_on: null, valid_from: "2027-01-01", valid_to: "2027-01-01", status: "applied", responsible: HR1, notes: "Container loading for a 2 Jan vessel.", scope: { from: "2027-01-01", to: "2027-01-01", departments: ["Shipping", "Warehouse"], lines: [], headcount: 8 } },
  { no: "PM-2026-023", type: "holiday", title: "Holiday work — Victory Day (Maintenance)", ref_no: "", applied_on: null, approved_on: null, valid_from: "2027-01-07", valid_to: "2027-01-07", status: "draft", responsible: HR1, notes: "Boiler service on the holiday — draft from Maintenance's request.", scope: { from: "2027-01-07", to: "2027-01-07", departments: ["Maintenance"], lines: [], headcount: 4 } },
  // ---- worker / NSSF registration
  { no: "PM-2026-006", type: "worker-reg", title: "Hire & leave declaration — November 2026", ref_no: "DEMO-LACMS-2611", applied_on: "2026-12-03", approved_on: "2026-12-05", valid_from: "2026-11-01", valid_to: null, status: "approved", responsible: HR1, notes: "Filed through the LACMS agent." },
  { no: "PM-2026-024", type: "worker-reg", title: "Hire & leave declaration — December 2026", ref_no: "", applied_on: null, approved_on: null, valid_from: "2026-12-01", valid_to: null, status: "draft", responsible: HR1, notes: "Due in the first week of January — run the LACMS agent." },
  { no: "PM-2026-007", type: "nssf-reg", title: "NSSF registration — November new hires", ref_no: "DEMO-NSSF-2611", applied_on: "2026-12-02", approved_on: null, valid_from: null, valid_to: null, status: "applied", responsible: HR1, notes: "Filed through the NSSF agent." },
  // ---- foreigners
  { no: "PM-2026-008", type: "foreign-quota", title: "Foreign employment quota 2026", ref_no: "DEMO-FW-Q-2026", applied_on: "2025-11-20", approved_on: "2026-02-10", valid_from: "2026-01-01", valid_to: "2026-12-31", status: "approved", responsible: HR2, notes: "14 approved (office 4 · skilled 8 · unskilled 2)." },
  { no: "PM-2026-025", type: "foreign-quota", title: "Foreign employment quota 2027", ref_no: "", applied_on: "2026-11-24", approved_on: null, valid_from: "2027-01-01", valid_to: "2027-12-31", status: "applied", responsible: HR2, notes: "16 requested incl. extra quota with justification." },
  { no: "PM-2026-026", type: "work-permits", title: "Employment cards 2027 — renewal batch", ref_no: "", applied_on: "2026-12-10", approved_on: null, valid_from: "2027-01-01", valid_to: "2027-12-31", status: "applied", responsible: HR2, notes: "Per-person status lives in Visa & Work Permit.", fee: 1400 },
  // ---- MoLVT approvals
  { no: "PM-2019-001", type: "molvt-approval", title: "Factory opening declaration", ref_no: "DEMO-MOLVT-OPEN-19", applied_on: "2019-08-01", approved_on: "2019-08-20", valid_from: "2019-08-20", valid_to: null, status: "approved", responsible: HR2, notes: "No expiry." },
  { no: "PM-2024-002", type: "molvt-approval", title: "Internal work rules approval", ref_no: "DEMO-MOLVT-IR-24", applied_on: "2024-03-04", approved_on: "2024-05-15", valid_from: "2024-05-15", valid_to: null, status: "approved", responsible: HR2, notes: "Re-approve after any change to the rules." },
  { no: "PM-2025-003", type: "molvt-approval", title: "Shop steward election registration", ref_no: "DEMO-MOLVT-SS-25", applied_on: "2025-06-02", approved_on: "2025-06-20", valid_from: "2025-06-20", valid_to: "2027-06-19", status: "approved", responsible: HR2, notes: "2-year term." },
  { no: "PM-2026-009", type: "molvt-approval", title: "Health & safety committee registration", ref_no: "DEMO-MOLVT-HS-26", applied_on: "2026-01-20", approved_on: "2026-02-11", valid_from: "2026-02-11", valid_to: "2027-02-10", status: "approved", responsible: HR2, notes: "Renew with the new committee list." },
  // ---- Compliance
  { no: "PM-2026-010", type: "fire", title: "Fire safety certificate — main building", ref_no: "DEMO-FP-1120", applied_on: "2025-12-20", approved_on: "2026-01-13", valid_from: "2026-01-13", valid_to: "2027-01-12", status: "approved", responsible: CP, notes: "Fire drill record + extinguisher service report needed for renewal.", docs: ["Certificate.pdf", "Fire drill Nov 2026.pdf"] },
  { no: "PM-2025-011", type: "fire", title: "Fire safety certificate — warehouse", ref_no: "DEMO-FP-0988", applied_on: "2025-11-10", approved_on: "2025-12-01", valid_from: "2025-12-01", valid_to: "2026-11-30", status: "approved", responsible: CP, notes: "EXPIRED — renewal applied (PM-2026-027)." },
  { no: "PM-2026-027", type: "fire", title: "Fire safety certificate — warehouse (renewal)", ref_no: "", applied_on: "2026-12-05", approved_on: null, valid_from: null, valid_to: null, status: "applied", responsible: CP, notes: "Inspection booked 22 Dec.", renewal_of: "PM-2025-011" },
  { no: "PM-2026-012", type: "hazardous", title: "Hazardous waste disposal permit", ref_no: "DEMO-MOE-HW-332", applied_on: "2026-06-01", approved_on: "2026-07-01", valid_from: "2026-07-01", valid_to: "2027-06-30", status: "approved", responsible: CP, notes: "Licensed waste collector contract attached." },
  { no: "PM-2026-013", type: "hazardous", title: "Chemical storage permit", ref_no: "DEMO-MOE-CS-118", applied_on: "2026-09-15", approved_on: null, valid_from: null, valid_to: null, status: "rejected", responsible: CP, notes: "Rejected 20 Oct: safety data sheets missing for 3 chemicals. Re-apply with full SDS set." },
  { no: "PM-2026-028", type: "hazardous", title: "Chemical storage permit (re-application)", ref_no: "", applied_on: null, approved_on: null, valid_from: null, valid_to: null, status: "draft", responsible: CP, notes: "Collecting the missing safety data sheets.", renewal_of: "PM-2026-013" },
  { no: "PM-2026-014", type: "environment", title: "Environmental compliance certificate", ref_no: "DEMO-MOE-EC-77", applied_on: "2026-02-01", approved_on: "2026-04-01", valid_from: "2026-04-01", valid_to: "2028-03-31", status: "approved", responsible: CP, notes: "" },
  // ---- Admin / Maintenance
  { no: "PM-2026-015", type: "signboard", title: "Signboard licence 2026", ref_no: "DEMO-COM-SB-26", applied_on: "2026-01-05", approved_on: "2026-01-12", valid_from: "2026-01-01", valid_to: "2026-12-31", status: "approved", responsible: AD, notes: "Pay the 2027 fee at the commune office in January." },
  { no: "PM-2026-016", type: "generator", title: "Generator operating permit", ref_no: "DEMO-MOI-GN-54", applied_on: "2026-02-10", approved_on: "2026-03-01", valid_from: "2026-03-01", valid_to: "2027-02-28", status: "approved", responsible: MT, notes: "" },
  { no: "PM-2026-017", type: "generator", title: "Boiler inspection certificate", ref_no: "DEMO-MOI-BL-12", applied_on: "2025-12-01", approved_on: "2025-12-29", valid_from: "2025-12-29", valid_to: "2026-12-28", status: "approved", responsible: MT, notes: "Inspector visit needed before 28 Dec." },
];

export async function ensurePermitSeed(db: Db) {
  const tcol = db.collection(PERMIT_TYPES);
  if ((await tcol.estimatedDocumentCount()) === 0) await tcol.insertMany(DEFAULT_TYPES.map((t, i) => ({ ...t, order: i })));
  const col = db.collection(PERMITS);
  if ((await col.estimatedDocumentCount()) > 0) return;
  const types = new Map(DEFAULT_TYPES.map((t) => [t.key, t]));
  const now = new Date();
  await col.insertMany(SEED.map((s) => {
    const t = types.get(s.type)!;
    const { docs, fee, ...rest } = s;
    const history = [
      ...(s.applied_on ? [H(s.applied_on, "applied", s.responsible)] : [H("2026-12-15", "draft created", s.responsible)]),
      ...(s.approved_on ? [H(s.approved_on, "approved", t.authority)] : []),
      ...(s.status === "rejected" ? [H("2026-10-20", "rejected", t.authority, "Safety data sheets missing")] : []),
      ...(s.status === "renewed" ? [H(s.valid_to || "2026-09-30", "renewed", s.responsible, `by ${s.renewed_by}`)] : []),
    ];
    return {
      ...rest, dept: t.dept, authority: t.authority, fee: fee ?? t.fee,
      documents: (docs || (s.status === "approved" ? ["Approval letter.pdf"] : s.status === "applied" ? ["Application form.pdf"] : [])).map((name) => ({ name, kind: "placeholder" })),
      history, demo: true, createdAt: now, updatedAt: now,
    };
  }));
}
