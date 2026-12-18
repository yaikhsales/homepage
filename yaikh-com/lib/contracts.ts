/* YHR Contract Management — probation / FDC / UDC contracts issued at onboarding.
 * Mongo `contracts`: one current contract per employee, with history.
 *   { employee_no, name_en, name_kh, department, line, role, cls: worker|staff|management,
 *     position, type: probation|fdc|udc|internship, start, end (null = UDC),
 *     last_action: issued|renewed|not_renewed, last_action_at,
 *     sign_state: draft | signed (issued at onboarding as draft → HR marks signed),
 *     renewal: { state: head|approved, decision: renew|not_renew, new_type, new_months, reason,
 *                hr_by, hr_at, head_no, head_name, head_at, head_note } | null,
 *     history: [{ action, type, start, end, at, by, note }], demo }
 * Department heads (approvers): Mongo `dept_heads` { department, head_no, head_name, title }.
 * Approver notifications: Mongo `contract_notifications`.
 */
export const CONTRACTS = "contracts";
export const HEADS = "dept_heads";
export const NOTIFS = "contract_notifications";

export const DEFAULT_MONTHS: Record<string, number> = { worker: 3, staff: 6, management: 12 };
export const TYPES = ["probation", "fdc", "udc", "internship"] as const;

const OFFICE = ["Office", "HR", "Admin", "Accounts", "Merchandising", "IT", "Compliance"];
/** worker / staff / management — from the induction Role (or workforce skill_grade) and department. */
export function classOf(role: unknown, department: unknown): "worker" | "staff" | "management" {
  const r = String(role || "");
  if (["executive", "management", "manager"].includes(r)) return "management";
  if (["supervisor", "leader", "line_leader"].includes(r)) return "staff";
  return OFFICE.includes(String(department || "")) ? "staff" : "worker";
}

export const iso = (d: Date) => d.toISOString().slice(0, 10);
export function addMonths(start: string, months: number): string {
  const d = new Date(`${start}T00:00:00Z`);
  d.setUTCMonth(d.getUTCMonth() + months);
  d.setUTCDate(d.getUTCDate() - 1);
  return iso(d);
}
export function nextDay(day: string): string {
  const d = new Date(`${day}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + 1);
  return iso(d);
}
export function todayPP(): string {
  return new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10); // Phnom Penh date
}
export function daysLeft(end: string | null | undefined, today = todayPP()): number | null {
  if (!end) return null;
  return Math.round((Date.parse(`${end}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`)) / 864e5);
}
type C = { type?: string; end?: string | null; last_action?: string; last_action_at?: Date | string; renewal?: { state?: string } | null };
export function statusOf(c: C, today = todayPP()): string {
  if (c.renewal?.state) return "Renewal pending";
  if (c.last_action === "not_renewed") return "Not renewed";
  if (c.last_action === "left") return "Left";
  const left = daysLeft(c.end, today);
  if (left !== null && left < 0) return "Expired";
  if (left !== null && left <= 30) return "Expiring soon";
  if (c.last_action === "renewed" && c.last_action_at && Date.now() - new Date(c.last_action_at).getTime() < 30 * 864e5) return "Renewed";
  return "Active";
}

/** Department aliases so older workforce sections land in the org tree. */
export const DEPT_ALIAS: Record<string, string> = { HR: "Office", Admin: "Office", Packing: "Finishing", Production: "Sewing" };
export const deptOf = (section: unknown) => DEPT_ALIAS[String(section || "")] || String(section || "Other");
