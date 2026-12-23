/* CSR · Compliance Module records for the CSR PA feed and Big Brain (2026-12-21).
 * Reads the Mongo `compliance_records` collection that /api/compliance writes (demo data only) and turns it into
 *  • complianceFacts(): a short FACTS text (key figures + the items that need action) for Big Brain;
 *  • complianceAlerts(): alert rows in the pa/skills shape, added to the CSR PA's (and Big Brain's) feed.
 * Figures use the same rules as the Compliance page (csr/auditReadiness.js), so the PA and the page agree.
 * Audits are the kind `audit_sched` (one record per audit since 2026-12-23); overdue = not finished and its last day passed. */
import { getDb } from "@/lib/mongo";

type R = Record<string, any>;
const pad = (n: number) => String(n).padStart(2, "0");
const todayPP = () => { const d = new Date(Date.now() + 7 * 3600_000); return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`; };
const dn = (s: string) => Date.parse(s + "T00:00:00Z") / 864e5;
const days = (a: string, b: string) => Math.round(dn(b) - dn(a));

const FINISHED = ["Done", "Closed", "Cancelled"];
const STD_NAME: R = { HIGG: "HIGG FEM", FSLM: "Higg FSLM" };
const stdName = (k: string) => STD_NAME[k] || k;
const auditTitle = (a: R) => a.title || `${stdName(a.std)} · ${a.type}`;

let cache: { at: number; items: R[] } | null = null;
async function records(): Promise<R[]> {
  if (cache && Date.now() - cache.at < 30_000) return cache.items;
  try {
    const items = await (await getDb()).collection("compliance_records").find({}, { projection: { _id: 0, createdAt: 0, updatedAt: 0 } }).toArray();
    cache = { at: Date.now(), items: items as R[] };
    return cache.items;
  } catch {
    return cache?.items || [];
  }
}

export async function complianceFigures() {
  const items = await records();
  const t = todayPP();
  const k = (kind: string) => items.filter((x) => x.kind === kind);
  const certs = k("certificate").filter((c) => c.expires);
  const expired = certs.filter((c) => days(t, c.expires) < 0);
  const expiring = certs.filter((c) => days(t, c.expires) >= 0 && days(t, c.expires) <= 90).sort((a, b) => a.expires.localeCompare(b.expires));
  const open = k("audit_sched").filter((a) => a.date && !FINISHED.includes(a.status)).sort((a, b) => a.date.localeCompare(b.date));
  const lateA = open.filter((a) => days(t, a.end_date || a.date) < 0);
  const upcoming = open.filter((a) => days(t, a.end_date || a.date) >= 0);
  const openF = k("finding").filter((f) => f.status !== "Closed");
  const lateF = openF.filter((f) => f.due && days(t, f.due) < 0);
  const insp = k("inspection");
  const inspLate = insp.filter((i) => i.next && days(t, i.next) < 0);
  const doneMonth = insp.filter((i) => (i.last || "").slice(0, 7) === t.slice(0, 7));
  const failedMonth = doneMonth.filter((i) => Number(i.failed_items) > 0);
  const gaps = k("legal").filter((l) => l.evaluation === "Gap");
  const visitsUp = k("visit").filter((v) => v.status === "Upcoming").sort((a, b) => a.date.localeCompare(b.date));
  const missing = k("visit").filter((v) => v.report === "Missing");
  return { t, n: items.length, expired, expiring, upcoming, openF, lateF, inspLate, doneMonth, failedMonth, lateA, gaps, visitsUp, missing };
}

export async function complianceFacts(): Promise<string> {
  const F = await complianceFigures();
  if (!F.n) return "";
  const L = (xs: string[], n = 6) => xs.slice(0, n).map((x) => `- ${x}`).join("\n") || "- none";
  return [
    `COMPLIANCE (CSR · Compliance Module, as of ${F.t}):`,
    `Audits in the next 60 days: ${F.upcoming.filter((a) => days(F.t, a.date) <= 60).length}. Next audits:`,
    L(F.upcoming.map((a) => `${a.date} · ${auditTitle(a)} (${stdName(a.std)}) · ${a.status} · in ${Math.max(0, days(F.t, a.date))} days`), 4),
    `Overdue audits: ${F.lateA.length}${F.lateA.length ? ` (${F.lateA.map((a) => `${auditTitle(a)}, planned ${a.date}`).join("; ")})` : ""}.`,
    `Open findings (CAP): ${F.openF.length}, overdue ${F.lateF.length}:`,
    L(F.lateF.map((f) => `${f.ref} · ${f.finding} · ${f.severity} · owner ${f.owner} · due ${f.due} · ${f.status}`)),
    `Certificates: ${F.expired.length} expired, ${F.expiring.length} expiring within 90 days:`,
    L([...F.expired, ...F.expiring].map((c) => `${c.name} · ${c.issuer} · expires ${c.expires} (${days(F.t, c.expires) < 0 ? `${-days(F.t, c.expires)} days ago` : `in ${days(F.t, c.expires)} days`})`), 8),
    `Inspections done this month: ${F.doneMonth.length}; failed this month: ${F.failedMonth.length}; plans overdue: ${F.inspLate.length}:`,
    L([...F.failedMonth.map((i) => `FAILED ${i.name} · ${i.failed_items} failed items · ${i.last}`), ...F.inspLate.map((i) => `OVERDUE ${i.name} · due ${i.next}`)], 8),
    `Legal register gaps: ${F.gaps.length}${F.gaps.length ? ` (${F.gaps.map((g) => g.requirement).join("; ")})` : ""}.`,
    `Factory visits upcoming: ${F.visitsUp.length}; visit reports missing: ${F.missing.length}.`,
  ].join("\n").slice(0, 3500);
}

/** Alerts in the pa/skills shape (dept csr), for the CSR PA's Task view and Big Brain. */
export async function complianceAlerts() {
  const F = await complianceFigures();
  const link = "/dashboard/compliance";
  return [
    ...F.expired.map((c) => ({ id: `comp-cert-${c.id}`, severity: "red", dept: "csr", label: `Certificate expired: ${c.name} (${-days(F.t, c.expires)} days ago)`, link: `${link}/certificates` })),
    ...F.lateA.map((a) => ({ id: `comp-audit-${a.id}`, severity: "red", dept: "csr", label: `Audit overdue: ${auditTitle(a)} (${-days(F.t, a.end_date || a.date)} days late)`, link: `${link}/audit-program?audit=${encodeURIComponent(a.id)}` })),
    ...F.lateF.map((f) => ({ id: `comp-cap-${f.id}`, severity: f.severity === "Minor" ? "amber" : "red", dept: "csr", label: `CAP overdue: ${f.ref} ${f.finding} (due ${f.due})`, link: f.audit_id ? `${link}/audit-program?audit=${encodeURIComponent(f.audit_id)}` : `${link}/audit-program?view=findings` })),
    ...F.inspLate.map((i) => ({ id: `comp-insp-${i.id}`, severity: "amber", dept: "csr", label: `Inspection overdue: ${i.name} (due ${i.next})`, link: `${link}/inspection-dashboard` })),
    ...F.expiring.filter((c) => days(F.t, c.expires) <= 30).map((c) => ({ id: `comp-exp-${c.id}`, severity: "amber", dept: "csr", label: `Certificate expires in ${days(F.t, c.expires)} days: ${c.name}`, link: `${link}/certificates` })),
  ];
}

/** Add the compliance alerts to a pa/skills answer for the CSR PA or Big Brain ("all"). */
export async function withComplianceAlerts<T extends R>(skills: T, pa: string): Promise<T> {
  if (!skills || !["csr", "all"].includes(pa)) return skills;
  try {
    const extra = await complianceAlerts();
    if (!extra.length) return skills;
    const have = new Set((skills.alerts || []).map((a: R) => a.id));
    return { ...skills, alerts: [...extra.filter((a) => !have.has(a.id)), ...(skills.alerts || [])] };
  } catch {
    return skills;
  }
}

/** A Big Brain / PA question about compliance (en / km / zh). */
export const COMPLIANCE_Q = /complian|certificat|permit|licen[cs]e|expir|renew|audit|\bcap\b|corrective|finding|inspection|legal register|factory visit|អនុលោម|វិញ្ញាបនបត្រ|លិខិតអនុញ្ញាត|ផុតកំណត់|សវនកម្ម|ត្រួតពិនិត្យ|合规|证书|许可证|到期|过期|审核|审计|检查|纠正/i;
