/* YHR org lookup for attendance (Gamini 2026-12-17): every active person with their department, Direct/Indirect group,
 * job title level and the people above them — the same title → department split as Benefits / Payroll
 * (/api/hr-benefit-people: job_titles.dept, hr_departments.group) and the org chart reports-to lines (lib/hr-pay ORG).
 *
 * Gate pass approvers (Gamini 12-17) — only these approve, no HR step:
 *   worker / staff / leader → immediate supervisor → department manager (one step when they are the same person)
 *   supervisor              → their manager → Factory Manager
 *   manager                 → General Manager
 *   Factory Manager         → General Manager;  General Manager → no approval (recorded straight away)
 */
import type { Db } from "mongodb";
import { DEFAULT_DEPARTMENTS, SECTION_TO_DEPT, type Department } from "@/lib/hr-departments";
import { ORG, titleKeyFor } from "@/lib/hr-pay";

export type OrgPerson = {
  no: string; name_en: string; name_kh?: string; sex?: string; section?: string; line?: string | null; position?: string | null;
  hire_date?: string; titleKey: string; title: string; level: string; reportsTo: string; dept: string; group: "direct" | "indirect";
};
export type Approver = { role: string; no: string; name: string; title: string };

export const RANK: Record<string, number> = { worker: 0, staff: 1, leader: 1, supervisory: 2, management: 3, gm: 4, corporate: 5 };

type Emp = { no: string; name_en?: string; name_kh?: string; sex?: string; section?: string; line?: string | null; position?: string | null; skill_grade?: string; hire_date?: string; level?: string };

export async function loadOrg(db: Db) {
  const [emps, titles, depts] = await Promise.all([
    db.collection<Emp>("workforce_master").find({ status: "active" }, { projection: { _id: 0, no: 1, name_en: 1, name_kh: 1, sex: 1, section: 1, line: 1, position: 1, skill_grade: 1, hire_date: 1, level: 1 } }).toArray(),
    db.collection("job_titles").find({}, { projection: { _id: 0, key: 1, en: 1, dept: 1 } }).toArray(),
    db.collection<Department>("hr_departments").find({}, { projection: { _id: 0 } }).toArray(),
  ]);
  const deptByName = new Map<string, Department>(DEFAULT_DEPARTMENTS.map((d) => [d.name, d]));
  depts.forEach((d) => deptByName.set(d.name, d));
  const titleByEn = new Map(titles.map((t) => [String(t.en).toLowerCase(), String(t.key)]));
  const titleByKey = new Map(titles.map((t) => [String(t.key), t]));
  const people: OrgPerson[] = emps.map((e) => {
    const titleKey = titleKeyFor(e.position || e.skill_grade || "", e.section || "", titleByEn);
    const t = titleByKey.get(titleKey);
    const s = String(e.section || "").trim();
    const dept = (t?.dept as string) || SECTION_TO_DEPT[s.toLowerCase()] || s || "Other";
    const [lvl, reportsTo] = ORG[titleKey] || [e.level || "worker", ""];
    return {
      no: e.no, name_en: e.name_en || e.no, name_kh: e.name_kh, sex: e.sex, section: e.section, line: e.line || null, position: e.position || null, hire_date: e.hire_date,
      titleKey, title: (t?.en as string) || e.position || titleKey, level: lvl, reportsTo, dept, group: deptByName.get(dept)?.group === "direct" ? "direct" : "indirect",
    };
  });
  const byNo = new Map(people.map((p) => [p.no, p]));
  const byTitle = new Map<string, OrgPerson[]>();
  for (const p of people) { if (!byTitle.has(p.titleKey)) byTitle.set(p.titleKey, []); byTitle.get(p.titleKey)!.push(p); }
  const departments = [...deptByName.values()].sort((a, b) => a.order - b.order);
  return { people, byNo, byTitle, departments };
}
export type Org = Awaited<ReturnType<typeof loadOrg>>;

/** Who holds a title, nearest to this person first (same line, then same department, then anyone). */
function holder(org: Org, titleKey: string, near: OrgPerson): OrgPerson | null {
  const xs = (org.byTitle.get(titleKey) || []).filter((x) => x.no !== near.no);
  return xs.find((x) => x.dept === near.dept && near.line && x.line === near.line) || xs.find((x) => x.dept === near.dept) || xs[0] || null;
}
/** The people above someone, following reports-to titles; titles nobody holds are skipped. */
export function upChain(org: Org, p: OrgPerson): OrgPerson[] {
  const out: OrgPerson[] = []; let key = p.reportsTo; const seen = new Set<string>();
  while (key && !seen.has(key)) {
    seen.add(key);
    const h = holder(org, key, p);
    if (h) out.push(h);
    key = ORG[key]?.[1] || "";
  }
  return out;
}
const asApprover = (role: string, x: OrgPerson): Approver => ({ role, no: x.no, name: x.name_en, title: x.title });
const firstTitle = (org: Org, key: string, p: OrgPerson) => holder(org, key, p);

export function gatePassApprovers(org: Org, p: OrgPerson): Approver[] {
  const up = upChain(org, p);
  const gm = firstTitle(org, "general-manager", p);
  const fm = firstTitle(org, "factory-manager", p);
  if (p.titleKey === "general-manager") return [];
  const rank = RANK[p.level] ?? 0;
  if (rank >= 3) return gm ? [asApprover("General Manager", gm)] : [];
  if (rank === 2) {
    const mgr = up.find((x) => (RANK[x.level] ?? 0) >= 3);
    const steps: Approver[] = [];
    if (mgr && mgr.titleKey !== "factory-manager" && mgr.titleKey !== "general-manager") steps.push(asApprover("Manager", mgr));
    if (fm) steps.push(asApprover("Factory Manager", fm)); else if (gm) steps.push(asApprover("General Manager", gm));
    return steps;
  }
  const sup = up.find((x) => (RANK[x.level] ?? 0) >= 2);
  const mgr = up.find((x) => (RANK[x.level] ?? 0) >= 3);
  const steps: Approver[] = [];
  if (sup) steps.push(asApprover((RANK[sup.level] ?? 0) >= 3 ? "Manager" : "Supervisor", sup));
  if (mgr && mgr.no !== sup?.no) steps.push(asApprover("Department manager", mgr));
  if (!steps.length && (fm || gm)) steps.push(asApprover(fm ? "Factory Manager" : "General Manager", (fm || gm)!));
  return steps;
}
