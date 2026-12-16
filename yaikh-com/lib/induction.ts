/* YHR Onboarding ("Master Personnel Induction") — shared server bits.
 * Spec: docs/yhr-onboarding-form-spec.md (copied from TexLink's induction form).
 * One record per new employee in Mongo `inductions`:
 *   { no: IND-YYYY-NNN, candidate_no?, employee_no?, status: draft|complete,
 *     demo?, data: {…all form fields…}, documents: {key: {file…, at}} }
 */
export const INDUCTIONS = "inductions";

/** Documents checklist — "compliance" ones print, "onboarding" ones are MISSING until uploaded. */
export const DOC_KEYS = [
  "personal_background", "onboarding_agreement", "signed_nda", "employment_contract", "employee_signature",
  "national_id", "family_book", "education_cert", "photo_4x6", "work_book", "health_cert", "nssf_card",
  "photo", "signature",
] as const;
export type DocKey = (typeof DOC_KEYS)[number];

export const REQUIRED: { key: string; label: string; tab: string }[] = [
  { key: "name_en", label: "Name (English)", tab: "personal" },
  { key: "sex", label: "Gender", tab: "personal" },
  { key: "dob", label: "Date of birth", tab: "personal" },
  { key: "phone", label: "Phone", tab: "personal" },
  { key: "id_card", label: "ID card number", tab: "personal" },
  { key: "start_date", label: "Start date", tab: "working" },
  { key: "department", label: "Department", tab: "working" },
  { key: "position", label: "Position", tab: "working" },
  { key: "contract_type", label: "Contract type", tab: "contract" },
  { key: "basic_salary", label: "Basic salary", tab: "contract" },
];

export function missing(data: Record<string, unknown>): { key: string; label: string; tab: string }[] {
  return REQUIRED.filter((r) => {
    const v = data[r.key];
    return v === undefined || v === null || String(v).trim() === "";
  });
}

/** Keep only plain JSON (strings ≤ 600, ≤ 40 items per list, depth ≤ 3). */
export function clean(v: unknown, depth = 0): unknown {
  if (v === null || v === undefined) return null;
  if (typeof v === "string") return v.slice(0, 600);
  if (typeof v === "number") return Number.isFinite(v) ? v : null;
  if (typeof v === "boolean") return v;
  if (depth >= 3) return null;
  if (Array.isArray(v)) return v.slice(0, 40).map((x) => clean(x, depth + 1));
  if (typeof v === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, x] of Object.entries(v as Record<string, unknown>).slice(0, 200)) {
      if (!/^[a-z][a-z0-9_]{0,40}$/i.test(k)) continue;
      out[k] = clean(x, depth + 1);
    }
    return out;
  }
  return null;
}

const SKILL_GRADE: Record<string, string> = { executive: "manager", management: "manager", supervisor: "supervisor", leader: "line_leader", officer: "operator" };
const CONTRACT: Record<string, string> = { probation: "probation", fdc: "fixed", udc: "undefined", internship: "internship" };
export const skillGradeOf = (role: unknown) => SKILL_GRADE[String(role || "")] || "operator";
export const contractOf = (t: unknown) => CONTRACT[String(t || "")] || "probation";
const NAT: Record<string, string> = { Cambodian: "KH", Chinese: "CN", Vietnamese: "VN", Filipino: "PH", Malaysian: "MY", Thai: "TH" };
export const natCode = (n: unknown) => NAT[String(n || "")] || String(n || "KH").slice(0, 20);
